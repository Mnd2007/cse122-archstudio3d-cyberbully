// Kiểm tra cấu trúc từng phần tử: block mặt bằng, geometry công trình, rubric, audit, config.
// Trả về { value, errors } để tầng gọi quyết định ghi hay từ chối.

import { DEFAULT_SYSTEM_CONFIG, ROLE_SET, SCHEMA_VERSION } from './constants.js';
import {
  clampNumber,
  isPlainObject,
  sanitizeAxisList,
  sanitizeCssColor,
  sanitizeText
} from './sanitize.js';

/**
 * Kiểm tra + chuẩn hoá block chức năng (khái niệm, mặt bằng Studio).
 * Toạ độ nằm trong [0, 100], kích thước trong [5, 100] và không tràn ra ngoài khung.
 */
export function validateBlock(block) {
  if (!isPlainObject(block)) return null;
  const width = clampNumber(block.w, 5, 100, 20);
  const height = clampNumber(block.h, 5, 100, 20);
  const x = clampNumber(block.x, 0, 100 - width, 0);
  const y = clampNumber(block.y, 0, 100 - height, 0);

  return {
    type: sanitizeText(block.type || 'living-room', { maxLength: 40 }) || 'living-room',
    label: sanitizeText(block.label, { maxLength: 60 }),
    x: Math.round(x * 100) / 100,
    y: Math.round(y * 100) / 100,
    w: Math.round(width * 100) / 100,
    h: Math.round(height * 100) / 100,
    color: sanitizeCssColor(block.color) || '#d9b48f'
  };
}

export function validateBlocks(blocks) {
  if (!Array.isArray(blocks)) return { value: [], errors: ['blocks phải là một mảng.'] };
  const value = blocks.map(validateBlock).filter(Boolean).slice(0, 60);
  return { value, errors: value.length === blocks.length ? [] : ['Một số block không hợp lệ đã được chuẩn hoá.'] };
}

/**
 * Kiểm tra schema `projects.geometry`. Trả về { value, errors }.
 * value = null nghĩa là project chưa có hình học (sẽ dùng deriveGeometry).
 */
export function validateProjectGeometry(geometry) {
  if (geometry === undefined || geometry === null) return { value: null, errors: [] };
  if (!isPlainObject(geometry)) return { value: null, errors: ['geometry phải là một đối tượng.'] };

  const errors = [];
  const site = isPlainObject(geometry.site) ? geometry.site : {};
  const grid = isPlainObject(geometry.grid) ? geometry.grid : {};

  const levels = (Array.isArray(geometry.levels) ? geometry.levels : [])
    .filter(isPlainObject)
    .slice(0, 12)
    .map((level, index) => ({
      id: sanitizeText(level.id || `lv-${index + 1}`, { maxLength: 24 }),
      name: sanitizeText(level.name, { maxLength: 40 }) || `Tầng ${index + 1}`,
      elevation: clampNumber(level.elevation, -5, 200, index * 3.4),
      height: clampNumber(level.height, 2, 12, 3.4)
    }));

  const rawRooms = Array.isArray(geometry.rooms) ? geometry.rooms : [];
  const rooms = rawRooms
    .filter(isPlainObject)
    .slice(0, 40)
    .map((room, index) => {
      const validated = validateBlock({ ...room, label: room.label ?? room.name, type: room.type ?? 'room' });
      if (!validated) return null;
      ['x', 'y', 'w', 'h'].forEach((key) => {
        const raw = Number(room[key]);
        if (!Number.isFinite(raw) || raw < 0 || raw > 100) {
          errors.push(`Phòng #${index + 1} có ${key}=${room[key]} ngoài khoảng [0, 100].`);
        }
      });
      if (validated.x + validated.w > 100.01 || validated.y + validated.h > 100.01) {
        errors.push(`Phòng #${index + 1} tràn khỏi khung mặt bằng.`);
      }
      return {
        ...validated,
        id: sanitizeText(room.id || `room-${index + 1}`, { maxLength: 24 }),
        name: validated.label || `Phòng ${index + 1}`,
        level: sanitizeText(room.level || levels[0]?.id, { maxLength: 24 }) || levels[0]?.id || 'lv-1',
        area: Number.isFinite(Number(room.area)) ? clampNumber(room.area, 0, 100000, 0) : null
      };
    })
    .filter(Boolean);

  if (rooms.length !== rawRooms.length) {
    errors.push('Một số phòng bị loại vì thiếu trường hoặc vượt giới hạn 40 phòng.');
  }

  const shell = isPlainObject(geometry.shell) ? geometry.shell : {};
  const gridCols = Array.isArray(grid.cols) ? grid.cols : [];
  const gridRows = Array.isArray(grid.rows) ? grid.rows : [];
  const palette = (Array.isArray(geometry.palette) ? geometry.palette : [])
    .map(sanitizeCssColor)
    .filter(Boolean)
    .slice(0, 5);

  if (Array.isArray(geometry.palette) && palette.length !== geometry.palette.length) {
    errors.push('palette chỉ nhận mã màu hex hợp lệ (#rgb hoặc #rrggbb).');
  }

  return {
    value: {
      site: {
        width: clampNumber(site.width, 1, 200, 6),
        depth: clampNumber(site.depth, 1, 200, 18),
        orientation: sanitizeText(site.orientation, { maxLength: 40 }) || 'Đông Nam'
      },
      grid: {
        cols: sanitizeAxisList(gridCols.length ? gridCols : ['1', '2', '3']),
        rows: sanitizeAxisList(gridRows.length ? gridRows : ['A', 'B'])
      },
      levels,
      rooms,
      shell: {
        style: sanitizeText(shell.style, { maxLength: 40 }) || 'Hiện đại',
        roofType: sanitizeText(shell.roofType, { maxLength: 40 }) || 'phẳng',
        heightLabel: sanitizeText(shell.heightLabel, { maxLength: 40 })
          || `${(levels.reduce((sum, level) => sum + level.height, 0) || 6.8).toFixed(2)} m`
      },
      palette,
      openings: (Array.isArray(geometry.openings) ? geometry.openings : [])
        .filter(isPlainObject)
        .slice(0, 60)
        .map((opening) => ({
          room: sanitizeText(opening.room, { maxLength: 24 }),
          type: opening.type === 'window' ? 'window' : 'door',
          wall: ['top', 'bottom', 'left', 'right'].includes(String(opening.wall)) ? String(opening.wall) : 'bottom',
          offset: clampNumber(opening.offset, 0, 100, 50)
        }))
    },
    errors
  };
}

/** Pin chú thích trên hồ sơ vẽ: toạ độ % trong [0, 100], nội dung đã escape. */
export function validatePins(pins) {
  if (!Array.isArray(pins)) return { value: [], errors: ['pins phải là một mảng.'] };
  const value = pins.filter(isPlainObject).slice(0, 60).map((pin, index) => ({
    id: sanitizeText(pin.id || `pin-${index + 1}`, { maxLength: 40 }),
    kind: ['note', 'deduction', 'info'].includes(pin.kind) ? pin.kind : 'note',
    label: sanitizeText(pin.label, { maxLength: 80 }) || `Ghi chú ${index + 1}`,
    note: sanitizeText(pin.note, { maxLength: 400 }),
    room: sanitizeText(pin.room, { maxLength: 24 }) || null,
    level: sanitizeText(pin.level, { maxLength: 24 }) || null,
    x: Math.round(clampNumber(pin.x, 0, 100, 50) * 10) / 10,
    y: Math.round(clampNumber(pin.y, 0, 100, 50) * 10) / 10
  }));
  return { value, errors: value.length === pins.length ? [] : ['Một số pin không hợp lệ đã bị loại.'] };
}

/** Tổng điểm tối đa của rubric phải đúng bằng hệ số chuẩn (mặc định 100). */
export function validateRubric(criteria, totalPoints = DEFAULT_SYSTEM_CONFIG.rubricTotalPoints) {
  if (!Array.isArray(criteria) || criteria.length === 0) {
    return ['Bài tập cần ít nhất một tiêu chí đánh giá.'];
  }
  const errors = [];
  criteria.forEach((criterion, index) => {
    if (!isPlainObject(criterion)) {
      errors.push(`Tiêu chí #${index + 1} không phải đối tượng.`);
      return;
    }
    if (sanitizeText(criterion.name).length < 2) {
      errors.push(`Tiêu chí #${index + 1} cần tên tối thiểu 2 ký tự.`);
    }
    const maxScore = Number(criterion.maxScore);
    if (!Number.isFinite(maxScore) || maxScore <= 0 || maxScore > totalPoints) {
      errors.push(`Tiêu chí #${index + 1} có điểm tối đa ngoài khoảng (0, ${totalPoints}].`);
    }
  });
  const sum = criteria.reduce((total, criterion) => total + (Number(criterion?.maxScore) || 0), 0);
  if (!errors.length && Math.round(sum * 100) / 100 !== totalPoints) {
    errors.push(`Tổng điểm tiêu chí phải bằng ${totalPoints} (hiện là ${Math.round(sum * 100) / 100}).`);
  }
  return errors;
}

export function validateSystemConfig(config) {
  const source = isPlainObject(config) ? config : {};
  return {
    canvasGridSizePx: Math.round(clampNumber(source.canvasGridSizePx, 5, 80, DEFAULT_SYSTEM_CONFIG.canvasGridSizePx)),
    rubricTotalPoints: Math.round(clampNumber(source.rubricTotalPoints, 10, 1000, DEFAULT_SYSTEM_CONFIG.rubricTotalPoints)),
    allowGuestGallery: source.allowGuestGallery !== false,
    allowGuestXray: source.allowGuestXray === true,
    requireMaterialApproval: source.requireMaterialApproval !== false
  };
}

export function validateMeta(meta) {
  const source = isPlainObject(meta) ? meta : {};
  return {
    app: sanitizeText(source.app, { maxLength: 60 }) || 'ArchStudio',
    course: sanitizeText(source.course, { maxLength: 80 }) || 'CSE122 · Nguyên lý Thiết kế Kiến trúc',
    version: sanitizeText(source.version, { maxLength: 20 }) || '2.0.0',
    schemaVersion: Math.round(clampNumber(source.schemaVersion, 1, 99, SCHEMA_VERSION)),
    updatedAt: sanitizeText(source.updatedAt, { maxLength: 40 })
  };
}

export function validateAuditEntry(entry) {
  if (!isPlainObject(entry)) return null;
  return {
    id: sanitizeText(entry.id, { maxLength: 40 }) || String(Date.now()),
    actor: sanitizeText(entry.actor, { maxLength: 80 }) || 'Hệ thống',
    role: ROLE_SET.has(entry.role) ? entry.role : 'visitor',
    action: sanitizeText(entry.action, { maxLength: 80 }) || 'update',
    entity: sanitizeText(entry.entity, { maxLength: 40 }),
    target: sanitizeText(entry.target, { maxLength: 160 }),
    time: sanitizeText(entry.time, { maxLength: 40 }) || new Date().toISOString(),
    diff: isPlainObject(entry.diff) ? entry.diff : null
  };
}
