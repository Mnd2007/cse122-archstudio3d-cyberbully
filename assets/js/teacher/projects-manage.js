import { requireRole } from '../auth.js';
import { create, getAll, remove, update } from '../api.js';
import { createPageScope } from '../core/scope.js';
import { createViewStateController } from '../ui/view-state.js';
import { hideFormAlert, renderEmpty, renderError, renderSkeleton, setButtonLoading, showFormAlert } from '../ui.js';
import {
  materialOptionHtml,
  normalizePhotoUrl,
  photoRowHtml,
  projectAdminCardHtml
} from '../ui/project-admin-templates.js';
import { createDrawingDialog } from './project-drawing.js';

const user = await requireRole('teacher');
const list = document.querySelector('#project-admin-list');
const statusBox = document.querySelector('#project-admin-status');
const countBadge = document.querySelector('#project-admin-count');
const searchInput = document.querySelector('#project-admin-search');
const styleFilter = document.querySelector('#project-admin-style');
const dialog = document.querySelector('#project-dialog');
const form = document.querySelector('#project-form');
const formStatus = document.querySelector('#project-form-status');
const photoList = document.querySelector('#photo-url-list');
const materialOptions = document.querySelector('#project-material-options');
const scope = createPageScope('teacher-projects-manage');
const FALLBACK_IMAGE = 'assets/images/projects/modern.svg';

let projects = [];
let materials = [];
let editingId = null;

function normalize(value) {
  return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
}

function addPhotoRow(value = '') {
  const row = document.createElement('div');
  row.className = 'photo-url-row';
  row.innerHTML = photoRowHtml(value);
  photoList.append(row);
}

function renderMaterialOptions(selected = []) {
  materialOptions.innerHTML = materials.map((material) => materialOptionHtml(material, selected)).join('');
}

function renderProjects() {
  const query = normalize(searchInput.value);
  const filtered = projects.filter((project) => (
    (!query || normalize(`${project.name} ${project.location} ${project.style}`).includes(query))
    && (!styleFilter.value || project.style === styleFilter.value)
  ));
  countBadge.textContent = `${filtered.length}/${projects.length} công trình`;

  if (!filtered.length) {
    renderEmpty(list, {
      title: projects.length ? 'Không tìm thấy công trình' : 'Chưa có công trình mẫu',
      message: projects.length ? 'Thử thay đổi từ khóa hoặc phong cách.' : 'Thêm hồ sơ công trình đầu tiên cho thư viện môn học.',
      actionLabel: projects.length ? 'Xóa bộ lọc' : 'Thêm công trình',
      onAction: projects.length ? () => {
        searchInput.value = '';
        styleFilter.value = '';
        renderProjects();
      } : () => openProject()
    });
    return;
  }

  const materialMap = new Map(materials.map((material) => [material.id, material]));
  list.innerHTML = filtered.map((project) => projectAdminCardHtml(project, materialMap)).join('');
  list.removeAttribute('aria-busy');
}

function renderMaterialPicker() {
  if (!materials.length) {
    renderEmpty(materialOptions, {
      title: 'Chưa có vật liệu',
      message: 'Cần ít nhất một vật liệu trong thư viện để gắn vào công trình.'
    });
    return;
  }
  renderMaterialOptions(currentMaterialSelection());
}

/** Giữ lựa chọn hiện tại khi render lại bảng vật liệu trong dialog. */
function currentMaterialSelection() {
  return [...materialOptions.querySelectorAll('input:checked')].map((input) => input.value);
}

let projectsPromise = null;

function loadProjectsData() {
  if (!projectsPromise) {
    projectsPromise = Promise.all([getAll('projects'), getAll('materials')])
      .then(([projectData, materialData]) => {
        projects = projectData;
        materials = materialData;
        return { projects, materials };
      })
      .catch((error) => {
        projectsPromise = null;
        throw error;
      });
  }
  return projectsPromise;
}

const projectAdminController = createViewStateController(list, {
  id: 'project-admin-list',
  load: async () => (await loadProjectsData()).projects,
  skeleton: () => renderSkeleton(list, 4, 'project'),
  render: renderProjects,
  empty: () => {
    countBadge.textContent = '0/0 công trình';
    renderEmpty(list, {
      title: 'Chưa có công trình mẫu',
      message: 'Thêm hồ sơ công trình đầu tiên cho thư viện môn học.',
      actionLabel: 'Thêm công trình',
      onAction: () => openProject()
    });
  },
  error: (error) => renderError(list, error, { onRetry: () => projectAdminController.refresh() })
});

const materialOptionController = createViewStateController(materialOptions, {
  id: 'project-material-options',
  load: async () => (await loadProjectsData()).materials,
  skeleton: () => renderSkeleton(materialOptions, 4, 'card'),
  render: renderMaterialPicker,
  empty: () => renderEmpty(materialOptions, {
    title: 'Chưa có vật liệu',
    message: 'Cần ít nhất một vật liệu trong thư viện để gắn vào công trình.'
  }),
  error: (error) => renderError(materialOptions, error, { onRetry: () => materialOptionController.refresh() })
});

// error của <img> không nổi bong bóng nên bắt ở pha capture, một listener cho mọi ảnh.
scope.on(list, 'error', (event) => {
  const image = event.target;
  if (!(image instanceof HTMLImageElement) || image.dataset.fallbackApplied) return;
  image.dataset.fallbackApplied = '1';
  image.src = FALLBACK_IMAGE;
}, { capture: true });

function openProject(id = '') {
  editingId = id;
  form.reset();
  photoList.innerHTML = '';
  hideFormAlert(formStatus);
  const project = projects.find((item) => item.id === id);
  document.querySelector('#project-dialog-title').textContent = project ? 'Sửa công trình mẫu' : 'Thêm công trình mẫu';
  document.querySelector('#project-id').value = project?.id || '';
  document.querySelector('#project-name').value = project?.name || '';
  document.querySelector('#project-style').value = project?.style || '';
  document.querySelector('#project-area').value = project?.area || '';
  document.querySelector('#project-location').value = project?.location || '';
  document.querySelector('#project-note').value = project?.note || '';
  document.querySelector('#project-status').value = project?.status || 'published';
  const photos = Array.isArray(project?.photos) && project.photos.length ? project.photos : [''];
  photos.forEach((photo) => addPhotoRow(photo));
  renderMaterialOptions(Array.isArray(project?.materialsUsed) ? project.materialsUsed : []);
  dialog.showModal();
  document.body.classList.add('dialog-open');
}

function closeDialog() {
  dialog.close();
  document.body.classList.remove('dialog-open');
}

scope.on(photoList, 'click', (event) => {
  const button = event.target.closest('[data-remove-photo]');
  if (!button) return;
  if (photoList.children.length === 1) {
    photoList.querySelector('input').value = '';
  } else {
    button.closest('.photo-url-row').remove();
  }
});
scope.on(document.querySelector('#add-photo-url'), 'click', () => {
  addPhotoRow();
  photoList.lastElementChild?.querySelector('input')?.focus();
});

scope.on(form, 'submit', async (event) => {
  event.preventDefault();
  const name = document.querySelector('#project-name').value.trim();
  const style = document.querySelector('#project-style').value;
  const area = Number(document.querySelector('#project-area').value);
  const location = document.querySelector('#project-location').value.trim();
  const note = document.querySelector('#project-note').value.trim();
  const materialsUsed = [...materialOptions.querySelectorAll('input:checked')].map((input) => input.value);
  if (name.length < 3 || !style || !Number.isFinite(area) || area <= 0 || area > 1000000 || location.length < 2 || note.length < 20 || !materialsUsed.length) {
    showFormAlert(formStatus, 'Vui lòng nhập đầy đủ tên, phong cách, diện tích hợp lệ, địa điểm, ghi chú và chọn ít nhất một vật liệu.');
    return;
  }

  let photos;
  try {
    photos = [...photoList.querySelectorAll('input')].map((input) => normalizePhotoUrl(input.value));
    if (new Set(photos).size !== photos.length) throw new Error('Các URL ảnh không được trùng nhau.');
  } catch (error) {
    showFormAlert(formStatus, error.message);
    return;
  }

  const submitButton = form.querySelector('button[type="submit"]');
  setButtonLoading(submitButton, true, 'Đang lưu…');
  hideFormAlert(formStatus);
  const payload = {
    name,
    style,
    area,
    location,
    photos,
    materialsUsed,
    note,
    status: document.querySelector('#project-status').value
  };
  try {
    const saved = editingId ? await update('projects', editingId, payload) : await create('projects', payload);
    if (!saved) throw new Error('Không tìm thấy công trình để cập nhật.');
    projects = editingId ? projects.map((item) => item.id === saved.id ? saved : item) : [...projects, saved];
    renderProjects();
    closeDialog();
    showFormAlert(statusBox, editingId ? 'Đã cập nhật công trình mẫu.' : 'Đã thêm công trình mẫu.', 'success');
  } catch (error) {
    showFormAlert(formStatus, error.message);
  } finally {
    setButtonLoading(submitButton, false);
  }
});

const drawingDialog = createDrawingDialog({
  dialog: document.querySelector('#project-drawing-dialog'),
  host: document.querySelector('#teacher-project-viewer'),
  title: document.querySelector('#drawing-dialog-title'),
  status: document.querySelector('#drawing-pin-status'),
  scope,
  onSaved: (saved) => {
    projects = projects.map((item) => (item.id === saved.id ? saved : item));
    renderProjects();
  }
});

scope.on(list, 'click', async (event) => {
  const drawingButton = event.target.closest('[data-drawing-project]');
  if (drawingButton) {
    const project = projects.find((item) => item.id === drawingButton.dataset.drawingProject);
    if (project) drawingDialog.open(project, materials);
    return;
  }
  const editButton = event.target.closest('[data-edit-project]');
  const deleteButton = event.target.closest('[data-delete-project]');
  if (editButton) openProject(editButton.dataset.editProject);
  if (!deleteButton) return;
  const project = projects.find((item) => item.id === deleteButton.dataset.deleteProject);
  if (!project || !window.confirm(`Xóa vĩnh viễn công trình “${project.name}”?`)) return;
  setButtonLoading(deleteButton, true, 'Đang xóa…');
  try {
    await remove('projects', project.id);
    projects = projects.filter((item) => item.id !== project.id);
    renderProjects();
    showFormAlert(statusBox, 'Đã xóa công trình mẫu.', 'success');
  } catch (error) {
    showFormAlert(statusBox, error.message);
    setButtonLoading(deleteButton, false);
  }
});

scope.on(document.querySelector('#new-project'), 'click', () => openProject());
scope.delegate(document, 'click', '[data-close-dialog]', closeDialog);
scope.on(dialog, 'close', () => document.body.classList.remove('dialog-open'));
scope.on(dialog, 'click', (event) => { if (event.target === dialog) closeDialog(); });
scope.on(searchInput, 'input', renderProjects);
scope.on(styleFilter, 'change', renderProjects);

if (user) {
  await Promise.all([projectAdminController?.refresh(), materialOptionController?.refresh()]);
}
