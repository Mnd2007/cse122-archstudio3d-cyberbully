// Ký hiệu CAD: cửa đi, cửa sổ, nội thất, tuyến kích thước, bong bóng trục, mũi tên Bắc.

import { el, group, line, rect, text } from './svg.js';

const INK = '#22333d';
const SOFT = '#6d7f88';

/** Cửa đi: cánh + cung mở 90°. orientation 'h' nằm trên tường ngang, 'v' trên tường dọc. */
export function doorSymbol(x, y, size, orientation = 'h') {
  const leaf = orientation === 'h'
    ? line(x, y, x, y - size, { stroke: INK, 'stroke-width': 1.4 })
    : line(x, y, x + size, y, { stroke: INK, 'stroke-width': 1.4 });
  const arc = el('path', {
    d: orientation === 'h'
      ? `M ${x} ${y - size} A ${size} ${size} 0 0 1 ${x + size} ${y}`
      : `M ${x + size} ${y} A ${size} ${size} 0 0 0 ${x} ${y + size}`,
    fill: 'none',
    stroke: SOFT,
    'stroke-width': 0.9,
    'stroke-dasharray': '3 2'
  });
  return group({ class: 'cad-symbol cad-symbol--door' }, [leaf, arc]);
}

/** Cửa sổ: ba nét song song trong lòng tường. */
export function windowSymbol(x, y, length, orientation = 'h') {
  const offsets = [-2.4, 0, 2.4];
  const lines = offsets.map((offset) => (orientation === 'h'
    ? line(x, y + offset, x + length, y + offset, { stroke: INK, 'stroke-width': offset === 0 ? 1.4 : 0.8 })
    : line(x + offset, y, x + offset, y + length, { stroke: INK, 'stroke-width': offset === 0 ? 1.4 : 0.8 })));
  return group({ class: 'cad-symbol cad-symbol--window' }, lines);
}

export function furnitureSymbol(type, x, y, w, h) {
  const stroke = { stroke: SOFT, 'stroke-width': 0.9, fill: 'none' };
  const shapes = [];
  const cx = x + w / 2;
  const cy = y + h / 2;
  const fit = (ratioW, ratioH) => ({ fw: w * ratioW, fh: h * ratioH });

  if (type === 'bedroom') {
    const { fw, fh } = fit(0.56, 0.66);
    shapes.push(rect(cx - fw / 2, cy - fh / 2, fw, fh, { ...stroke, rx: 2 }));
    shapes.push(line(cx - fw / 2, cy - fh / 2 + fh * 0.24, cx + fw / 2, cy - fh / 2 + fh * 0.24, stroke));
  } else if (type === 'living-room') {
    const { fw, fh } = fit(0.62, 0.26);
    shapes.push(rect(cx - fw / 2, cy - fh / 2, fw, fh, { ...stroke, rx: 2 }));
    shapes.push(rect(cx - fw * 0.22, cy + fh * 0.7, fw * 0.44, fh * 0.6, { ...stroke, rx: 1 }));
  } else if (type === 'kitchen') {
    const { fw, fh } = fit(0.7, 0.22);
    shapes.push(rect(x + w * 0.12, y + h * 0.12, fw, fh, stroke));
    shapes.push(el('circle', { cx: x + w * 0.26, cy: y + h * 0.12 + fh / 2, r: Math.min(fh, fw) * 0.22, ...stroke }));
    [0.55, 0.68].forEach((ratio) => {
      shapes.push(el('circle', { cx: x + w * ratio, cy: y + h * 0.12 + fh / 2, r: Math.min(fh, fw) * 0.16, ...stroke }));
    });
  } else if (type === 'bath') {
    shapes.push(el('circle', { cx: x + w * 0.3, cy: cy, r: Math.min(w, h) * 0.16, ...stroke }));
    shapes.push(rect(x + w * 0.55, y + h * 0.24, w * 0.26, h * 0.4, { ...stroke, rx: 2 }));
  } else if (type === 'hall') {
    const { fw, fh } = fit(0.5, 0.6);
    shapes.push(rect(cx - fw / 2, cy - fh / 2, fw, fh, stroke));
    for (let step = 1; step < 6; step += 1) {
      const yy = cy - fh / 2 + (fh / 6) * step;
      shapes.push(line(cx - fw / 2, yy, cx + fw / 2, yy, stroke));
    }
  } else if (type === 'terrace' || type === 'garden') {
    shapes.push(el('circle', { cx, cy, r: Math.min(w, h) * 0.22, ...stroke }));
    shapes.push(el('circle', { cx, cy, r: Math.min(w, h) * 0.1, ...stroke }));
  } else {
    const { fw, fh } = fit(0.58, 0.4);
    shapes.push(rect(cx - fw / 2, cy - fh / 2, fw, fh, stroke));
    shapes.push(line(cx - fw / 2, cy - fh / 2, cx + fw / 2, cy + fh / 2, stroke));
  }
  return group({ class: 'cad-symbol cad-symbol--furniture' }, shapes);
}

/** Tuyến kích thước 2 lớp: đường chính, gạch xiên 45° và nhãn có nền. */
export function dimensionLine(x1, y1, x2, y2, label, { offset = 18, side = 'bottom' } = {}) {
  const horizontal = Math.abs(y2 - y1) < 0.01;
  const shift = side === 'bottom' || side === 'right' ? offset : -offset;
  const ax = horizontal ? x1 : x1 + shift;
  const ay = horizontal ? y1 + shift : y1;
  const bx = horizontal ? x2 : x2 + shift;
  const by = horizontal ? y2 + shift : y2;
  const tick = 4;
  const children = [
    line(ax, ay, bx, by, { stroke: SOFT, 'stroke-width': 0.8 }),
    line(ax - tick, ay + tick, ax + tick, ay - tick, { stroke: INK, 'stroke-width': 1 }),
    line(bx - tick, by + tick, bx + tick, by - tick, { stroke: INK, 'stroke-width': 1 })
  ];
  if (horizontal) {
    children.push(line(x1, y1, ax, ay + 3, { stroke: SOFT, 'stroke-width': 0.5 }));
    children.push(line(x2, y2, bx, by + 3, { stroke: SOFT, 'stroke-width': 0.5 }));
  } else {
    children.push(line(x1, y1, ax + 3, ay, { stroke: SOFT, 'stroke-width': 0.5 }));
    children.push(line(x2, y2, bx + 3, by, { stroke: SOFT, 'stroke-width': 0.5 }));
  }
  children.push(text((ax + bx) / 2, (ay + by) / 2 - 4, label, {
    class: 'cad-dim__label',
    'text-anchor': 'middle',
    'font-size': 9.5,
    fill: INK,
    stroke: '#fdfbf7',
    'stroke-width': 3,
    'paint-order': 'stroke'
  }));
  return group({ class: 'cad-dim' }, children);
}

export function axisBubble(cx, cy, label) {
  return group({ class: 'cad-axis' }, [
    el('circle', { cx, cy, r: 11, fill: '#fdfbf7', stroke: INK, 'stroke-width': 1 }),
    text(cx, cy + 3.5, label, { 'text-anchor': 'middle', 'font-size': 10, fill: INK, 'font-weight': 600 })
  ]);
}

export function northArrow(cx, cy, radius = 16) {
  return group({ class: 'cad-north' }, [
    el('circle', { cx, cy, r: radius, fill: 'none', stroke: SOFT, 'stroke-width': 0.8 }),
    el('path', { d: `M ${cx} ${cy - radius + 3} L ${cx + 5} ${cy + 5} L ${cx} ${cy + 1} L ${cx - 5} ${cy + 5} Z`, fill: INK }),
    text(cx, cy - radius - 5, 'B', { 'text-anchor': 'middle', 'font-size': 9, fill: INK })
  ]);
}

export function elevationMark(x, y, label) {
  return group({ class: 'cad-elevation' }, [
    el('path', { d: `M ${x} ${y} L ${x + 7} ${y - 7} L ${x + 14} ${y} Z`, fill: 'none', stroke: INK, 'stroke-width': 0.9 }),
    line(x - 6, y, x + 20, y, { stroke: INK, 'stroke-width': 0.9 }),
    text(x + 18, y - 4, label, { 'font-size': 9, fill: INK })
  ]);
}
