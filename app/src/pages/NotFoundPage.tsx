import { useNavigate } from 'react-router'
import { Button } from '../ui/Button'
import { PageHeader } from '../ui/PageHeader'

export function NotFoundPage() {
  const navigate = useNavigate()
  return (
    <>
      <PageHeader
        eyebrow="Lost in the flow"
        title="Page not found"
        description="That address does not match a page in EasyFlow."
      />
      <Button onClick={() => navigate('/')}>Back to Today</Button>
    </>
  )
}
