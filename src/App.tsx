import { BrowserRouter, Route, Routes } from 'react-router-dom'

import { MigrationMethodsLayout } from './MigrationMethodsLayout'
import { AddMigrationMethodPage } from './pages/AddMigrationMethodPage/AddMigrationMethodPage'
import { MigrationMethodFeedPage } from './pages/MigrationMethodFeedPage/MigrationMethodFeedPage'
import { MigrationMethodsPage } from './pages/MigrationMethodsPage/MigrationMethodsPage'
import { MigrationMethodsLoginPage } from './pages/MigrationMethodsLoginPage/MigrationMethodsLoginPage'
import { ROUTES } from './MigrationMethodsRoutes'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<MigrationMethodsLayout />}>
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
