import { requireRole } from '../auth.js';
import { create, getAll, remove, update } from '../api.js';
import { createPageScope } from '../core/scope.js';
import { getSystemConfig } from '../core/store.js';
import { createViewStateController } from '../ui/view-state.js';
import { hideFormAlert, renderEmpty, renderError, renderSkeleton, setButtonLoading, showFormAlert } from '../ui.js';
import { escapeHtml, formatDate } from '../utils.js';

const user = await requireRole('teacher');
const list = document.querySelector('#assignment-admin-list');
const statusBox = document.querySelector('#assignment-admin-status');
const countBadge = document.querySelector('#assignment-admin-count');
const searchInput = document.querySelector('#assignment-admin-search');
const dialog = document.querySelector('#assignment-dialog');
const form = document.querySelector('#assignment-form');
const formStatus = document.querySelector('#assignment-form-status');
const criteriaRows = document.querySelector('#criteria-rows');
const scope = createPageScope('teacher-assignments-build');

let assignments = [];
let rubricTotal = 100;
let editingId = null;

function normalize(value) {
  return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
}

function toDateTimeLocal(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

function addCriterionRow(criterion = { name: '', maxScore: '' }) {
  const row = document.createElement('div');
  row.className = 'criterion-row';
  row.innerHTML = `
    <input class="form__control criterion-name" type="text" maxlength="120" value="${escapeHtml(criterion.name || '')}" placeholder="Ví dụ: Công năng mặt bằng" aria-label="Tên tiêu chí">
    <input class="form__control criterion-score" type="number" min="0.5" max="100" step="0.5" value="${escapeHtml(criterion.maxScore ?? '')}" placeholder="Điểm" aria-label="Điểm tối đa">
    <button class="button button--outline button--small" type="button" data-remove-criterion aria-label="Xóa tiêu chí">×</button>
  `;
  criteriaRows.append(row);
  updateCriteriaTotal();
}

function updateCriteriaTotal() {
  const totalEl = document.querySelector('#criteria-total');
  totalEl.textContent = `${Math.round(criteriaTotal() * 100) / 100} / ${rubricTotal}`;
}

function criteriaTotal() {
  return [...criteriaRows.querySelectorAll('.criterion-score')]
    .reduce((sum, input) => sum + (Number(input.value) || 0), 0);
}

function renderAssignments() {
  const query = normalize(searchInput.value);
  const filtered = assignments.filter((assignment) => !query || normalize(`${assignment.title} ${assignment.description}`).includes(query));
  countBadge.textContent = `${filtered.length}/${assignments.length} bài tập`;

  if (!filtered.length) {
    renderEmpty(list, {
      title: assignments.length ? 'Không tìm thấy bài tập' : 'Chưa có bài tập',
      message: assignments.length ? 'Thử từ khóa khác để tìm đề bài.' : 'Tạo bài tập đầu tiên và thiết lập tiêu chí chấm điểm.',
      actionLabel: assignments.length ? 'Xóa từ khóa' : 'Tạo bài tập',
      onAction: assignments.length ? () => {
        searchInput.value = '';
        renderAssignments();
      } : () => openAssignment()
    });
    return;
  }

  list.innerHTML = filtered.map((assignment) => {
    const criteria = Array.isArray(assignment.criteria) ? assignment.criteria : [];
    const total = criteria.reduce((sum, criterion) => sum + Number(criterion.maxScore || 0), 0);
    return `
      <article class="teacher-record-card">
        <div class="teacher-record-card__main">
          <div class="teacher-record-card__tags">
            <span class="badge badge--accent">${escapeHtml(formatDate(assignment.deadline, { hour: '2-digit', minute: '2-digit' }))}</span>
            <span class="badge">${criteria.length} tiêu chí</span>
            <span class="badge badge--sage">${Math.round(total * 100) / 100} điểm</span>
          </div>
          <h2>${escapeHtml(assignment.title)}</h2>
          <p>${escapeHtml(assignment.description)}</p>
          <ol class="assignment-criteria-preview">
            ${criteria.map((criterion) => `<li><span>${escapeHtml(criterion.name)}</span><strong>${Number(criterion.maxScore)}</strong></li>`).join('')}
          </ol>
        </div>
        <div class="teacher-record-card__actions">
          <button class="button button--outline button--small" type="button" data-edit-assignment="${escapeHtml(assignment.id)}">Sửa</button>
          <button class="button button--outline button--small button--danger" type="button" data-delete-assignment="${escapeHtml(assignment.id)}">Xóa</button>
        </div>
      </article>
    `;
  }).join('');
  list.removeAttribute('aria-busy');
}

function openAssignment(id = '') {
  editingId = id;
  form.reset();
  criteriaRows.innerHTML = '';
  hideFormAlert(formStatus);
  const assignment = assignments.find((item) => item.id === id);
  document.querySelector('#assignment-dialog-title').textContent = assignment ? 'Sửa bài tập' : 'Tạo bài tập mới';
  document.querySelector('#assignment-id').value = assignment?.id || '';
  document.querySelector('#assignment-title').value = assignment?.title || '';
  document.querySelector('#assignment-description').value = assignment?.description || '';
  document.querySelector('#assignment-deadline').value = toDateTimeLocal(assignment?.deadline || '');
  const criteria = Array.isArray(assignment?.criteria) && assignment.criteria.length ? assignment.criteria : [{}, {}, {}];
  criteria.forEach((criterion) => addCriterionRow(criterion));
  updateCriteriaTotal();
  dialog.showModal();
  document.body.classList.add('dialog-open');
}

function closeDialog() {
  dialog.close();
  document.body.classList.remove('dialog-open');
}

let assignmentsPromise = null;

function loadAssignmentBuilderData() {
  if (!assignmentsPromise) {
    assignmentsPromise = Promise.all([getAll('assignments'), getSystemConfig().catch(() => null)])
      .then(([assignmentData, config]) => {
        assignments = assignmentData;
        rubricTotal = config?.rubricTotalPoints || 100;
        return assignments;
      })
      .catch((error) => {
        assignmentsPromise = null;
        throw error;
      });
  }
  return assignmentsPromise;
}

const assignmentAdminController = createViewStateController(list, {
  id: 'assignment-admin-list',
  load: loadAssignmentBuilderData,
  skeleton: () => renderSkeleton(list, 3, 'card'),
  render: () => {
    renderAssignments();
    updateCriteriaTotal();
  },
  empty: () => {
    countBadge.textContent = '0/0 bài tập';
    renderEmpty(list, {
      title: 'Chưa có bài tập',
      message: 'Tạo bài tập đầu tiên và thiết lập tiêu chí chấm điểm.',
      actionLabel: 'Tạo bài tập',
      onAction: () => openAssignment()
    });
  },
  error: (error) => renderError(list, error, { onRetry: () => assignmentAdminController.refresh() })
});

scope.on(criteriaRows, 'input', (event) => {
  if (event.target.matches('.criterion-score')) updateCriteriaTotal();
});
scope.on(criteriaRows, 'click', (event) => {
  const button = event.target.closest('[data-remove-criterion]');
  if (!button) return;
  if (criteriaRows.children.length === 1) {
    criteriaRows.querySelector('.criterion-name').value = '';
    criteriaRows.querySelector('.criterion-score').value = '';
  } else {
    button.closest('.criterion-row').remove();
  }
  updateCriteriaTotal();
});
scope.on(document.querySelector('#add-criterion'), 'click', () => {
  addCriterionRow();
  criteriaRows.lastElementChild.querySelector('.criterion-name').focus();
});

scope.on(form, 'submit', async (event) => {
  event.preventDefault();
  const title = document.querySelector('#assignment-title').value.trim();
  const description = document.querySelector('#assignment-description').value.trim();
  const deadlineValue = document.querySelector('#assignment-deadline').value;
  const deadline = deadlineValue ? new Date(deadlineValue) : null;
  if (title.length < 3 || description.length < 20 || !deadline || Number.isNaN(deadline.getTime())) {
    showFormAlert(formStatus, 'Vui lòng nhập tiêu đề, đề bài và hạn nộp hợp lệ.');
    return;
  }

  const criteria = [...criteriaRows.querySelectorAll('.criterion-row')].map((row) => ({
    name: row.querySelector('.criterion-name').value.trim(),
    maxScore: Number(row.querySelector('.criterion-score').value)
  }));
  if (!criteria.length || criteria.some((criterion) => criterion.name.length < 2 || !Number.isFinite(criterion.maxScore) || criterion.maxScore <= 0 || criterion.maxScore > rubricTotal)) {
    showFormAlert(formStatus, `Mỗi tiêu chí cần có tên và điểm tối đa lớn hơn 0, không vượt quá ${rubricTotal}.`);
    return;
  }
  const names = criteria.map((criterion) => criterion.name.toLowerCase());
  if (new Set(names).size !== names.length) {
    showFormAlert(formStatus, 'Tên các tiêu chí không được trùng nhau.');
    return;
  }
  const total = criteria.reduce((sum, criterion) => sum + criterion.maxScore, 0);
  if (Math.abs(total - rubricTotal) > 0.001) {
    showFormAlert(formStatus, `Tổng điểm tối đa của rubric phải đúng bằng ${rubricTotal} (hiện là ${Math.round(total * 100) / 100}).`);
    return;
  }

  const submitButton = form.querySelector('button[type="submit"]');
  setButtonLoading(submitButton, true, 'Đang lưu…');
  hideFormAlert(formStatus);
  const payload = { title, description, deadline: deadline.toISOString(), criteria, createdBy: user.id };
  try {
    const saved = editingId ? await update('assignments', editingId, payload) : await create('assignments', payload);
    if (!saved) throw new Error('Không tìm thấy bài tập để cập nhật.');
    assignments = editingId ? assignments.map((item) => item.id === saved.id ? saved : item) : [...assignments, saved];
    renderAssignments();
    closeDialog();
    showFormAlert(statusBox, editingId ? 'Đã cập nhật bài tập và tiêu chí.' : 'Đã tạo bài tập mới.', 'success');
  } catch (error) {
    showFormAlert(formStatus, error.message);
  } finally {
    setButtonLoading(submitButton, false);
  }
});

scope.on(list, 'click', async (event) => {
  const editButton = event.target.closest('[data-edit-assignment]');
  const deleteButton = event.target.closest('[data-delete-assignment]');
  if (editButton) openAssignment(editButton.dataset.editAssignment);
  if (!deleteButton) return;
  const assignment = assignments.find((item) => item.id === deleteButton.dataset.deleteAssignment);
  if (!assignment || !window.confirm(`Xóa vĩnh viễn bài tập “${assignment.title}”?`)) return;
  setButtonLoading(deleteButton, true, 'Đang xóa…');
  try {
    await remove('assignments', assignment.id);
    assignments = assignments.filter((item) => item.id !== assignment.id);
    renderAssignments();
    showFormAlert(statusBox, 'Đã xóa bài tập.', 'success');
  } catch (error) {
    showFormAlert(statusBox, error.message);
    setButtonLoading(deleteButton, false);
  }
});

scope.on(document.querySelector('#new-assignment'), 'click', () => openAssignment());
scope.delegate(document, 'click', '[data-close-dialog]', closeDialog);
scope.on(dialog, 'close', () => document.body.classList.remove('dialog-open'));
scope.on(dialog, 'click', (event) => { if (event.target === dialog) closeDialog(); });
scope.on(searchInput, 'input', renderAssignments);

if (user) await assignmentAdminController?.refresh();
