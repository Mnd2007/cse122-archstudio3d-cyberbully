// Mặt bằng CAD: lưới trục 1–n / A–C, kích thước 2 lớp, ký hiệu cửa, nội thất, nhãn phòng.
// Dựng node một lần; đổi tầng / đổi lớp chỉ ghi thuộc tính visibility, không vẽ lại.

import { sanitizeCssColor } from '../core/sanitize.js';
import { axisBubble, dimensionLine, doorSymbol, elevationMark, furnitureSymbol, northArrow, windowSymbol } from './cadSymbols.js';
import { mix } from './color.js';
import { clamp, percentToPx, roomAreaLabel } from './geometry.js';
import { el, group, line, rect, text } from './svg.js';

export const PLAN_BOX = Object.freeze({ ox: 140, oy: 100, size: 480, width: 800, height: 660 });

export function planToPx(xPercent, yPercent) {
  return {
    x: PLAN_BOX.ox + percentToPx(xPercent, PLAN_BOX.size),
    y: PLAN_BOX.oy + percentToPx(yPercent, PLAN_BOX.size)
  };
}

export function pxToPlan(px, py) {
  return {
    x: clamp(((px - PLAN_BOX.ox) / PLAN_BOX.size) * 100, 0, 100),
    y: clamp(((py - PLAN_BOX.oy) / PLAN_BOX.size) * 100, 0, 100)
  };
}

const LAYERS = ['grid', 'dims', 'furniture', 'annotations'];

function axisGrid(geometry) {
  const { ox, oy, size } = PLAN_BOX;
  const children = [];
  geometry.grid.cols.forEach((label, index) => {
    const x = ox + (size / (geometry.grid.cols.length - 1 || 1)) * index;
    children.push(line(x, oy - 26, x, oy + size + 16, { class: 'cad-axis__line' }));
    children.push(axisBubble(x, oy - 40, label));
  });
  geometry.grid.rows.forEach((label, index) => {
    const y = oy + (size / (geometry.grid.rows.length - 1 || 1)) * index;
    children.push(line(ox - 26, y, ox + size + 16, y, { class: 'cad-axis__line' }));
    children.push(axisBubble(ox - 74, y, label));
  });
  return group({ class: 'cad-layer', 'data-layer': 'grid' }, children);
}

function edges(values) {
  const unique = [...new Set(values.map((value) => Math.round(value * 10) / 10))].sort((a, b) => a - b);
  if (unique.length <= 7) return unique;
  return unique.filter((_, index) => index % 2 === 0 || index === unique.length - 1);
}

function segmentDims(rooms, geometry) {
  const { ox, oy, size } = PLAN_BOX;
  const xs = edges(rooms.flatMap((room) => [room.x, room.x + room.w]));
  const ys = edges(rooms.flatMap((room) => [room.y, room.y + room.h]));
  const children = [];
  for (let index = 0; index < xs.length - 1; index += 1) {
    const a = ox + percentToPx(xs[index], size);
    const b = ox + percentToPx(xs[index + 1], size);
    const meters = ((xs[index + 1] - xs[index]) / 100) * geometry.site.width;
    children.push(dimensionLine(a, oy + size, b, oy + size, `${meters.toFixed(2)}`, { offset: 20, side: 'bottom' }));
  }
  for (let index = 0; index < ys.length - 1; index += 1) {
    const a = oy + percentToPx(ys[index], size);
    const b = oy + percentToPx(ys[index + 1], size);
    const meters = ((ys[index + 1] - ys[index]) / 100) * geometry.site.depth;
    children.push(dimensionLine(ox, a, ox, b, `${meters.toFixed(2)}`, { offset: 20, side: 'left' }));
  }
  return children;
}

function openingsFor(room, geometry, openings) {
  const doorPx = (1 / geometry.site.width) * PLAN_BOX.size;
  const windowPx = (1.6 / geometry.site.width) * PLAN_BOX.size;
  return openings.filter((opening) => opening.room === room.id).map((opening) => {
    const horizontal = opening.wall === 'top' || opening.wall === 'bottom';
    const along = horizontal
      ? room.x + (clamp(opening.offset, 8, 92) / 100) * room.w
      : room.y + (clamp(opening.offset, 8, 92) / 100) * room.h;
    const edge = opening.wall === 'top' ? room.y
      : opening.wall === 'bottom' ? room.y + room.h
        : opening.wall === 'left' ? room.x : room.x + room.w;
    const point = horizontal ? planToPx(along, edge) : planToPx(edge, along);
    return opening.type === 'door'
      ? doorSymbol(point.x - (horizontal ? doorPx / 2 : 0), point.y - (horizontal ? 0 : doorPx / 2), doorPx, horizontal ? 'h' : 'v')
      : windowSymbol(point.x - (horizontal ? windowPx / 2 : 0), point.y - (horizontal ? 0 : windowPx / 2), windowPx, horizontal ? 'h' : 'v');
  });
}

function levelGroup(level, geometry, kind) {
  const rooms = geometry.rooms.filter((room) => room.level === level.id);
  const children = [];
  rooms.forEach((room) => {
    const box = {
      x: PLAN_BOX.ox + percentToPx(room.x, PLAN_BOX.size),
      y: PLAN_BOX.oy + percentToPx(room.y, PLAN_BOX.size),
      w: percentToPx(room.w, PLAN_BOX.size),
      h: percentToPx(room.h, PLAN_BOX.size)
    };
    const fill = mix(sanitizeCssColor(room.color) || '#d9b48f', '#ffffff', 0.74);
    if (kind === 'walls') {
      children.push(rect(box.x, box.y, box.w, box.h, {
        class: 'cad-room', 'data-room': room.id, fill, stroke: '#3c4d57', 'stroke-width': 1.1, rx: 1
      }));
      children.push(...openingsFor(room, geometry, geometry.openings));
    }
    if (kind === 'furniture') children.push(furnitureSymbol(room.type, box.x, box.y, box.w, box.h));
    if (kind === 'annotations') {
      children.push(text(box.x + box.w / 2, box.y + box.h / 2 - 2, room.name, {
        class: 'cad-room__name', 'text-anchor': 'middle', 'font-size': 10.5, fill: '#16262e', 'font-weight': 600
      }));
      children.push(text(box.x + box.w / 2, box.y + box.h / 2 + 11, roomAreaLabel(room), {
        class: 'cad-room__area', 'text-anchor': 'middle', 'font-size': 9, fill: '#5d6f78'
      }));
    }
  });
  if (kind === 'dims') return group({ 'data-level': level.id }, segmentDims(rooms, geometry));
  return group({ 'data-level': level.id }, children);
}

function titleBlock(project, geometry, level) {
  const { width } = PLAN_BOX;
  const x = width - 168;
  const lines = [
    ['Công trình', String(project?.name || '—').slice(0, 24)],
    ['Phong cách', geometry.shell.style],
    ['Cao độ', `${level.name} · +${level.elevation.toFixed(2)}m`],
    ['Tỉ lệ', '1 : 100'],
    ['Khổ đất', `${geometry.site.width} × ${geometry.site.depth} m`]
  ];
  return group({ class: 'cad-titleblock' }, [
    rect(x, 430, 156, 132, { fill: '#fdfbf7', stroke: '#3c4d57', 'stroke-width': 1 }),
    text(x + 10, 450, 'HỒ SƠ MẶT BẰNG', { 'font-size': 10, 'font-weight': 700, fill: '#16262e' }),
    ...lines.flatMap(([label, value], index) => [
      text(x + 10, 472 + index * 18, label, { 'font-size': 8.5, fill: '#6d7f88' }),
      text(x + 62, 472 + index * 18, value, { 'font-size': 9, fill: '#16262e' })
    ])
  ]);
}

/** Dựng mặt bằng CAD đầy đủ, trả về bộ điều khiển cập nhật theo trạng thái. */
export function createCadPlan(svg, { project, geometry }) {
  svg.setAttribute('viewBox', `0 0 ${PLAN_BOX.width} ${PLAN_BOX.height}`);
  svg.classList.add('cad-plan');
  const { ox, oy, size } = PLAN_BOX;
  const roomNodes = new Map();

  const wallLayer = group({ class: 'cad-layer', 'data-layer': 'walls' }, [
    rect(ox - 4, oy - 4, size + 8, size + 8, { fill: 'none', stroke: '#22333d', 'stroke-width': 6 }),
    ...geometry.levels.map((level) => levelGroup(level, geometry, 'walls'))
  ]);
  const furnitureLayer = group({ class: 'cad-layer', 'data-layer': 'furniture' },
    geometry.levels.map((level) => levelGroup(level, geometry, 'furniture')));
  const annotationLayer = group({ class: 'cad-layer', 'data-layer': 'annotations' }, [
    ...geometry.levels.map((level) => levelGroup(level, geometry, 'annotations')),
    northArrow(PLAN_BOX.width - 90, 140),
    elevationMark(ox + size + 26, oy + 40, `+${geometry.levels[0].elevation.toFixed(2)}`),
    titleBlock(project, geometry, geometry.levels[0])
  ]);
  const dimLayer = group({ class: 'cad-layer', 'data-layer': 'dims' }, [
    ...geometry.levels.map((level) => levelGroup(level, geometry, 'dims')),
    dimensionLine(ox, oy + size, ox + size, oy + size, `${geometry.site.width.toFixed(2)} m`, { offset: 46, side: 'bottom' }),
    dimensionLine(ox, oy, ox, oy + size, `${geometry.site.depth.toFixed(2)} m`, { offset: 46, side: 'left' })
  ]);

  svg.append(axisGrid(geometry), wallLayer, furnitureLayer, dimLayer, annotationLayer);
  svg.querySelectorAll('.cad-room').forEach((node) => roomNodes.set(node.dataset.room, node));

  const layers = { grid: svg.querySelector('[data-layer="grid"]'), dims: dimLayer, furniture: furnitureLayer, annotations: annotationLayer };

  function update(state) {
    LAYERS.forEach((name) => {
      layers[name]?.setAttribute('visibility', state.layers?.[name] === false ? 'hidden' : 'visible');
    });
    svg.querySelectorAll('[data-level]').forEach((node) => {
      const visible = state.level === 'all' || state.level === node.dataset.level;
      node.setAttribute('visibility', visible ? 'visible' : 'hidden');
    });
    const activeLevel = geometry.levels.find((level) => level.id === state.level) || geometry.levels[0];
    const block = svg.querySelector('.cad-titleblock');
    const values = block?.querySelectorAll('text') || [];
    if (values[6]) values[6].textContent = `${activeLevel.name} · +${activeLevel.elevation.toFixed(2)}m`;
  }

  function setRoomState(roomId, { selected = false, flagged = false } = {}) {
    const node = roomNodes.get(roomId);
    if (!node) return;
    node.classList.toggle('is-selected', selected);
    node.classList.toggle('is-flagged', flagged);
  }

  function roomAt(xPercent, yPercent, levelId) {
    return geometry.rooms.find((room) => (levelId === 'all' || room.level === levelId)
      && xPercent >= room.x && xPercent <= room.x + room.w
      && yPercent >= room.y && yPercent <= room.y + room.h) || null;
  }

  function pinCoords() {
    const coords = new Map();
    geometry.rooms.forEach((room) => coords.set(room.id, planToPx(room.x + room.w / 2, room.y + room.h / 2)));
    return coords;
  }

  return { update, setRoomState, roomAt, pinCoords, element: svg };
}
