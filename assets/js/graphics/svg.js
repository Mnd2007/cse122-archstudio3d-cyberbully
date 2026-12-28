// Tiện ích tạo node SVG an toàn: chỉ setAttribute/textContent, không nội suy HTML.

const SVG_NS = 'http://www.w3.org/2000/svg';

export function el(tag, attrs = {}, text = null) {
  const node = document.createElementNS(SVG_NS, tag);
  Object.entries(attrs).forEach(([key, value]) => {
    if (value === null || value === undefined || value === false) return;
    node.setAttribute(key, String(value));
  });
  if (text !== null && text !== undefined) node.textContent = String(text);
  return node;
}

export function group(attrs = {}, children = []) {
  const node = el('g', attrs);
  children.forEach((child) => child && node.append(child));
  return node;
}

export function line(x1, y1, x2, y2, attrs = {}) {
  return el('line', { x1, y1, x2, y2, ...attrs });
}

export function rect(x, y, w, h, attrs = {}) {
  return el('rect', { x, y, width: w, height: h, ...attrs });
}

export function text(x, y, content, attrs = {}) {
  return el('text', { x, y, ...attrs }, content);
}

/** Xuất SVG đang hiển thị (đúng trạng thái camera/lớp) thành tệp tải xuống. */
export function downloadSvg(svg, filename) {
  const source = new XMLSerializer().serializeToString(svg);
  const blob = new Blob([`<?xml version="1.0" encoding="UTF-8"?>\n${source}`], { type: 'image/svg+xml' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
