// Toast layer dùng chung: thông báo ngắn cho export/import, migration, lưu nháp.

import { createPageScope } from '../core/scope.js';
import { escapeHtml } from '../utils.js';

const DURATION_MS = 3200;
let container = null;
const scope = createPageScope('toast');

function ensureContainer() {
  if (container && document.body.contains(container)) return container;
  container = document.createElement('div');
  container.id = 'toast-layer';
  container.className = 'toast-layer';
  container.setAttribute('role', 'status');
  container.setAttribute('aria-live', 'polite');
  document.body.append(container);
  return container;
}

export function showToast(message, type = 'info') {
  const layer = ensureContainer();
  const item = document.createElement('div');
  item.className = `toast toast--${escapeHtml(type)}`;
  item.textContent = String(message ?? '');
  layer.append(item);

  requestAnimationFrame(() => item.classList.add('is-visible'));
  scope.later(() => {
    item.classList.remove('is-visible');
    scope.later(() => item.remove(), 260);
  }, DURATION_MS);
  return item;
}

export function dismissToasts() {
  container?.querySelectorAll('.toast').forEach((item) => item.remove());
}
