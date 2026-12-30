import { useEffect, useRef, useState } from 'react'
import { useData } from '../data/data-context'
import { localDateOfTimestamp, toLocalISODate } from '../domain/date'
import {
  formatDuration,
  getFocusSecondsForTask,
  getFocusSecondsForWeek,
  getTodayFocusSeconds,
} from '../domain/stats'
import { isTaskOpen, sortTasks } from '../domain/tasks'
import { cx } from '../lib/cx'
import { Button } from '../ui/Button'
import { PageHeader } from '../ui/PageHeader'
import { useToast } from '../ui/toast-context'
import styles from './FocusPage.module.css'

const PRESETS = [
  { seconds: 1500, minutes: 25, label: 'Focus' },
  { seconds: 300, minutes: 5, label: 'Short break' },
  { seconds: 900, minutes: 15, label: 'Long break' },
]

const RING_RADIUS = 96
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS

export function FocusPage() {
  const data = useData()
  const { notify } = useToast()
  const today = toLocalISODate()

  const [presetSeconds, setPresetSeconds] = useState(1500)
  const [remaining, setRemaining] = useState(1500)
  const [running, setRunning] = useState(false)
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null)

  const segmentStartRef = useRef<number | null>(null)
  const segmentRemainingRef = useRef(1500)
  const sessionStartedAtRef = useRef<string | null>(null)

  const elapsed = Math.max(0, presetSeconds - remaining)
  const idle = !running && elapsed <= 0
  const displayTotal = Math.max(0, Math.ceil(remaining - 1e-6))
  const displayMinutes = Math.floor(displayTotal / 60)
  const displaySeconds = displayTotal % 60
  const progress = Math.min(1, Math.max(0, elapsed / presetSeconds))

  const openTasks = sortTasks(
    data.tasks.filter((task) => isTaskOpen(task)),
    today,
  )
  const selectedTask = openTasks.find((task) => task.id === selectedTaskId) ?? null

  const todayFocusSeconds = getTodayFocusSeconds(data.focusSessions, today)
  const weekFocusSeconds = getFocusSecondsForWeek(data.focusSessions, today)
  const todaySessions = data.focusSessions
    .filter((session) => localDateOfTimestamp(session.endedAt) === today)
    .sort((a, b) => b.endedAt.localeCompare(a.endedAt))

  function resetTimerState(): void {
    segmentStartRef.current = null
    segmentRemainingRef.current = presetSeconds
    sessionStartedAtRef.current = null
    setRunning(false)
    setRemaining(presetSeconds)
  }

  function logSession(durationSeconds: number, message: string): void {
    const startedAt = sessionStartedAtRef.current
    if (startedAt && durationSeconds >= 1) {
      data.addFocusSession({
        taskId: selectedTask?.id ?? null,
        startedAt,
        endedAt: new Date().toISOString(),
        durationSeconds,
      })
      notify(message)
    } else {
      notify('Focus session discarded — it was too short to log.')
    }
    resetTimerState()
  }

  useEffect(() => {
    if (!running) return
    const timer = window.setInterval(() => {
      const segmentStart = segmentStartRef.current
      if (segmentStart === null) return
      const elapsedSince = (Date.now() - segmentStart) / 1000
      const next = Math.max(0, segmentRemainingRef.current - elapsedSince)
      if (next <= 0) {
        if (sessionStartedAtRef.current) {
          data.addFocusSession({
            taskId: selectedTaskId,
            startedAt: sessionStartedAtRef.current,
            endedAt: new Date().toISOString(),
            durationSeconds: presetSeconds,
          })
        }
        notify('Focus session complete. Take a short break.')
        segmentStartRef.current = null
        segmentRemainingRef.current = presetSeconds
        sessionStartedAtRef.current = null
        setRunning(false)
        setRemaining(presetSeconds)
      } else {
        setRemaining(next)
      }
    }, 250)
    return () => window.clearInterval(timer)
  }, [running, presetSeconds, selectedTaskId, data, notify])

  function startOrResume(): void {
    if (running) return
    segmentStartRef.current = Date.now()
    segmentRemainingRef.current = remaining
    if (sessionStartedAtRef.current === null) {
      sessionStartedAtRef.current = new Date().toISOString()
    }
    setRunning(true)
  }

  function pause(): void {
    if (!running) return
    const segmentStart = segmentStartRef.current
    if (segmentStart !== null) {
      const elapsedSince = (Date.now() - segmentStart) / 1000
      const next = Math.max(0, segmentRemainingRef.current - elapsedSince)
      segmentStartRef.current = null
      setRemaining(next)
    }
    setRunning(false)
  }

  function saveAndEnd(): void {
    let currentRemaining = remaining
    if (running && segmentStartRef.current !== null) {
      const elapsedSince = (Date.now() - segmentStartRef.current) / 1000
      currentRemaining = Math.max(0, segmentRemainingRef.current - elapsedSince)
    }
    const durationSeconds = Math.round(Math.max(0, presetSeconds - currentRemaining))
    logSession(durationSeconds, 'Focus session saved.')
  }

  function selectPreset(seconds: number): void {
    if (!idle) return
    setPresetSeconds(seconds)
    setRemaining(seconds)
    segmentRemainingRef.current = seconds
  }

  const stateLabel = running
    ? 'Session in progress'
    : idle
      ? 'Ready when you are'
      : 'Session paused'

  return (
    <>
      <PageHeader
        eyebrow="One thing at a time"
        title="Focus"
        description="Choose a task, pick a session length, and give one thing your full attention."
      />

      <div className={styles.stats} aria-label="Focus summary">
        <div className={styles.stat}>
          <span className={styles.statLabel}>Focus today</span>
          <strong className={styles.statValue}>{formatDuration(todayFocusSeconds)}</strong>
        </div>
        <div className={styles.stat}>
          <span className={styles.statLabel}>Focus this week</span>
          <strong className={styles.statValue}>{formatDuration(weekFocusSeconds)}</strong>
        </div>
        <div className={styles.stat}>
          <span className={styles.statLabel}>Sessions today</span>
          <strong className={styles.statValue}>{todaySessions.length}</strong>
        </div>
      </div>

      <div className={styles.layout}>
        <section className={styles.timerCard} aria-labelledby="focus-timer-heading">
          <h2 id="focus-timer-heading" className="visually-hidden">
            Focus timer
          </h2>
          <div className={styles.stateLabel}>
            <span
              className={cx(styles.stateDot, running && styles.liveDot)}
              aria-hidden="true"
            />
            {stateLabel}
          </div>

          <div className={styles.ringWrap}>
            <svg viewBox="0 0 240 240" className={styles.ring} aria-hidden="true">
              <circle cx="120" cy="120" r={RING_RADIUS} className={styles.ringBg} />
              <circle
                cx="120"
                cy="120"
                r={RING_RADIUS}
                className={styles.ringProgress}
                style={{
                  strokeDasharray: RING_CIRCUMFERENCE,
                  strokeDashoffset: RING_CIRCUMFERENCE * (1 - progress),
                }}
              />
            </svg>
            <div className={styles.timerText} role="timer" aria-label="Focus timer">
              <b>
                {String(displayMinutes).padStart(2, '0')}:
                {String(displaySeconds).padStart(2, '0')}
              </b>
              <span>{running ? 'Stay with it.' : idle ? 'A moment to focus.' : 'Paused'}</span>
            </div>
          </div>

          <p className={styles.focusTarget}>
            {selectedTask ? (
              <>
                Focusing on <strong>{selectedTask.title}</strong>
              </>
            ) : (
              'General focus — no task attached'
            )}
          </p>

          <div className={styles.actions}>
            <Button onClick={running ? pause : startOrResume}>
              {running ? 'Pause session' : idle ? 'Start focus' : 'Resume focus'}
            </Button>
            {!idle && (
              <Button variant="secondary" onClick={saveAndEnd}>
                Save &amp; end
              </Button>
            )}
          </div>

          <div className={styles.presets} role="group" aria-label="Timer presets">
            {PRESETS.map((preset) => (
              <button
                key={preset.seconds}
                type="button"
                className={cx(
                  styles.preset,
                  presetSeconds === preset.seconds && styles.presetActive,
                )}
                aria-pressed={presetSeconds === preset.seconds}
                disabled={!idle}
                onClick={() => selectPreset(preset.seconds)}
              >
                {preset.minutes} min <span>{preset.label}</span>
              </button>
            ))}
          </div>

          <p className={styles.timerNote}>
            The timer runs while this page stays open. Navigating away discards an
            unfinished session; completed or saved sessions are logged automatically.
          </p>
        </section>

        <div className={styles.side}>
          <section className={styles.card} aria-labelledby="focus-task-heading">
            <h2 id="focus-task-heading" className={styles.cardHeading}>
              What are you focusing on?
            </h2>
            <p className={styles.cardCopy}>
              Pick an open task to attach this session to, or focus without one. Task
              selection is locked while a session is active.
            </p>
            <ul className={styles.taskList}>
              <li>
                <button
                  type="button"
                  className={cx(styles.taskOption, selectedTaskId === null && styles.taskOptionActive)}
                  aria-pressed={selectedTaskId === null}
                  disabled={!idle}
                  onClick={() => setSelectedTaskId(null)}
                >
                  <span className={styles.radio} aria-hidden="true">
                    {selectedTaskId === null && <span className={styles.radioDot} />}
                  </span>
                  <span className={styles.taskOptionCopy}>
                    <b>General focus</b>
                    <small>No task attached</small>
                  </span>
                </button>
              </li>
              {openTasks.map((task) => {
                const focusedSeconds = getFocusSecondsForTask(data.focusSessions, task.id)
                const selected = selectedTaskId === task.id
                const metaParts: string[] = []
                if (task.estimateMinutes != null) metaParts.push(`${task.estimateMinutes} min estimate`)
                if (focusedSeconds > 0) metaParts.push(`${formatDuration(focusedSeconds)} focused`)
                return (
                  <li key={task.id}>
                    <button
                      type="button"
                      className={cx(styles.taskOption, selected && styles.taskOptionActive)}
                      aria-pressed={selected}
                      disabled={!idle}
                      onClick={() => setSelectedTaskId(task.id)}
                    >
                      <span className={styles.radio} aria-hidden="true">
                        {selected && <span className={styles.radioDot} />}
                      </span>
                      <span className={styles.taskOptionCopy}>
                        <b>{task.title}</b>
                        {metaParts.length > 0 && <small>{metaParts.join(' · ')}</small>}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
            {openTasks.length === 0 && (
              <p className={styles.cardCopy} style={{ marginTop: 'var(--space-3)', marginBottom: 0 }}>
                Open tasks will appear here when you add them.
              </p>
            )}
          </section>

          <section className={styles.card} aria-labelledby="today-sessions-heading">
            <h2 id="today-sessions-heading" className={styles.cardHeading}>
              Today&apos;s sessions
            </h2>
            {todaySessions.length > 0 ? (
              <ul className={styles.sessions}>
                {todaySessions.map((session) => {
                  const task = session.taskId
                    ? data.tasks.find((candidate) => candidate.id === session.taskId)
                    : undefined
                  return (
                    <li key={session.id} className={styles.session}>
                      <span className={styles.sessionTitle}>
                        {task ? task.title : 'General focus'}
                      </span>
                      <span className={styles.sessionDuration}>
                        {formatDuration(session.durationSeconds)}
                      </span>
                    </li>
                  )
                })}
              </ul>
            ) : (
              <p className={styles.quiet}>
                No focus sessions logged today yet. Finish a session and it will appear
                here.
              </p>
            )}
          </section>
        </div>
      </div>
    </>
  )
}
