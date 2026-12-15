import type { FC } from 'react'
import { Outlet, useLocation } from 'react-router-dom'

import { MigrationMethodsNavigation } from './components/MigrationMethodsNavigation/MigrationMethodsNavigation'
import { ROUTES } from './MigrationMethodsRoutes'
import './MigrationMethodsLayout.css'

export const MigrationMethodsLayout: FC = () => {
  const location = useLocation()
  const isLightTheme = !location.pathname.startsWith(ROUTES.FEED)

  return (
    <main className={`app-viewport ${isLightTheme ? 'theme-light' : ''}`}>
      <Outlet />
      <MigrationMethodsNavigation />
    </main>
  )
}
