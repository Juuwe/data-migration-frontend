import { BrowserRouter, Route, Routes } from 'react-router-dom'

import { AppLayout } from './AppLayout'
import { AddMigrationMethodPage } from './pages/AddMigrationMethodPage/AddMigrationMethodPage'
import { MigrationMethodFeedPage } from './pages/MigrationMethodFeedPage/MigrationMethodFeedPage'
import { MigrationMethodsPage } from './pages/MigrationMethodsPage/MigrationMethodsPage'
import { LoginPage } from './pages/LoginPage/LoginPage'
import { ROUTES } from './Routes'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppLayout />}>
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
