import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { AppLayout } from './AppLayout'
import { MigrationMethodFeedPage } from './pages/MigrationMethodFeedPage/MigrationMethodFeedPage'
import { MigrationMethodsPage } from './pages/MigrationMethodsPage/MigrationMethodsPage'
import { ROUTES } from './Routes'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route path={ROUTES.FEED} element={<MigrationMethodFeedPage />} />
          <Route path={ROUTES.GRID} element={<MigrationMethodsPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

export default App
