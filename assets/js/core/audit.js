// Nhật ký kiểm chứng: ghi lại mọi thao tác ghi dữ liệu kèm diff để đối soát trong Evidence Drawer.
// Đọc session trực tiếp để tránh vòng import auth -> api -> audit -> auth.

import { appendAuditEntry, getAuditEntries } from './store.js';

const SESSION_KEY = 'archstudio_session';

const ROLE_LABELS = {
  visitor: 'Khách tham quan',
  student: 'Sinh viên',
  teacher: 'Giảng viên',
  admin: 'Quản trị viên'
};

function readActor() {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return { actor: 'Khách vãng lai', role: 'visitor' };
    const session = JSON.parse(raw);
    const role = ROLE_LABELS[session?.role] ? session.role : 'visitor';
    const name = String(session?.name || '').trim().slice(0, 60) || ROLE_LABELS[role];
    return { actor: name, role };
  } catch {
    return { actor: 'Khách vãng lai', role: 'visitor' };
  }
}

function scalar(value) {
  if (value === null || value === undefined) return null;
  if (typeof value === 'object') return JSON.stringify(value).slice(0, 160);
  if (typeof value === 'string') return value.slice(0, 160);
  return value;
}

/** Trường nhạy cảm: chỉ ghi nhận "có thay đổi", không bao giờ lưu giá trị vào nhật ký. */
const SECRET_FIELDS = new Set(['password', 'passwordHash', 'token', 'secret', 'apiKey']);

/** So sánh nông theo key, đủ để tái hiện thay đổi trong audit log mà không phình localStorage. */
export function diffFields(before, after) {
  if (!before || !after) {
    return after ? { created: Object.keys(after).length } : { removed: Object.keys(before || {}).length };
  }
  const keys = new Set([...Object.keys(before), ...Object.keys(after)]);
  const diff = {};
  keys.forEach((key) => {
    if (key === 'updatedAt') return;
    if (SECRET_FIELDS.has(key)) {
      if (String(before[key] ?? '') !== String(after[key] ?? '')) diff[key] = { from: 'đã ẩn', to: 'đã ẩn' };
      return;
    }
    const previous = scalar(before[key]);
    const current = scalar(after[key]);
    if (JSON.stringify(previous) !== JSON.stringify(current)) {
      diff[key] = { from: previous, to: current };
    }
  });
  return Object.keys(diff).length ? { fields: diff } : null;
}

function formatStamp(date) {
  const pad = (value) => String(value).padStart(2, '0');
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function recordAuditLog(action, target, { entity = '', diff = null } = {}) {
  const { actor, role } = readActor();
  const now = new Date();
  const entry = {
    id: `${now.getTime()}-${Math.random().toString(36).slice(2, 7)}`,
    actor,
    role,
    action: String(action || 'update').slice(0, 80),
    entity: String(entity || '').slice(0, 40),
    target: String(target || '').slice(0, 160),
    time: now.toISOString(),
    stamp: formatStamp(now),
    diff: diff && Object.keys(diff).length ? diff : null
  };

  try {
    appendAuditEntry(entry);
  } catch (error) {
    console.warn('[audit] Không ghi được nhật ký:', error);
  }
  return entry;
}

export function getAuditLogs() {
  return getAuditEntries();
}

export function describeDiff(diff) {
  if (!diff) return 'Không có thay đổi chi tiết';
  if (diff.created !== undefined) return `Tạo mới ${diff.created} trường`;
  if (diff.removed !== undefined) return `Xoá bản ghi ${diff.removed} trường`;
  return Object.entries(diff.fields || {})
    .slice(0, 6)
    .map(([key, change]) => `${key}: ${change.from ?? '∅'} → ${change.to ?? '∅'}`)
    .join(' · ');
}
