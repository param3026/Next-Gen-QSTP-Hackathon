import { NavLink } from 'react-router-dom'
import { useTheme } from '../../hooks/useTheme'
import { BrandMark } from './BrandMark'
import { GridIcon, BoltIcon, TruckIcon, BarChartIcon, SunIcon, MoonIcon } from '../icons'

const links = [
  { to: '/ops', label: 'Operations', Icon: GridIcon },
  { to: '/disruptions', label: 'Disruptions', Icon: BoltIcon },
  { to: '/fleet', label: 'Fleet', Icon: TruckIcon },
  { to: '/impact', label: 'Impact', Icon: BarChartIcon },
]

export function Sidebar() {
  const { theme, toggleTheme } = useTheme()
  const nextTheme = theme === 'dark' ? 'light' : 'dark'

  return (
    <aside className="app-sidebar">
      <NavLink to="/" title="HISN home" aria-label="HISN home" className="brand-link">
        <BrandMark size={42} />
        <span className="brand-copy">
          <strong>HISN <span lang="ar">حصن</span></strong>
          <small>Food resilience operations</small>
        </span>
      </NavLink>

      <p className="sidebar-section-label">Workspace</p>
      <nav className="sidebar-nav" aria-label="Dashboard">
        {links.map(({ to, label, Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) => `sidebar-link${isActive ? ' is-active' : ''}`}
          >
            <Icon size={18} />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-spacer" />
      <div className="sidebar-footer">
        <button type="button" onClick={toggleTheme} className="sidebar-action" aria-label={`Switch to ${nextTheme} theme`}>
          {theme === 'dark' ? <SunIcon size={17} /> : <MoonIcon size={17} />}
          <span>Use {nextTheme} theme</span>
        </button>
        <NavLink to="/" className="sidebar-action">
          <span aria-hidden="true">←</span>
          <span>Back to website</span>
        </NavLink>
      </div>
    </aside>
  )
}
