// Bộ soạn mặt bằng Concept Studio: mô hình khối + SVG nhiều lớp + snap lưới + Trợ lý quy tắc realtime.
// Trang chỉ gọi addBlock/setBlocks/serialize; mọi tương tác kéo thả nằm ở đây và trong conceptPlan.

import { blockKey, createBlock, normalizeBlocks, serializeBlocks } from '../core/blocks.js';
import { evaluatePlan } from '../core/rules.js';
import { sanitizeCssColor } from '../core/sanitize.js';
import { createConceptPlan } from '../graphics/conceptPlan.js';
import { createRuleHelper } from './rule-helper.js';

export function createConceptEditor({ root, scope, config, onMessage = () => {} }) {
  const svg = root.querySelector('#concept-plan');
  const nameNode = root.querySelector('#selected-block-name');
  const coordsNode = root.querySelector('#selected-block-coords');
  const colorInput = root.querySelector('#selected-color');
  const deleteButton = root.querySelector('#delete-block');
  const clearButton = root.querySelector('#clear-canvas');
  const emptyHint = root.querySelector('#canvas-empty');
  const countBadge = root.querySelector('#block-count');
  const snapToggle = root.querySelector('#snap-toggle');
  const snapHint = root.querySelector('#snap-hint');
  const ruleHost = root.querySelector('#rule-helper');

  let blocks = [];
  let selectedKey = null;
  let evaluation = evaluatePlan(blocks);

  const plan = createConceptPlan(svg, {
    mode: 'edit',
    scope,
    gridSizePx: config.canvasGridSizePx,
    snap: snapToggle ? snapToggle.checked : true,
    onSelect: (key) => { selectedKey = key; updateInspector(); },
    onPatch: (key, patch) => {
      const block = blocks.find((item, index) => blockKey(item, index) === key);
      if (!block) return;
      Object.assign(block, patch);
      plan.place();
      updateInspector();
      updateRules();
    },
    onCommit: () => updateRules(),
    onRemove: (key) => removeBlock(key)
  });

  const rules = createRuleHelper(ruleHost, {
    eyebrow: 'Trợ lý quy tắc',
    heading: 'Chuẩn kỹ thuật của mặt bằng',
    scope,
    onFocus: (ruleId) => {
      const result = evaluation.results.find((item) => item.id === ruleId);
      plan.flagBlocks(result?.keys || []);
    }
  });

  function selectedBlock() {
    return blocks.find((item, index) => blockKey(item, index) === selectedKey) || null;
  }

  function updateInspector() {
    const block = selectedBlock();
    nameNode.textContent = block?.label || 'Chưa chọn khối';
    coordsNode.textContent = block
      ? `X ${block.x}% · Y ${block.y}% · Rộng ${block.w}% · Cao ${block.h}%`
      : 'Nhấp vào một khối trên mặt bằng để chỉnh sửa.';
    colorInput.disabled = !block;
    deleteButton.disabled = !block;
    if (block) colorInput.value = sanitizeCssColor(block.color) || '#d9b48f';
  }

  /** Chỉ đổi class + text của bảng quy tắc và lớp flagged — không dựng lại DOM. */
  function updateRules() {
    evaluation = evaluatePlan(blocks);
    rules.update(evaluation);
    const flagged = evaluation.results
      .filter((item) => item.status === 'fail' || item.status === 'warn')
      .flatMap((item) => item.keys);
    plan.flagBlocks([...new Set(flagged)]);
    countBadge.textContent = `${blocks.length} khối`;
    emptyHint.hidden = blocks.length > 0;
  }

  function apply() {
    plan.setBlocks(blocks);
    plan.setSelected(selectedKey);
    updateInspector();
    updateRules();
  }

  function removeBlock(key) {
    blocks = blocks.filter((item, index) => blockKey(item, index) !== key);
    selectedKey = blocks.length ? blockKey(blocks[blocks.length - 1], blocks.length - 1) : null;
    apply();
  }

  function addBlock(type) {
    const block = createBlock(type, blocks.length);
    blocks = [...blocks, block];
    selectedKey = block._id;
    apply();
    plan.focus(selectedKey);
    onMessage(`Đã thêm ${block.label}. Kéo khối để đổi vị trí, kéo ô vuông góc phải để đổi kích thước.`, 'success');
    return block;
  }

  function setBlocks(source) {
    blocks = normalizeBlocks(source);
    selectedKey = blocks.length ? blockKey(blocks[0], 0) : null;
    apply();
  }

  function clear() {
    blocks = [];
    selectedKey = null;
    apply();
    onMessage('Đã xóa toàn bộ khối trên mặt bằng.', 'success');
  }

  scope.on(colorInput, 'input', () => {
    const block = selectedBlock();
    const color = sanitizeCssColor(colorInput.value);
    if (!block || !color) return;
    block.color = color;
    plan.setBlocks(blocks);
    updateRules();
  });

  scope.on(deleteButton, 'click', () => { if (selectedKey) removeBlock(selectedKey); });
  scope.on(clearButton, 'click', clear);
  scope.delegate(root, 'click', '[data-add-block]', (event, button) => addBlock(button.dataset.addBlock));

  if (snapToggle) {
    const syncSnapHint = () => {
      snapHint.textContent = snapToggle.checked
        ? `Đang bám lưới ${config.canvasGridSizePx}px theo cấu hình hệ thống.`
        : 'Đang tắt snap — khối di chuyển tự do theo từng pixel.';
    };
    scope.on(snapToggle, 'change', () => {
      plan.setSnap(snapToggle.checked);
      syncSnapHint();
      onMessage(snapToggle.checked ? 'Đã bật bám lưới.' : 'Đã tắt bám lưới.', 'info');
    });
    syncSnapHint();
  }

  const redraw = scope.throttleFrame(() => plan.resize());
  if ('ResizeObserver' in window) scope.observe(new ResizeObserver(redraw)).observe(svg);
  scope.on(window, 'resize', redraw);

  return {
    addBlock,
    clear,
    setBlocks,
    getBlocks: () => blocks,
    serialize: () => serializeBlocks(blocks),
    getEvaluation: () => evaluation,
    select(key) { selectedKey = key; plan.setSelected(key); updateInspector(); },
    refresh: apply
  };
}