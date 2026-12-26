// Tab "Bảng thông số": thông số hình học, bảng phòng, tầng và vật liệu của công trình.

import { sanitizeCssColor } from '../core/sanitize.js';
import { roomAreaLabel } from '../graphics/geometry.js';

function cell(row, value, className = '') {
  const node = document.createElement('td');
  if (className) node.className = className;
  node.textContent = String(value);
  row.append(node);
  return node;
}

function table(caption, headers, rows) {
  const wrapper = document.createElement('div');
  wrapper.className = 'viewer-specs__block';
  const title = document.createElement('h4');
  title.textContent = caption;
  const node = document.createElement('table');
  node.className = 'viewer-table';
  const head = document.createElement('thead');
  const headRow = document.createElement('tr');
  headers.forEach((label) => {
    const th = document.createElement('th');
    th.scope = 'col';
    th.textContent = label;
    headRow.append(th);
  });
  head.append(headRow);
  const body = document.createElement('tbody');
  rows.forEach((values) => {
    const row = document.createElement('tr');
    values.forEach((value) => cell(row, value));
    body.append(row);
  });
  node.append(head, body);
  wrapper.append(title, node);
  return wrapper;
}

export function renderSpecsTable(host, { project, geometry, derived, materials = [] }) {
  host.replaceChildren();
  const summary = document.createElement('div');
  summary.className = 'viewer-specs__summary';
  [
    ['Khổ đất', `${geometry.site.width} × ${geometry.site.depth} m`],
    ['Hướng', geometry.site.orientation],
    ['Số tầng', geometry.levels.length],
    ['Số phòng', geometry.rooms.length],
    ['Chiều cao', geometry.shell.heightLabel],
    ['Mái', geometry.shell.roofType],
    ['Diện tích sàn', `${Number(project.area || 0).toLocaleString('vi-VN')} m²`],
    ['Lỗ mở', geometry.openings.length]
  ].forEach(([label, value]) => {
    const item = document.createElement('div');
    item.className = 'viewer-specs__chip';
    const key = document.createElement('span');
    key.textContent = label;
    const val = document.createElement('strong');
    val.textContent = String(value);
    item.append(key, val);
    summary.append(item);
  });
  host.append(summary);

  if (derived) {
    const notice = document.createElement('p');
    notice.className = 'viewer-specs__notice';
    notice.textContent = 'Công trình chưa có dữ liệu geometry trong db.json — hình học được sinh tự động từ diện tích và phong cách (deriveGeometry).';
    host.append(notice);
  }

  host.append(table('Cao độ tầng', ['Tầng', 'Cao độ (m)', 'Chiều cao (m)', 'Số phòng'],
    geometry.levels.map((level) => [
      level.name,
      level.elevation.toFixed(2),
      level.height.toFixed(2),
      geometry.rooms.filter((room) => room.level === level.id).length
    ])));

  host.append(table('Bảng phòng (% khung mặt bằng)', ['Phòng', 'Tầng', 'x', 'y', 'w', 'h', 'Diện tích'],
    geometry.rooms.map((room) => [
      room.name,
      geometry.levels.find((level) => level.id === room.level)?.name || room.level,
      room.x, room.y, room.w, room.h,
      roomAreaLabel(room)
    ])));

  const palette = document.createElement('div');
  palette.className = 'viewer-specs__block';
  const paletteTitle = document.createElement('h4');
  paletteTitle.textContent = 'Bảng màu vật liệu';
  const swatches = document.createElement('div');
  swatches.className = 'viewer-specs__palette';
  geometry.palette.forEach((color) => {
    const safe = sanitizeCssColor(color);
    if (!safe) return;
    const chip = document.createElement('span');
    chip.className = 'viewer-swatch';
    chip.style.backgroundColor = safe;
    chip.textContent = safe;
    swatches.append(chip);
  });
  palette.append(paletteTitle, swatches);
  host.append(palette);

  if (materials.length) {
    host.append(table('Vật liệu tham chiếu', ['Vật liệu', 'Nhóm', 'Đơn giá'],
      materials.map((material) => [
        material.name,
        material.type || '—',
        `${Number(material.price || 0).toLocaleString('vi-VN')} đ/${material.unit || 'm²'}`
      ])));
  }
}
