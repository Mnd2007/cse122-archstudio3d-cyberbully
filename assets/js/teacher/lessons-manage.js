import { requireRole } from '../auth.js';
import { create, getAll, remove, update } from '../api.js';
import { createPageScope } from '../core/scope.js';
import { createViewStateController } from '../ui/view-state.js';
import { hideFormAlert, renderEmpty, renderError, renderSkeleton, setButtonLoading, showFormAlert } from '../ui.js';
import { escapeHtml } from '../utils.js';

const user = await requireRole('teacher');
const list = document.querySelector('#lesson-admin-list');
const statusBox = document.querySelector('#lesson-admin-status');
const countBadge = document.querySelector('#lesson-admin-count');
const searchInput = document.querySelector('#lesson-search');
const statusFilter = document.querySelector('#lesson-status-filter');
const dialog = document.querySelector('#lesson-dialog');
const form = document.querySelector('#lesson-form');
const formStatus = document.querySelector('#lesson-form-status');
const scope = createPageScope('teacher-lessons-manage');
const STATUS_LABELS = { published: 'Đã công bố', draft: 'Bản nháp', archived: 'Đã lưu trữ' };

let lessons = [];
let projects = [];
let editingId = null;

function normalize(value) {
  return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
}

function statusBadge(status) {
  return `<span class="badge ${status === 'published' ? 'badge--sage' : status === 'archived' ? '' : 'badge--accent'}">${STATUS_LABELS[status] || status}</span>`;
}

function renderProjectOptions(selected = '') {
  const available = projects.filter((project) => project.status !== 'archived' || project.id === selected);
  document.querySelector('#lesson-project').innerHTML = '<option value="">Chọn công trình mẫu</option>'
    + available.map((project) => `<option value="${escapeHtml(project.id)}" ${project.id === selected ? 'selected' : ''}>${escapeHtml(project.name)} · ${escapeHtml(project.style)}${project.status === 'archived' ? ' (đã lưu trữ)' : ''}</option>`).join('');
}

function renderLessons() {
  const query = normalize(searchInput.value);
  const filtered = lessons.filter((lesson) => (
    (!query || normalize(`${lesson.title} ${lesson.category}`).includes(query))
    && (!statusFilter.value || lesson.status === statusFilter.value)
  ));
  countBadge.textContent = `${filtered.length}/${lessons.length} bài`;

  if (!filtered.length) {
    renderEmpty(list, {
      title: lessons.length ? 'Không tìm thấy bài giảng' : 'Chưa có bài giảng',
      message: lessons.length ? 'Thử thay đổi từ khóa hoặc bộ lọc trạng thái.' : 'Tạo bài giảng đầu tiên để bắt đầu xây dựng nội dung môn học.',
      actionLabel: lessons.length ? 'Xóa bộ lọc' : 'Thêm bài giảng',
      onAction: lessons.length ? () => {
        searchInput.value = '';
        statusFilter.value = '';
        renderLessons();
      } : () => openLesson()
    });
    return;
  }

  const projectMap = new Map(projects.map((project) => [project.id, project]));
  list.innerHTML = filtered.map((lesson) => {
    const project = projectMap.get(lesson.projectRefId);
    return `
      <article class="teacher-record-card">
        <div class="teacher-record-card__main">
          <div class="teacher-record-card__tags">
            ${statusBadge(lesson.status)}
            <span class="badge">${escapeHtml(lesson.category)}</span>
          </div>
          <h2>${escapeHtml(lesson.title)}</h2>
          <p>${escapeHtml(lesson.summary)}</p>
          <div class="teacher-record-card__link">
            <strong>Công trình minh họa:</strong>
            <span>${escapeHtml(project?.name || 'Chưa liên kết')}</span>
          </div>
        </div>
        <div class="teacher-record-card__actions">
          <button class="button button--outline button--small" type="button" data-edit-lesson="${escapeHtml(lesson.id)}">Sửa</button>
          <button class="button button--outline button--small" type="button" data-toggle-lesson="${escapeHtml(lesson.id)}">${lesson.status === 'archived' ? 'Khôi phục' : 'Lưu trữ'}</button>
          <button class="button button--outline button--small button--danger" type="button" data-delete-lesson="${escapeHtml(lesson.id)}">Xóa</button>
        </div>
      </article>
    `;
  }).join('');
  list.removeAttribute('aria-busy');
}

function openLesson(id = '') {
  editingId = id;
  form.reset();
  hideFormAlert(formStatus);
  const lesson = lessons.find((item) => item.id === id);
  document.querySelector('#lesson-dialog-title').textContent = lesson ? 'Sửa bài giảng' : 'Thêm bài giảng';
  document.querySelector('#lesson-id').value = lesson?.id || '';
  document.querySelector('#lesson-title').value = lesson?.title || '';
  document.querySelector('#lesson-category').value = lesson?.category || '';
  document.querySelector('#lesson-summary').value = lesson?.summary || '';
  document.querySelector('#lesson-content').value = lesson?.content || '';
  document.querySelector('#lesson-status').value = lesson?.status || 'published';
  renderProjectOptions(lesson?.projectRefId || '');
  dialog.showModal();
  document.body.classList.add('dialog-open');
}

function closeDialog() {
  dialog.close();
  document.body.classList.remove('dialog-open');
}

const lessonAdminController = createViewStateController(list, {
  id: 'lesson-admin-list',
  load: async () => {
    const [lessonData, projectData] = await Promise.all([getAll('lessons'), getAll('projects')]);
    lessons = lessonData;
    projects = projectData;
    return lessons;
  },
  skeleton: () => renderSkeleton(list, 4, 'card'),
  render: renderLessons,
  empty: () => {
    countBadge.textContent = '0/0 bài';
    renderEmpty(list, {
      title: 'Chưa có bài giảng',
      message: 'Tạo bài giảng đầu tiên để bắt đầu xây dựng nội dung môn học.',
      actionLabel: 'Thêm bài giảng',
      onAction: () => openLesson()
    });
  },
  error: (error) => renderError(list, error, { onRetry: () => lessonAdminController.refresh() })
});

scope.on(form, 'submit', async (event) => {
  event.preventDefault();
  const title = document.querySelector('#lesson-title').value.trim();
  const category = document.querySelector('#lesson-category').value.trim();
  const summary = document.querySelector('#lesson-summary').value.trim();
  const content = document.querySelector('#lesson-content').value.trim();
  const projectRefId = document.querySelector('#lesson-project').value;
  if (title.length < 3 || category.length < 2 || summary.length < 10 || content.length < 30 || !projectRefId) {
    showFormAlert(formStatus, 'Vui lòng nhập tiêu đề, chuyên mục, tóm tắt, nội dung và chọn công trình minh họa.');
    return;
  }

  const submitButton = form.querySelector('button[type="submit"]');
  setButtonLoading(submitButton, true, 'Đang lưu…');
  hideFormAlert(formStatus);
  const payload = {
    title,
    category,
    summary,
    content,
    projectRefId,
    status: document.querySelector('#lesson-status').value,
    createdBy: user.id
  };
  try {
    const saved = editingId ? await update('lessons', editingId, payload) : await create('lessons', payload);
    if (!saved) throw new Error('Không tìm thấy bài giảng để cập nhật.');
    lessons = editingId ? lessons.map((item) => item.id === saved.id ? saved : item) : [...lessons, saved];
    renderLessons();
    closeDialog();
    showFormAlert(statusBox, editingId ? 'Đã cập nhật bài giảng.' : 'Đã thêm bài giảng mới.', 'success');
  } catch (error) {
    showFormAlert(formStatus, error.message);
  } finally {
    setButtonLoading(submitButton, false);
  }
});

scope.on(list, 'click', async (event) => {
  const editButton = event.target.closest('[data-edit-lesson]');
  const toggleButton = event.target.closest('[data-toggle-lesson]');
  const deleteButton = event.target.closest('[data-delete-lesson]');
  if (editButton) openLesson(editButton.dataset.editLesson);

  if (toggleButton) {
    const lesson = lessons.find((item) => item.id === toggleButton.dataset.toggleLesson);
    if (!lesson) return;
    setButtonLoading(toggleButton, true, 'Đang lưu…');
    try {
      const saved = await update('lessons', lesson.id, { status: lesson.status === 'archived' ? 'published' : 'archived' });
      lessons = lessons.map((item) => item.id === saved.id ? saved : item);
      renderLessons();
      showFormAlert(statusBox, saved.status === 'archived' ? 'Đã lưu trữ bài giảng.' : 'Đã khôi phục bài giảng.', 'success');
    } catch (error) {
      showFormAlert(statusBox, error.message);
      setButtonLoading(toggleButton, false);
    }
  }

  if (deleteButton) {
    const lesson = lessons.find((item) => item.id === deleteButton.dataset.deleteLesson);
    if (!lesson || !window.confirm(`Xóa vĩnh viễn bài giảng “${lesson.title}”?`)) return;
    setButtonLoading(deleteButton, true, 'Đang xóa…');
    try {
      await remove('lessons', lesson.id);
      lessons = lessons.filter((item) => item.id !== lesson.id);
      renderLessons();
      showFormAlert(statusBox, 'Đã xóa bài giảng.', 'success');
    } catch (error) {
      showFormAlert(statusBox, error.message);
      setButtonLoading(deleteButton, false);
    }
  }
});

scope.on(document.querySelector('#new-lesson'), 'click', () => openLesson());
scope.delegate(document, 'click', '[data-close-dialog]', closeDialog);
scope.on(dialog, 'close', () => document.body.classList.remove('dialog-open'));
scope.on(dialog, 'click', (event) => { if (event.target === dialog) closeDialog(); });
scope.on(searchInput, 'input', renderLessons);
scope.on(statusFilter, 'change', renderLessons);

if (user) await lessonAdminController?.refresh();
