export const BACKUP_FORMAT = 'easyflow-backup';
export const BACKUP_VERSION = 1;

export function createSnapshot({ tasks, notes, projects }, exportedAt = new Date().toISOString()) {
  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAt, tasks, notes, projects };
}

export function parseSnapshot(input) {
  let value = input;
  if (typeof input === 'string') {
    try { value = JSON.parse(input); }
    catch { throw new Error('The selected file is not a valid EasyFlow backup.'); }
  }
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('The selected file is not a valid EasyFlow backup.');
  }
  if (value.format !== BACKUP_FORMAT || value.version !== BACKUP_VERSION) {
    throw new Error('This file is not a supported EasyFlow backup version.');
  }
  for (const key of ['tasks', 'notes', 'projects']) {
    if (!Array.isArray(value[key])) throw new Error(`The backup is missing a valid ${key} list.`);
  }
  const validTasks = value.tasks.every(item => item && typeof item.id === 'string' && typeof item.title === 'string');
  const validNotes = value.notes.every(item => item && typeof item.id === 'string' && typeof item.title === 'string' && typeof item.body === 'string');
  const validProjects = value.projects.every(item => item && typeof item.name === 'string');
  if (!validTasks || !validNotes || !validProjects) {
    throw new Error('The backup contains an item with missing required fields.');
  }
  return { tasks: value.tasks, notes: value.notes, projects: value.projects };
}
