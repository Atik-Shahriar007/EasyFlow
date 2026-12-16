import test from 'node:test';
import assert from 'node:assert/strict';
import { addLocalDays, formatDueDate, isTaskOverdue, sortTasksByDueDate, toLocalISODate } from './dateUtils.js';

test('local date helpers format calendar dates without converting to UTC', () => {
  const date = new Date(2026, 11, 16, 23, 30);
  assert.equal(toLocalISODate(date), '2026-12-16');
  assert.equal(addLocalDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addLocalDays('2027-01-01', -1), '2026-12-31');
});

test('relative due labels handle yesterday, today, and tomorrow', () => {
  assert.equal(formatDueDate('2026-12-15', '2026-12-16'), 'Yesterday');
  assert.equal(formatDueDate('2026-12-16', '2026-12-16'), 'Today');
  assert.equal(formatDueDate('2026-12-17', '2026-12-16'), 'Tomorrow');
  assert.equal(formatDueDate('', '2026-12-16'), 'No date');
});

test('only open tasks with an earlier due date are overdue', () => {
  assert.equal(isTaskOverdue({ date: '2026-12-15', done: false }, '2026-12-16'), true);
  assert.equal(isTaskOverdue({ date: '2026-12-15', done: true }, '2026-12-16'), false);
  assert.equal(isTaskOverdue({ date: '2026-12-16', done: false }, '2026-12-16'), false);
});

test('due date sorting puts overdue and dated open tasks first, completed last', () => {
  const tasks = [
    { id: 'none', date: '', done: false },
    { id: 'tomorrow', date: '2026-12-17', done: false },
    { id: 'overdue', date: '2026-12-15', done: false },
    { id: 'done', date: '2026-12-15', done: true },
  ];
  assert.deepEqual(sortTasksByDueDate(tasks, '2026-12-16').map(task => task.id), ['overdue', 'tomorrow', 'none', 'done']);
});

test('recurrence advances weekly and clamps monthly dates safely', async () => {
  const { nextRecurringDate } = await import('./dateUtils.js');
  assert.equal(nextRecurringDate('2026-12-16', 'Weekly'), '2026-12-23');
  assert.equal(nextRecurringDate('2026-01-31', 'Monthly'), '2026-02-28');
  assert.equal(nextRecurringDate('2026-02-28', 'Monthly'), '2026-03-28');
  assert.equal(nextRecurringDate('2026-12-16', 'None'), '2026-12-16');
});
