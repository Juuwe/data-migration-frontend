import { useMemo, useState } from 'react'

import { cosineSimilarity } from '../modules/migrationMethodMath'
import { getMigrationMethodEnglishDescription } from '../modules/migrationMethodSearchDescriptions'
import { requestMigrationMethodImageEmbedding } from '../modules/migrationMethodSearchWorker'
import { useAppDispatch, useAppSelector } from '../modules/migrationMethodsHooks'
import { loadTextEmbeddings } from '../slices/migrationMethodSearchSlice'
import type { MigrationMethod } from '../modules/migrationMethodTypes'

export interface SearchableMethod extends MigrationMethod {
  score: number
  isVisible: boolean
}

export const SIMILARITY_THRESHOLD = 0.06

export const MAX_RESULTS = 5

export const useMigrationMethodImageSearch = (methods: MigrationMethod[]) => {
  const dispatch = useAppDispatch()
  const textEmbeddings = useAppSelector((state) => state.search.textEmbeddings)
  const loading = useAppSelector((state) => state.search.loading)
  const progress = useAppSelector((state) => state.search.progress)
  const searchError = useAppSelector((state) => state.search.error)

  const [imageEmbedding, setImageEmbedding] = useState<number[] | null>(null)
  const [imageUrl, setImageUrl] = useState<string | null>(null)
  const [imageStatus, setImageStatus] = useState<string | null>(null)
  const [imageError, setImageError] = useState<string | null>(null)

  const ready = !loading && !imageStatus

  const migrationMethodResults = useMemo(() => {
    if (!imageEmbedding) {
      return methods.map((method) => ({ ...method, score: 0, isVisible: true }))
    }

    return methods
      .filter((method) => textEmbeddings[method.id]?.description === getMigrationMethodEnglishDescription(method.description_en))
      .map((method) => {
        const score = cosineSimilarity(imageEmbedding, textEmbeddings[method.id].embedding)
        return { ...method, score, isVisible: score >= SIMILARITY_THRESHOLD }
      })
      .filter((method) => method.isVisible)
      .sort((left, right) => right.score - left.score)
      .slice(0, MAX_RESULTS)
  }, [imageEmbedding, methods, textEmbeddings])

  const searchByImage = async (file: File, candidates: MigrationMethod[] = methods) => {
    if (imageStatus) return
    setImageStatus('Подготавливаю описания…')
    setImageError(null)
    setImageEmbedding(null)
    setImageUrl((previous) => {
      if (previous) URL.revokeObjectURL(previous)
      return URL.createObjectURL(file)
    })

    try {
      await dispatch(loadTextEmbeddings(candidates.map((method) => ({
        id: method.id,
        description: getMigrationMethodEnglishDescription(method.description_en),
      })))).unwrap()
      setImageStatus('Загружаю модель для фото…')
      setImageEmbedding(await requestMigrationMethodImageEmbedding(file, setImageStatus))
    } catch (error) {
      setImageError(error instanceof Error ? error.message : 'Не удалось обработать изображение')
    } finally {
      setImageStatus(null)
    }
  }

  const resetSearch = () => {
    setImageEmbedding(null)
    setImageError(null)
    setImageUrl((previous) => {
      if (previous) URL.revokeObjectURL(previous)
      return null
    })
  }

  return {
    results: migrationMethodResults,
    ready,
    progress,
    error: searchError ?? imageError,
    imageUrl,
    imageEmbedding,
    imageStatus,
    threshold: SIMILARITY_THRESHOLD,
    topK: MAX_RESULTS,
    searchByImage,
    resetSearch,
  }
}
