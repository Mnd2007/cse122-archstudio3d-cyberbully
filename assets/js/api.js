// Facade dữ liệu giữ nguyên chữ ký công khai cho 22 trang HTML.
// Toàn bộ logic lưu trữ/validation nằm ở core/store.js; nhật ký ở core/audit.js.

import {
  deleteRecord,
  findRecord,
  getDatabase,
  insertRecord,
  listRecords,
  resetDatabaseToSeed,
  saveRecord
} from './core/store.js';
import { diffFields, recordAuditLog } from './core/audit.js';
import { CRUD_ENTITIES } from './core/constants.js';

const DELAY_MS = 300;

const clone = (value) => JSON.parse(JSON.stringify(value));
const wait = (milliseconds) => new Promise((resolve) => window.setTimeout(resolve, milliseconds));

async function withDelay(operation) {
  await wait(DELAY_MS);
  await getDatabase();
  return operation();
}

function assertEntity(entity) {
  if (!CRUD_ENTITIES.includes(entity)) {
    throw new Error(`Thực thể không hợp lệ: ${entity}`);
  }
}

function label(entity, record) {
  if (!record) return entity;
  return record.title || record.name || record.email || record.id || entity;
}

export async function getAll(entity) {
  assertEntity(entity);
  return withDelay(async () => listRecords(entity));
}

export async function getById(entity, id) {
  assertEntity(entity);
  return withDelay(async () => findRecord(entity, id));
}

export async function create(entity, data) {
  assertEntity(entity);
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new Error('Dữ liệu tạo mới phải là một đối tượng.');
  }

  return withDelay(async () => {
    const record = await insertRecord(entity, data);
    recordAuditLog('Tạo bản ghi', `${entity}/${label(entity, record)}`, {
      entity,
      diff: diffFields(null, record)
    });
    return clone(record);
  });
}

export async function update(entity, id, data) {
  assertEntity(entity);
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new Error('Dữ liệu cập nhật phải là một đối tượng.');
  }

  return withDelay(async () => {
    const result = await saveRecord(entity, id, data);
    if (!result) return null;
    recordAuditLog('Cập nhật', `${entity}/${label(entity, result.record)}`, {
      entity,
      diff: diffFields(result.before, result.record)
    });
    return clone(result.record);
  });
}

export async function remove(entity, id) {
  assertEntity(entity);
  return withDelay(async () => {
    const removed = await deleteRecord(entity, id);
    if (!removed) return null;
    recordAuditLog('Xoá bản ghi', `${entity}/${label(entity, removed)}`, {
      entity,
      diff: diffFields(removed, null)
    });
    return clone(removed);
  });
}

export async function resetDatabase() {
  return withDelay(async () => {
    const previous = await listRecords('projects').catch(() => []);
    const seed = await resetDatabaseToSeed();
    recordAuditLog('Khôi phục dữ liệu gốc', 'toàn bộ db.json', {
      entity: 'database',
      diff: { projectsBefore: previous.length, projectsAfter: seed.projects.length }
    });
    return clone(seed);
  });
}
