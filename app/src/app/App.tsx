import { createBrowserRouter, RouterProvider } from 'react-router'
import { ErrorBoundary } from '../ui/ErrorBoundary'
import { AppProviders } from './AppProviders'
import { routes } from './router'

const router = createBrowserRouter(routes)

export default function App() {
  return (
    <ErrorBoundary>
      <AppProviders>
        <RouterProvider router={router} />
      </AppProviders>
    </ErrorBoundary>
  )
}
