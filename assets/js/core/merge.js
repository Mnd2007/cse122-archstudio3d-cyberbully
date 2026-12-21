// Hợp nhất bản ghi theo id, thuần hàm số: dùng cho migrate (nâng cấp schema)
// và merge-on-seed (import db.json không làm mất phần người dùng đã sửa).

import { CRUD_ENTITIES } from './constants.js';

const clone = (value) => (value === undefined ? value : JSON.parse(JSON.stringify(value)));

export function indexBy(collection) {
  const map = new Map();
  (collection || []).forEach((record) => {
    if (record && record.id !== undefined) map.set(String(record.id), record);
  });
  return map;
}

export function equalJson(a, b) {
  return JSON.stringify(a) === JSON.stringify(b);
}

/** Gộp theo id: phần tử chỉ có ở một bên được giữ nguyên. */
export function mergeCollections(current, incoming) {
  const result = clone(current);
  CRUD_ENTITIES.forEach((entity) => {
    const map = indexBy(result[entity]);
    (incoming[entity] || []).forEach((record) => {
      if (record && record.id !== undefined) map.set(String(record.id), clone(record));
    });
    result[entity] = [...map.values()];
  });
  return result;
}

/**
 * merge-on-seed: chỉ ghi đè khi bản ghi hiện tại KHÔNG khác bản seed gốc
 * (nghĩa là người dùng chưa sửa). Nếu cả hai phía đều sửa => giữ dữ liệu hiện tại,
 * báo conflict để người dùng quyết định.
 */
export function mergeOnSeedInto(database, incomingDb, baselineDatabase) {
  const report = { added: [], updated: [], skipped: [], conflicts: [], warnings: [] };
  const hasBaseline = Boolean(baselineDatabase);

  CRUD_ENTITIES.forEach((entity) => {
    const currentMap = indexBy(database[entity]);
    const incomingMap = indexBy(incomingDb[entity] || []);
    const baselineMap = indexBy(baselineDatabase?.[entity] || []);

    incomingMap.forEach((record, id) => {
      const current = currentMap.get(id);
      const base = baselineMap.get(id);

      if (!current) {
        currentMap.set(id, clone(record));
        report.added.push(`${entity}:${id}`);
        return;
      }
      if (equalJson(current, record)) {
        report.skipped.push(`${entity}:${id}`);
        return;
      }

      // Không có baseline thì coi như bản ghi chưa ai sửa => ghi đè an toàn.
      if (hasBaseline && base && !equalJson(current, base)) {
        report.conflicts.push(`${entity}:${id}`);
        return;
      }

      currentMap.set(id, clone(record));
      report.updated.push(`${entity}:${id}`);
    });

    database[entity] = [...currentMap.values()];
  });

  return report;
}
