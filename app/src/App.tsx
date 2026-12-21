import { useMemo, useState, type FormEvent } from 'react'
import './App.css'

type Task = {
  id: string
  title: string
  completed: boolean
}

type Filter = 'all' | 'open' | 'completed'

const filters: { id: Filter; label: string }[] = [
  { id: 'all', label: 'All tasks' },
  { id: 'open', label: 'To do' },
  { id: 'completed', label: 'Completed' },
]

function App() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [draft, setDraft] = useState('')
  const [filter, setFilter] = useState<Filter>('all')

  const remaining = tasks.filter((task) => !task.completed).length
  const visibleTasks = useMemo(
    () => tasks.filter((task) => {
      if (filter === 'open') return !task.completed
      if (filter === 'completed') return task.completed
      return true
    }),
    [filter, tasks],
  )

  function addTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const title = draft.trim()
    if (!title) return

    setTasks((current) => [
      { id: crypto.randomUUID(), title, completed: false },
      ...current,
    ])
    setDraft('')
  }

  function toggleTask(id: string) {
    setTasks((current) => current.map((task) =>
      task.id === id ? { ...task, completed: !task.completed } : task,
    ))
  }

  function deleteTask(id: string) {
    setTasks((current) => current.filter((task) => task.id !== id))
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#main" aria-label="EasyFlow home">
          <span className="brand-mark" aria-hidden="true"><i /><i /><i /><i /></span>
          <span>easyflow</span>
        </a>
        <span className="build-badge">Development preview</span>
      </header>

      <main className="page-content" id="main">
        <section className="welcome" aria-labelledby="welcome-title">
          <p className="eyebrow">YOUR PERSONAL WORKSPACE</p>
          <h1 id="welcome-title">Make room for what’s next.</h1>
          <p className="welcome-copy">A quieter place to track your day, one task at a time.</p>
        </section>

        <section className="task-panel" aria-labelledby="tasks-heading">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">START SIMPLE</p>
              <h2 id="tasks-heading">Your tasks <span className="task-total">{tasks.length}</span></h2>
            </div>
            <p className="remaining-count" role="status" aria-live="polite">
              {remaining} {remaining === 1 ? 'task' : 'tasks'} to do
            </p>
          </div>

          <form className="task-form" onSubmit={addTask}>
            <label className="visually-hidden" htmlFor="new-task">New task</label>
            <input
              id="new-task"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="What needs doing?"
              autoComplete="off"
            />
            <button type="submit" disabled={!draft.trim()}>
              <span aria-hidden="true">+</span> Add task
            </button>
          </form>

          <div className="filter-tabs" role="group" aria-label="Filter tasks">
            {filters.map((item) => (
              <button
                key={item.id}
                type="button"
                className={filter === item.id ? 'selected' : ''}
                aria-pressed={filter === item.id}
                onClick={() => setFilter(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>

          {visibleTasks.length > 0 ? (
            <ul className="task-list">
              {visibleTasks.map((task) => (
                <li className={`task-row${task.completed ? ' is-complete' : ''}`} key={task.id}>
                  <label className="task-label">
                    <input
                      type="checkbox"
                      checked={task.completed}
                      onChange={() => toggleTask(task.id)}
                      aria-label={`${task.completed ? 'Mark incomplete' : 'Complete'} task: ${task.title}`}
                    />
                    <span className="task-title">{task.title}</span>
                  </label>
                  <button
                    className="delete-task"
                    type="button"
                    aria-label={`Delete task: ${task.title}`}
                    onClick={() => deleteTask(task.id)}
                  >
                    <span aria-hidden="true">×</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <div className="empty-state">
              <span className="empty-mark" aria-hidden="true">✓</span>
              <h3>{filter === 'all' ? 'A clear start' : 'Nothing in this view'}</h3>
              <p>{filter === 'all' ? 'Add one task to get your day moving.' : 'Try another filter or add a task.'}</p>
            </div>
          )}
        </section>

        <p className="data-notice">
          This first development slice keeps tasks in memory only. They will clear when the page reloads; account storage is not connected yet.
        </p>
      </main>

      <footer className="page-footer">
        <span>EasyFlow</span>
        <span>Production app foundation · storage not connected</span>
      </footer>
    </div>
  )
}

export default App
