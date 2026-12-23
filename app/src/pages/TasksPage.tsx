import { PhasePlaceholder } from './PhasePlaceholder'

export function TasksPage() {
  return (
    <PhasePlaceholder
      eyebrow="Capture and review"
      title="Tasks"
      description="Keep every task with its due date, importance, and project in one calm list."
      icon="tasks"
      emptyTitle="Your task list is empty"
      emptyDescription="Full task workflows with local persistence arrive in the next development phase."
    />
  )
}
