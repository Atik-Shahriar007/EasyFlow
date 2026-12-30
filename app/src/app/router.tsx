import type { RouteObject } from 'react-router'
import { AppLayout } from './AppLayout'
import {
  FocusPage,
  NotFoundPage,
  NotesPage,
  PriorityPage,
  PrivacyPage,
  ProjectDetailPage,
  ProjectsPage,
  SettingsPage,
  SignInPage,
  TasksPage,
  TodayPage,
} from './lazyPages'
import { RouteError } from './RouteError'

export const routes: RouteObject[] = [
  {
    path: '/sign-in',
    element: <SignInPage />,
    errorElement: <RouteError />,
  },
  {
    path: '/',
    element: <AppLayout />,
    errorElement: <RouteError />,
    children: [
      { index: true, element: <TodayPage /> },
      { path: 'tasks', element: <TasksPage /> },
      { path: 'notes', element: <NotesPage /> },
      { path: 'projects', element: <ProjectsPage /> },
      { path: 'projects/:projectId', element: <ProjectDetailPage /> },
      { path: 'priority', element: <PriorityPage /> },
      { path: 'focus', element: <FocusPage /> },
      { path: 'settings', element: <SettingsPage /> },
      { path: 'privacy', element: <PrivacyPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]
