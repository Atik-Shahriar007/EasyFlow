import type { RouteObject } from 'react-router'
import { FocusPage } from '../pages/FocusPage'
import { NotFoundPage } from '../pages/NotFoundPage'
import { NotesPage } from '../pages/NotesPage'
import { PriorityPage } from '../pages/PriorityPage'
import { ProjectsPage } from '../pages/ProjectsPage'
import { TasksPage } from '../pages/TasksPage'
import { TodayPage } from '../pages/TodayPage'
import { AppLayout } from './AppLayout'
import { RouteError } from './RouteError'

export const routes: RouteObject[] = [
  {
    path: '/',
    element: <AppLayout />,
    errorElement: <RouteError />,
    children: [
      { index: true, element: <TodayPage /> },
      { path: 'tasks', element: <TasksPage /> },
      { path: 'notes', element: <NotesPage /> },
      { path: 'projects', element: <ProjectsPage /> },
      { path: 'priority', element: <PriorityPage /> },
      { path: 'focus', element: <FocusPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]
