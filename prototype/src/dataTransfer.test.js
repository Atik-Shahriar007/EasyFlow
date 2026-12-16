import test from 'node:test';
import assert from 'node:assert/strict';
import { createSnapshot, parseSnapshot } from './dataTransfer.js';

const sample = {
  tasks: [{ id: 't1', title: 'Review notes' }],
  notes: [{ id: 'n1', title: 'Idea', body: 'A thought' }],
  projects: [{ name: 'Semester plan' }],
};

test('backup snapshots include a format version and preserve all local lists', () => {
  const snapshot = createSnapshot(sample, '2026-12-16T03:00:00.000Z');
  assert.equal(snapshot.format, 'easyflow-backup');
  assert.equal(snapshot.version, 1);
  assert.equal(snapshot.exportedAt, '2026-12-16T03:00:00.000Z');
  assert.deepEqual(parseSnapshot(JSON.stringify(snapshot)), sample);
});

test('backup import rejects invalid JSON and unsupported versions', () => {
  assert.throws(() => parseSnapshot('{'), /valid EasyFlow backup/);
  assert.throws(() => parseSnapshot({ format: 'easyflow-backup', version: 9, tasks: [], notes: [], projects: [] }), /supported/);
});

test('backup import rejects missing collections and malformed records', () => {
  assert.throws(() => parseSnapshot({ format: 'easyflow-backup', version: 1, tasks: [], notes: [] }), /projects list/);
  assert.throws(() => parseSnapshot({ format: 'easyflow-backup', version: 1, tasks: [{ title: 'Missing ID' }], notes: [], projects: [] }), /required fields/);
});
