// Bộ vẽ mặt (polygon) + nhãn dùng chung cho phối cảnh và mặt cắt.
// Nguyên tắc 60fps: chỉ ghi thuộc tính tọa độ mỗi khung hình, không innerHTML,
// và chỉ sắp xếp lại node khi thứ tự độ sâu thực sự đổi.

import { poly3dPoints, project3dPoint } from './camera3d.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

function createNode(tag, attrs = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, String(value)));
  return node;
}

export function createScene(svg) {
  const faceLayer = createNode('g', { class: 'scene__faces' });
  const labelLayer = createNode('g', { class: 'scene__labels' });
  svg.append(faceLayer, labelLayer);

  const faces = new Map();
  const labels = new Map();
  let orderSignature = '';

  function setFaces(descriptors) {
    const incoming = new Set();
    descriptors.forEach((face) => {
      incoming.add(face.id);
      let entry = faces.get(face.id);
      if (!entry) {
        entry = { node: createNode('polygon', { 'data-face-id': face.id }), points: '', visible: null };
        faces.set(face.id, entry);
        faceLayer.append(entry.node);
      }
      entry.face = face;
      const node = entry.node;
      node.setAttribute('fill', face.fill);
      node.setAttribute('stroke', face.stroke || 'none');
      node.setAttribute('stroke-width', String(face.strokeWidth ?? 0.6));
      node.setAttribute('stroke-linejoin', 'round');
      node.setAttribute('class', `scene-face scene-face--${face.role || 'shell'}`);
      if (face.room) node.setAttribute('data-room', face.room);
      if (face.level) node.setAttribute('data-level', face.level);
      if (face.title) {
        node.setAttribute('tabindex', '0');
        node.setAttribute('role', 'img');
        node.setAttribute('aria-label', face.title);
      }
    });
    [...faces.keys()].forEach((id) => {
      if (incoming.has(id)) return;
      faces.get(id).node.remove();
      faces.delete(id);
    });
    orderSignature = '';
  }

  function setLabels(descriptors) {
    const incoming = new Set();
    descriptors.forEach((label) => {
      incoming.add(label.id);
      let entry = labels.get(label.id);
      if (!entry) {
        entry = { node: createNode('text', { class: 'scene-label', 'text-anchor': 'middle' }), visible: null };
        labels.set(label.id, entry);
        labelLayer.append(entry.node);
      }
      entry.label = label;
      entry.node.textContent = label.text;
      entry.node.setAttribute('font-size', String(label.size || 11));
      entry.node.setAttribute('fill', label.fill || '#1d2b33');
    });
    [...labels.keys()].forEach((id) => {
      if (incoming.has(id)) return;
      labels.get(id).node.remove();
      labels.delete(id);
    });
  }

  function render(camera, view) {
    const projected = [];
    faces.forEach((entry, id) => {
      const face = entry.face;
      const result = poly3dPoints(face.points, camera, view);
      const visible = face.visible !== false;
      if (entry.points !== result.points) {
        entry.node.setAttribute('points', result.points);
        entry.points = result.points;
      }
      if (entry.visible !== visible) {
        entry.node.setAttribute('visibility', visible ? 'visible' : 'hidden');
        entry.visible = visible;
      }
      if (entry.opacity !== (face.opacity ?? 1)) {
        entry.opacity = face.opacity ?? 1;
        entry.node.setAttribute('opacity', String(entry.opacity));
      }
      projected.push({ id, face, ...result });
    });

    projected.sort((a, b) => b.depth - a.depth);
    const signature = projected.map((item) => item.id).join('|');
    if (signature !== orderSignature) {
      projected.forEach((item) => faceLayer.append(faces.get(item.id).node));
      orderSignature = signature;
    }

    const anchors = new Map();
    labels.forEach((entry, id) => {
      const label = entry.label;
      const point = project3dPoint(label.at, camera, view);
      const visible = label.visible !== false;
      entry.node.setAttribute('x', point.x.toFixed(2));
      entry.node.setAttribute('y', point.y.toFixed(2));
      if (entry.visible !== visible) {
        entry.node.setAttribute('visibility', visible ? 'visible' : 'hidden');
        entry.visible = visible;
      }
      anchors.set(id, point);
    });
    projected.forEach((item) => anchors.set(item.id, { x: item.cx, y: item.cy, depth: item.depth }));
    return anchors;
  }

  function dispose() {
    faces.clear();
    labels.clear();
    faceLayer.remove();
    labelLayer.remove();
  }

  return { setFaces, setLabels, render, dispose, faceLayer, labelLayer };
}
