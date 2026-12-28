// Pha trộn màu hex an toàn (đã qua sanitizeCssColor) để tạo sắc độ khối và ánh sáng.

import { sanitizeCssColor } from '../core/sanitize.js';

function toRgb(hex) {
  const safe = sanitizeCssColor(hex) || '#888888';
  const full = safe.length === 4
    ? `#${safe[1]}${safe[1]}${safe[2]}${safe[2]}${safe[3]}${safe[3]}`
    : safe;
  return [1, 3, 5].map((index) => parseInt(full.slice(index, index + 2), 16));
}

function toHex(rgb) {
  return `#${rgb.map((value) => Math.round(Math.min(255, Math.max(0, value))).toString(16).padStart(2, '0')).join('')}`;
}

/** amount > 0 làm sáng, amount < 0 làm tối. */
export function shade(hex, amount) {
  const rgb = toRgb(hex);
  const target = amount >= 0 ? 255 : 0;
  const ratio = Math.min(1, Math.abs(amount));
  return toHex(rgb.map((value) => value + (target - value) * ratio));
}

export function mix(hexA, hexB, ratio) {
  const a = toRgb(hexA);
  const b = toRgb(hexB);
  const t = Math.min(1, Math.max(0, ratio));
  return toHex(a.map((value, index) => value + (b[index] - value) * t));
}
