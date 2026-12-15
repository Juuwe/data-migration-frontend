type TextRequest = {
  resolve: (embeddings: Record<number, number[]>) => void
  reject: (error: Error) => void
  onProgress: (progress: number) => void
}

type ImageRequest = {
  onProgress: (status: string) => void
  resolve: (embedding: number[]) => void
  reject: (error: Error) => void
}

interface SearchItem {
  id: number
  description: string
}

let worker: Worker | null = null
let textRequest: TextRequest | null = null
let textQueue = Promise.resolve()
let imageRequest: ImageRequest | null = null

const rejectAll = (error: Error) => {
  textRequest?.reject(error)
  imageRequest?.reject(error)
  textRequest = null
  imageRequest = null
}

const getWorker = (): Worker => {
  if (worker) return worker

  worker = new Worker(new URL('../workers/migrationMethodSearch.worker.ts', import.meta.url), { type: 'module' })

  worker.onmessage = (event: MessageEvent<{ type: string; data: any }>) => {
    const { type, data } = event.data

    if (type === 'progress') {
      if (textRequest && typeof data?.progress === 'number') {
        textRequest.onProgress(Math.round(data.progress))
      }
      return
    }

    if (type === 'image_progress') {
      const status = data?.status === 'processing'
        ? 'Обрабатываю фото…'
        : typeof data?.progress === 'number'
          ? `Загрузка модели для фото ${Math.round(data.progress)}%…`
          : 'Загружаю модель для фото…'
      imageRequest?.onProgress(status)
      return
    }

    if (type === 'text_embeddings_ready') {
      textRequest?.resolve(data)
      textRequest = null
      return
    }

    if (type === 'image_embedding_ready') {
      imageRequest?.resolve(data)
      imageRequest = null
      return
    }

    if (type === 'error') {
      rejectAll(new Error(String(data ?? 'Не удалось загрузить модель поиска')))
    }
  }

  worker.onerror = (event) => {
    rejectAll(new Error(event.message || 'Ошибка worker-потока поиска'))
    worker?.terminate()
    worker = null
  }

  return worker
}

export const requestMigrationMethodTextEmbeddings = (
  methodDescriptions: SearchItem[],
  onProgress: (progress: number) => void,
): Promise<Record<number, number[]>> => {
  const request = textQueue.then(
    () =>
      new Promise<Record<number, number[]>>((resolve, reject) => {
        textRequest = { resolve, reject, onProgress }
        getWorker().postMessage({ type: 'init', data: methodDescriptions })
      }),
  )
  textQueue = request.then(() => undefined, () => undefined)
  return request
}

export const requestMigrationMethodImageEmbedding = (
  file: File,
  onProgress: (status: string) => void,
): Promise<number[]> =>
  new Promise((resolve, reject) => {
    if (imageRequest) {
      reject(new Error('Поиск по фото уже выполняется'))
      return
    }

    const activeWorker = getWorker()
    const timeout = setTimeout(() => {
      activeWorker.terminate()
      worker = null
      rejectAll(new Error('Модель не ответила за три минуты. Повторите поиск.'))
    }, 180_000)

    imageRequest = {
      onProgress,
      resolve: (embedding) => {
        clearTimeout(timeout)
        resolve(embedding)
      },
      reject: (error) => {
        clearTimeout(timeout)
        reject(error)
      },
    }
    activeWorker.postMessage({ type: 'image', data: file })
  })
