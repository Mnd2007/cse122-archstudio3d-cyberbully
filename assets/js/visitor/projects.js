import { getAll } from '../api.js';
import { createPageScope, createScope } from '../core/scope.js';
import { getSystemConfigSync } from '../core/store.js';
import { createViewStateController } from '../ui/view-state.js';
import { filterProjects, normalizeSearch, styleOptionsHtml } from '../ui/project-filters.js';
import { createProjectViewer } from '../ui/viewer.js';
import { clearRegion, renderEmpty, renderError, renderSkeleton } from '../ui.js';
import { escapeHtml, getQueryParam } from '../utils.js';

const gallery = document.querySelector('#project-gallery');
const results = document.querySelector('#project-results');
const searchInput = document.querySelector('#project-search');
const styleSelect = document.querySelector('#project-style');
const areaSelect = document.querySelector('#project-area');
const drawingDialog = document.querySelector('#project-drawing-dialog');
const drawingTitle = document.querySelector('#drawing-dialog-title');
const viewerHost = document.querySelector('#visitor-project-viewer');
const scope = createPageScope('visitor-projects');
let projects = [];
let viewer = null;
let viewerScope = null;

function disposeViewer() {
  viewer?.dispose();
  viewerScope?.dispose();
  viewer = null;
  viewerScope = null;
}

function openDrawing(projectId) {
  const project = projects.find((item) => item.id === projectId);
  if (!project) return;
  disposeViewer();
  drawingTitle.textContent = project.name;
  viewerScope = createScope('visitor-drawing');
  viewer = createProjectViewer(viewerHost, {
    project,
    role: 'visitor',
    config: getSystemConfigSync(),
    scope: viewerScope,
    pins: Array.isArray(project.pins) ? project.pins : []
  });
  drawingDialog.showModal();
  document.body.classList.add('dialog-open');
}

function closeDrawing() {
  if (drawingDialog.open) drawingDialog.close();
}

function setControlsDisabled(disabled) {
  searchInput.disabled = disabled;
  styleSelect.disabled = disabled;
  areaSelect.disabled = disabled;
}

function hasActiveFilters() {
  return Boolean(normalizeSearch(searchInput.value) || styleSelect.value || areaSelect.value);
}

function resetFilters() {
  searchInput.value = '';
  styleSelect.value = '';
  areaSelect.value = '';
  renderProjects();
  searchInput.focus();
}

function projectCard(project) {
  const image = project.photos?.[0] || 'assets/images/projects/modern.svg';

  return `
    <article class="project-card" data-project-id="${escapeHtml(project.id)}">
      <img class="project-card__image" src="${escapeHtml(image)}" alt="Hình ảnh minh họa ${escapeHtml(project.name)}" loading="lazy">
      <div class="project-card__body">
        <div class="project-card__tags">
          <span class="badge badge--accent">${escapeHtml(project.style)}</span>
          <span class="badge">${Number(project.area).toLocaleString('vi-VN')} m²</span>
        </div>
        <h3>${escapeHtml(project.name)}</h3>
        <p class="project-card__location">${escapeHtml(project.location)}</p>
        <p class="project-card__note">${escapeHtml(project.note)}</p>
        <button class="button button--primary button--small" type="button" data-open-drawing="${escapeHtml(project.id)}">Hồ sơ vẽ 3D / CAD</button>
        <details class="project-card__details">
          <summary>Xem thông tin công trình</summary>
          <dl>
            <div><dt>Phong cách</dt><dd>${escapeHtml(project.style)}</dd></div>
            <div><dt>Diện tích</dt><dd>${Number(project.area).toLocaleString('vi-VN')} m²</dd></div>
            <div><dt>Địa điểm</dt><dd>${escapeHtml(project.location)}</dd></div>
            <div><dt>Vật liệu</dt><dd>${Array.isArray(project.materialsUsed) ? `${project.materialsUsed.length} loại được tham chiếu` : 'Đang cập nhật'}</dd></div>
          </dl>
        </details>
      </div>
    </article>
  `;
}

function highlightRequestedProject() {
  const requestedId = getQueryParam('project');
  const requestedCard = [...gallery.querySelectorAll('[data-project-id]')]
    .find((card) => card.dataset.projectId === requestedId);

  if (!requestedCard) return;
  requestedCard.classList.add('is-highlighted');
  requestedCard.setAttribute('tabindex', '-1');
  requestedCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
  requestedCard.focus({ preventScroll: true });
}

function renderProjects() {
  clearRegion(gallery);
  const filtered = filterProjects(projects, {
    query: searchInput.value,
    style: styleSelect.value,
    area: areaSelect.value
  });

  if (!filtered.length) {
    const hasFilters = hasActiveFilters();
    results.textContent = hasFilters
      ? 'Không có công trình phù hợp với bộ lọc hiện tại.'
      : 'Chưa có công trình công khai.';
    renderEmpty(gallery, {
      title: hasFilters ? 'Không tìm thấy công trình' : 'Chưa có công trình',
      message: hasFilters
        ? 'Hãy thử từ khóa khác hoặc đặt lại bộ lọc để xem toàn bộ danh sách.'
        : 'Công trình đã công bố sẽ xuất hiện tại đây.',
      actionLabel: hasFilters ? 'Đặt lại bộ lọc' : 'Tải lại',
      onAction: hasFilters ? resetFilters : () => projectController.refresh()
    });
    return;
  }

  results.textContent = `Hiển thị ${filtered.length} / ${projects.length} công trình công khai`;
  gallery.innerHTML = filtered.map(projectCard).join('');
  gallery.removeAttribute('aria-busy');
  highlightRequestedProject();
}

const projectController = createViewStateController(gallery, {
  id: 'project-grid',
  load: async () => {
    const allProjects = await getAll('projects');
    projects = allProjects.filter((project) => project.status === 'published');
    styleSelect.innerHTML = styleOptionsHtml(projects);
    return projects;
  },
  skeleton: () => {
    renderSkeleton(gallery, 6, 'project');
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
    renderEmpty(gallery, {
      title: 'Chưa có công trình',
      message: 'Công trình đã công bố sẽ xuất hiện tại đây.',
      actionLabel: 'Tải lại',
      onAction: () => projectController.refresh()
    });
  },
  error: (error) => {
    setControlsDisabled(false);
    results.textContent = 'Không thể tải công trình';
    renderError(gallery, error, { onRetry: () => projectController.refresh() });
  }
});

scope.on(searchInput, 'input', renderProjects);
scope.on(styleSelect, 'change', renderProjects);
scope.on(areaSelect, 'change', renderProjects);
scope.delegate(gallery, 'click', '[data-open-drawing]', (event, button) => openDrawing(button.dataset.openDrawing));
scope.delegate(drawingDialog, 'click', '[data-close-drawing]', closeDrawing);
scope.on(drawingDialog, 'click', (event) => { if (event.target === drawingDialog) closeDrawing(); });
scope.on(drawingDialog, 'close', () => {
  document.body.classList.remove('dialog-open');
  disposeViewer();
});

projectController?.refresh();
