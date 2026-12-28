// Tầng truy vấn dùng chung cho Trung tâm tri thức & AI: tìm kiếm, lọc, sắp xếp, phân trang
// và nạp dữ liệu từ data/db.json thông qua facade api.js cho cả bốn vai trò.

import { getAll } from '../api.js';

export const SEARCH_FIELDS = Object.freeze({
  flashcards: ['front', 'back', 'hint', 'category', 'lessonId'],
  quizAttempts: ['id', 'userId', 'lessonId', 'type', 'status'],
  aiSuggestions: ['input', 'explanation', 'decision', 'conceptId', 'userId'],
  lessons: ['title', 'category', 'summary', 'content'],
  projects: ['name', 'style', 'location', 'note'],
  materials: ['name', 'type', 'use', 'note']
});

const normalize = (value) => String(value ?? '')
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLowerCase()
  .trim();

export function matchesQuery(record, query, fields = []) {
  const needle = normalize(query);
  if (!needle) return true;
  return fields.some((field) => normalize(record?.[field]).includes(needle));
}

/** Lọc theo nhiều trường: giá trị mảng => khớp một trong các phần tử. */
export function applyFilters(records, filters = {}) {
  return records.filter((record) => Object.entries(filters).every(([key, expected]) => {
    if (expected === undefined || expected === null || expected === '' || expected === 'all') return true;
    const actual = record?.[key];
    return Array.isArray(expected)
      ? expected.includes(actual)
      : String(actual ?? '') === String(expected);
  }));
}

export function queryRecords(records, options = {}) {
  const {
    q = '',
    filters = {},
    entity = '',
    sortBy = '',
    direction = 'asc',
    page = 1,
    pageSize = 12
  } = options;

  const fields = SEARCH_FIELDS[entity] || Object.keys(records[0] || {});
  let items = applyFilters(Array.isArray(records) ? records : [], filters)
    .filter((record) => matchesQuery(record, q, fields));

  if (sortBy) {
    const sign = direction === 'desc' ? -1 : 1;
    items = [...items].sort((a, b) => {
      const left = a?.[sortBy];
      const right = b?.[sortBy];
      if (typeof left === 'number' && typeof right === 'number') return (left - right) * sign;
      return normalize(left).localeCompare(normalize(right), 'vi') * sign;
    });
  }

  const total = items.length;
  const size = Math.max(1, Number(pageSize) || 12);
  const pageCount = Math.max(1, Math.ceil(total / size));
  const currentPage = Math.min(Math.max(1, Number(page) || 1), pageCount);

  return {
    items: items.slice((currentPage - 1) * size, currentPage * size),
    total,
    page: currentPage,
    pageCount
  };
}

export function canManageContent(user) {
  return ['student', 'teacher', 'admin'].includes(user?.role);
}

export function scopeAttempts(attempts, user) {
  if (['teacher', 'admin'].includes(user?.role)) return attempts;
  const key = user?.id || 'guest';
  return attempts.filter((attempt) => attempt.userId === key);
}

export function scopeSuggestions(suggestions, user) {
  if (['teacher', 'admin'].includes(user?.role)) return suggestions;
  const key = user?.id || 'guest';
  return suggestions.filter((item) => item.userId === key);
}

/** Nạp đồng thời các collection cần thiết; mọi quyền đều thấy được nội dung công khai. */
export async function loadLearningData() {
  const [lessons, projects, materials, concepts, flashcards, quizAttempts, aiSuggestions] = await Promise.all([
    getAll('lessons'),
    getAll('projects'),
    getAll('materials'),
    getAll('concepts'),
    getAll('flashcards'),
    getAll('quizAttempts'),
    getAll('aiSuggestions')
  ]);

  return {
    lessons,
    projects,
    materials,
    concepts,
    flashcards,
    quizAttempts,
    aiSuggestions,
    lessonMap: new Map(lessons.map((item) => [item.id, item])),
    projectMap: new Map(projects.map((item) => [item.id, item])),
    materialMap: new Map(materials.map((item) => [item.id, item])),
    conceptMap: new Map(concepts.map((item) => [item.id, item]))
  };
}
