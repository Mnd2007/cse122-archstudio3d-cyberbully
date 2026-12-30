// Bộ điều khiển 4 trạng thái hiển thị cho từng vùng dữ liệu + Developer State Bar.
// Nguyên tắc: vùng dữ liệu chỉ có MỘT đường render, controller quyết định pha.

import { createPageScope } from '../core/scope.js';
import { escapeHtml } from '../utils.js';
import { SCREENS, STATE_LABELS, VIEW_STATES, currentFile, getCurrentScreen } from './screens.js';

const BAR_STORAGE_KEY = 'archstudio_state_bar';
const FORCE_STORAGE_KEY = 'archstudio_forced_state';
const scope = createPageScope('view-state');

const controllers = new Map();
let forcedPhase = readStoredPhase();
let bar = null;

function readStoredPhase() {
  try {
    const value = sessionStorage.getItem(FORCE_STORAGE_KEY);
    return VIEW_STATES.includes(value) && value !== 'normal' ? value : null;
  } catch {
    return null;
  }
}

function persistPhase(phase) {
  try {
    if (phase) sessionStorage.setItem(FORCE_STORAGE_KEY, phase);
    else sessionStorage.removeItem(FORCE_STORAGE_KEY);
  } catch {
    // Storage có thể bị chặn; trạng thái vẫn áp dụng trong phiên hiện tại.
  }
}

export function isStateBarEnabled() {
  if (new URLSearchParams(window.location.search).get('states') === '1') return true;
  try {
    return localStorage.getItem(BAR_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setStateBarEnabled(enabled) {
  try {
    localStorage.setItem(BAR_STORAGE_KEY, String(Boolean(enabled)));
  } catch {
    // Bỏ qua khi storage bị vô hiệu.
  }
  if (enabled) mountStateBar();
  else unmountStateBar();
}

export function getForcedPhase() {
  return forcedPhase;
}

export function mountStateBarIfEnabled() {
  if (isStateBarEnabled()) mountStateBar();
}

/** Gọi sau khi trang đã đăng ký xong các controller để cập nhật sĩ số vùng. */
export function refreshStateBar() {
  if (bar) renderBarMeta(bar);
}

/** Ép một trạng thái hiển thị cho mọi vùng đã đăng ký trên trang. */
export function forcePhase(phase) {
  forcedPhase = phase && phase !== 'normal' ? phase : null;
  persistPhase(forcedPhase);
  if (bar) syncChips(bar);
  controllers.forEach((controller) => controller.applyPhase(forcedPhase));
  return forcedPhase;
}

function regionLabel(region, controllerId) {
  const screen = getCurrentScreen();
  const known = screen?.regions.find((item) => [controllerId, region?.id, region?.dataset?.viewRegion].includes(item.id));
  return known?.label || region?.id || controllerId || 'Vùng dữ liệu';
}

function renderBarMeta(root) {
  const file = currentFile();
  const screen = getCurrentScreen(file);
  root.querySelector('[data-bar-title]').textContent = screen ? screen.title : file;
  root.querySelector('[data-bar-count]').textContent = String(controllers.size);
  root.querySelector('[data-bar-hint]').textContent = `Áp dụng cho ${controllers.size} vùng dữ liệu của trang này.`;
}

function mountStateBar() {
  if (bar && document.body.contains(bar)) {
    renderBarMeta(bar);
    syncChips(bar);
    return;
  }

  bar = document.createElement('div');
  bar.id = 'state-bar';
  bar.className = 'state-bar';
  bar.setAttribute('role', 'region');
  bar.setAttribute('aria-label', 'Developer State Bar');
  bar.innerHTML = `
    <div class="state-bar__head">
      <span class="eyebrow">Kiểm thử giao diện</span>
      <strong data-bar-title></strong>
      <span class="badge" data-bar-count>0</span>
    </div>
    <div class="state-bar__chips" role="group" aria-label="Ép trạng thái hiển thị">
      ${VIEW_STATES.map((phase) => `
        <button class="state-chip ${phase === (forcedPhase || 'normal') ? 'is-active' : ''}" type="button"
          data-phase="${phase}" aria-pressed="${phase === (forcedPhase || 'normal')}">${escapeHtml(STATE_LABELS[phase])}</button>
      `).join('')}
    </div>
    <p class="state-bar__hint" data-bar-hint></p>
  `;

  document.body.append(bar);
  renderBarMeta(bar);

  scope.delegate(bar, 'click', '[data-phase]', (event, chip) => {
    forcePhase(chip.dataset.phase);
  });
}

function syncChips(root) {
  root.querySelectorAll('[data-phase]').forEach((chip) => {
    const active = chip.dataset.phase === (forcedPhase || 'normal');
    chip.classList.toggle('is-active', active);
    chip.setAttribute('aria-pressed', String(active));
  });
}

function unmountStateBar() {
  bar?.remove();
  bar = null;
}

/**
 * @param {HTMLElement} region - vùng chứa dữ liệu
 * @param {object} hooks - { load, render, skeleton, empty, error, id }
 *   load(): Promise<data|null>; render(data); skeleton(); empty(meta); error(err)
 */
export function createViewStateController(region, hooks) {
  if (!region) return null;

  const id = hooks.id || region.id || `region-${controllers.size + 1}`;
  const controller = {
    id,
    region,
    lastData: null,
    hasData: false,
    get phase() {
      return forcedPhase || (this.hasData ? 'normal' : 'idle');
    },
    async run() {
      if (forcedPhase) {
        this.applyPhase(forcedPhase);
        return null;
      }
      hooks.skeleton?.();
      try {
        const data = await hooks.load();
        this.lastData = data;
        this.hasData = true;
        if (isEmptyResult(data)) {
          hooks.empty?.(data);
          return data;
        }
        hooks.render?.(data);
        return data;
      } catch (error) {
        hooks.error?.(error);
        throw error;
      }
    },
    /**
     * Nạp lại dữ liệu thật, nuốt lỗi (hook error đã hiển thị thông báo).
     * Nếu đang ép trạng thái giả lập thì hủy ép trước để nút "Thử lại" có tác dụng thật.
     */
    refresh() {
      if (forcedPhase) {
        forcePhase(null);
        return null;
      }
      return this.run().catch(() => null);
    },
    applyPhase(phase) {
      if (phase === 'loading') {
        hooks.skeleton?.();
        return;
      }
      if (phase === 'empty') {
        hooks.empty?.(this.lastData);
        return;
      }
      if (phase === 'error') {
        hooks.error?.(new Error('Mô phỏng lỗi Mock API (503 Service Unavailable) từ Developer State Bar.'));
        return;
      }
      this.hasData = false;
      this.run().catch(() => {});
    },
    dispose() {
      controllers.delete(id);
      refreshStateBar();
    }
  };

  controllers.set(id, controller);
  refreshStateBar();
  return controller;
}

function isEmptyResult(data) {
  if (data === null || data === undefined) return true;
  if (Array.isArray(data)) return data.length === 0;
  if (typeof data === 'object') {
    const list = Object.values(data).find((value) => Array.isArray(value));
    return Array.isArray(list) ? list.length === 0 : false;
  }
  return false;
}

export function listControllers() {
  return [...controllers.values()];
}

export function getRegionLabels() {
  return listControllers().map((controller) => ({
    id: controller.id,
    label: regionLabel(controller.region, controller.id),
    phase: controller.phase
  }));
}

export function screensForChecklist() {
  return SCREENS;
}

if (isStateBarEnabled()) {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => mountStateBar(), { once: true });
  } else {
    mountStateBar();
  }
}

scope.on(window, 'pagehide', () => controllers.clear());
