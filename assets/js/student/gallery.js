import { requireRole } from '../auth.js';
import { getAll } from '../api.js';
import { createPageScope, createScope } from '../core/scope.js';
import { getSystemConfigSync } from '../core/store.js';
import { createViewStateController } from '../ui/view-state.js';
import { filterProjects, styleOptionsHtml } from '../ui/project-filters.js';
import { createProjectViewer } from '../ui/viewer.js';
import { clearRegion, renderEmpty, renderError, renderSkeleton } from '../ui.js';
import { getProjectNote, saveProjectNote } from './storage.js';
import { escapeHtml, getQueryParam } from '../utils.js';

const user = await requireRole('student');
const grid = document.querySelector('#student-project-grid');
const results = document.querySelector('#student-project-results');
const searchInput = document.querySelector('#student-project-search');
const styleSelect = document.querySelector('#student-project-style');
const areaSelect = document.querySelector('#student-project-area');
const dialog = document.querySelector('#project-lightbox');
const viewerHost = document.querySelector('#lightbox-viewer');
const noteInput = document.querySelector('#project-note');
const noteStatus = document.querySelector('#note-status');
const scope = createPageScope('student-gallery');
let projects = [];
let materials = [];
let currentProject = null;
let photoIndex = 0;
let requestedProjectHighlighted = false;
let viewer = null;
let viewerScope = null;

function disposeViewer() {
  viewer?.dispose();
  viewerScope?.dispose();
  viewer = null;
  viewerScope = null;
}

function setControlsDisabled(disabled) {
  searchInput.disabled = disabled;
  styleSelect.disabled = disabled;
  areaSelect.disabled = disabled;
}

function resetFilters() {
  searchInput.value = '';
  styleSelect.value = '';
  areaSelect.value = '';
  renderProjects(false);
  searchInput.focus();
}

function highlightRequestedProject() {
  if (requestedProjectHighlighted) return;
  const requestedId = getQueryParam('project');
  const requestedCard = [...grid.querySelectorAll('[data-project-id]')]
    .find((card) => card.dataset.projectId === requestedId);
  if (!requestedCard) return;
  requestedProjectHighlighted = true;
  requestedCard.classList.add('is-highlighted');
  requestedCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function renderProjects() {
  clearRegion(grid);
  const filtered = filterProjects(projects, {
    query: searchInput.value,
    style: styleSelect.value,
    area: areaSelect.value
  });

  if (!filtered.length) {
    const hasFilters = Boolean(searchInput.value.trim() || styleSelect.value || areaSelect.value);
    results.textContent = hasFilters ? 'Không có công trình phù hợp.' : 'Chưa có công trình công khai.';
    renderEmpty(grid, {
      title: hasFilters ? 'Không tìm thấy công trình' : 'Chưa có công trình',
      message: hasFilters ? 'Thử từ khóa khác hoặc đặt lại bộ lọc.' : 'Công trình đã công bố sẽ xuất hiện tại đây.',
      actionLabel: hasFilters ? 'Đặt lại bộ lọc' : 'Tải lại',
      onAction: hasFilters ? resetFilters : () => galleryController.refresh()
    });
    return;
  }

  results.textContent = `Hiển thị ${filtered.length} / ${projects.length} công trình`;
  grid.innerHTML = filtered.map((project) => {
    const hasNote = Boolean(getProjectNote(user.id, project.id));
    return `
      <article class="student-project-card" data-project-id="${escapeHtml(project.id)}">
        <button class="student-project-card__open" type="button" data-open-project="${escapeHtml(project.id)}" aria-label="Mở Lightbox ${escapeHtml(project.name)}">
          <img src="${escapeHtml(project.photos?.[0] || 'assets/images/projects/modern.svg')}" alt="Phối cảnh ${escapeHtml(project.name)}" loading="lazy">
          <span class="student-project-card__overlay">Xem Lightbox <b aria-hidden="true">↗</b></span>
        </button>
        <div class="student-project-card__body">
          <div class="project-card__tags">
            <span class="badge badge--accent">${escapeHtml(project.style)}</span>
            <span class="badge">${Number(project.area).toLocaleString('vi-VN')} m²</span>
            ${hasNote ? '<span class="badge badge--sage" data-note-for="' + escapeHtml(project.id) + '">Đã có ghi chú</span>' : ''}
          </div>
          <h3>${escapeHtml(project.name)}</h3>
          <p>${escapeHtml(project.location)}</p>
          <button class="button button--outline button--small" type="button" data-open-project="${escapeHtml(project.id)}">Phân tích công trình</button>
        </div>
      </article>
    `;
  }).join('');
  grid.removeAttribute('aria-busy');
  highlightRequestedProject();
}

function photoList() {
  return Array.isArray(currentProject?.photos) && currentProject.photos.length
    ? currentProject.photos
    : ['assets/images/projects/modern.svg'];
}

function renderPhoto() {
  if (!currentProject) return;
  const photos = photoList();
  photoIndex = (photoIndex + photos.length) % photos.length;
  const image = document.querySelector('#lightbox-image');
  image.src = String(photos[photoIndex]).replace(/^\/+/, '');
  image.alt = `Góc nhìn ${photoIndex + 1} của ${currentProject.name}`;
  document.querySelector('#lightbox-counter').textContent = `${photoIndex + 1} / ${photos.length}`;
  document.querySelector('#lightbox-photo-count').textContent = `${photos.length} góc nhìn`;
  document.querySelectorAll('[data-photo]').forEach((button) => {
    button.disabled = photos.length < 2;
  });

  document.querySelector('#lightbox-thumbnails').innerHTML = photos.map((photo, index) => `
    <button type="button" class="${index === photoIndex ? 'is-active' : ''}" data-thumbnail="${index}" aria-label="Xem góc nhìn ${index + 1}" aria-pressed="${index === photoIndex}">
      <img src="${escapeHtml(photo)}" alt="">
    </button>
  `).join('');
}

function stepPhoto(offset) {
  photoIndex += offset;
  renderPhoto();
}

function openProject(projectId) {
  const project = projects.find((item) => item.id === projectId);
  if (!project) return;

  currentProject = project;
  photoIndex = 0;
  document.querySelector('#lightbox-title').textContent = project.name;
  document.querySelector('#lightbox-location').textContent = project.location;
  document.querySelector('#lightbox-area').textContent = `${Number(project.area).toLocaleString('vi-VN')} m²`;
  document.querySelector('#lightbox-style').textContent = project.style;
  document.querySelector('#lightbox-note-description').textContent = project.note;

  const usedMaterials = Array.isArray(project.materialsUsed)
    ? project.materialsUsed.map((id) => materials.find((material) => material.id === id)).filter(Boolean)
    : [];
  document.querySelector('#lightbox-materials').innerHTML = usedMaterials.length
    ? usedMaterials.map((material) => `<span class="badge">${escapeHtml(material.name)}</span>`).join('')
    : '<span class="badge">Đang cập nhật</span>';

  noteInput.value = getProjectNote(user.id, project.id);
  noteStatus.textContent = noteInput.value ? 'Đã tải ghi chú đã lưu.' : '';
  renderPhoto();

  disposeViewer();
  viewerScope = createScope('lightbox-viewer');
  viewer = createProjectViewer(viewerHost, {
    project,
    role: 'student',
    config: getSystemConfigSync(),
    scope: viewerScope,
    materials: usedMaterials,
    pins: Array.isArray(project.pins) ? project.pins : []
  });

  dialog.showModal();
  document.body.classList.add('lightbox-open');
}

function closeLightbox() {
  if (dialog.open) dialog.close();
}

/** Chỉ cập nhật badge ghi chú của thẻ đang mở thay vì vẽ lại cả lưới. */
function syncNoteBadge(note) {
  const card = [...grid.querySelectorAll('[data-project-id]')]
    .find((item) => item.dataset.projectId === currentProject?.id);
  if (!card) return;
  const badge = card.querySelector('[data-note-for]');
  if (note && !badge) {
    const created = document.createElement('span');
    created.className = 'badge badge--sage';
    created.dataset.noteFor = currentProject.id;
    created.textContent = 'Đã có ghi chú';
    card.querySelector('.project-card__tags')?.append(created);
    return;
  }
  if (!note) {
    badge?.remove();
    return;
  }
  badge.textContent = 'Đã có ghi chú';
}

const galleryController = createViewStateController(grid, {
  id: 'student-project-grid',
  load: async () => {
    const [projectData, materialData] = await Promise.all([getAll('projects'), getAll('materials')]);
    projects = projectData.filter((project) => project.status === 'published');
    materials = materialData;
    styleSelect.innerHTML = styleOptionsHtml(projects);
    return projects;
  },
  skeleton: () => {
    renderSkeleton(grid, 6, 'project');
    results.textContent = 'Đang tải công trình…';
    setControlsDisabled(true);
  },
  render: () => {
    setControlsDisabled(false);
    renderProjects();
  },
  empty: () => {
    setControlsDisabled(false);
    results.textContent = 'Chưa có công trình công khai.';
    renderEmpty(grid, {
      title: 'Chưa có công trình',
      message: 'Công trình đã công bố sẽ xuất hiện tại đây.',
      actionLabel: 'Tải lại',
      onAction: () => galleryController.refresh()
    });
  },
  error: (error) => {
    setControlsDisabled(true);
    results.textContent = 'Không thể tải công trình';
    renderError(grid, error, { onRetry: () => galleryController.refresh() });
  }
});

scope.on(document, 'click', (event) => {
  const opener = event.target.closest('[data-open-project]');
  if (opener) openProject(opener.dataset.openProject);

  const thumbnail = event.target.closest('[data-thumbnail]');
  if (thumbnail) {
    photoIndex = Number(thumbnail.dataset.thumbnail);
    renderPhoto();
  }

  if (event.target.closest('[data-photo]')) {
    stepPhoto(event.target.closest('[data-photo]').dataset.photo === 'next' ? 1 : -1);
  }

  if (event.target.closest('[data-lightbox-close]')) closeLightbox();

  if (event.target.closest('#save-project-note') && currentProject) {
    const note = saveProjectNote(user.id, currentProject.id, noteInput.value);
    noteStatus.textContent = note ? 'Đã lưu ghi chú cá nhân.' : 'Đã xóa ghi chú cá nhân.';
    syncNoteBadge(note);
  }
});
scope.on(dialog, 'click', (event) => {
  if (event.target === dialog) closeLightbox();
});
scope.on(dialog, 'close', () => {
  document.body.classList.remove('lightbox-open');
  disposeViewer();
  currentProject = null;
});
scope.on(document, 'keydown', (event) => {
  if (!dialog.open) return;
  if (event.key === 'ArrowRight') {
    event.preventDefault();
    stepPhoto(1);
  }
  if (event.key === 'ArrowLeft') {
    event.preventDefault();
    stepPhoto(-1);
  }
});
scope.on(searchInput, 'input', () => renderProjects(false));
scope.on(styleSelect, 'change', () => renderProjects(false));
scope.on(areaSelect, 'change', () => renderProjects(false));

if (user) await galleryController?.refresh();
