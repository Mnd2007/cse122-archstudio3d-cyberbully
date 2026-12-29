// Xuất / nhập db.json với merge-on-seed và bảngdiff kết quả.

import { exportDatabaseText, importDatabase, loadBaselineSeed } from '../core/store.js';
import { recordAuditLog } from '../core/audit.js';
import { createPageScope } from '../core/scope.js';
import { escapeHtml } from '../utils.js';
import { showToast } from './toast.js';

const scope = createPageScope('transfer');

let dialog = null;

function ensureDialog() {
  if (dialog && document.body.contains(dialog)) return dialog;

  dialog = document.createElement('div');
  dialog.className = 'transfer-dialog';
  dialog.setAttribute('role', 'dialog');
  dialog.setAttribute('aria-modal', 'true');
  dialog.setAttribute('aria-label', 'Xuất nhập dữ liệu db.json');
  dialog.innerHTML = `
    <div class="transfer-dialog__backdrop" data-transfer-close></div>
    <div class="transfer-dialog__panel">
      <header class="transfer-dialog__head">
        <div>
          <span class="eyebrow">Kiểm chứng dữ liệu</span>
          <h2>Xuất / Nhập db.json</h2>
        </div>
        <button class="icon-button" type="button" data-transfer-close aria-label="Đóng bảng xuất nhập">×</button>
      </header>
      <div class="transfer-dialog__body">
        <p class="muted">
          Dữ liệu đang chạy nằm trong <code>localStorage</code>. Khi nhập, thuật toán
          <strong>merge-on-seed</strong> gộp theo <code>id</code>: bản ghi bạn đã tự tạo hoặc đã sửa
          sẽ được giữ nguyên và báo <em>xung đột</em> thay vì ghi đè.
        </p>
        <div class="transfer-actions">
          <button class="button button--primary" type="button" data-export-db>Tải ra db.json</button>
          <label class="button button--outline" type="button">
            Chọn tệp .json
            <input type="file" accept="application/json,.json" data-import-file hidden>
          </label>
          <button class="button button--ghost" type="button" data-import-run>Gộp dữ liệu đã dán</button>
        </div>
        <textarea class="form__control transfer-json" rows="8" data-json-input
          placeholder="Hoặc dán nội dung db.json vào đây…" spellcheck="false"></textarea>
        <div class="transfer-dialog__status" data-transfer-status role="status" aria-live="polite"></div>
        <div data-transfer-report></div>
      </div>
    </div>
  `;

  document.body.append(dialog);
  bindDialog(dialog);
  return dialog;
}

function setStatus(message, type = 'info') {
  const element = ensureDialog().querySelector('[data-transfer-status]');
  element.textContent = message;
  element.className = `transfer-dialog__status is-${type}`;
}

function renderReport(report) {
  const target = ensureDialog().querySelector('[data-transfer-report]');
  const rows = [
    ['added', 'Thêm mới'],
    ['updated', 'Cập nhật'],
    ['skipped', 'Giữ nguyên'],
    ['conflicts', 'Xung đột (giữ dữ liệu của bạn)']
  ];

  const tables = rows
    .filter(([key]) => report[key]?.length)
    .map(([key, title]) => `
      <div class="transfer-report__group">
        <h4>${escapeHtml(title)} <span class="badge">${report[key].length}</span></h4>
        <ul class="transfer-report__list">
          ${report[key].slice(0, 24).map((item) => `<li><code>${escapeHtml(item)}</code></li>`).join('')}
          ${report[key].length > 24 ? `<li class="muted">…và ${report[key].length - 24} mục khác</li>` : ''}
        </ul>
      </div>
    `)
    .join('');

  target.innerHTML = `<div class="transfer-report">
    <div class="transfer-report__summary">
      ${report.added.length} thêm · ${report.updated.length} cập nhật · ${report.skipped.length} giữ nguyên · ${report.conflicts.length} xung đột
    </div>
    ${tables || '<p class="muted">Không có thay đổi nào được áp dụng.</p>'}
  </div>`;
}

async function runImport(text) {
  if (!text.trim()) {
    setStatus('Chưa có nội dung JSON để nhập.', 'warn');
    return;
  }

  setStatus('Đang kiểm tra cấu trúc và gộp dữ liệu…');
  try {
    await loadBaselineSeed();
    const report = await importDatabase(text);
    renderReport(report);
    recordAuditLog('Nhập db.json', `merge: ${report.added.length} thêm / ${report.updated.length} cập nhật / ${report.conflicts.length} xung đột`, {
      entity: 'database',
      diff: { added: report.added.length, updated: report.updated.length, conflicts: report.conflicts.length }
    });
    setStatus(
      report.conflicts.length
        ? `Đã gộp dữ liệu. ${report.conflicts.length} bản ghi xung đột được GIỮ nguyên theo phiên bản của bạn.`
        : 'Đã gộp dữ liệu thành công.',
      report.conflicts.length ? 'warn' : 'success'
    );
    showToast('Dữ liệu đã được cập nhật từ db.json.', 'success');
  } catch (error) {
    setStatus(error.message, 'error');
    showToast('Import thất bại: ' + error.message, 'error');
  }
}

async function runExport() {
  try {
    const text = await exportDatabaseText();
    const fileName = `archstudio-db-${new Date().toISOString().slice(0, 10)}.json`;
    const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    recordAuditLog('Xuất db.json', fileName, { entity: 'database', diff: { bytes: text.length } });
    setStatus(`Đã tải tệp ${fileName}.`, 'success');
  } catch (error) {
    setStatus(`Không xuất được dữ liệu: ${error.message}`, 'error');
  }
}

function bindDialog(root) {
  scope.delegate(root, 'click', '[data-transfer-close]', () => closeTransferDialog());
  scope.on(root, 'click', (event) => {
    if (event.target === root) closeTransferDialog();
  });
  scope.delegate(root, 'click', '[data-export-db]', runExport);
  scope.delegate(root, 'click', '[data-import-run]', () => {
    runImport(root.querySelector('[data-json-input]').value);
  });
  scope.delegate(root, 'keydown', 'textarea', (event) => {
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
      runImport(event.target.value);
    }
  });
  scope.on(root, 'keydown', (event) => {
    if (event.key === 'Escape') closeTransferDialog();
  });

  const fileInput = root.querySelector('[data-import-file]');
  scope.on(fileInput, 'change', async () => {
    const file = fileInput.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      setStatus('Tệp lớn hơn 4MB, vui lòng kiểm tra lại.', 'error');
      return;
    }
    const text = await file.text();
    root.querySelector('[data-json-input]').value = text;
    await runImport(text);
    fileInput.value = '';
  });
}

export function openTransferDialog() {
  const root = ensureDialog();
  root.hidden = false;
  root.classList.add('is-open');
  document.body.classList.add('transfer-open');
  setStatus('Sẵn sàng. Xuất ra tệp hoặc nhập tệp/dán JSON để gộp theo id.');
  root.querySelector('[data-json-input]')?.focus();
}

export function closeTransferDialog() {
  if (!dialog) return;
  dialog.classList.remove('is-open');
  dialog.hidden = true;
  document.body.classList.remove('transfer-open');
}

export async function exportDatabaseSilently() {
  await runExport();
}
