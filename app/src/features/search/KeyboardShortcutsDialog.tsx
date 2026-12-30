import { Button } from '../../ui/Button'
import { Dialog } from '../../ui/Dialog'
import { SHORTCUTS } from './shortcuts'
import styles from './KeyboardShortcutsDialog.module.css'

export function KeyboardShortcutsDialog({ onClose }: { onClose: () => void }) {
  return (
    <Dialog
      open
      title="Keyboard shortcuts"
      description="Work faster without leaving the keyboard. Shortcuts are ignored while typing in a field."
      onClose={onClose}
      footer={
        <Button variant="secondary" onClick={onClose}>
          Close
        </Button>
      }
    >
      <dl className={styles.list}>
        {SHORTCUTS.map((shortcut) => (
          <div key={shortcut.id} className={styles.row}>
            <dt>
              {shortcut.keys.map((key) => (
                <kbd key={key}>{key}</kbd>
              ))}
            </dt>
            <dd>{shortcut.description}</dd>
          </div>
        ))}
      </dl>
    </Dialog>
  )
}
