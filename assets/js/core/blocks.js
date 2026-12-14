// Mô hình khối chức năng của mặt bằng Concept: định nghĩa, chuẩn hoá, truy vấn hình học.
// Dùng chung cho Concept Studio (sinh viên) và bàn chấm (giảng viên).

import { clampNumber } from './sanitize.js';
import { validateBlock, validateBlocks } from './validators.js';

export const BLOCK_TYPES = Object.freeze([
  { type: 'living-room', label: 'Phòng khách', width: 25, height: 25, color: '#d9b48f' },
  { type: 'bedroom', label: 'Phòng ngủ', width: 20, height: 20, color: '#d9c7a7' },
  { type: 'garden', label: 'Sân vườn', width: 25, height: 20, color: '#879d82' },
  { type: 'courtyard', label: 'Giếng trời', width: 15, height: 20, color: '#9bb7a4' },
  { type: 'corridor', label: 'Hành lang', width: 30, height: 10, color: '#b8b4ad' }
]);

export const FALLBACK_LABELS = Object.freeze({
  kitchen: 'Bếp', terrace: 'Hiên & sân', exhibition: 'Trưng bày', workshop: 'Xưởng',
  hall: 'Hội trường', stair: 'Cầu thang', service: 'Dịch vụ', reading: 'Đọc sách'
});

export const GREEN_TYPES = new Set(['garden', 'courtyard']);

let sequence = 0;

function nextId() {
  sequence += 1;
  return `block-${Date.now().toString(36)}-${sequence}`;
}

export function blockLabel(type) {
  return BLOCK_TYPES.find((item) => item.type === type)?.label || FALLBACK_LABELS[type] || 'Khối chức năng';
}

/** Khóa ổn định cho keyed diff: _id của phiên soạn thảo, hoặc id bản ghi, hoặc vị trí. */
export function blockKey(block, index) {
  return String(block?._id || block?.id || `block-${index + 1}`);
}

/** Đọc dữ liệu cũ/import: chuẩn hoá theo schema rồi gắn khóa phiên để tái sử dụng node. */
export function normalizeBlocks(source) {
  return validateBlocks(source).value.map((block, index) => ({ ...block, _id: blockKey(block, index) }));
}

export function createBlock(type, position = 0) {
  const definition = BLOCK_TYPES.find((item) => item.type === type) || BLOCK_TYPES[0];
  const offset = (position % 5) * 5;
  return {
    _id: nextId(),
    type: definition.type,
    label: definition.label,
    x: clampNumber(5 + offset, 0, 100 - definition.width, 0),
    y: clampNumber(10 + offset, 0, 100 - definition.height, 0),
    w: definition.width,
    h: definition.height,
    color: definition.color
  };
}

/** Bỏ khóa phiên trước khi ghi xuống store. */
export function serializeBlocks(blocks) {
  return (Array.isArray(blocks) ? blocks : []).map(({ _id, ...block }) => validateBlock(block));
}

/** Diện tích khối tính theo % diện tích toàn mặt bằng. */
export function blockArea(block) {
  return (Number(block.w) * Number(block.h)) / 100;
}

export function overlapArea(a, b) {
  const width = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  const height = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  return width > 0 && height > 0 ? (width * height) / 100 : 0;
}

export function containsPoint(block, x, y) {
  return x >= block.x && x <= block.x + block.w && y >= block.y && y <= block.y + block.h;
}

/** Khối trên cùng tại một điểm % (khối vẽ sau nằm trên). */
export function blockAt(blocks, x, y) {
  return [...blocks].reverse().find((block) => containsPoint(block, x, y)) || null;
}