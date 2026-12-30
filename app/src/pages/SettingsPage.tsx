import { useRef, useState, type ChangeEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { useAuth } from '../auth/auth-context'
import { useData } from '../data/data-context'
import { emptyData } from '../data/localStore'
import { createSnapshot, parseBackup } from '../domain/backup'
import { toLocalISODate } from '../domain/date'
import type { BackupLists } from '../domain/types'
import { SHORTCUTS } from '../features/search/shortcuts'
import { useTheme, type ThemeMode } from '../theme/theme-context'
import { Button } from '../ui/Button'
import { ConfirmDialog } from '../ui/ConfirmDialog'
import { PageHeader } from '../ui/PageHeader'
import { useToast } from '../ui/toast-context'
import styles from './SettingsPage.module.css'

const THEME_OPTIONS: { id: ThemeMode; label: string }[] = [
  { id: 'system', label: 'System' },
  { id: 'light', label: 'Light' },
  { id: 'dark', label: 'Dark' },
]

export function SettingsPage() {
  const data = useData()
  const auth = useAuth()
  const navigate = useNavigate()
  const { notify } = useToast()
  const theme = useTheme()
  const today = toLocalISODate()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [pendingImport, setPendingImport] = useState<BackupLists | null>(null)
  const [confirmingReset, setConfirmingReset] = useState(false)
  const [confirmingDeleteAccount, setConfirmingDeleteAccount] = useState(false)
  const cloud = data.mode === 'cloud'

  function handleExport() {
    const snapshot = createSnapshot(
      {
        tasks: data.tasks,
        notes: data.notes,
        projects: data.projects,
        focusSessions: data.focusSessions,
      },
      new Date().toISOString(),
    )
    const blob = new Blob([JSON.stringify(snapshot, null, 2)], {
      type: 'application/json',
    })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `easyflow-backup-${today}.json`
    document.body.appendChild(link)
    link.click()
    link.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    notify('Backup exported.')
  }

  async function handleImportFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    try {
      const parsed = parseBackup(await file.text())
      setPendingImport(parsed)
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Could not import this backup.', {
        tone: 'error',
      })
    }
  }

  function countLabel(count: number, singular: string, plural: string): string {
    return `${count} ${count === 1 ? singular : plural}`
  }

  const importSummary = pendingImport
    ? `${countLabel(pendingImport.tasks.length, 'task', 'tasks')}, ${countLabel(pendingImport.notes.length, 'note', 'notes')}, ${countLabel(pendingImport.projects.length, 'project', 'projects')}, and ${countLabel(pendingImport.focusSessions.length, 'focus session', 'focus sessions')}`
    : ''

  const replaceScope = cloud ? 'your EasyFlow account' : 'this browser'
  const eraseTitle = cloud ? 'Erase workspace data?' : 'Erase all local data?'
  const eraseDescription = cloud
    ? 'Every task, note, and project in your EasyFlow account will be permanently removed. Data stored locally in this browser is not affected. This cannot be undone.'
    : 'Every task, note, and project stored in this browser will be permanently removed. This cannot be undone.'
  const eraseConfirmLabel = cloud ? 'Erase workspace' : 'Erase everything'

  const storageCopy =
    data.storageStatus === 'ok'
      ? cloud
        ? 'Changes sync to your EasyFlow account and are cached in this browser for offline reading.'
        : 'Changes are saved automatically in this browser on this device. They are not synced to an account yet.'
      : cloud
        ? `EasyFlow could not reach sync${data.storageError ? `: ${data.storageError}` : '.'} Cached data remains visible, and pending changes may not be saved.`
        : `Changes are not being saved${data.storageError ? `: ${data.storageError}` : '.'} Keep this tab open or free up storage space.`

  return (
    <>
      <PageHeader
        eyebrow="Your workspace"
        title="Settings"
        description="Manage your account and workspace data."
      />

      <div className={styles.stack}>
        <section className={styles.section} aria-labelledby="account-heading">
          <h2 id="account-heading" className={styles.sectionTitle}>
            Account
          </h2>
          {auth.status === 'signed-in' ? (
            <>
              <p className={styles.sectionText}>
                Signed in as <strong>{auth.user?.email}</strong>. Your tasks, notes, and
                projects sync to your EasyFlow account and stay cached in this browser for
                offline reading.
              </p>
              <div className={styles.actions}>
                <Button variant="secondary" onClick={() => void auth.signOut()}>
                  Sign out
                </Button>
                <Button variant="danger" onClick={() => setConfirmingDeleteAccount(true)}>
                  Delete account
                </Button>
              </div>
            </>
          ) : (
            <>
              <p className={styles.sectionText}>
                {auth.configured
                  ? "You're using a local workspace stored only in this browser. Sign in to sync tasks, notes, and projects across devices."
                  : "You're using a local workspace stored only in this browser. Cloud sync isn't configured in this build."}
              </p>
              {auth.configured && (
                <div className={styles.actions}>
                  <Button onClick={() => navigate('/sign-in')}>Sign in</Button>
                </div>
              )}
            </>
          )}
        </section>

        <section className={styles.section} aria-labelledby="appearance-heading">
          <h2 id="appearance-heading" className={styles.sectionTitle}>
            Appearance
          </h2>
          <p className={styles.sectionText}>
            Choose how EasyFlow looks. System follows your device setting automatically.
          </p>
          <div className={styles.actions} role="group" aria-label="Theme">
            {THEME_OPTIONS.map((option) => (
              <Button
                key={option.id}
                variant={theme.mode === option.id ? 'primary' : 'secondary'}
                size="sm"
                aria-pressed={theme.mode === option.id}
                onClick={() => theme.setMode(option.id)}
              >
                {option.label}
              </Button>
            ))}
          </div>
        </section>

        <section className={styles.section} aria-labelledby="storage-heading">
          <h2 id="storage-heading" className={styles.sectionTitle}>
            {cloud ? 'Sync and storage' : 'Local storage'}
          </h2>
          <p className={styles.sectionText}>{storageCopy}</p>
        </section>

        <section className={styles.section} aria-labelledby="backup-heading">
          <h2 id="backup-heading" className={styles.sectionTitle}>
            Backup and restore
          </h2>
          <p className={styles.sectionText}>
            Export a versioned JSON backup of your tasks, notes, and projects. Importing
            replaces the data in {replaceScope} after you confirm. Older prototype backups
            are migrated automatically.
          </p>
          <div className={styles.actions}>
            <Button onClick={handleExport}>Export backup</Button>
            <Button variant="secondary" onClick={() => fileInputRef.current?.click()}>
              Import backup
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              className={styles.fileInput}
              aria-label="Import backup file"
              onChange={handleImportFile}
            />
          </div>
        </section>

        <section className={styles.section} aria-labelledby="reset-heading">
          <h2 id="reset-heading" className={styles.sectionTitle}>
            {cloud ? 'Erase workspace data' : 'Erase local data'}
          </h2>
          <p className={styles.sectionText}>
            {cloud
              ? 'Remove every task, note, and project from your EasyFlow account. Export a backup first if you want to keep a copy; local browser data is not changed.'
              : 'Remove every task, note, and project stored in this browser. Export a backup first if you want to keep a copy.'}
          </p>
          <div className={styles.actions}>
            <Button variant="danger" onClick={() => setConfirmingReset(true)}>
              {cloud ? 'Erase workspace data' : 'Erase local workspace'}
            </Button>
          </div>
        </section>

        <section className={styles.section} aria-labelledby="shortcuts-heading">
          <h2 id="shortcuts-heading" className={styles.sectionTitle}>
            Keyboard shortcuts
          </h2>
          <p className={styles.sectionText}>
            Work faster without leaving the keyboard. Shortcuts are ignored while typing in
            a field.
          </p>
          <dl className={styles.shortcuts}>
            {SHORTCUTS.map((shortcut) => (
              <div key={shortcut.id} className={styles.shortcutRow}>
                <dt>
                  {shortcut.keys.map((key) => (
                    <kbd key={key}>{key}</kbd>
                  ))}
                </dt>
                <dd>{shortcut.description}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className={styles.section} aria-labelledby="about-heading">
          <h2 id="about-heading" className={styles.sectionTitle}>
            About EasyFlow
          </h2>
          <p className={styles.sectionText}>
            EasyFlow works locally without an account, and can sync through an EasyFlow
            account when cloud sync is configured. Data is private by default and protected
            per user. The prototype in <code>prototype/</code> is kept frozen as a
            reference.
          </p>
          <div className={styles.actions}>
            <Link to="/privacy" className={styles.textLink}>
              Privacy &amp; support
            </Link>
            <a
              href="https://github.com/Atik-Shahriar007/EasyFlow/issues"
              target="_blank"
              rel="noopener noreferrer"
              className={styles.textLink}
            >
              Report an issue
            </a>
          </div>
        </section>
      </div>

      <ConfirmDialog
        open={pendingImport !== null}
        title="Replace workspace with backup?"
        description={`This replaces everything currently in ${replaceScope} with ${importSummary} from the backup.`}
        confirmLabel="Replace workspace"
        tone="danger"
        onCancel={() => setPendingImport(null)}
        onConfirm={() => {
          if (pendingImport) {
            data.replaceAll(pendingImport)
            notify('Backup imported.')
          }
          setPendingImport(null)
        }}
      />
      <ConfirmDialog
        open={confirmingReset}
        title={eraseTitle}
        description={eraseDescription}
        confirmLabel={eraseConfirmLabel}
        onCancel={() => setConfirmingReset(false)}
        onConfirm={() => {
          setConfirmingReset(false)
          data.replaceAll(emptyData())
          notify('Workspace cleared.')
        }}
      />
      <ConfirmDialog
        open={confirmingDeleteAccount}
        title="Delete your EasyFlow account?"
        description="This permanently deletes your account and every synced task, note, and project, and cannot be undone. Any local browser workspace is not affected."
        confirmLabel="Delete account permanently"
        onCancel={() => setConfirmingDeleteAccount(false)}
        onConfirm={() => {
          setConfirmingDeleteAccount(false)
          void (async () => {
            const result = await auth.deleteAccount()
            if (result.error) notify(result.error, { tone: 'error' })
            else notify('Account deleted.')
          })()
        }}
      />
    </>
  )
}
