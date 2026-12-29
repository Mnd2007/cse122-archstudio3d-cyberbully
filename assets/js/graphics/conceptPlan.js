// Mặt bằng Concept dạng SVG nhiều lớp (lưới / khối / nhãn), keyed theo data-block-id.
// Kéo thả chỉ ghi x/y/width/height + transform, không vẽ lại innerHTML; snap theo px thực của khung.

import { blockAt, blockKey } from '../core/blocks.js';
import { sanitizeCssColor, sanitizeText } from '../core/sanitize.js';
import { clamp, snapPercent } from './geometry.js';
import { el, group } from './svg.js';

export const PLAN_VIEW = Object.freeze({ width: 1000, height: 600 });
const MIN_SIZE = 5;
const HANDLE = 16;
let planSequence = 0;

export function createConceptPlan(svg, {
  mode = 'readonly',
  scope,
  gridSizePx = 20,
  snap = true,
  onSelect = () => {},
  onPatch = () => {},
  onCommit = () => {},
  onRemove = () => {}
}) {
  planSequence += 1;
  const gridId = `concept-grid-${planSequence}`;
  const edit = mode === 'edit';
  let blocks = [];
  let selectedKey = null;
  let flagged = new Set();
  let snapOn = snap;
  let grid = gridSizePx;
  let drag = null;
  const nodes = new Map();

  svg.setAttribute('viewBox', `0 0 ${PLAN_VIEW.width} ${PLAN_VIEW.height}`);
  svg.classList.add('concept-plan', `concept-plan--${mode}`);
  const defs = el('defs');
  const pattern = el('pattern', { id: gridId, patternUnits: 'userSpaceOnUse', width: 40, height: 40 });
  pattern.append(el('path', { d: 'M 40 0 H 0 V 40', fill: 'none', class: 'concept-plan__grid-line' }));
  defs.append(pattern);
  const gridLayer = group({ 'data-layer': 'grid' }, [el('rect', { x: 0, y: 0, width: PLAN_VIEW.width, height: PLAN_VIEW.height, fill: `url(#${gridId})` })]);
  const blockLayer = group({ 'data-layer': 'blocks' });
  svg.append(defs, gridLayer, blockLayer);

  /** Kích thước CSS thực của khung; fallback theo viewBox khi trang ẩn (rect = 0). */
  function surfaceSize() {
    const rect = svg.getBoundingClientRect();
    return { width: rect.width || PLAN_VIEW.width, height: rect.height || PLAN_VIEW.height, left: rect.left, top: rect.top };
  }

  function pointToPercent(clientX, clientY) {
    const size = surfaceSize();
    return {
      x: clamp(((clientX - size.left) / size.width) * 100, 0, 100),
      y: clamp(((clientY - size.top) / size.height) * 100, 0, 100)
    };
  }

  function snapAxis(percent, axis) {
    if (!snapOn) return Math.round(percent * 100) / 100;
    const size = surfaceSize();
    const snapped = snapPercent(percent, grid, axis === 'x' ? size.width : size.height);
    return Math.round(snapped * 100) / 100;
  }

  function gridStep(axis) {
    const size = surfaceSize();
    const px = axis === 'x' ? size.width : size.height;
    return Math.max(0.5, Math.round((grid / px) * 1000) / 10);
  }

  function createNode(key) {
    const shape = el('rect', { class: 'concept-plan__shape', rx: 2 });
    const label = el('text', { class: 'concept-plan__label', 'font-size': 13 });
    const handle = edit ? el('rect', { class: 'concept-plan__handle', width: HANDLE, height: HANDLE, rx: 2 }) : null;
    const node = group({
      class: 'concept-plan__block',
      'data-block-id': key,
      tabindex: edit ? '0' : '-1',
      role: 'button'
    }, [shape, label, handle]);
    const entry = { node, shape, label, handle, color: null, text: null };
    nodes.set(key, entry);
    blockLayer.append(node);
    return entry;
  }

  function setBlocks(nextBlocks) {
    blocks = Array.isArray(nextBlocks) ? nextBlocks : [];
    const incoming = new Set();
    blocks.forEach((block, index) => {
      const key = blockKey(block, index);
      incoming.add(key);
      const entry = nodes.get(key) || createNode(key);
      entry.block = block;
      const color = sanitizeCssColor(block.color) || '#d9b48f';
      if (entry.color !== color) {
        entry.color = color;
        entry.shape.setAttribute('fill', color);
      }
      const text = sanitizeText(block.label, { maxLength: 24 }) || 'Khối';
      if (entry.text !== text) {
        entry.text = text;
        entry.label.textContent = text;
      }
      entry.node.setAttribute('aria-label', `${text}: X ${block.x}%, Y ${block.y}%, rộng ${block.w}%, cao ${block.h}%`);
      entry.node.classList.toggle('is-selected', key === selectedKey);
      entry.node.classList.toggle('is-flagged', flagged.has(key));
    });
    [...nodes.keys()].forEach((key) => {
      if (incoming.has(key)) return;
      nodes.get(key).node.remove();
      nodes.delete(key);
    });
    place();
  }

  /** Chỉ ghi thuộc tính tọa độ — dùng cho mọi khung hình kéo thả. */
  function place() {
    nodes.forEach((entry) => {
      const block = entry.block;
      if (!block) return;
      const x = (block.x / 100) * PLAN_VIEW.width;
      const y = (block.y / 100) * PLAN_VIEW.height;
      const width = (block.w / 100) * PLAN_VIEW.width;
      const height = (block.h / 100) * PLAN_VIEW.height;
      entry.shape.setAttribute('x', x.toFixed(2));
      entry.shape.setAttribute('y', y.toFixed(2));
      entry.shape.setAttribute('width', Math.max(1, width).toFixed(2));
      entry.shape.setAttribute('height', Math.max(1, height).toFixed(2));
      entry.label.setAttribute('x', (x + 8).toFixed(2));
      entry.label.setAttribute('y', (y + 18).toFixed(2));
      if (entry.handle) {
        entry.handle.setAttribute('x', (x + width - HANDLE / 2).toFixed(2));
        entry.handle.setAttribute('y', (y + height - HANDLE / 2).toFixed(2));
      }
    });
  }

  function resize() {
    const size = surfaceSize();
    const cellX = (grid / size.width) * PLAN_VIEW.width;
    const cellY = (grid / size.height) * PLAN_VIEW.height;
    pattern.setAttribute('width', cellX.toFixed(2));
    pattern.setAttribute('height', cellY.toFixed(2));
    pattern.firstChild.setAttribute('d', `M ${cellX.toFixed(2)} 0 H 0 V ${cellY.toFixed(2)}`);
    place();
  }

  function setSelected(key) {
    selectedKey = key;
    nodes.forEach((entry, nodeKey) => entry.node.classList.toggle('is-selected', nodeKey === key));
  }

  function flagBlocks(keys) {
    flagged = new Set(Array.isArray(keys) ? keys : []);
    nodes.forEach((entry, key) => entry.node.classList.toggle('is-flagged', flagged.has(key)));
  }

  function keyAt(clientX, clientY) {
    const point = pointToPercent(clientX, clientY);
    const block = blockAt(blocks, point.x, point.y);
    return block ? blockKey(block, blocks.indexOf(block)) : null;
  }

  /** Tọa độ % → đơn vị viewBox, để đặt pin/lớp phủ lên đúng khối. */
  function percentToViewBox(x, y) {
    return { x: (clamp(x, 0, 100) / 100) * PLAN_VIEW.width, y: (clamp(y, 0, 100) / 100) * PLAN_VIEW.height };
  }

  if (edit) {
    const applyDrag = (event) => {
      if (!drag) return;
      const size = surfaceSize();
      const deltaX = ((event.clientX - drag.clientX) / size.width) * 100;
      const deltaY = ((event.clientY - drag.clientY) / size.height) * 100;
      const origin = drag.origin;
      const patch = drag.mode === 'move'
        ? {
          x: clamp(snapAxis(origin.x + deltaX, 'x'), 0, 100 - origin.w),
          y: clamp(snapAxis(origin.y + deltaY, 'y'), 0, 100 - origin.h)
        }
        : {
          w: clamp(snapAxis(origin.w + deltaX, 'x'), MIN_SIZE, 100 - origin.x),
          h: clamp(snapAxis(origin.h + deltaY, 'y'), MIN_SIZE, 100 - origin.y)
        };
      onPatch(drag.key, patch);
    };
    const move = scope.throttleFrame(applyDrag);

    scope.delegate(blockLayer, 'pointerdown', '[data-block-id]', (event, node) => {
      event.preventDefault();
      const key = node.dataset.blockId;
      const entry = nodes.get(key);
      if (!entry?.block) return;
      const resizing = Boolean(event.target.closest('.concept-plan__handle'));
      drag = { key, mode: resizing ? 'resize' : 'move', clientX: event.clientX, clientY: event.clientY, origin: { ...entry.block } };
      svg.setPointerCapture?.(event.pointerId);
      svg.classList.add('is-grabbing');
      setSelected(key);
      onSelect(key);
    });
    scope.on(svg, 'pointermove', move);
    const finish = (event) => {
      if (!drag) return;
      const key = drag.key;
      applyDrag(event);
      drag = null;
      svg.classList.remove('is-grabbing');
      if (svg.hasPointerCapture?.(event.pointerId)) svg.releasePointerCapture(event.pointerId);
      onCommit(key);
    };
    scope.on(svg, 'pointerup', finish);
    scope.on(svg, 'pointercancel', finish);

    scope.delegate(blockLayer, 'keydown', '[data-block-id]', (event, node) => {
      const key = node.dataset.blockId;
      const entry = nodes.get(key);
      if (!entry?.block) return;
      const block = entry.block;
      const fine = event.shiftKey ? 1 : gridStep('x');
      const fineY = event.shiftKey ? 1 : gridStep('y');
      const moves = {
        ArrowLeft: { x: clamp(block.x - fine, 0, 100 - block.w) },
        ArrowRight: { x: clamp(block.x + fine, 0, 100 - block.w) },
        ArrowUp: { y: clamp(block.y - fineY, 0, 100 - block.h) },
        ArrowDown: { y: clamp(block.y + fineY, 0, 100 - block.h) }
      };
      if (moves[event.key]) {
        event.preventDefault();
        setSelected(key);
        onPatch(key, moves[event.key]);
        onCommit(key);
      } else if (event.key === 'Delete' || event.key === 'Backspace') {
        event.preventDefault();
        onRemove(key);
      }
    });
  }

  scope.delegate(blockLayer, 'click', '[data-block-id]', (event, node) => {
    setSelected(node.dataset.blockId);
    onSelect(node.dataset.blockId);
  });

  scope.on(svg, 'click', (event) => {
    if (event.target.closest('[data-block-id]')) return;
    setSelected(null);
    onSelect(null);
  });

  scope.onDispose(() => {
    nodes.clear();
    svg.replaceChildren();
  });

  resize();

  return {
    element: svg,
    setBlocks,
    place,
    resize,
    setSelected,
    flagBlocks,
    focus(key) { nodes.get(key)?.node.focus?.(); },
    keyAt,
    pointToPercent,
    percentToViewBox,
    snapAxis,
    setSnap(value) { snapOn = Boolean(value); },
    setGridSize(value) { grid = clamp(value, 4, 100); resize(); },
    getBlocks: () => blocks
  };
}