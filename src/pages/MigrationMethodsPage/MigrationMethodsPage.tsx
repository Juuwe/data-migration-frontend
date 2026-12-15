import { useEffect, type FC } from 'react'
import { Alert } from 'react-bootstrap'
import { useSearchParams } from 'react-router-dom'

import { MigrationMethodCard } from '../../components/MigrationMethodCard/MigrationMethodCard'
import { MigrationMethodsGridSkeleton } from '../../components/MigrationMethodsSkeletons/MigrationMethodsSkeletons'
import { MigrationMethodTimeFilter } from '../../components/MigrationMethodTimeFilter/MigrationMethodTimeFilter'
import { MIN_GAP, SLIDER_MAX, SLIDER_MIN } from '../../modules/migrationMethodFilters'
import { useAppDispatch, useAppSelector } from '../../modules/migrationMethodsHooks'
import { DEFAULT_MAX_TIME, DEFAULT_MIN_TIME } from '../../modules/migrationMethodsMock'
import {
  deleteMethod,
  getMethods,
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
    maxTime - minTime >= MIN_GAP

  return isValid
    ? { minTime, maxTime }
    : { minTime: DEFAULT_MIN_TIME, maxTime: DEFAULT_MAX_TIME }
}

export const MigrationMethodsPage: FC = () => {
  const dispatch = useAppDispatch()
  const [searchParams, setSearchParams] = useSearchParams()
  const filters = useAppSelector((state) => state.methods.filters)
  const { methods, loading, loaded, query, error } = useAppSelector(
    (state) => state.methods.grid,
  )
  const isAuthenticated = useAppSelector((state) => state.user.isAuthenticated)

  useEffect(() => {
    const range = parseRange(searchParams)
    dispatch(setFilters(range))

    // Повторно не загружаем уже полученный список при возврате на вкладку.
    const isCached = query?.minTime === range.minTime && query.maxTime === range.maxTime
    if (!isCached) {
      dispatch(getMethods())
    }
  }, [dispatch, searchParams, query])

  const handleSearch = () => {
    const nextParams = new URLSearchParams({
      min_time: String(filters.minTime),
      max_time: String(filters.maxTime),
    })

    if (nextParams.toString() === searchParams.toString()) {
      dispatch(getMethods())
    } else {
      setSearchParams(nextParams)
    }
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
    <>
      <MigrationMethodTimeFilter
        minTime={filters.minTime}
        maxTime={filters.maxTime}
        setMinTime={(value) => dispatch(setMinTime(value))}
        setMaxTime={(value) => dispatch(setMaxTime(value))}
        onSubmit={handleSearch}
        loading={loading}
      />

      <section className="cards-grid" aria-busy={loading}>
        {error && !loading ? <Alert variant="danger" className="grid-alert">{error}</Alert> : null}

        {!loaded ? (
          <MigrationMethodsGridSkeleton />
        ) : methods.length ? (
          methods.map((method) => (
            <MigrationMethodCard
              key={method.id}
              {...method}
              onDelete={
                isAuthenticated && method.created_by_current_user
                  ? () => handleDelete(method.id, method.title)
                  : undefined
              }
            />
          ))
        ) : (
          <p className="no-data">Методы миграции данных не найдены</p>
        )}
      </section>
    </>
  )
}
