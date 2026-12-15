import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'

import { MigrationMethodsLayout } from './MigrationMethodsLayout'
import { AddMigrationMethodPage } from './pages/AddMigrationMethodPage/AddMigrationMethodPage'
import { MigrationMethodFeedPage } from './pages/MigrationMethodFeedPage/MigrationMethodFeedPage'
import { MigrationMethodsPage } from './pages/MigrationMethodsPage/MigrationMethodsPage'
import { MigrationMethodsLoginPage } from './pages/MigrationMethodsLoginPage/MigrationMethodsLoginPage'
import { ROUTES } from './MigrationMethodsRoutes'

const basename = import.meta.env.BASE_URL.replace(/\/$/, '') || '/'

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route element={<MigrationMethodsLayout />}>
          <Route index element={<Navigate to={ROUTES.FEED} replace />} />
          <Route path={ROUTES.FEED} element={<MigrationMethodFeedPage />} />
          <Route path={ROUTES.ADD} element={<AddMigrationMethodPage />} />
          <Route path={ROUTES.GRID} element={<MigrationMethodsPage />} />
          <Route path={ROUTES.LOGIN} element={<MigrationMethodsLoginPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

export default App
