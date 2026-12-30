// SOURCE OF TRUTH cho dữ liệu miền: nạp seed, giữ state trong bộ nhớ, debounce ghi
// localStorage, migration theo version và thông báo cho UI qua subscribe().

import { COLLECTIONS, CRUD_ENTITIES, ID_PREFIXES, MAX_AUDIT_ENTRIES, SCHEMA_VERSION } from './constants.js';
import { mergeCollections, mergeOnSeedInto } from './merge.js';
import { readStored, writeStored } from './storage.js';
import { coerceDatabase, validateDatabase, validateRecord } from './schema.js';

const DATABASE_URL = 'data/db.json';
const PERSIST_DELAY_MS = 250;

let database = null;
let loadPromise = null;
let seedPromise = null;
let baselineDatabase = null;
let persistTimer = null;
let migrationNotice = null;
const listeners = new Set();

const clone = (value) => (value === undefined ? value : JSON.parse(JSON.stringify(value)));

function notify(reason) {
  listeners.forEach((listener) => {
    try {
      listener({ reason, database: clone(database) });
    } catch (error) {
      console.error('Store listener lỗi:', error);
    }
  });
}

function markUpdated(db) {
  db.meta.updatedAt = new Date().toISOString();
  return db;
}

function persist(db) {
  const { ok } = writeStored(db);
  if (!ok) {
    migrationNotice = 'Không thể lưu dữ liệu vào localStorage (có thể hết dung lượng).';
    return false;
  }
  return true;
}

function flushPersist() {
  if (!persistTimer) return;
  window.clearTimeout(persistTimer);
  persistTimer = null;
  if (database) persist(database);
}

function schedulePersist(reason) {
  if (persistTimer) window.clearTimeout(persistTimer);
  persistTimer = window.setTimeout(() => {
    persistTimer = null;
    if (database) persist(markUpdated(database));
    notify(reason);
  }, PERSIST_DELAY_MS);
  notify(reason);
}

async function fetchSeed() {
  const response = await fetch(DATABASE_URL, { cache: 'no-store' });
  if (!response.ok) {
    throw new Error(`Không thể tải dữ liệu mẫu (HTTP ${response.status}).`);
  }
  const { db } = coerceDatabase(await response.json());
  return db;
}

function getSeed() {
  if (!seedPromise) {
    seedPromise = fetchSeed().catch((error) => {
      seedPromise = null;
      throw error;
    });
  }
  return seedPromise;
}

/**
 * Migration an toàn: schema lệch version thì giữ dữ liệu, chuẩn hoá theo schema mới.
 * Nếu không còn dữ liệu hợp lệ -> bootstrap sẽ reset về seed và ghi notice cho UI.
 */
async function migrate(stored) {
  if (stored.storedVersion === SCHEMA_VERSION) return { db: stored.db, notice: null };

  try {
    const seed = await getSeed();
    const merged = mergeCollections(stored.db, seed);
    merged.meta = { ...seed.meta, ...stored.db.meta, schemaVersion: SCHEMA_VERSION };
    merged.systemConfig = { ...seed.systemConfig, ...stored.db.systemConfig };
    Object.keys(merged).forEach((key) => {
      if (!COLLECTIONS.includes(key)) delete merged[key];
    });
    persist(markUpdated(merged));

    return {
      db: merged,
      notice: `Đã nâng cấp dữ liệu localStorage lên schema v${SCHEMA_VERSION} (dữ liệu của bạn được giữ nguyên).`
    };
  } catch (error) {
    console.warn('[store] Không tải được seed để nâng cấp schema, tạm dùng dữ liệu localStorage:', error);
    return {
      db: stored.db,
      notice: 'Không tải được data/db.json — đang dùng tạm dữ liệu đã lưu trong localStorage.'
    };
  }
}

async function bootstrap() {
  const stored = readStored();

  if (stored) {
    const { db, notice } = await migrate(stored);
    database = db;
    migrationNotice = notice;
    return database;
  }

  const seed = await getSeed();
  database = clone(seed);
  persist(markUpdated(database));
  return database;
}

export async function getDatabase() {
  if (database) return database;
  if (!loadPromise) {
    loadPromise = bootstrap().catch((error) => {
      loadPromise = null;
      throw error;
    });
  }
  await loadPromise;
  return database;
}

/** Bản sao sâu dùng cho export/reset; chủ động ghi ngay để không mất dữ liệu. */
export async function snapshotDatabase() {
  await getDatabase();
  flushPersist();
  return clone(database);
}

export function getSystemConfigSync() {
  return database ? clone(database.systemConfig) : null;
}

export async function getSystemConfig() {
  await getDatabase();
  return clone(database.systemConfig);
}

export function consumeMigrationNotice() {
  const notice = migrationNotice;
  migrationNotice = null;
  return notice;
}

export function subscribe(listener) {
  if (typeof listener !== 'function') return () => {};
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export async function loadBaselineSeed() {
  baselineDatabase = await getSeed();
  return clone(baselineDatabase);
}

/** Import db.json: validate chặt -> merge-on-seed -> báo cáo diff. */
export async function importDatabase(rawText) {
  let parsed;
  try {
    parsed = JSON.parse(String(rawText || ''));
  } catch {
    throw new Error('Tệp JSON không hợp lệ (không parse được).');
  }

  const { ok, errors, value } = validateDatabase(parsed);
  if (!ok) {
    throw new Error(`Dữ liệu không đạt chuẩn: ${errors.slice(0, 3).join(' | ')}`);
  }

  await getDatabase();
  baselineDatabase = await getSeed();
  const report = mergeOnSeedInto(database, value, baselineDatabase);
  markUpdated(database);
  flushPersist();
  notify('merge');
  return report;
}

export async function resetDatabaseToSeed() {
  const seed = await getSeed();
  database = clone(seed);
  baselineDatabase = clone(seed);
  markUpdated(database);
  flushPersist();
  notify('reset');
  return clone(database);
}

function assertEntity(entity) {
  if (!CRUD_ENTITIES.includes(entity)) {
    throw new Error(`Thực thể không hợp lệ: ${entity}`);
  }
}

export async function listRecords(entity) {
  assertEntity(entity);
  await getDatabase();
  return clone(database[entity]);
}

export async function findRecord(entity, id) {
  assertEntity(entity);
  await getDatabase();
  const record = database[entity].find((item) => String(item.id) === String(id));
  return record ? clone(record) : null;
}

export function nextId(entity, records) {
  const prefix = ID_PREFIXES[entity] || 'rec';
  const pattern = new RegExp(`^${prefix}-(\\d+)$`);
  const highest = records.reduce((max, record) => {
    const match = pattern.exec(String(record?.id || ''));
    return match ? Math.max(max, Number(match[1])) : max;
  }, 0);
  return `${prefix}-${String(highest + 1).padStart(3, '0')}`;
}

export async function insertRecord(entity, data) {
  assertEntity(entity);
  await getDatabase();
  const withId = { ...data };
  if (!withId.id) withId.id = nextId(entity, database[entity]);
  const { ok, errors, value } = validateRecord(entity, withId, database.systemConfig);
  if (!ok) throw new Error(errors.join(' '));

  database[entity].push(value);
  schedulePersist('create');
  return clone(value);
}

export async function saveRecord(entity, id, data) {
  assertEntity(entity);
  await getDatabase();
  const index = database[entity].findIndex((item) => String(item.id) === String(id));
  if (index === -1) return null;

  const before = clone(database[entity][index]);
  const payload = { ...before, ...data, id: before.id };
  const { ok, errors, value } = validateRecord(entity, payload, database.systemConfig);
  if (!ok) throw new Error(errors.join(' '));

  database[entity][index] = value;
  schedulePersist('update');
  return { record: clone(value), before };
}

export async function deleteRecord(entity, id) {
  assertEntity(entity);
  await getDatabase();
  const index = database[entity].findIndex((item) => String(item.id) === String(id));
  if (index === -1) return null;

  const [removed] = database[entity].splice(index, 1);
  schedulePersist('delete');
  return clone(removed);
}

/** Ghi nhật ký vào collection đặc thù auditLogs (không qua validateRecord). */
export function appendAuditEntry(entry) {
  if (!database) return null;
  if (!Array.isArray(database.auditLogs)) database.auditLogs = [];
  database.auditLogs.unshift(entry);
  if (database.auditLogs.length > MAX_AUDIT_ENTRIES) database.auditLogs.length = MAX_AUDIT_ENTRIES;
  schedulePersist('audit');
  return entry;
}

export function getAuditEntries() {
  return database ? clone(database.auditLogs || []) : [];
}

export async function exportDatabaseText() {
  const snapshot = await snapshotDatabase();
  return JSON.stringify(snapshot, null, 2);
}

if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', flushPersist);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flushPersist();
  });
}
