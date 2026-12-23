import { PhasePlaceholder } from './PhasePlaceholder'

export function PriorityPage() {
  return (
    <PhasePlaceholder
      eyebrow="Choose what matters"
      title="Priority"
      description="See open tasks by importance and urgency, and adjust each classification when needed."
      icon="priority"
      emptyTitle="No open tasks to classify"
      emptyDescription="The importance and urgency board arrives once tasks are connected in the next development phase."
    />
  )
}
