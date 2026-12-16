export const NOTE_CATEGORIES = ['All notes', 'Quick note', 'Project idea', 'Personal', 'Study note'];

export function filterNotes(notes, { query = '', category = 'All notes', sort = 'Recent' } = {}) {
  const normalizedQuery = query.trim().toLowerCase();
  const result = notes.filter(note => {
    const matchesCategory = category === 'All notes' || note.tag === category;
    const matchesQuery = !normalizedQuery || `${note.title} ${note.body} ${note.tag}`.toLowerCase().includes(normalizedQuery);
    return matchesCategory && matchesQuery;
  });
  if (sort === 'Title A–Z') return result.sort((a, b) => a.title.localeCompare(b.title));
  if (sort === 'Title Z–A') return result.sort((a, b) => b.title.localeCompare(a.title));
  return result;
}

export function upsertNote(notes, note) {
  return [note, ...notes.filter(existing => existing.id !== note.id)];
}
