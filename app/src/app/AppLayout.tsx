import { Link, NavLink, Outlet, useLocation } from 'react-router'
import { cx } from '../lib/cx'
import { useData } from '../data/data-context'
import { Icon } from '../ui/Icon'
import { NAV_ITEMS, pageTitle } from './navigation'
import styles from './AppLayout.module.css'

export function AppLayout() {
  const location = useLocation()
  const data = useData()
  const saveOk = data.storageStatus === 'ok'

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
          <span
            className={cx(styles.saveStatus, !saveOk && styles.saveError)}
            role="status"
            aria-live="polite"
            title={data.storageError ?? undefined}
          >
            <span
              className={cx(styles.statusDot, !saveOk && styles.statusDotError)}
              aria-hidden="true"
            />
            {saveOk ? 'Saved locally' : 'Not saving'}
          </span>
          <NavLink
            to="/settings"
            aria-label="Data and settings"
            className={({ isActive }) =>
              cx(styles.iconLink, isActive && styles.iconLinkActive)
            }
          >
            <Icon name="settings" size={18} />
          </NavLink>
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
          {data.warning && (
            <div className={styles.warningBanner} role="status">
              <Icon name="alert" size={18} />
              <p className={styles.warningText}>{data.warning}</p>
              <button
                type="button"
                className={styles.dismissButton}
                aria-label="Dismiss warning"
                onClick={data.dismissWarning}
              >
                <Icon name="close" size={16} />
              </button>
            </div>
          )}
          <Outlet />
        </div>
      </main>
    </div>
  )
}
