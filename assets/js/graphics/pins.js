// Lớp hotspot (pin) dùng chung: readonly cho Khách/Sinh viên, edit cho Giảng viên.
// Node tái sử dụng theo data-pin-id; mỗi khung hình chỉ ghi transform, không vẽ lại.

import { el, group } from './svg.js';
import { sanitizeText } from '../core/sanitize.js';

const KIND_LABEL = { note: 'Ghi chú', deduction: 'Điểm trừ', info: 'Thông tin' };

export function createPinLayer(svg, {
  mode = 'readonly',
  scope,
  tooltipHost,
  toData = () => null,
  onSelect = () => {},
  onAdd = () => {},
  onMove = () => {},
  onRemove = () => {}
}) {
  const layer = el('g', { class: 'pin-layer' });
  svg.append(layer);
  const nodes = new Map();
  let pins = [];
  let dragging = null;
  let activeId = null;
  let suppressClick = false;

  const tooltip = document.createElement('div');
  tooltip.className = 'pin-tooltip';
  tooltip.hidden = true;
  tooltip.setAttribute('role', 'status');
  const tooltipTitle = document.createElement('strong');
  const tooltipBody = document.createElement('span');
  tooltip.append(tooltipTitle, tooltipBody);
  tooltipHost?.append(tooltip);

  function showTooltip(pin, node) {
    if (!tooltipHost) return;
    tooltipTitle.textContent = `${KIND_LABEL[pin.kind] || 'Ghi chú'} · ${sanitizeText(pin.label, { maxLength: 80 })}`;
    tooltipBody.textContent = sanitizeText(pin.note, { maxLength: 400 }) || 'Chưa có nội dung.';
    const box = node.getBoundingClientRect();
    const host = tooltipHost.getBoundingClientRect();
    tooltip.hidden = false;
    tooltip.style.left = `${Math.max(8, box.left - host.left + box.width / 2)}px`;
    tooltip.style.top = `${Math.max(8, box.top - host.top - 12)}px`;
  }

  function hideTooltip() {
    tooltip.hidden = true;
  }

  function setPins(nextPins) {
    pins = Array.isArray(nextPins) ? nextPins : [];
    const incoming = new Set();
    pins.forEach((pin, index) => {
      incoming.add(pin.id);
      let entry = nodes.get(pin.id);
      if (!entry) {
        const marker = el('circle', { r: 9, class: 'map-pin__dot' });
        const order = el('text', { class: 'map-pin__order', 'text-anchor': 'middle', y: 3.4, 'font-size': 9 }, String(index + 1));
        const node = group({
          class: 'map-pin',
          'data-pin-id': pin.id,
          tabindex: '0',
          role: 'button'
        }, [el('circle', { r: 13, class: 'map-pin__halo' }), marker, order]);
        entry = { node, order, kind: null };
        nodes.set(pin.id, entry);
        layer.append(node);
      }
      entry.pin = pin;
      entry.order.textContent = String(index + 1);
      entry.node.setAttribute('aria-label', `${KIND_LABEL[pin.kind] || 'Ghi chú'}: ${sanitizeText(pin.label, { maxLength: 80 })}`);
      if (entry.kind !== pin.kind) {
        entry.kind = pin.kind;
        entry.node.setAttribute('class', `map-pin map-pin--${pin.kind || 'note'}`);
      }
      entry.node.classList.toggle('is-active', pin.id === activeId);
    });
    [...nodes.keys()].forEach((id) => {
      if (incoming.has(id)) return;
      nodes.get(id).node.remove();
      nodes.delete(id);
    });
  }

  /** coords: Map(pinId → {x, y}) theo pixel của bề mặt đang hiển thị. */
  function place(coords) {
    nodes.forEach((entry, id) => {
      const point = coords.get(id);
      if (!point) {
        entry.node.setAttribute('visibility', 'hidden');
        return;
      }
      entry.node.setAttribute('visibility', 'visible');
      entry.node.setAttribute('transform', `translate(${point.x.toFixed(2)} ${point.y.toFixed(2)})`);
    });
  }

  function setActive(id) {
    activeId = id;
    nodes.forEach((entry, pinId) => entry.node.classList.toggle('is-active', pinId === id));
  }

  scope.delegate(layer, 'click', '[data-pin-id]', (event, node) => {
    event.stopPropagation();
    const pin = pins.find((item) => item.id === node.dataset.pinId);
    if (!pin) return;
    setActive(pin.id);
    showTooltip(pin, node);
    onSelect(pin);
  });

  scope.delegate(layer, 'pointerover', '[data-pin-id]', (event, node) => {
    const pin = pins.find((item) => item.id === node.dataset.pinId);
    if (pin) showTooltip(pin, node);
  });
  scope.delegate(layer, 'pointerout', '[data-pin-id]', hideTooltip);
  scope.delegate(layer, 'focusin', '[data-pin-id]', (event, node) => {
    const pin = pins.find((item) => item.id === node.dataset.pinId);
    if (pin) showTooltip(pin, node);
  });
  scope.delegate(layer, 'focusout', '[data-pin-id]', hideTooltip);

  scope.delegate(layer, 'keydown', '[data-pin-id]', (event, node) => {
    const pin = pins.find((item) => item.id === node.dataset.pinId);
    if (!pin) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      setActive(pin.id);
      onSelect(pin);
    }
    if (mode === 'edit' && (event.key === 'Delete' || event.key === 'Backspace')) {
      event.preventDefault();
      hideTooltip();
      onRemove(pin);
    }
  });

  if (mode === 'edit') {
    scope.delegate(layer, 'pointerdown', '[data-pin-id]', (event, node) => {
      event.stopPropagation();
      dragging = node.dataset.pinId;
      svg.setPointerCapture?.(event.pointerId);
      setActive(dragging);
    });
    scope.on(svg, 'pointermove', (event) => {
      if (!dragging) return;
      const data = toData(event.clientX, event.clientY);
      if (data) onMove(dragging, data, false);
    });
    scope.on(svg, 'pointerup', (event) => {
      if (!dragging) return;
      const data = toData(event.clientX, event.clientY);
      const id = dragging;
      dragging = null;
      suppressClick = true;
      if (data) onMove(id, data, true);
    });
    scope.on(svg, 'click', (event) => {
      if (suppressClick) {
        suppressClick = false;
        return;
      }
      if (event.target.closest('[data-pin-id]')) return;
      const data = toData(event.clientX, event.clientY);
      if (data) onAdd(data);
    });
  }

  scope.onDispose(() => {
    tooltip.remove();
    layer.remove();
    nodes.clear();
  });

  return { setPins, place, setActive, hideTooltip, element: layer };
}
