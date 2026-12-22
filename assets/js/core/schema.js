// Tầng kiểm tra dữ liệu cấp database: coerce mềm cho seed/localStorage,
// validate chặt cho luồng import db.json, validate ghi cho create/update.

import { COLLECTIONS, CRUD_ENTITIES, DEFAULT_SYSTEM_CONFIG, MAX_AUDIT_ENTRIES, ROLE_SET } from './constants.js';
import { clampNumber, isPlainObject, sanitizeAssetPath, sanitizeStringList, sanitizeText } from './sanitize.js';
import {
  validateAuditEntry,
  validateBlocks,
  validateMeta,
  validatePins,
  validateProjectGeometry,
  validateRubric,
  validateSystemConfig
} from './validators.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Chặn ghi giá trị toạ độ/kích thước ngoài phạm vi vẽ (x/y trong [0,100], w/h trong [5,100]).
 * Chỉ soi giá trị gốc trước khi clamp để clamp không che mất dữ liệu sai.
 */
function outOfRangeErrors(items, noun) {
  if (!Array.isArray(items)) return [];
  const errors = [];
  items.forEach((item, index) => {
    const check = (key, min, max) => {
      const raw = item?.[key];
      if (raw === undefined || raw === null || raw === '') return;
      const numeric = Number(raw);
      if (!Number.isFinite(numeric) || numeric < min || numeric > max) {
        errors.push(`${noun} #${index + 1} có ${key}=${raw} ngoài khoảng [${min}, ${max}].`);
      }
    };
    ['x', 'y'].forEach((key) => check(key, 0, 100));
    ['w', 'h'].forEach((key) => check(key, 5, 100));
    const overflow = (a, b) => Number.isFinite(Number(item?.[a])) && Number.isFinite(Number(item?.[b]))
      && Number(item[a]) + Number(item[b]) > 100.01;
    if (overflow('x', 'w') || overflow('y', 'h')) {
      errors.push(`${noun} #${index + 1} tràn khỏi khung mặt bằng 0-100.`);
    }
  });
  return errors;
}

/** Chuẩn hoá mềm: giữ tối đa dữ liệu người dùng, chỉ sửa phần sai kiểu. */
function sanitizeRecord(entity, record, systemConfig, warnings) {
  const safe = { ...record };
  safe.id = sanitizeText(record.id, { maxLength: 40 });

  if (entity === 'projects' && record.geometry) {
    const { value, errors } = validateProjectGeometry(record.geometry);
    if (errors.length) warnings.push(`${safe.id || 'project'}: ${errors.join(' ')}`);
    if (value) safe.geometry = value; else delete safe.geometry;
  }

  if (entity === 'concepts' && record.blocks) {
    safe.blocks = validateBlocks(record.blocks).value;
  }

  if (Array.isArray(record.pins)) {
    const { value, errors } = validatePins(record.pins);
    if (errors.length) warnings.push(`${safe.id || entity}: ${errors.join(' ')}`);
    safe.pins = value;
  }

  if (entity === 'assignments' && Array.isArray(record.criteria)) {
    safe.criteria = record.criteria.filter(isPlainObject).map((criterion) => ({
      name: sanitizeText(criterion.name, { maxLength: 120 }),
      maxScore: clampNumber(criterion.maxScore, 0, systemConfig.rubricTotalPoints, 0)
    }));
  }

  if (entity === 'materials' && record.price !== undefined) {
    safe.price = clampNumber(record.price, 0, 1e12, 0);
  }

  if (entity === 'lessons') {
    const path = sanitizeAssetPath(record.documentUrl);
    if (path) safe.documentUrl = path; else delete safe.documentUrl;
  }

  if (entity === 'users') {
    if (record.role && !ROLE_SET.has(record.role)) {
      warnings.push(`${safe.id || 'user'}: vai trò "${record.role}" không hợp lệ, giữ nguyên để quản trị sửa.`);
    }
    if (record.avatar) safe.avatar = sanitizeAssetPath(record.avatar) ?? record.avatar;
  }

  ['photos', 'materialsUsed'].forEach((field) => {
    if (Array.isArray(safe[field])) safe[field] = sanitizeStringList(safe[field]);
  });

  return safe;
}

export function coerceDatabase(input) {
  const source = isPlainObject(input) ? input : {};
  const warnings = [];
  const db = {
    meta: validateMeta(source.meta),
    systemConfig: validateSystemConfig(source.systemConfig),
    auditLogs: [],
    users: [],
    lessons: [],
    projects: [],
    concepts: [],
    materials: [],
    assignments: [],
    submissions: [],
    flashcards: [],
    quizAttempts: [],
    aiSuggestions: []
  };

  if (Array.isArray(source.auditLogs)) {
    db.auditLogs = source.auditLogs.map(validateAuditEntry).filter(Boolean).slice(0, MAX_AUDIT_ENTRIES);
  }

  CRUD_ENTITIES.forEach((entity) => {
    const records = Array.isArray(source[entity]) ? source[entity] : [];
    if (!Array.isArray(source[entity]) && source[entity] !== undefined) {
      warnings.push(`${entity} không phải mảng nên đã bị bỏ qua.`);
    }
    db[entity] = records.filter(isPlainObject).map((record) => sanitizeRecord(entity, record, db.systemConfig, warnings));
  });

  return { db, warnings };
}

/** Kiểm tra chặt, dùng cho luồng import db.json. */
export function validateDatabase(input) {
  const errors = [];
  if (!isPlainObject(input)) {
    return { ok: false, errors: ['Tệp JSON phải là một đối tượng.'], value: null };
  }
  const collections = Object.keys(input).filter((key) => COLLECTIONS.includes(key));
  if (!collections.length) {
    errors.push('Không tìm thấy collection nào quen thuộc (users, lessons, projects, ...).');
  }
  CRUD_ENTITIES.forEach((entity) => {
    if (input[entity] !== undefined && !Array.isArray(input[entity])) {
      errors.push(`${entity} phải là mảng.`);
      return;
    }
    const seen = new Set();
    (input[entity] || []).forEach((record, index) => {
      if (!isPlainObject(record)) {
        errors.push(`${entity}[${index}] không phải đối tượng.`);
        return;
      }
      const id = sanitizeText(record.id, { maxLength: 40 });
      if (!id) {
        errors.push(`${entity}[${index}] thiếu id.`);
      } else if (seen.has(id)) {
        errors.push(`${entity}: trùng id "${id}".`);
      } else {
        seen.add(id);
      }
    });
  });

  if (Array.isArray(input.projects)) {
    input.projects.forEach((project) => {
      if (!isPlainObject(project) || !project.geometry) return;
      validateProjectGeometry(project.geometry).errors.forEach((message) => {
        errors.push(`${project.id || 'project'}: ${message}`);
      });
    });
  }

  if (Array.isArray(input.assignments)) {
    const config = validateSystemConfig(input.systemConfig);
    input.assignments.forEach((assignment) => {
      if (!isPlainObject(assignment) || !Array.isArray(assignment.criteria) || !assignment.criteria.length) return;
      validateRubric(assignment.criteria, config.rubricTotalPoints).forEach((message) => {
        errors.push(`${assignment.id || 'assignment'}: ${message}`);
      });
    });
  }

  const { db, warnings } = coerceDatabase(input);
  warnings.forEach((message) => errors.push(message));
  return { ok: errors.length === 0, errors, value: db };
}

/** Kiểm tra một bản ghi trước khi create/update vào store. */
export function validateRecord(entity, data, systemConfig = DEFAULT_SYSTEM_CONFIG) {
  if (!CRUD_ENTITIES.includes(entity)) {
    return { ok: false, errors: [`Thực thể không hợp lệ: ${entity}`], value: null };
  }
  if (!isPlainObject(data)) {
    return { ok: false, errors: ['Dữ liệu phải là một đối tượng.'], value: null };
  }

  const config = validateSystemConfig(systemConfig);
  const draft = coerceDatabase({ [entity]: [data] }).db[entity][0];
  const errors = [];

  if (!draft) {
    return { ok: false, errors: ['Không thể chuẩn hoá bản ghi.'], value: null };
  }

  if (!sanitizeText(draft.id, { maxLength: 40 })) {
    errors.push('Bản ghi cần trường id.');
  }

  if (entity === 'assignments' && Array.isArray(draft.criteria) && draft.criteria.length) {
    errors.push(...validateRubric(draft.criteria, config.rubricTotalPoints));
  }

  if (entity === 'concepts') {
    errors.push(...outOfRangeErrors(data.blocks, 'Block'));
  }

  if (entity === 'materials' && data.price !== undefined && !Number.isFinite(Number(data.price))) {
    errors.push('Đơn giá vật liệu phải là một số hợp lệ.');
  }

  if (entity === 'users' && data.email && !EMAIL_PATTERN.test(String(data.email))) {
    errors.push('Email người dùng không hợp lệ.');
  }

  if (entity === 'projects' && data.geometry) {
    errors.push(...outOfRangeErrors(data.geometry.rooms, 'Phòng'));
  }

  if (Array.isArray(data.pins)) {
    errors.push(...outOfRangeErrors(data.pins, 'Pin'));
  }

  return { ok: errors.length === 0, errors, value: draft };
}
