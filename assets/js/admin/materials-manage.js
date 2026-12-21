import { requireRole } from '../auth.js';
import { create, getAll, remove, update } from '../api.js';
import { createPageScope } from '../core/scope.js';
import { hideFormAlert, renderEmpty, renderError, renderSkeleton, setButtonLoading, showFormAlert } from '../ui.js';
import { createViewStateController } from '../ui/view-state.js';
import { escapeHtml, formatCurrency } from '../utils.js';

const user = await requireRole('admin');
const list = document.querySelector('#material-admin-list');
const statusBox = document.querySelector('#material-admin-status-message');
const countBadge = document.querySelector('#material-admin-count');
const searchInput = document.querySelector('#material-admin-search');
const typeFilter = document.querySelector('#material-admin-type');
const statusFilter = document.querySelector('#material-admin-status');
const dialog = document.querySelector('#material-dialog');
const form = document.querySelector('#material-form');
const formStatus = document.querySelector('#material-form-status');
const scope = createPageScope('admin-materials-manage');

const STATUS_LABELS = { pending: 'Chờ duyệt', approved: 'Đã duyệt', archived: 'Đã lưu trữ' };
let materials = [];
let editingId = null;

function normalize(value) {
  return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
}

function statusBadge(status) {
  return `<span class="badge ${status === 'approved' ? 'badge--sage' : status === 'pending' ? 'badge--accent' : ''}">${escapeHtml(STATUS_LABELS[status] || status)}</span>`;
}

function renderTypeOptions() {
  const selectedType = typeFilter.value;
  const types = [...new Set(materials.map((item) => item.type).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'vi'));
  typeFilter.innerHTML = '<option value="">Tất cả loại</option>' + types.map((type) => `<option value="${escapeHtml(type)}">${escapeHtml(type)}</option>`).join('');
  if (types.includes(selectedType)) typeFilter.value = selectedType;
  document.querySelector('#material-type-options').innerHTML = types.map((type) => `<option value="${escapeHtml(type)}"></option>`).join('');
}

function renderMaterials() {
  const query = normalize(searchInput.value);
  const filtered = materials.filter((item) => (
    (!query || normalize(`${item.name} ${item.type} ${item.use} ${item.climateSuitability} ${item.note}`).includes(query))
    && (!typeFilter.value || item.type === typeFilter.value)
    && (!statusFilter.value || item.status === statusFilter.value)
  ));
  countBadge.textContent = `${filtered.length}/${materials.length} vật liệu`;

  if (!filtered.length) {
    renderEmpty(list, {
      title: materials.length ? 'Không tìm thấy vật liệu' : 'Chưa có vật liệu',
      message: materials.length ? 'Thử thay đổi từ khóa, loại hoặc trạng thái.' : 'Thêm vật liệu đầu tiên cho thư viện môn học.',
      actionLabel: materials.length ? 'Xóa bộ lọc' : 'Thêm vật liệu',
      onAction: materials.length ? () => {
        searchInput.value = '';
        typeFilter.value = '';
        statusFilter.value = '';
        renderMaterials();
      } : () => openMaterial()
    });
    return;
  }

  list.innerHTML = filtered.map((item) => `
    <article class="admin-material-card">
      <div class="admin-material-card__head">
        <div>
          <div class="admin-record-card__tags">
            ${statusBadge(item.status)}
            <span class="badge">${escapeHtml(item.type)}</span>
          </div>
          <h2>${escapeHtml(item.name)}</h2>
        </div>
        <strong>${escapeHtml(formatCurrency(item.price))}<small>/${escapeHtml(item.unit)}</small></strong>
      </div>
      <dl class="admin-material-details">
        <div><dt>Công dụng</dt><dd>${escapeHtml(item.use)}</dd></div>
        <div><dt>Phù hợp khí hậu</dt><dd>${escapeHtml(item.climateSuitability)}</dd></div>
        ${item.note ? `<div><dt>Lưu ý</dt><dd>${escapeHtml(item.note)}</dd></div>` : ''}
      </dl>
      <div class="admin-record-card__actions">
        <button class="button button--outline button--small" type="button" data-edit-material="${escapeHtml(item.id)}">Sửa</button>
        ${item.status === 'pending' ? `<button class="button button--primary button--small" type="button" data-approve-material="${escapeHtml(item.id)}">Duyệt</button>` : ''}
        <button class="button button--outline button--small" type="button" data-toggle-material="${escapeHtml(item.id)}">${item.status === 'archived' ? 'Khôi phục' : 'Lưu trữ'}</button>
        <button class="button button--outline button--small button--danger" type="button" data-delete-material="${escapeHtml(item.id)}">Xóa</button>
      </div>
    </article>
  `).join('');
  list.removeAttribute('aria-busy');
}

function openMaterial(id = '') {
  editingId = id;
  form.reset();
  hideFormAlert(formStatus);
  const record = materials.find((item) => item.id === id);
  document.querySelector('#material-dialog-title').textContent = record ? 'Sửa vật liệu' : 'Thêm vật liệu';
  document.querySelector('#material-id').value = record?.id || '';
  document.querySelector('#material-name').value = record?.name || '';
  document.querySelector('#material-type').value = record?.type || '';
  document.querySelector('#material-price').value = record?.price || '';
  document.querySelector('#material-unit').value = record?.unit || '';
  document.querySelector('#material-use').value = record?.use || '';
  document.querySelector('#material-climate').value = record?.climateSuitability || '';
  document.querySelector('#material-note').value = record?.note || '';
  document.querySelector('#material-status').value = record?.status || 'pending';
  dialog.showModal();
  document.body.classList.add('dialog-open');
}

function closeDialog() {
  dialog.close();
  document.body.classList.remove('dialog-open');
}

const materialAdminController = createViewStateController(list, {
  id: 'material-admin-list',
  load: async () => {
    materials = await getAll('materials');
    return materials;
  },
  skeleton: () => renderSkeleton(list, 6, 'project'),
  render: () => {
    renderTypeOptions();
    renderMaterials();
  },
  empty: () => {
    countBadge.textContent = '0/0 vật liệu';
    renderTypeOptions();
    renderEmpty(list, {
      title: 'Chưa có vật liệu',
      message: 'Thêm vật liệu đầu tiên cho thư viện môn học.',
      actionLabel: 'Thêm vật liệu',
      onAction: () => openMaterial()
    });
  },
  error: (error) => renderError(list, error, { onRetry: () => materialAdminController.refresh() })
});

scope.on(form, 'submit', async (event) => {
  event.preventDefault();
  const name = document.querySelector('#material-name').value.trim();
  const type = document.querySelector('#material-type').value.trim();
  const price = Number(document.querySelector('#material-price').value);
  const unit = document.querySelector('#material-unit').value.trim();
  const use = document.querySelector('#material-use').value.trim();
  const climateSuitability = document.querySelector('#material-climate').value.trim();
  const note = document.querySelector('#material-note').value.trim();
  const status = document.querySelector('#material-status').value;
  if (name.length < 3 || type.length < 2 || !Number.isFinite(price) || price <= 0 || price > 1000000000 || !unit || use.length < 10 || climateSuitability.length < 5 || !['pending', 'approved', 'archived'].includes(status)) {
    showFormAlert(formStatus, 'Vui lòng nhập tên, loại, đơn giá hợp lệ, đơn vị, công dụng, độ phù hợp khí hậu và trạng thái.');
    return;
  }

  const submitButton = form.querySelector('button[type="submit"]');
  setButtonLoading(submitButton, true, 'Đang lưu…');
  hideFormAlert(formStatus);
  const payload = { name, type, price, unit, use, climateSuitability, note, status };
  try {
    const saved = editingId ? await update('materials', editingId, payload) : await create('materials', payload);
    if (!saved) throw new Error('Không tìm thấy vật liệu để cập nhật.');
    materials = editingId ? materials.map((item) => item.id === saved.id ? saved : item) : [...materials, saved];
    renderTypeOptions();
    renderMaterials();
    closeDialog();
    showFormAlert(statusBox, editingId ? 'Đã cập nhật vật liệu.' : 'Đã thêm vật liệu mới.', 'success');
  } catch (error) {
    showFormAlert(formStatus, error.message);
  } finally {
    setButtonLoading(submitButton, false);
  }
});

scope.on(list, 'click', async (event) => {
  const editButton = event.target.closest('[data-edit-material]');
  const approveButton = event.target.closest('[data-approve-material]');
  const toggleButton = event.target.closest('[data-toggle-material]');
  const deleteButton = event.target.closest('[data-delete-material]');
  if (editButton) openMaterial(editButton.dataset.editMaterial);

  const actionButton = approveButton || toggleButton;
  if (actionButton) {
    const record = materials.find((item) => item.id === actionButton.dataset.approveMaterial || item.id === actionButton.dataset.toggleMaterial);
    if (!record) return;
    const nextStatus = approveButton ? 'approved' : record.status === 'archived' ? 'pending' : 'archived';
    setButtonLoading(actionButton, true, 'Đang lưu…');
    try {
      const saved = await update('materials', record.id, { status: nextStatus });
      materials = materials.map((item) => item.id === saved.id ? saved : item);
      renderMaterials();
      showFormAlert(statusBox, nextStatus === 'approved'
        ? 'Đã duyệt vật liệu; vật liệu sẽ xuất hiện trong thư viện công khai.'
        : nextStatus === 'archived' ? 'Đã lưu trữ vật liệu và ẩn khỏi thư viện công khai.' : 'Đã khôi phục vật liệu về trạng thái chờ duyệt.', 'success');
    } catch (error) {
      showFormAlert(statusBox, error.message);
      setButtonLoading(actionButton, false);
    }
    return;
  }

  if (deleteButton) {
    const record = materials.find((item) => item.id === deleteButton.dataset.deleteMaterial);
    if (!record || !window.confirm(`Xóa vĩnh viễn vật liệu “${record.name}”? Các công trình đang tham chiếu vật liệu này có thể thiếu thông tin.`)) return;
    setButtonLoading(deleteButton, true, 'Đang xóa…');
    try {
      await remove('materials', record.id);
      materials = materials.filter((item) => item.id !== record.id);
      renderTypeOptions();
      renderMaterials();
      showFormAlert(statusBox, 'Đã xóa vật liệu.', 'success');
    } catch (error) {
      showFormAlert(statusBox, error.message);
      setButtonLoading(deleteButton, false);
    }
  }
});

scope.on(document.querySelector('#new-material'), 'click', () => openMaterial());
scope.delegate(document, 'click', '[data-close-dialog]', closeDialog);
scope.on(dialog, 'close', () => document.body.classList.remove('dialog-open'));
scope.on(dialog, 'click', (event) => { if (event.target === dialog) closeDialog(); });
scope.on(searchInput, 'input', renderMaterials);
scope.on(typeFilter, 'change', renderMaterials);
scope.on(statusFilter, 'change', renderMaterials);

if (user) await materialAdminController?.refresh();
