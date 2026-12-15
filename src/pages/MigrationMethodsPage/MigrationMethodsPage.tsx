import { useEffect, useState, type FC } from 'react'
import { useSearchParams } from 'react-router-dom'
import { MigrationMethodCard } from '../../components/MigrationMethodCard/MigrationMethodCard'
import { MigrationMethodTimeFilter } from '../../components/MigrationMethodTimeFilter/MigrationMethodTimeFilter'
import { getMethods } from '../../modules/migrationMethodsApi'
import { DEFAULT_MAX_TIME, DEFAULT_MIN_TIME } from '../../modules/migrationMethodsMock'
import type { MigrationMethod } from '../../modules/migrationMethodTypes'
import './MigrationMethodsPage.css'

export const MigrationMethodsPage: FC = () => {
  const [searchParams, setSearchParams] = useSearchParams()
  const [minTime, setMinTime] = useState(DEFAULT_MIN_TIME)
  const [maxTime, setMaxTime] = useState(DEFAULT_MAX_TIME)
  const [methods, setMethods] = useState<MigrationMethod[]>([])

  useEffect(() => {
    getMethods(
      Number.parseFloat(searchParams.get('min_time') ?? ''),
      Number.parseFloat(searchParams.get('max_time') ?? ''),
    ).then((response) => {
      setMethods(response.methods)
      setMinTime(response.min_time)
      setMaxTime(response.max_time)
    })
  }, [searchParams])

  const handleSearch = () => {
    setSearchParams({ min_time: String(minTime), max_time: String(maxTime) })
  }
  
  return (
    <>
      <MigrationMethodTimeFilter
        minTime={minTime}
        maxTime={maxTime}
        setMinTime={setMinTime}
        setMaxTime={setMaxTime}
        onSubmit={handleSearch}
      />

      <section className="cards-grid">
        {methods.length ? (
          methods.map((method) => <MigrationMethodCard key={method.id} {...method} />)
        ) : (
          <p className="no-data">Методы миграции данных не найдены</p>
        )}
      </section>
    </>
  )
}
