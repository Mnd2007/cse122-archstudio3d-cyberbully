// Tầng I/O localStorage cho toàn bộ database: ghi/đọc kèm version, không giữ state.

import { CRUD_ENTITIES, SCHEMA_VERSION } from './constants.js';
import { coerceDatabase } from './schema.js';

export const STORAGE_KEY = 'archstudio_database_v1';
export const STORAGE_VERSION_KEY = 'archstudio_db_version';

/** Trả về { ok, error } để tầng gọi tự quyết định thông báo cho người dùng. */
export function writeStored(db) {
  try {
    localStorage.setItem(STORAGE_VERSION_KEY, String(SCHEMA_VERSION));
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    return { ok: true };
  } catch (error) {
    console.error('Không thể ghi localStorage:', error);
    return { ok: false, error };
  }
}

/** Bản sao db đã chuẩn hoá trong localStorage; null nếu chưa có hoặc hỏng. */
export function readStored() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    const storedVersion = Number(localStorage.getItem(STORAGE_VERSION_KEY) || 1);
    const { db, warnings } = coerceDatabase(parsed);
    const hasRecords = CRUD_ENTITIES.some((entity) => db[entity].length);
    if (!hasRecords) return null;
    warnings.forEach((message) => console.warn('[store]', message));
    return { db, storedVersion };
  } catch (error) {
    console.warn('[store] Dữ liệu localStorage hỏng, nạp lại từ seed:', error);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Storage bị chặn thì bỏ qua, seed sẽ được nạp lại.
    }
    return null;
  }
}
