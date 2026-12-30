import { lazy } from 'react'

export const TodayPage = lazy(() =>
  import('../pages/TodayPage').then((module) => ({ default: module.TodayPage })),
)
export const TasksPage = lazy(() =>
  import('../pages/TasksPage').then((module) => ({ default: module.TasksPage })),
)
export const NotesPage = lazy(() =>
  import('../pages/NotesPage').then((module) => ({ default: module.NotesPage })),
)
export const ProjectsPage = lazy(() =>
  import('../pages/ProjectsPage').then((module) => ({ default: module.ProjectsPage })),
)
export const ProjectDetailPage = lazy(() =>
  import('../pages/ProjectDetailPage').then((module) => ({
    default: module.ProjectDetailPage,
  })),
)
export const PriorityPage = lazy(() =>
  import('../pages/PriorityPage').then((module) => ({ default: module.PriorityPage })),
)
export const FocusPage = lazy(() =>
  import('../pages/FocusPage').then((module) => ({ default: module.FocusPage })),
)
export const SettingsPage = lazy(() =>
  import('../pages/SettingsPage').then((module) => ({ default: module.SettingsPage })),
)
export const PrivacyPage = lazy(() =>
  import('../pages/PrivacyPage').then((module) => ({ default: module.PrivacyPage })),
)
export const SignInPage = lazy(() =>
  import('../pages/SignInPage').then((module) => ({ default: module.SignInPage })),
)
export const NotFoundPage = lazy(() =>
  import('../pages/NotFoundPage').then((module) => ({ default: module.NotFoundPage })),
)
