import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import process from 'node:process'

import {
  AutoProcessor,
  AutoTokenizer,
  RawImage,
  SiglipTextModel,
  SiglipVisionModel,
  env,
} from '@huggingface/transformers'
import { cosineSimilarity } from '../src/modules/migrationMethodMath.ts'

const inputPath = process.env.CALIBRATION_INPUT ?? 'docs/image-search-calibration-input.json'
const imageDirectory = process.env.CALIBRATION_IMAGES
if (!imageDirectory) {
  throw new Error('Укажите CALIBRATION_IMAGES — каталог фотографий из списка samples')
}
const input = JSON.parse(await readFile(inputPath, 'utf8'))
const threshold = Number(process.env.THRESHOLD ?? 0.06)
const topK = Number(process.env.TOP_K ?? 5)

env.allowLocalModels = Boolean(process.env.LOCAL_MODEL_PATH)
env.allowRemoteModels = !env.allowLocalModels
if (process.env.LOCAL_MODEL_PATH) {
  env.localModelPath = path.resolve(process.env.LOCAL_MODEL_PATH) + path.sep
}

const options = {
  dtype: input.dtype,
  device: 'cpu',
  session_options: { intraOpNumThreads: 2, interOpNumThreads: 1 },
}
const tokenizer = await AutoTokenizer.from_pretrained(input.model)
const processor = await AutoProcessor.from_pretrained(input.model)
const textModel = await SiglipTextModel.from_pretrained(input.model, options)
const visionModel = await SiglipVisionModel.from_pretrained(input.model, options)

try {
  const versions = [
    { name: 'previous', field: 'previous_description_en' },
    { name: 'updated', field: 'description_en' },
  ]
  const embeddings = {}
  // Те же батчи по 10 карточек, что и при первом поиске на каждой странице.
  for (const version of versions) {
    embeddings[version.name] = []
    for (let offset = 0; offset < input.cards.length; offset += input.pageSize) {
      const cards = input.cards.slice(offset, offset + input.pageSize)
      const texts = await tokenizer(cards.map((card) => card[version.field]), {
        padding: 'max_length',
        truncation: true,
      })
      const { pooler_output: output } = await textModel(texts)
      const [batchSize, dimensions] = output.dims
      if (batchSize !== cards.length || dimensions !== 768) {
        throw new Error('Неожиданная размерность текстовых эмбеддингов')
      }
      cards.forEach((card, index) => {
        embeddings[version.name].push({
          id: card.id,
          title: card.title,
          vector: Array.from(output.data.slice(index * dimensions, (index + 1) * dimensions)),
        })
      })
    }
  }

  const results = []
  for (const sample of input.samples) {
    const image = await RawImage.read(path.resolve(imageDirectory, sample.file))
    const { pooler_output: output } = await visionModel(await processor(image))
    const imageVector = Array.from(output.data)
    if (imageVector.length !== 768) throw new Error('Неожиданная размерность фото')
    const result = { ...sample, pages: [] }
    for (let offset = 0; offset < input.cards.length; offset += input.pageSize) {
      const page = { page: offset / input.pageSize + 1 }
      for (const version of versions) {
        page[version.name] = embeddings[version.name]
          .slice(offset, offset + input.pageSize)
          .map(({ id, title, vector }) => ({
            id,
            title,
            score: cosineSimilarity(imageVector, vector),
          }))
          .sort((left, right) => right.score - left.score)
      }
      result.pages.push(page)
    }
    results.push(result)
    const best = Math.max(...result.pages.map((page) => page.updated[0].score))
    console.log(`${sample.name}: ${best.toFixed(4)}`)
  }

  const thresholds = [0.05, 0.06, 0.07, 0.08, 0.09, 0.10, 0.11, 0.12].map((value) => {
    const accepted = results.filter((result) =>
      result.pages.some((page) => page.updated[0].score >= value),
    )
    return {
      threshold: value,
      relevantPhotosAccepted: accepted.filter((sample) => sample.relevant).length,
      unrelatedPhotosAccepted: accepted.filter((sample) => !sample.relevant).length,
    }
  })

  const report = {
    model: input.model,
    dtype: input.dtype,
    backend: 'onnxruntime-node CPU',
    threshold,
    topK,
    pageSize: input.pageSize,
    relevantPhotos: input.samples.filter((sample) => sample.relevant).length,
    unrelatedPhotos: input.samples.filter((sample) => !sample.relevant).length,
    thresholds,
    results,
  }
  console.table(thresholds)
  const outputPath = process.env.CALIBRATION_OUTPUT ?? 'docs/image-search-calibration-results.json'
  await writeFile(outputPath, JSON.stringify(report, null, 2) + '\n')
  console.log(`Результаты сохранены в ${outputPath}`)
} finally {
  await textModel.dispose()
  await visionModel.dispose()
}
