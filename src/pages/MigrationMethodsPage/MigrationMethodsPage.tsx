import { useEffect, useState, type FC } from 'react'
import { Alert, Button } from 'react-bootstrap'
import { useSearchParams } from 'react-router-dom'

import { MigrationMethodCard } from '../../components/MigrationMethodCard/MigrationMethodCard'
import { MigrationMethodsPagination } from '../../components/MigrationMethodsPagination/MigrationMethodsPagination'
import { MigrationMethodsGridSkeleton } from '../../components/MigrationMethodsSkeletons/MigrationMethodsSkeletons'
import { MigrationMethodImageSearch } from '../../components/MigrationMethodImageSearch/MigrationMethodImageSearch'
import { MigrationMethodTimeFilter } from '../../components/MigrationMethodTimeFilter/MigrationMethodTimeFilter'
import { formatTimeParam, MIN_GAP, SLIDER_MAX, SLIDER_MIN } from '../../modules/migrationMethodFilters'
import { useMigrationMethodImageSearch } from '../../hooks/useMigrationMethodImageSearch'
import { useAppDispatch, useAppSelector } from '../../modules/migrationMethodsHooks'
import { DEFAULT_MAX_TIME, DEFAULT_MIN_TIME } from '../../modules/migrationMethodsMock'
import {
  deleteMethod,
  getMethods,
  setCurrentPage,
  setFilters,
  setMaxTime,
  setMinTime,
} from '../../slices/migrationMethodsSlice'
import './MigrationMethodsPage.css'

const parseRange = (searchParams: URLSearchParams) => {
  if (!searchParams.has('min_time') && !searchParams.has('max_time')) {
    return { minTime: DEFAULT_MIN_TIME, maxTime: DEFAULT_MAX_TIME }
  }

  const minTime = Number.parseFloat(searchParams.get('min_time') ?? '')
  const maxTime = Number.parseFloat(searchParams.get('max_time') ?? '')

  const isValid =
    Number.isFinite(minTime) &&
    Number.isFinite(maxTime) &&
    minTime >= SLIDER_MIN &&
    maxTime <= SLIDER_MAX &&
    maxTime - minTime >= MIN_GAP - 1e-9

  return isValid
    ? { minTime, maxTime }
    : { minTime: DEFAULT_MIN_TIME, maxTime: DEFAULT_MAX_TIME }
}

const parsePage = (searchParams: URLSearchParams) => {
  const page = Number.parseInt(searchParams.get('page') ?? '1', 10)
  return Number.isInteger(page) && page > 0 ? page : 1
}

export const MigrationMethodsPage: FC = () => {
  const dispatch = useAppDispatch()
  const [searchParams, setSearchParams] = useSearchParams()
  const filters = useAppSelector((state) => state.methods.filters)
  const { methods, loading, loaded, query, page, totalPages, error } = useAppSelector(
    (state) => state.methods.grid,
  )
  const isAuthenticated = useAppSelector((state) => state.user.isAuthenticated)
  const [submitting, setSubmitting] = useState(false)
  const [photoFile, setPhotoFile] = useState<File | null>(null)
  const imageSearch = useMigrationMethodImageSearch(methods)
  const isImageSearchActive = Boolean(imageSearch.imageEmbedding)
  const visibleMethods = isImageSearchActive ? imageSearch.results : methods

  useEffect(() => {
    const range = parseRange(searchParams)
    const requestedPage = parsePage(searchParams)
    dispatch(setFilters(range))
    dispatch(setCurrentPage(requestedPage))

    // Повторно не загружаем уже полученный список при возврате на вкладку.
    const isCached =
      query?.minTime === range.minTime &&
      query.maxTime === range.maxTime &&
      query.page === requestedPage
    if (!isCached) {
      dispatch(getMethods())
    }
  }, [dispatch, searchParams, query])

  const handleSearch = () => {
    const nextParams = new URLSearchParams({
      min_time: formatTimeParam(filters.minTime),
      max_time: formatTimeParam(filters.maxTime),
      page: '1',
    })

    if (nextParams.toString() === searchParams.toString()) {
      dispatch(getMethods())
    } else {
      setSearchParams(nextParams)
    }
  }

  // Одна кнопка «Найти» применяет и фильтр по времени, и поиск по фото (если выбрано).
  const handleSubmit = async () => {
    if (loading || submitting || imageSearch.imageStatus) return
    if (!photoFile) {
      handleSearch()
      return
    }

    setSubmitting(true)
    try {
      dispatch(setCurrentPage(1))
      const response = await dispatch(getMethods()).unwrap()
      setSearchParams({
        min_time: formatTimeParam(filters.minTime),
        max_time: formatTimeParam(filters.maxTime),
        page: '1',
      })
      await imageSearch.searchByImage(photoFile, response.methods)
    } catch {
      // Ошибка загрузки каталога отображается из Redux.
    } finally {
      setSubmitting(false)
    }
  }

  const handlePageChange = (nextPage: number) => {
    setSearchParams({
      min_time: formatTimeParam(filters.minTime),
      max_time: formatTimeParam(filters.maxTime),
      page: String(nextPage),
    })
  }

  const handleDelete = async (id: number, title: string) => {
    if (!window.confirm(`Удалить метод миграции «${title}»?`)) return

    try {
      await dispatch(deleteMethod(id)).unwrap()
      dispatch(getMethods())
    } catch {
      // Текст ошибки уже записан в Redux.
    }
  }

  return (
    <div className="grid-page">
      <div className="control-card search-panel">
        <div className="search-panel-grid">
          <MigrationMethodTimeFilter
            minTime={filters.minTime}
            maxTime={filters.maxTime}
            setMinTime={(value) => dispatch(setMinTime(value))}
            setMaxTime={(value) => dispatch(setMaxTime(value))}
            onSubmit={handleSubmit}
            loading={loading || submitting}
          />

          <MigrationMethodImageSearch
            ready={imageSearch.ready && !submitting}
            progress={imageSearch.progress}
            imageUrl={imageSearch.imageUrl}
            threshold={imageSearch.threshold}
            topK={imageSearch.topK}
            error={imageSearch.error}
            onFile={setPhotoFile}
            onReset={imageSearch.resetSearch}
            busy={submitting || Boolean(imageSearch.imageStatus)}
          />
        </div>

        <div className="search-panel-footer">
          {isImageSearchActive ? (
            <span className="search-results-note">
              Похожих методов миграции по фото: {imageSearch.results.length}
            </span>
          ) : null}
          <Button
            className="filter-submit"
            type="button"
            onClick={handleSubmit}
            disabled={loading || submitting || Boolean(imageSearch.imageStatus)}
            aria-live="polite"
          >
            {imageSearch.imageStatus ?? (submitting ? 'Загружаю карточки…' : 'Найти')}
          </Button>
        </div>
      </div>

      <section className="cards-grid" aria-busy={loading}>
        {error && !loading ? <Alert variant="danger" className="grid-alert">{error}</Alert> : null}

        {!loaded ? (
          <MigrationMethodsGridSkeleton />
        ) : visibleMethods.length ? (
          visibleMethods.map((method) => (
            <MigrationMethodCard
              key={method.id}
              {...method}
              score={'score' in method && typeof method.score === 'number' ? method.score : undefined}
              onDelete={
                isAuthenticated && method.created_by_current_user
                  ? () => handleDelete(method.id, method.title)
                  : undefined
              }
            />
          ))
        ) : (
          <p className="no-data">
            {isImageSearchActive
              ? `По изображению ничего не найдено. Порог сходства ${imageSearch.threshold.toFixed(2)}, TopK ${imageSearch.topK}.`
              : 'Методы миграции данных не найдены'}
          </p>
        )}
      </section>

      {!isImageSearchActive ? (
        <MigrationMethodsPagination
          currentPage={page}
          totalPages={totalPages}
          onPageChange={handlePageChange}
          disabled={loading}
        />
      ) : null}
    </div>
  )
}
