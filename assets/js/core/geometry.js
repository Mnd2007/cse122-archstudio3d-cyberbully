// Hình học công trình: sinh dữ liệu cho project cũ chưa có `geometry` (rule fallback)
// và chuẩn hoá hình học đã lưu. Thuần dữ liệu, không phụ thuộc DOM.

import { validateProjectGeometry } from './validators.js';
import { clampNumber, sanitizeCssColor, sanitizeText } from './sanitize.js';

const STYLE_PALETTES = {
  'Hiện đại': ['#2f4858', '#f2ede4', '#c9a227', '#8a9a5b', '#b5651d'],
  'Đông Dương': ['#8c3b2a', '#e8d9b5', '#c9a227', '#4f6d5a', '#7a5c3e'],
  'Sinh thái': ['#4f6d5a', '#d9c7a7', '#879d82', '#b8b4ad', '#6b8f71'],
  'Tối giản': ['#3a3a3a', '#f5f3ef', '#9aa5a8', '#c2b8a3', '#6f7d82'],
  'Nhiệt đới': ['#2f6f6b', '#f0e2c8', '#d98e32', '#7fa650', '#a8563c']
};

const ROOM_NAMES = [
  'Phòng khách', 'Bếp & ăn', 'Phòng ngủ chính', 'Phòng ngủ phụ',
  'Sảnh & thang', 'Vệ sinh', 'Kho', 'Hiên & sân', 'Giếng trời', 'Phòng làm việc'
];

const ROOM_TYPES = ['living-room', 'kitchen', 'bedroom', 'bedroom', 'hall', 'bath', 'storage', 'terrace', 'garden', 'studio'];

/** PRNG nhỏ, xác định theo id để cùng một project luôn ra cùng một mặt bằng. */
function seededRandom(seedText) {
  let seed = 2166136261;
  for (let index = 0; index < seedText.length; index += 1) {
    seed ^= seedText.charCodeAt(index);
    seed = Math.imul(seed, 16777619);
  }
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let value = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function splitRect(rect, count, random) {
  if (count <= 1) return [rect];
  const vertical = rect.w >= rect.h;
  const ratio = 0.36 + random() * 0.28;
  const leftCount = Math.max(1, Math.min(count - 1, Math.round(count * ratio)));
  const size = Math.round((vertical ? rect.w : rect.h) * (leftCount / count) * 10) / 10;
  const first = vertical ? { ...rect, w: size } : { ...rect, h: size };
  const second = vertical
    ? { x: rect.x + size, y: rect.y, w: rect.w - size, h: rect.h }
    : { x: rect.x, y: rect.y + size, w: rect.w, h: rect.h - size };
  return [...splitRect(first, leftCount, random), ...splitRect(second, count - leftCount, random)];
}

function roomLayout(count, random) {
  return splitRect({ x: 2, y: 2, w: 96, h: 96 }, count, random).map((rect) => ({
    x: Math.round(rect.x * 10) / 10,
    y: Math.round(rect.y * 10) / 10,
    w: Math.round(Math.max(8, rect.w) * 10) / 10,
    h: Math.round(Math.max(8, rect.h) * 10) / 10
  }));
}

/** Sinh geometry đầy đủ từ metadata công trình (diện tích, phong cách, id). */
export function deriveGeometry(project) {
  const id = sanitizeText(project?.id, { maxLength: 40 }) || 'prj-000';
  const style = sanitizeText(project?.style, { maxLength: 40 }) || 'Hiện đại';
  const area = clampNumber(project?.area, 20, 100000, 180);
  const random = seededRandom(`${id}:${style}:${area}`);

  const width = Math.round(clampNumber(Math.sqrt(area) * 0.8, 6, 40) * 10) / 10;
  const depth = Math.round(clampNumber(area / width, 8, 60) * 10) / 10;
  const levelCount = area >= 160 ? 2 : 1;
  const levels = Array.from({ length: levelCount }, (_, index) => ({
    id: `lv-${index + 1}`,
    name: index === 0 ? 'Tầng 1' : `Tầng ${index + 1}`,
    elevation: Math.round(index * 3.4 * 10) / 10,
    height: 3.4
  }));

  const rooms = [];
  const openings = [];
  levels.forEach((level, levelIndex) => {
    const count = levelIndex === 0 ? 5 : 4;
    roomLayout(count, random).forEach((rect, index) => {
      const nameIndex = levelIndex * 5 + index;
      const name = ROOM_NAMES[nameIndex % ROOM_NAMES.length];
      const roomId = `${level.id}-r${index + 1}`;
      const share = (rect.w * rect.h) / 10000;
      rooms.push({
        id: roomId,
        name,
        type: ROOM_TYPES[nameIndex % ROOM_TYPES.length],
        label: name,
        level: level.id,
        x: rect.x,
        y: rect.y,
        w: rect.w,
        h: rect.h,
        color: sanitizeCssColor(STYLE_PALETTES[style]?.[index % 5]) || '#d9b48f',
        area: Math.round(area * share * 10) / 10
      });
      openings.push({ room: roomId, type: 'door', wall: 'bottom', offset: 30 + Math.round(random() * 40) });
      openings.push({ room: roomId, type: 'window', wall: index % 2 ? 'left' : 'right', offset: 40 + Math.round(random() * 20) });
    });
  });

  const totalHeight = levels.reduce((sum, level) => sum + level.height, 0);
  return {
    site: { width, depth, orientation: 'Đông Nam' },
    grid: { cols: ['1', '2', '3', '4'], rows: ['A', 'B', 'C'] },
    levels,
    rooms,
    shell: {
      style,
      roofType: style === 'Hiện đại' || style === 'Tối giản' ? 'phẳng' : 'dốc',
      heightLabel: `${totalHeight.toFixed(2)} m`
    },
    palette: STYLE_PALETTES[style] || STYLE_PALETTES['Hiện đại'],
    openings
  };
}

/** Geometry dùng để vẽ: ưu tiên dữ liệu đã lưu, thiếu thì sinh tự động để không crash. */
export function resolveGeometry(project) {
  const stored = validateProjectGeometry(project?.geometry);
  if (stored.value && stored.value.rooms.length) return { geometry: stored.value, derived: false };
  return { geometry: validateProjectGeometry(deriveGeometry(project)).value, derived: true };
}
