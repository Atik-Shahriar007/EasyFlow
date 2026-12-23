import { useRef, useState, type ChangeEvent } from 'react'
import { useData } from '../data/data-context'
import { emptyData } from '../data/localStore'
import { createSnapshot, parseBackup } from '../domain/backup'
import { toLocalISODate } from '../domain/date'
import type { BackupLists } from '../domain/types'
import { Button } from '../ui/Button'
import { ConfirmDialog } from '../ui/ConfirmDialog'
import { PageHeader } from '../ui/PageHeader'
import { useToast } from '../ui/toast-context'
import styles from './SettingsPage.module.css'

export function SettingsPage() {
  const data = useData()
  const { notify } = useToast()
  const today = toLocalISODate()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [pendingImport, setPendingImport] = useState<BackupLists | null>(null)
  const [confirmingReset, setConfirmingReset] = useState(false)

  function handleExport() {
    const snapshot = createSnapshot(
      { tasks: data.tasks, notes: data.notes, projects: data.projects },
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
    ? `${countLabel(pendingImport.tasks.length, 'task', 'tasks')}, ${countLabel(pendingImport.notes.length, 'note', 'notes')}, and ${countLabel(pendingImport.projects.length, 'project', 'projects')}`
    : ''

  return (
    <>
      <PageHeader
        eyebrow="Your workspace"
        title="Settings"
        description="Manage the data stored in this browser."
      />

      <div className={styles.stack}>
        <section className={styles.section} aria-labelledby="storage-heading">
          <h2 id="storage-heading" className={styles.sectionTitle}>
            Local storage
          </h2>
          <p className={styles.sectionText}>
            {data.storageStatus === 'ok'
              ? 'Changes are saved automatically in this browser on this device. They are not synced to an account yet.'
              : `Changes are not being saved${data.storageError ? `: ${data.storageError}` : '.'} Keep this tab open or free up storage space.`}
          </p>
        </section>

        <section className={styles.section} aria-labelledby="backup-heading">
          <h2 id="backup-heading" className={styles.sectionTitle}>
            Backup and restore
          </h2>
          <p className={styles.sectionText}>
            Export a versioned JSON backup of your tasks, notes, and projects. Importing
            replaces the data in this browser after you confirm. Older prototype backups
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
            Erase local data
          </h2>
          <p className={styles.sectionText}>
            Remove every task, note, and project stored in this browser. Export a backup
            first if you want to keep a copy.
          </p>
          <div className={styles.actions}>
            <Button variant="danger" onClick={() => setConfirmingReset(true)}>
              Erase local workspace
            </Button>
          </div>
        </section>

        <section className={styles.section} aria-labelledby="about-heading">
          <h2 id="about-heading" className={styles.sectionTitle}>
            About this preview
          </h2>
          <p className={styles.sectionText}>
            EasyFlow&apos;s production app is being built in phases. This build keeps all
            data locally in your browser; accounts, multi-device sync, and reminders arrive
            when the backend is connected. The prototype in <code>prototype/</code> is kept
            frozen as a reference.
          </p>
        </section>
      </div>

      <ConfirmDialog
        open={pendingImport !== null}
        title="Replace workspace with backup?"
        description={`This replaces everything currently in this browser with ${importSummary} from the backup.`}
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
        title="Erase all local data?"
        description="Every task, note, and project stored in this browser will be permanently removed. This cannot be undone."
        confirmLabel="Erase everything"
        onCancel={() => setConfirmingReset(false)}
        onConfirm={() => {
          setConfirmingReset(false)
          data.replaceAll(emptyData())
          notify('Workspace cleared.')
        }}
      />
    </>
  )
}
