import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'

import { AppLayout } from './AppLayout'
import { AddMigrationMethodPage } from './pages/AddMigrationMethodPage/AddMigrationMethodPage'
import { MigrationMethodFeedPage } from './pages/MigrationMethodFeedPage/MigrationMethodFeedPage'
import { MigrationMethodsPage } from './pages/MigrationMethodsPage/MigrationMethodsPage'
import { LoginPage } from './pages/LoginPage/LoginPage'
import { ROUTES } from './Routes'

const basename = import.meta.env.BASE_URL.replace(/\/$/, '') || '/'

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<Navigate to={ROUTES.FEED} replace />} />
          <Route path={ROUTES.FEED} element={<MigrationMethodFeedPage />} />
          <Route path={ROUTES.ADD} element={<AddMigrationMethodPage />} />
          <Route path={ROUTES.GRID} element={<MigrationMethodsPage />} />
          <Route path={ROUTES.LOGIN} element={<LoginPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

export default App
