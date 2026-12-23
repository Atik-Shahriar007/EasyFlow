import { createBrowserRouter, RouterProvider } from 'react-router'
import { ErrorBoundary } from '../ui/ErrorBoundary'
import { ToastProvider } from '../ui/Toast'
import { routes } from './router'

const router = createBrowserRouter(routes)

export default function App() {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <RouterProvider router={router} />
      </ToastProvider>
    </ErrorBoundary>
  )
}
