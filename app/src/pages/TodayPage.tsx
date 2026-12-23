import { PhasePlaceholder } from './PhasePlaceholder'

export function TodayPage() {
  return (
    <PhasePlaceholder
      eyebrow="Your day"
      title="Today"
      description="Plan a short list for today and keep the next step visible."
      icon="today"
      emptyTitle="Nothing planned yet"
      emptyDescription="Daily planning and saved tasks arrive in the next development phase."
    />
  )
}
