import { Link, NavLink, Outlet, useLocation } from 'react-router'
import { Badge } from '../ui/Badge'
import { Icon } from '../ui/Icon'
import { NAV_ITEMS, pageTitle } from './navigation'
import styles from './AppLayout.module.css'

export function AppLayout() {
  const location = useLocation()

  return (
    <div className={styles.app}>
      <a href="#main-content" className={styles.skipLink}>
        Skip to main content
      </a>

      <header className={styles.topbar}>
        <Link to="/" className={styles.brand} aria-label="EasyFlow home">
          <span className={styles.brandMark} aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
          </span>
          <span className={styles.brandName}>easyflow</span>
        </Link>
        <div className={styles.topbarRight}>
          <span className={styles.pageContext}>{pageTitle(location.pathname)}</span>
          <Badge tone="neutral">Preview</Badge>
        </div>
      </header>

      <nav className={styles.nav} aria-label="Main navigation">
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            aria-label={item.label}
            className={({ isActive }) =>
              isActive ? `${styles.navItem} ${styles.navItemActive}` : styles.navItem
            }
          >
            <Icon name={item.icon} size={20} />
            <span className={styles.navLabel}>{item.label}</span>
          </NavLink>
        ))}
      </nav>

      <main id="main-content" className={styles.main} tabIndex={-1}>
        <div className={styles.page}>
          <Outlet />
        </div>
      </main>
    </div>
  )
}
