// Hằng số miền dữ liệu: tên collection, phiên bản schema và cấu hình hệ thống mặc định.

export const SCHEMA_VERSION = 5;

export const CRUD_ENTITIES = Object.freeze([
  'users',
  'lessons',
  'projects',
  'concepts',
  'materials',
  'assignments',
  'submissions',
  'flashcards',
  'quizAttempts',
  'aiSuggestions'
]);

export const COLLECTIONS = Object.freeze([...CRUD_ENTITIES, 'auditLogs']);

export const DEFAULT_SYSTEM_CONFIG = Object.freeze({
  canvasGridSizePx: 20,
  rubricTotalPoints: 100,
  allowGuestGallery: true,
  allowGuestXray: false,
  requireMaterialApproval: true
});

export const ROLE_SET = new Set(['visitor', 'student', 'teacher', 'admin']);

/** Số bản ghi nhật ký tối đa giữ lại trong localStorage. */
export const MAX_AUDIT_ENTRIES = 30;

export const ID_PREFIXES = Object.freeze({
  users: 'usr',
  lessons: 'les',
  projects: 'prj',
  concepts: 'con',
  materials: 'mat',
  assignments: 'asg',
  submissions: 'sub',
  flashcards: 'crd',
  quizAttempts: 'qza',
  aiSuggestions: 'ais'
});
