import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'

import { AppLayout } from './AppLayout'
import { AddMigrationMethodPage } from './pages/AddMigrationMethodPage/AddMigrationMethodPage'
import { MigrationMethodFeedPage } from './pages/MigrationMethodFeedPage/MigrationMethodFeedPage'
import { MigrationMethodsPage } from './pages/MigrationMethodsPage/MigrationMethodsPage'
import { LoginPage } from './pages/LoginPage/LoginPage'
import { ROUTES } from './Routes'
import { IS_TAURI } from './modules/tauriConfig'

const basename = import.meta.env.BASE_URL.replace(/\/$/, '') || '/'

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<Navigate to={IS_TAURI ? ROUTES.GRID : ROUTES.FEED} replace />} />
          <Route path={ROUTES.FEED} element={<MigrationMethodFeedPage />} />
          {!IS_TAURI && <Route path={ROUTES.ADD} element={<AddMigrationMethodPage />} />}
          <Route path={ROUTES.GRID} element={<MigrationMethodsPage />} />
          {!IS_TAURI && <Route path={ROUTES.LOGIN} element={<LoginPage />} />}
          <Route path="*" element={<Navigate to={ROUTES.GRID} replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

export default App
