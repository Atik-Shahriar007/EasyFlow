export function toLocalISODate(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function addLocalDays(value, days) {
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  date.setDate(date.getDate() + days);
  return toLocalISODate(date);
}

export function formatDueDate(value, today = toLocalISODate()) {
  if (!value) return 'No date';
  if (value === today) return 'Today';
  if (value === addLocalDays(today, 1)) return 'Tomorrow';
  if (value === addLocalDays(today, -1)) return 'Yesterday';
  return new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' })
    .format(new Date(`${value}T12:00:00`));
}

export function isTaskOverdue(task, today = toLocalISODate()) {
  return Boolean(task.date && task.date < today && !task.done);
}

export function sortTasksByDueDate(tasks, today = toLocalISODate()) {
  return [...tasks].sort((a, b) => {
    if (a.done !== b.done) return Number(a.done) - Number(b.done);
    const aOverdue = isTaskOverdue(a, today);
    const bOverdue = isTaskOverdue(b, today);
    if (aOverdue !== bOverdue) return Number(bOverdue) - Number(aOverdue);
    if (!a.date && b.date) return 1;
    if (a.date && !b.date) return -1;
    return (a.date || '').localeCompare(b.date || '');
  });
}

export function nextRecurringDate(value, repeat) {
  const base = value || toLocalISODate();
  if (repeat === 'Weekly') return addLocalDays(base, 7);
  if (repeat !== 'Monthly') return base;
  const [year, month, day] = base.split('-').map(Number);
  const nextMonth = new Date(year, month, 1);
  const lastDay = new Date(nextMonth.getFullYear(), nextMonth.getMonth() + 1, 0).getDate();
  nextMonth.setDate(Math.min(day, lastDay));
  return toLocalISODate(nextMonth);
}
