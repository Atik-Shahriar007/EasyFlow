import { EmptyState } from '../ui/EmptyState'
import type { IconName } from '../ui/Icon'
import { PageHeader } from '../ui/PageHeader'
import styles from './pages.module.css'

interface PhasePlaceholderProps {
  eyebrow: string
  title: string
  description: string
  icon: IconName
  emptyTitle: string
  emptyDescription: string
}

/**
 * Honest Phase 1 page scaffold. Each page is replaced by its working workflow
 * during Phase 2; nothing here pretends to save or process data.
 */
export function PhasePlaceholder({
  eyebrow,
  title,
  description,
  icon,
  emptyTitle,
  emptyDescription,
}: PhasePlaceholderProps) {
  return (
    <>
      <PageHeader eyebrow={eyebrow} title={title} description={description} />
      <section className={styles.panel} aria-label={`${title} content`}>
        <EmptyState icon={icon} title={emptyTitle} description={emptyDescription} />
      </section>
    </>
  )
}
