// Nhóm hàm chuẩn hoá giá trị gốc: chuỗi, số, mã màu, đường dẫn asset.
// Mọi giá trị lấy từ db.json / import / biểu mẫu đều đi qua đây trước khi ra DOM.

const HEX_COLOR = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;
const CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

export function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

export function clampNumber(value, min, max, fallback = min) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return fallback;
  return Math.min(max, Math.max(min, numeric));
}

/** Loại ký tự điều khiển và giới hạn độ dài; luôn trả về chuỗi an toàn. */
export function sanitizeText(value, { maxLength = 4000 } = {}) {
  if (value === null || value === undefined) return '';
  const text = typeof value === 'object' ? JSON.stringify(value) : String(value);
  return text.replace(CONTROL_CHARS, '').slice(0, maxLength);
}

/** Chỉ chấp nhận mã màu hex hợp lệ, trả về null nếu không an toàn để nội suy vào CSS/SVG. */
export function sanitizeCssColor(value) {
  const text = String(value ?? '').trim();
  return HEX_COLOR.test(text) ? text : null;
}

/** Cho phép đường dẫn nội bộ hoặc http(s) tuyệt đối; chặn mọi scheme khác và traversal. */
export function sanitizeAssetPath(value) {
  const text = sanitizeText(value, { maxLength: 500 }).trim();
  if (!text || text.startsWith('//') || text.includes('\\')) return null;
  if (text.includes('..')) return null;

  const scheme = text.match(/^([a-z][a-z\d+.-]*):/i);
  if (scheme) {
    if (!/^https?$/i.test(scheme[1])) return null;
    try {
      const { protocol } = new URL(text);
      return protocol === 'https:' || protocol === 'http:' ? text : null;
    } catch {
      return null;
    }
  }

  return text.replace(/^\.?\//, '');
}

export function sanitizeStringList(value, maxLength = 12) {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item) => typeof item === 'string' || typeof item === 'number')
    .map((item) => sanitizeText(item, { maxLength: 120 }))
    .filter(Boolean)
    .slice(0, maxLength);
}

export function sanitizeAxisList(value, limit = 12) {
  if (!Array.isArray(value)) return [];
  return value.map((item) => sanitizeText(item, { maxLength: 4 }).toUpperCase()).filter(Boolean).slice(0, limit);
}
