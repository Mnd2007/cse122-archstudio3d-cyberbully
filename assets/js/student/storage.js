const PROGRESS_KEY = 'archstudio_lesson_progress_v1';
const NOTES_KEY = 'archstudio_project_notes_v1';

function readRecord(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key) || '{}');
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  } catch {
    localStorage.removeItem(key);
    return {};
  }
}

export function getLessonProgress(userId) {
  const progress = readRecord(PROGRESS_KEY)[userId];
  return progress && typeof progress === 'object' && !Array.isArray(progress) ? progress : {};
}

export function setLessonCompleted(userId, lessonId, completed) {
  const database = readRecord(PROGRESS_KEY);
  const progress = database[userId] && typeof database[userId] === 'object' ? database[userId] : {};

  if (completed) {
    progress[lessonId] = true;
  } else {
    delete progress[lessonId];
  }

  database[userId] = progress;
  localStorage.setItem(PROGRESS_KEY, JSON.stringify(database));
  return progress;
}

export function getProjectNote(userId, projectId) {
  const notes = readRecord(NOTES_KEY)[userId];
  return notes && typeof notes === 'object' ? String(notes[projectId] || '') : '';
}

export function saveProjectNote(userId, projectId, note) {
  const database = readRecord(NOTES_KEY);
  const notes = database[userId] && typeof database[userId] === 'object' ? database[userId] : {};
  const normalized = String(note || '').trim();

  if (normalized) {
    notes[projectId] = normalized;
  } else {
    delete notes[projectId];
  }

  database[userId] = notes;
  localStorage.setItem(NOTES_KEY, JSON.stringify(database));
  return normalized;
}
