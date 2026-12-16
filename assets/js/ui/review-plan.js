// Bàn chấm: dựng mặt bằng Concept chỉ đọc + bảng "Chuẩn kỹ thuật" + pin chú thích của giảng viên.
// Pin lưu vào submissions.pins (tọa độ %), debounce 450ms; kéo khối không dựng lại DOM.

import { update } from '../api.js';
import { blockAt, blockKey, normalizeBlocks } from '../core/blocks.js';
import { evaluatePlan } from '../core/rules.js';
import { getSystemConfigSync } from '../core/store.js';
import { createConceptPlan } from '../graphics/conceptPlan.js';
import { createPinLayer } from '../graphics/pins.js';
import { createRuleHelper } from './rule-helper.js';

const KIND_LABEL = { note: 'Ghi chú', deduction: 'Điểm trừ', info: 'Thông tin' };
const round = (value) => Math.round(value * 10) / 10;

export function createReviewPlan({ root, scope, submission, concept, onSaved = () => {} }) {
  const svg = root.querySelector('#review-concept-plan');
  const ruleHost = root.querySelector('#review-rules');
  const pinHost = root.querySelector('#review-pins');
  const blocks = normalizeBlocks(concept?.blocks);
  const evaluation = evaluatePlan(blocks);
  const failKeys = new Set(evaluation.results.filter((item) => item.status === 'fail').flatMap((item) => item.keys));
  let pins = (Array.isArray(submission.pins) ? submission.pins : []).map((pin) => ({ ...pin }));
  let activeId = null;
  let saveHandle = null;
  let pending = null;
  let pinSeq = 0;

  const plan = createConceptPlan(svg, {
    mode: 'readonly',
    scope,
    gridSizePx: getSystemConfigSync().canvasGridSizePx,
    snap: false,
    onSelect: (key) => { if (key) selectPin(pins.find((pin) => pin.room === key)?.id || null); }
  });
  plan.setBlocks(blocks);
  plan.flagBlocks([...new Set(evaluation.results.flatMap((item) => item.keys))]);

  const rules = createRuleHelper(ruleHost, {
    eyebrow: 'Chuẩn kỹ thuật',
    heading: 'Đối chiếu mặt bằng của sinh viên',
    scope,
    onFocus: (ruleId) => plan.flagBlocks(evaluation.results.find((item) => item.id === ruleId)?.keys || [])
  });
  rules.update(evaluation);

  const head = document.createElement('div');
  head.className = 'review-pins__head';
  const headTitle = document.createElement('strong');
  headTitle.textContent = 'Pin chú thích của giảng viên';
  const headHint = document.createElement('span');
  headHint.textContent = 'Nhấp lên mặt bằng để gắn pin, kéo để dời, chọn pin rồi Delete để xóa.';
  head.append(headTitle, headHint);

  const list = document.createElement('ul');
  list.className = 'review-pins__list';
  const items = new Map();

  const editor = document.createElement('div');
  editor.className = 'review-pins__editor';
  editor.hidden = true;
  const labelInput = document.createElement('input');
  labelInput.className = 'form__control';
  labelInput.type = 'text';
  labelInput.maxLength = 80;
  labelInput.setAttribute('aria-label', 'Tiêu đề pin');
  const kindSelect = document.createElement('select');
  kindSelect.className = 'form__control';
  kindSelect.setAttribute('aria-label', 'Loại pin');
  Object.entries(KIND_LABEL).forEach(([kind, text]) => {
    const option = document.createElement('option');
    option.value = kind;
    option.textContent = text;
    kindSelect.append(option);
  });
  const noteInput = document.createElement('textarea');
  noteInput.className = 'form__control';
  noteInput.rows = 2;
  noteInput.maxLength = 400;
  noteInput.placeholder = 'Nội dung nhận xét gắn với vị trí này…';
  noteInput.setAttribute('aria-label', 'Nội dung pin');
  editor.append(labelInput, kindSelect, noteInput);

  const status = document.createElement('p');
  status.className = 'review-pins__status';
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');
  const empty = document.createElement('p');
  empty.className = 'review-pins__empty';
  empty.textContent = 'Chưa có pin chú thích nào cho bài nộp này.';
  pinHost.classList.add('review-pins');
  pinHost.append(head, empty, list, editor, status);

  function renderList() {
    const incoming = new Set();
    pins.forEach((pin, index) => {
      incoming.add(pin.id);
      let entry = items.get(pin.id);
      if (!entry) {
        const item = document.createElement('li');
        item.dataset.pinId = pin.id;
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'review-pins__select';
        const badge = document.createElement('span');
        badge.className = 'badge';
        const text = document.createElement('span');
        const remove = document.createElement('button');
        remove.type = 'button';
        remove.className = 'button button--outline button--small button--danger';
        remove.dataset.removePin = pin.id;
        remove.textContent = 'Xóa';
        item.append(button, remove);
        button.append(badge, text);
        list.append(item);
        entry = { item, button, badge, text };
        items.set(pin.id, entry);
      }
      entry.badge.textContent = KIND_LABEL[pin.kind] || 'Ghi chú';
      entry.badge.className = `badge ${pin.kind === 'deduction' ? 'badge--danger' : 'badge--accent'}`;
      entry.text.textContent = `${index + 1}. ${pin.label}${pin.note ? ` — ${pin.note}` : ''}`;
      entry.item.classList.toggle('is-active', pin.id === activeId);
    });
    [...items.keys()].forEach((id) => {
      if (incoming.has(id)) return;
      items.get(id).item.remove();
      items.delete(id);
    });
    empty.hidden = pins.length > 0;
  }

  function syncEditor() {
    const pin = pins.find((item) => item.id === activeId);
    editor.hidden = !pin;
    if (!pin) return;
    labelInput.value = pin.label;
    kindSelect.value = pin.kind;
    noteInput.value = pin.note || '';
  }

  function selectPin(id) {
    activeId = id;
    pinLayer.setActive(id);
    renderList();
    syncEditor();
  }

  async function flush(notify = true) {
    saveHandle = null;
    if (!pending) return;
    const next = pending;
    pending = null;
    try {
      const saved = await update('submissions', submission.id, { pins: next });
      if (!saved) throw new Error('Không tìm thấy bài nộp để lưu pin.');
      pins = (saved.pins || []).map((pin) => ({ ...pin }));
      if (notify) onSaved(saved);
      renderList();
      status.textContent = `Đã lưu ${pins.length} pin chú thích vào bài nộp.`;
    } catch (error) {
      status.textContent = error.message;
    }
  }

  function queueSave() {
    pending = pins.map((pin) => ({ ...pin }));
    if (saveHandle) window.clearTimeout(saveHandle);
    saveHandle = window.setTimeout(flush, 450);
  }

  function emit() {
    pinLayer.setPins(pins);
    placePins();
    renderList();
    queueSave();
  }

  function placePins() {
    const coords = new Map();
    pins.forEach((pin) => coords.set(pin.id, plan.percentToViewBox(pin.x, pin.y)));
    pinLayer.place(coords);
  }

  const pinLayer = createPinLayer(svg, {
    mode: 'edit',
    scope,
    tooltipHost: svg.parentElement,
    toData: (clientX, clientY) => {
      const point = plan.pointToPercent(clientX, clientY);
      const block = blockAt(blocks, point.x, point.y);
      const key = block ? blockKey(block, blocks.indexOf(block)) : null;
      return { x: round(point.x), y: round(point.y), room: key };
    },
    onSelect: (pin) => selectPin(pin.id),
    onAdd: (data) => {
      pinSeq += 1;
      const deduction = data.room && failKeys.has(data.room);
      const rule = evaluation.results.find((item) => item.status === 'fail' && item.keys.includes(data.room));
      pins = [...pins, {
        id: `pin-${Date.now().toString(36)}-${pinSeq}`,
        kind: deduction ? 'deduction' : 'note',
        label: deduction ? `Điểm trừ: ${rule?.label || 'vi phạm chuẩn'}` : `Ghi chú ${pins.length + 1}`,
        note: '',
        level: null,
        ...data
      }];
      activeId = pins[pins.length - 1].id;
      emit();
      syncEditor();
      noteInput.focus();
    },
    onMove: (id, data, final) => {
      pins = pins.map((pin) => (pin.id === id ? { ...pin, ...data } : pin));
      pinLayer.setPins(pins);
      placePins();
      if (final) queueSave();
    },
    onRemove: (pin) => {
      pins = pins.filter((item) => item.id !== pin.id);
      if (activeId === pin.id) activeId = null;
      emit();
      syncEditor();
    }
  });

  scope.delegate(list, 'click', '.review-pins__select', (event, button) => {
    selectPin(button.closest('[data-pin-id]').dataset.pinId);
    pinLayer.hideTooltip();
  });
  scope.delegate(list, 'click', '[data-remove-pin]', (event, button) => removePinById(button.dataset.removePin));
  scope.on(labelInput, 'input', () => patchActive({ label: labelInput.value }));
  scope.on(kindSelect, 'change', () => patchActive({ kind: kindSelect.value }));
  scope.on(noteInput, 'input', () => patchActive({ note: noteInput.value }));

  function patchActive(patch) {
    if (!activeId) return;
    pins = pins.map((pin) => (pin.id === activeId ? { ...pin, ...patch } : pin));
    pinLayer.setPins(pins);
    renderList();
    queueSave();
  }

  function removePinById(id) {
    pins = pins.filter((pin) => pin.id !== id);
    if (activeId === id) activeId = null;
    emit();
    syncEditor();
  }

  const redraw = scope.throttleFrame(() => { plan.resize(); placePins(); });
  if ('ResizeObserver' in window) scope.observe(new ResizeObserver(redraw)).observe(svg);
  scope.on(window, 'resize', redraw);
  scope.onDispose(() => {
    if (saveHandle) window.clearTimeout(saveHandle);
    if (pending) flush(false);
  });

  pinLayer.setPins(pins);
  renderList();
  placePins();

  return { getPins: () => pins, selectPin, flush };
}