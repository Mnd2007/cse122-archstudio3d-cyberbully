// Evidence Drawer: ngăn kéo kiểm chứng — audit log, checklist 17 màn, công tắc State Bar, xuất/nhập db.json.

import { createPageScope } from '../core/scope.js';
import { describeDiff, getAuditLogs } from '../core/audit.js';
import { snapshotDatabase } from '../core/store.js';
import { escapeHtml, formatDate } from '../utils.js';
import { openTransferDialog } from './transfer.js';
import { SCREENS, STATE_LABELS, VIEW_STATES } from './screens.js';
import { forcePhase, getForcedPhase, isStateBarEnabled, setStateBarEnabled } from './view-state.js';

const EVIDENCE_KEY = 'archstudio_evidence_v1';
const scope = createPageScope('evidence-drawer');

let drawer = null;

function readNotes() {
  try {
    const raw = localStorage.getItem(EVIDENCE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

function writeNote(screenFile, note) {
  try {
    const notes = readNotes();
    if (note) notes[screenFile] = { note: String(note).slice(0, 400), at: new Date().toISOString() };
    else delete notes[screenFile];
    localStorage.setItem(EVIDENCE_KEY, JSON.stringify(notes));
  } catch {
    // Storage hết dung lượng: ghi chú chỉ tồn tại trong phiên.
  }
}

function auditRows() {
  const logs = getAuditLogs();
  if (!logs.length) {
    return '<p class="muted">Chưa có thao tác ghi dữ liệu nào. Hãy thử thêm/sửa/xoá một bản ghi.</p>';
  }
  return `
    <table class="audit-table">
      <thead><tr><th>Thời gian</th><th>Người · vai trò</th><th>Hành động</th><th>Đối tượng</th><th>Thay đổi</th></tr></thead>
      <tbody>
        ${logs.map((entry) => `
          <tr>
            <td class="audit-table__time">${escapeHtml(entry.stamp || formatDate(entry.time))}</td>
            <td>${escapeHtml(entry.actor)}<br><span class="muted">${escapeHtml(entry.role || 'visitor')}</span></td>
            <td><span class="badge badge--accent">${escapeHtml(entry.action)}</span></td>
            <td><code>${escapeHtml(entry.target)}</code></td>
            <td class="muted">${escapeHtml(describeDiff(entry.diff))}</td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;
}

function checklistRows() {
  const notes = readNotes();
  const activeFile = window.location.pathname.split('/').pop() || 'index.html';
  return SCREENS.map((screen) => {
    const saved = notes[screen.file];
    const regionCount = screen.regions.length;
    return `
      <li class="checklist__item ${screen.file === activeFile ? 'is-current' : ''}">
        <div class="checklist__head">
          <a class="checklist__link" href="${escapeHtml(screen.file)}?states=1" title="Mở màn hình và bật State Bar">
            <strong>${escapeHtml(screen.title)}</strong>
            <code>${escapeHtml(screen.file)}</code>
          </a>
          <span class="badge">${regionCount} vùng</span>
          <span class="pill pill--role">${escapeHtml(screen.role)}</span>
        </div>
        <label class="checklist__note">
          <span>Kết quả kiểm chứng</span>
          <textarea rows="2" data-note-for="${escapeHtml(screen.file)}"
            placeholder="Ghi chú nhanh (4 trạng thái đã test chưa, lỗi còn lại…)">${escapeHtml(saved?.note || '')}</textarea>
        </label>
        ${saved ? `<small class="muted">Lưu lúc ${escapeHtml(formatDate(saved.at, { hour: '2-digit', minute: '2-digit' }))}</small>` : ''}
      </li>
    `;
  }).join('');
}

async function stats() {
  const db = await snapshotDatabase();
  return [
    ['users', db.users.length],
    ['lessons', db.lessons.length],
    ['projects', db.projects.length],
    ['concepts', db.concepts.length],
    ['materials', db.materials.length],
    ['assignments', db.assignments.length],
    ['submissions', db.submissions.length],
    ['flashcards', db.flashcards.length],
    ['quizAttempts', db.quizAttempts.length],
    ['aiSuggestions', db.aiSuggestions.length]
  ];
}

async function renderBody(root) {
  const body = root.querySelector('[data-drawer-body]');
  body.innerHTML = `
    <section class="drawer-section">
      <h3>Tình trạng db.json</h3>
      <div class="drawer-stats" data-stats></div>
    </section>
    <section class="drawer-section">
      <h3>Công cụ kiểm thử</h3>
      <div class="drawer-actions">
        <button class="button button--small ${isStateBarEnabled() ? 'button--primary' : 'button--outline'}" type="button"
          data-toggle-states aria-pressed="${isStateBarEnabled()}">
          Developer State Bar: ${isStateBarEnabled() ? 'BẬT' : 'TẮT'}
        </button>
        <button class="button button--small button--outline" type="button" data-open-transfer>Xuất / Nhập db.json</button>
      </div>
      <div class="state-bar__chips" role="group" aria-label="Ép trạng thái">
        ${VIEW_STATES.map((phase) => `
          <button class="state-chip ${(getForcedPhase() || 'normal') === phase ? 'is-active' : ''}" type="button"
            data-phase="${phase}">${escapeHtml(STATE_LABELS[phase])}</button>
        `).join('')}
      </div>
    </section>
    <section class="drawer-section">
      <h3>Nhật ký thao tác (auditLogs)</h3>
      <div data-audit>${auditRows()}</div>
    </section>
    <section class="drawer-section">
      <h3>Checklist 17 màn hình</h3>
      <ul class="checklist" data-checklist>${checklistRows()}</ul>
    </section>
  `;

  const rows = await stats();
  root.querySelector('[data-stats]').innerHTML = rows
    .map(([name, count]) => `<div class="drawer-stat"><strong>${count}</strong><span>${escapeHtml(name)}</span></div>`)
    .join('');
}

function buildDrawer() {
  if (drawer && document.body.contains(drawer)) return drawer;

  drawer = document.createElement('aside');
  drawer.id = 'evidence-drawer';
  drawer.className = 'drawer';
  drawer.setAttribute('aria-label', 'Ngăn kéo kiểm chứng dữ liệu');
  drawer.innerHTML = `
    <div class="drawer__backdrop" data-drawer-close hidden></div>
    <div class="drawer__panel" role="dialog" aria-modal="false" aria-label="Evidence Drawer">
      <header class="drawer__head">
        <div>
          <span class="eyebrow">ArchStudio</span>
          <h2>Kiểm chứng &amp; dữ liệu</h2>
        </div>
        <div class="drawer__head-actions">
          <button class="icon-button" type="button" data-refresh-drawer aria-label="Tải lại nhật ký">↻</button>
          <button class="icon-button" type="button" data-drawer-close aria-label="Đóng ngăn kéo">×</button>
        </div>
      </header>
      <div class="drawer__body" data-drawer-body></div>
    </div>
  `;

  document.body.append(drawer);
  bind(drawer);
  return drawer;
}

function bind(root) {
  scope.delegate(root, 'click', '[data-drawer-close]', () => closeDrawer());
  scope.on(root, 'click', (event) => {
    if (event.target === root) closeDrawer();
  });
  scope.on(root, 'keydown', (event) => {
    if (event.key === 'Escape') closeDrawer();
  });
  scope.delegate(root, 'click', '[data-refresh-drawer]', () => renderBody(root));
  scope.delegate(root, 'click', '[data-open-transfer]', () => openTransferDialog());
  scope.delegate(root, 'click', '[data-toggle-states]', (event, button) => {
    const next = !isStateBarEnabled();
    setStateBarEnabled(next);
    button.classList.toggle('button--primary', next);
    button.classList.toggle('button--outline', !next);
    button.setAttribute('aria-pressed', String(next));
    button.textContent = `Developer State Bar: ${next ? 'BẬT' : 'TẮT'}`;
  });
  scope.delegate(root, 'click', '[data-phase]', (event, chip) => {
    if (!isStateBarEnabled()) setStateBarEnabled(true);
    forcePhase(chip.dataset.phase);
  });
  scope.delegate(root, 'blur', '[data-note-for]', (event, textarea) => {
    writeNote(textarea.dataset.noteFor, textarea.value.trim());
  });
}

export async function openDrawer() {
  const root = buildDrawer();
  root.classList.add('is-open');
  root.querySelector('.drawer__backdrop').hidden = false;
  document.body.classList.add('drawer-open');
  await renderBody(root);
  root.querySelector('[data-refresh-drawer]')?.focus();
}

export function closeDrawer() {
  if (!drawer) return;
  drawer.classList.remove('is-open');
  drawer.querySelector('.drawer__backdrop').hidden = true;
  document.body.classList.remove('drawer-open');
}

/** Nút mở ngăn kéo gắn trong header (layout.js gọi). */
export function mountDrawerTrigger(container) {
  if (!container) return;
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'icon-button drawer-trigger';
  button.setAttribute('aria-label', 'Mở ngăn kéo kiểm chứng dữ liệu');
  button.title = 'Evidence Drawer';
  button.innerHTML = '<span aria-hidden="true">✓</span>';
  container.prepend(button);
  scope.on(button, 'click', () => openDrawer());
}

