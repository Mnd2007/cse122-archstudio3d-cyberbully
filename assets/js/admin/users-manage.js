import { requireRole, updateSessionUser } from '../auth.js';
import { create, getAll, remove, update } from '../api.js';
import { createPageScope } from '../core/scope.js';
import { isEmail } from '../forms.js';
import { hideFormAlert, renderEmpty, renderError, renderSkeleton, setButtonLoading, showFormAlert } from '../ui.js';
import { createViewStateController } from '../ui/view-state.js';
import { escapeHtml } from '../utils.js';

const user = await requireRole('admin');
const list = document.querySelector('#user-admin-list');
const statusBox = document.querySelector('#user-admin-status');
const countBadge = document.querySelector('#user-admin-count');
const searchInput = document.querySelector('#user-search');
const roleFilter = document.querySelector('#user-role-filter');
const statusFilter = document.querySelector('#user-status-filter');
const dialog = document.querySelector('#user-dialog');
const form = document.querySelector('#user-form');
const formStatus = document.querySelector('#user-form-status');
const scope = createPageScope('admin-users-manage');

const ROLE_LABELS = { visitor: 'Khách tham quan', student: 'Sinh viên', teacher: 'Giảng viên', admin: 'Quản trị viên' };
let users = [];
let editingId = null;

function normalize(value) {
  return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
}

function avatarSource(value) {
  return String(value || 'assets/images/avatars/visitor.svg').replace(/^\//, '');
}

function roleBadge(role) {
  return `<span class="badge ${role === 'admin' ? 'badge--accent' : role === 'teacher' ? 'badge--sage' : ''}">${escapeHtml(ROLE_LABELS[role] || role)}</span>`;
}

function renderUsers() {
  const query = normalize(searchInput.value);
  const filtered = users.filter((item) => (
    (!query || normalize(`${item.name} ${item.email} ${item.id}`).includes(query))
    && (!roleFilter.value || item.role === roleFilter.value)
    && (!statusFilter.value || item.status === statusFilter.value)
  ));
  countBadge.textContent = `${filtered.length}/${users.length} tài khoản`;

  if (!filtered.length) {
    renderEmpty(list, {
      title: users.length ? 'Không tìm thấy tài khoản' : 'Chưa có tài khoản',
      message: users.length ? 'Thử thay đổi từ khóa, vai trò hoặc trạng thái.' : 'Thêm tài khoản đầu tiên cho hệ thống.',
      actionLabel: users.length ? 'Xóa bộ lọc' : 'Thêm tài khoản',
      onAction: users.length ? () => {
        searchInput.value = '';
        roleFilter.value = '';
        statusFilter.value = '';
        renderUsers();
      } : () => openUser()
    });
    return;
  }

  list.innerHTML = filtered.map((item) => {
    const isCurrent = item.id === user.id;
    return `
      <article class="admin-record-card">
        <div class="admin-user-identity">
          <img src="${escapeHtml(avatarSource(item.avatar))}" alt="" loading="lazy">
          <div>
            <div class="admin-record-card__tags">
              ${roleBadge(item.role)}
              <span class="badge ${item.status === 'active' ? 'badge--sage' : 'badge--accent'}">${item.status === 'active' ? 'Đang hoạt động' : 'Đã khóa'}</span>
              ${isCurrent ? '<span class="badge">Tài khoản hiện tại</span>' : ''}
            </div>
            <h2>${escapeHtml(item.name)}</h2>
            <p>${escapeHtml(item.email)} · <code>${escapeHtml(item.id)}</code></p>
          </div>
        </div>
        <div class="admin-record-card__actions">
          <button class="button button--outline button--small" type="button" data-edit-user="${escapeHtml(item.id)}">Sửa</button>
          <button class="button button--outline button--small" type="button" data-toggle-user="${escapeHtml(item.id)}" ${isCurrent ? 'disabled' : ''}>${item.status === 'active' ? 'Khóa' : 'Mở khóa'}</button>
          <button class="button button--outline button--small button--danger" type="button" data-delete-user="${escapeHtml(item.id)}" ${isCurrent ? 'disabled' : ''}>Xóa</button>
        </div>
      </article>
    `;
  }).join('');
  list.removeAttribute('aria-busy');
}

function openUser(id = '') {
  editingId = id;
  form.reset();
  hideFormAlert(formStatus);
  const record = users.find((item) => item.id === id);
  const isCurrent = record?.id === user.id;
  document.querySelector('#user-dialog-title').textContent = record ? 'Sửa tài khoản' : 'Thêm tài khoản';
  document.querySelector('#user-id').value = record?.id || '';
  document.querySelector('#user-name').value = record?.name || '';
  document.querySelector('#user-email').value = record?.email || '';
  document.querySelector('#user-role').value = record?.role || 'student';
  document.querySelector('#user-status').value = record?.status || 'active';
  document.querySelector('#user-avatar').value = record?.avatar || `assets/images/avatars/${record?.role || 'student'}.svg`;
  const passwordInput = document.querySelector('#user-password');
  passwordInput.required = !record;
  passwordInput.placeholder = record ? 'Để trống để giữ mật khẩu hiện tại' : '';
  document.querySelector('#user-password-hint').textContent = record
    ? 'Chỉ nhập mật khẩu mới nếu muốn đổi mật khẩu.'
    : 'Ít nhất 8 ký tự, gồm chữ hoa, chữ thường và số.';
  const roleInput = document.querySelector('#user-role');
  const statusInput = document.querySelector('#user-status');
  roleInput.disabled = isCurrent;
  statusInput.disabled = isCurrent;
  dialog.showModal();
  document.body.classList.add('dialog-open');
}

function closeDialog() {
  dialog.close();
  document.body.classList.remove('dialog-open');
}

const userAdminController = createViewStateController(list, {
  id: 'user-admin-list',
  load: async () => {
    users = await getAll('users');
    return users;
  },
  skeleton: () => renderSkeleton(list, 4, 'card'),
  render: renderUsers,
  empty: () => {
    countBadge.textContent = '0/0 tài khoản';
    renderEmpty(list, {
      title: 'Chưa có tài khoản',
      message: 'Thêm tài khoản đầu tiên cho hệ thống.',
      actionLabel: 'Thêm tài khoản',
      onAction: () => openUser()
    });
  },
  error: (error) => renderError(list, error, { onRetry: () => userAdminController.refresh() })
});

scope.on(document.querySelector('#user-role'), 'change', (event) => {
  document.querySelector('#user-avatar').value = `assets/images/avatars/${event.target.value}.svg`;
});

scope.on(form, 'submit', async (event) => {
  event.preventDefault();
  const record = users.find((item) => item.id === editingId);
  const isCurrent = record?.id === user.id;
  const name = document.querySelector('#user-name').value.trim();
  const email = document.querySelector('#user-email').value.trim().toLowerCase();
  const password = document.querySelector('#user-password').value;
  const role = isCurrent ? record.role : document.querySelector('#user-role').value;
  const status = isCurrent ? record.status : document.querySelector('#user-status').value;
  const avatar = document.querySelector('#user-avatar').value;
  if (name.length < 2 || name.length > 60 || !isEmail(email)) {
    showFormAlert(formStatus, 'Vui lòng nhập họ tên hợp lệ và địa chỉ email đúng định dạng.');
    return;
  }
  if (users.some((item) => item.email.toLowerCase() === email && item.id !== editingId)) {
    showFormAlert(formStatus, 'Email này đã được sử dụng bởi tài khoản khác.');
    return;
  }
  if ((!record && !password) || (password && !/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/.test(password))) {
    showFormAlert(formStatus, 'Mật khẩu cần ít nhất 8 ký tự, có chữ hoa, chữ thường và số.');
    return;
  }

  const payload = { name, email, role, status, avatar };
  if (password) payload.password = password;
  const submitButton = form.querySelector('button[type="submit"]');
  setButtonLoading(submitButton, true, 'Đang lưu…');
  hideFormAlert(formStatus);
  try {
    const saved = editingId ? await update('users', editingId, payload) : await create('users', payload);
    if (!saved) throw new Error('Không tìm thấy tài khoản để cập nhật.');
    if (saved.id === user.id) updateSessionUser(saved);
    users = editingId ? users.map((item) => item.id === saved.id ? saved : item) : [...users, saved];
    renderUsers();
    closeDialog();
    showFormAlert(statusBox, editingId ? 'Đã cập nhật tài khoản.' : 'Đã tạo tài khoản mới.', 'success');
  } catch (error) {
    showFormAlert(formStatus, error.message);
  } finally {
    setButtonLoading(submitButton, false);
  }
});

scope.on(list, 'click', async (event) => {
  const editButton = event.target.closest('[data-edit-user]');
  const toggleButton = event.target.closest('[data-toggle-user]');
  const deleteButton = event.target.closest('[data-delete-user]');
  if (editButton) openUser(editButton.dataset.editUser);

  if (toggleButton && !toggleButton.disabled) {
    const record = users.find((item) => item.id === toggleButton.dataset.toggleUser);
    if (!record || record.id === user.id) return;
    const nextStatus = record.status === 'active' ? 'disabled' : 'active';
    setButtonLoading(toggleButton, true, 'Đang lưu…');
    try {
      const saved = await update('users', record.id, { status: nextStatus });
      users = users.map((item) => item.id === saved.id ? saved : item);
      renderUsers();
      showFormAlert(statusBox, saved.status === 'active' ? 'Đã mở khóa tài khoản.' : 'Đã khóa tài khoản; tài khoản này không thể đăng nhập.', 'success');
    } catch (error) {
      showFormAlert(statusBox, error.message);
      setButtonLoading(toggleButton, false);
    }
  }

  if (deleteButton && !deleteButton.disabled) {
    const record = users.find((item) => item.id === deleteButton.dataset.deleteUser);
    if (!record || record.id === user.id) return;
    if (!window.confirm(`Xóa vĩnh viễn tài khoản “${record.name}”? Nội dung do tài khoản này tạo có thể còn tham chiếu đến mã người dùng.`)) return;
    setButtonLoading(deleteButton, true, 'Đang xóa…');
    try {
      await remove('users', record.id);
      users = users.filter((item) => item.id !== record.id);
      renderUsers();
      showFormAlert(statusBox, 'Đã xóa tài khoản.', 'success');
    } catch (error) {
      showFormAlert(statusBox, error.message);
      setButtonLoading(deleteButton, false);
    }
  }
});

scope.on(document.querySelector('#new-user'), 'click', () => openUser());
scope.delegate(document, 'click', '[data-close-dialog]', closeDialog);
scope.on(dialog, 'close', () => document.body.classList.remove('dialog-open'));
scope.on(dialog, 'click', (event) => { if (event.target === dialog) closeDialog(); });
scope.on(searchInput, 'input', renderUsers);
scope.on(roleFilter, 'change', renderUsers);
scope.on(statusFilter, 'change', renderUsers);

if (user) await userAdminController?.refresh();
