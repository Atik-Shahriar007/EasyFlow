import type { IconName } from '../ui/Icon'

export interface NavItem {
  to: string
  label: string
  icon: IconName
  end?: boolean
}

export const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Today', icon: 'today', end: true },
  { to: '/tasks', label: 'Tasks', icon: 'tasks' },
  { to: '/notes', label: 'Notes', icon: 'notes' },
  { to: '/projects', label: 'Projects', icon: 'projects' },
  { to: '/priority', label: 'Priority', icon: 'priority' },
  { to: '/focus', label: 'Focus', icon: 'focus' },
]

export function pageTitle(pathname: string): string {
  const segment = pathname.split('/').filter(Boolean)[0]
  if (!segment) return 'Today'
  if (segment === 'settings') return 'Settings'
  const item = NAV_ITEMS.find((navItem) => navItem.to === `/${segment}`)
  return item?.label ?? 'Page not found'
}
