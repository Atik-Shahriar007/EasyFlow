import test from 'node:test';
import assert from 'node:assert/strict';
import { filterNotes, upsertNote } from './noteUtils.js';

const notes = [
  { id: '2', title: 'Zebra plan', body: 'Study for exams', tag: 'Study note' },
  { id: '1', title: 'Alpha idea', body: 'Campus routes', tag: 'Project idea' },
  { id: '3', title: 'Daily thought', body: 'Study break', tag: 'Personal' },
];

test('note filters combine category and case-insensitive content search', () => {
  assert.deepEqual(filterNotes(notes, { category: 'Project idea' }).map(note => note.id), ['1']);
  assert.deepEqual(filterNotes(notes, { query: 'STUDY' }).map(note => note.id), ['2', '3']);
  assert.deepEqual(filterNotes(notes, { query: 'campus', category: 'Project idea' }).map(note => note.id), ['1']);
});

test('note title sorting is alphabetical in either direction', () => {
  assert.deepEqual(filterNotes(notes, { sort: 'Title A–Z' }).map(note => note.title), ['Alpha idea', 'Daily thought', 'Zebra plan']);
  assert.deepEqual(filterNotes(notes, { sort: 'Title Z–A' }).map(note => note.title), ['Zebra plan', 'Daily thought', 'Alpha idea']);
});

test('saving a note moves it to the top without duplicating its ID', () => {
  const updated = upsertNote(notes, { ...notes[1], title: 'Updated title' });
  assert.equal(updated.length, notes.length);
  assert.equal(updated[0].title, 'Updated title');
  assert.deepEqual(updated.map(note => note.id), ['1', '2', '3']);
});
