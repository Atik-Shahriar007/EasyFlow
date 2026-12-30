export interface ShortcutDefinition {
  id: string
  keys: string[]
  description: string
}

export const SHORTCUTS: ShortcutDefinition[] = [
  { id: 'new-task', keys: ['N'], description: 'New task' },
  { id: 'palette', keys: ['/', 'Ctrl', 'K'], description: 'Search tasks, notes, projects, and commands' },
  { id: 'help', keys: ['?'], description: 'Show this keyboard shortcut list' },
  { id: 'navigate', keys: ['↑', '↓'], description: 'Move through search results' },
  { id: 'select', keys: ['Enter'], description: 'Open the selected search result' },
  { id: 'close', keys: ['Esc'], description: 'Close dialogs and search' },
]
