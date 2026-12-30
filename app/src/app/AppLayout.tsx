import { Suspense, useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import { useAuth } from '../auth/auth-context'
import { useData } from '../data/data-context'
import { CommandPalette } from '../features/search/CommandPalette'
import { KeyboardShortcutsDialog } from '../features/search/KeyboardShortcutsDialog'
import { cx } from '../lib/cx'
import { Icon } from '../ui/Icon'
import { NAV_ITEMS, pageTitle } from './navigation'
import styles from './AppLayout.module.css'

export function AppLayout() {
  const location = useLocation()
  const navigate = useNavigate()
  const data = useData()
  const auth = useAuth()
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [shortcutsOpen, setShortcutsOpen] = useState(false)

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setPaletteOpen(true)
        return
      }
      const target = event.target
      const typing =
        target instanceof HTMLElement &&
        (target.isContentEditable ||
          ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))
      if (typing || event.altKey || event.ctrlKey || event.metaKey) return
      if (document.querySelector('[aria-modal="true"]')) return

      if (event.key === '/') {
        event.preventDefault()
        setPaletteOpen(true)
      } else if (event.key === '?') {
        event.preventDefault()
        setShortcutsOpen(true)
      } else if (event.key.toLowerCase() === 'n') {
        event.preventDefault()
        navigate('/tasks?new=1')
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [navigate])

  const cloud = data.mode === 'cloud'
  const pending = cloud && data.syncPending
  const statusError = data.storageStatus === 'error'
  const saveLabel = cloud
    ? pending
      ? 'Syncing…'
      : statusError
        ? 'Sync issue'
        : 'Synced'
    : statusError
      ? 'Not saving'
      : 'Saved locally'

  const banner =
    data.warning ??
    (cloud && statusError
      ? data.storageError ?? 'Could not reach EasyFlow sync. Changes may not be saved.'
      : null)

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
          <button
            type="button"
            className={styles.iconLink}
            aria-label="Search and commands"
            title="Search and commands (Ctrl+K or /)"
            onClick={() => setPaletteOpen(true)}
          >
            <Icon name="search" size={18} />
          </button>
          <span
            className={cx(styles.saveStatus, statusError && styles.saveError)}
            role="status"
            aria-live="polite"
            aria-label={saveLabel}
            title={data.storageError ?? undefined}
          >
            <span
              className={cx(
                styles.statusDot,
                statusError && styles.statusDotError,
                pending && !statusError && styles.statusDotPending,
              )}
              aria-hidden="true"
            />
            <span className={styles.saveStatusText} aria-hidden="true">
              {saveLabel}
            </span>
          </span>
          {auth.status === 'signed-in' ? (
            <Link
              to="/settings"
              className={styles.accountLink}
              aria-label={`Account: ${auth.user?.email ?? 'signed in'}`}
            >
              <span className={styles.accountAvatar} aria-hidden="true">
                {(auth.user?.email ?? '?').slice(0, 1).toUpperCase()}
              </span>
              <span className={styles.accountEmail}>{auth.user?.email}</span>
            </Link>
          ) : (
            <Link to="/sign-in" className={styles.signInLink}>
              Sign in
            </Link>
          )}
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
          {banner && (
            <div className={styles.warningBanner} role="status">
              <Icon name="alert" size={18} />
              <p className={styles.warningText}>{banner}</p>
              {data.warning && (
                <button
                  type="button"
                  className={styles.dismissButton}
                  aria-label="Dismiss warning"
                  onClick={data.dismissWarning}
                >
                  <Icon name="close" size={16} />
                </button>
              )}
            </div>
          )}
          <Suspense
            fallback={
              <p className={styles.pageLoading} role="status">
                Loading page...
              </p>
            }
          >
            <Outlet />
          </Suspense>
        </div>
      </main>

      {paletteOpen && (
        <CommandPalette
          onClose={() => setPaletteOpen(false)}
          onShowShortcuts={() => {
            setPaletteOpen(false)
            setShortcutsOpen(true)
          }}
        />
      )}
      {shortcutsOpen && (
        <KeyboardShortcutsDialog onClose={() => setShortcutsOpen(false)} />
      )}
    </div>
  )
}
