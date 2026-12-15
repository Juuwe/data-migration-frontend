import { useEffect, useRef, type FC } from 'react'
import { Outlet, useLocation } from 'react-router-dom'

import { MigrationMethodsNavigation } from './components/MigrationMethodsNavigation/MigrationMethodsNavigation'
import { useAppDispatch, useAppSelector } from './modules/migrationMethodsHooks'
import { ROUTES } from './MigrationMethodsRoutes'
import { getFeedMethod } from './slices/migrationMethodsSlice'
import './MigrationMethodsLayout.css'

export const MigrationMethodsLayout: FC = () => {
  const location = useLocation()
  const isLightTheme = !location.pathname.startsWith(ROUTES.FEED)
  const dispatch = useAppDispatch()
  const feedKey = useAppSelector((state) => state.methods.feed.key)
  const feedLoading = useAppSelector((state) => state.methods.feed.loading)
  const prefetched = useRef(false)

  // Лента в Redis формируется при загрузке приложения, независимо от стартовой вкладки.
  useEffect(() => {
    if (prefetched.current) return
    prefetched.current = true

    if (!feedKey && !feedLoading) {
      dispatch(getFeedMethod({ id: null, next: false }))
    }
  }, [dispatch, feedKey, feedLoading])

  return (
    <main className={`app-viewport ${isLightTheme ? 'theme-light' : ''}`}>
      <Outlet />
      <MigrationMethodsNavigation />
    </main>
  )
}
