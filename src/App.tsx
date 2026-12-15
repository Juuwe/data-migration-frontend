import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { MigrationMethodsLayout } from './MigrationMethodsLayout'
import { MigrationMethodFeedPage } from './pages/MigrationMethodFeedPage/MigrationMethodFeedPage'
import { MigrationMethodsPage } from './pages/MigrationMethodsPage/MigrationMethodsPage'
import { ROUTES } from './MigrationMethodsRoutes'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<MigrationMethodsLayout />}>
          <Route path={ROUTES.FEED} element={<MigrationMethodFeedPage />} />
          <Route path={ROUTES.GRID} element={<MigrationMethodsPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

export default App
