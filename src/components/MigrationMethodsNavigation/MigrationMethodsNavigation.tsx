import type { FC } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'

import { logoutFromMigrationMethods } from '../../modules/migrationMethodAuthApi'
import { clearSession, getAccessToken } from '../../modules/migrationMethodAuthStorage'
import { formatTimeParam } from '../../modules/migrationMethodFilters'
import { useAppDispatch, useAppSelector } from '../../modules/migrationMethodsHooks'
import { ROUTES, ROUTE_LABELS } from '../../MigrationMethodsRoutes'
import { IS_TAURI } from '../../modules/migrationMethodsTauriConfig'
import { clearDraft } from '../../slices/migrationMethodDraftSlice'
import { resetFeed, resetFilters } from '../../slices/migrationMethodsSlice'
import { clearUser, setAuthLoading } from '../../slices/migrationMethodsUserSlice'
import './MigrationMethodsNavigation.css'

interface NavItem {
  key: 'FEED' | 'ADD' | 'GRID' | 'LOGIN'
  icon: string
  to: string
  active: boolean
  disabled?: boolean
}

export const MigrationMethodsNavigation: FC = () => {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const location = useLocation()
  const isAuthenticated = useAppSelector((state) => state.user.isAuthenticated)
  const authLoading = useAppSelector((state) => state.user.loading)
  const filters = useAppSelector((state) => state.methods.filters)
  const gridPage = useAppSelector((state) => state.methods.grid.page)
  const gridTo = `${ROUTES.GRID}?min_time=${formatTimeParam(filters.minTime)}&max_time=${formatTimeParam(filters.maxTime)}&page=${gridPage}`

  const navigationItems: NavItem[] = [
    {
      key: 'FEED',
      icon: 'bi-play-btn',
      to: ROUTES.FEED,
      active: location.pathname === ROUTES.FEED,
    },
    {
      key: 'ADD',
      icon: 'bi-plus-square',
      to: isAuthenticated ? ROUTES.ADD : ROUTES.LOGIN,
      active: location.pathname === ROUTES.ADD,
      disabled: IS_TAURI,
    },
    {
      key: 'GRID',
      icon: 'bi-grid',
      to: gridTo,
      active: location.pathname === ROUTES.GRID,
    },
  ]

  if (IS_TAURI || !isAuthenticated) {
    navigationItems.push({
      key: 'LOGIN',
      icon: 'bi-box-arrow-in-right',
      to: ROUTES.LOGIN,
      active: location.pathname === ROUTES.LOGIN,
      disabled: IS_TAURI,
    })
  }

  const handleLogout = async () => {
    dispatch(setAuthLoading(true))
    try {
      const token = getAccessToken()
      if (token) {
        await logoutFromMigrationMethods(token)
      }
    } catch {
      // Даже если сервер недоступен, локальное состояние нужно очистить.
    } finally {
      clearSession()
      dispatch(clearUser())
      dispatch(clearDraft())
      dispatch(resetFilters())
      dispatch(resetFeed())
      dispatch(setAuthLoading(false))
      navigate(ROUTES.GRID)
    }
  }

  return (
    <nav className={`bottom-nav ${IS_TAURI ? 'lab5-nav' : ''}`}>
      {navigationItems.map(({ key, icon, to, active, disabled }) => disabled ? (
        <span key={key} className="nav-item disabled" aria-disabled="true">
          <i className={`bi ${icon} nav-icon`} aria-hidden="true"></i>
          <span className="nav-label">{ROUTE_LABELS[key]}</span>
        </span>
      ) : (
        <Link
          key={key}
          to={to}
          className={`nav-item ${active ? 'active' : ''}`}
          aria-current={active ? 'page' : undefined}
        >
          <i className={`bi ${icon} nav-icon`} aria-hidden="true"></i>
          <span className="nav-label">{ROUTE_LABELS[key]}</span>
        </Link>
      ))}

      {!IS_TAURI && isAuthenticated ? (
        <button
          type="button"
          className="nav-item nav-item-button"
          onClick={handleLogout}
          disabled={authLoading}
        >
          <i className="bi bi-box-arrow-right nav-icon" aria-hidden="true"></i>
          <span className="nav-label">Выход</span>
        </button>
      ) : null}
    </nav>
  )
}
