import { getAll } from '../api.js';
import { createPageScope } from '../core/scope.js';
import { createViewStateController } from '../ui/view-state.js';
import { clearRegion, renderEmpty, renderError, renderSkeleton } from '../ui.js';
import { escapeHtml, formatCurrency } from '../utils.js';

const stage = document.querySelector('#material-stage');
const grid = document.querySelector('#material-grid');
const results = document.querySelector('#material-results');
const materialCount = document.querySelector('#material-count');
const searchInput = document.querySelector('#material-search');
const typeSelect = document.querySelector('#material-type');
const scope = createPageScope('visitor-materials');
let approvedMaterials = [];

const hotspotDefinitions = [
  { id: 'roof', part: 'Mái', materialId: 'mat-004', index: '01' },
  { id: 'wall', part: 'Tường', materialId: 'mat-007', index: '02' },
  { id: 'floor', part: 'Sàn', materialId: 'mat-005', index: '03' },
  { id: 'glass', part: 'Kính', materialId: 'mat-003', index: '04' }
];

let materialsPromise = null;

function loadApprovedMaterials() {
  if (!materialsPromise) {
    materialsPromise = getAll('materials').then((materials) => {
      approvedMaterials = materials.filter((material) => material.status === 'approved');
      const types = [...new Set(approvedMaterials.map((material) => material.type))].sort((a, b) => a.localeCompare(b, 'vi'));
      typeSelect.innerHTML = '<option value="">Tất cả loại</option>'
        + types.map((type) => `<option value="${escapeHtml(type)}">${escapeHtml(type)}</option>`).join('');
      return approvedMaterials;
    }).catch((error) => {
      materialsPromise = null;
      throw error;
    });
  }
  return materialsPromise;
}

function normalize(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

function setControlsDisabled(disabled) {
  searchInput.disabled = disabled;
  typeSelect.disabled = disabled;
}

function resetFilters() {
  searchInput.value = '';
  typeSelect.value = '';
  renderMaterials();
  searchInput.focus();
}

function buildingSvg() {
  return `
    <svg class="building-illustration" viewBox="0 0 800 500" role="img" aria-label="Mặt cắt nhà hai tầng với mái, tường, sàn và kính">
      <polygon points="105,385 535,385 700,445 270,445" fill="#65706b"/>
      <polygon points="235,140 515,100 620,165 340,205" fill="#303936" stroke="#88928d" stroke-width="3"/>
      <polygon points="235,140 340,205 340,410 235,345" fill="#8a6c5b" stroke="#c1a78f" stroke-width="3"/>
      <polygon points="340,205 620,165 620,370 340,410" fill="#d0c4ad" stroke="#f0e7d7" stroke-width="3"/>
      <polygon points="235,140 515,100 620,165 340,205" fill="none" stroke="#e5b66f" stroke-width="9"/>
      <path d="M340 205V410M620 165V370M235 345L340 410L620 370" fill="none" stroke="#63594c" stroke-width="3"/>
      <polygon points="380,220 450,212 450,285 380,293" fill="#8bb6c1" stroke="#e9f3f4" stroke-width="4"/>
      <polygon points="485,205 575,195 575,270 485,280" fill="#8bb6c1" stroke="#e9f3f4" stroke-width="4"/>
      <path d="M415 218V289M450 212V285M530 200V275M575 195V270" fill="none" stroke="#e9f3f4" stroke-width="3"/>
      <polygon points="390,315 460,307 460,355 390,363" fill="#64756f" stroke="#e9f3f4" stroke-width="3"/>
      <polygon points="490,298 580,289 580,337 490,346" fill="#64756f" stroke="#e9f3f4" stroke-width="3"/>
      <path d="M420 357V406M558 349V400" stroke="#e5b66f" stroke-width="5"/>
      <polygon points="215,349 340,414 630,374 630,393 340,433 215,368" fill="#777e78" stroke="#d2d4ca" stroke-width="2"/>
      <path d="M105 385L535 385L700 445M270 445V470M535 385V468" fill="none" stroke="#aeb7b0" stroke-width="3"/>
    </svg>
  `;
}

function availableHotspots() {
  return hotspotDefinitions
    .map((definition) => ({
      ...definition,
      material: approvedMaterials.find((material) => material.id === definition.materialId)
    }))
    .filter((definition) => definition.material);
}

/** Trạng thái ghim của tooltip; quản lý tập trung để không đăng ký listener trùng lặp. */
let pinnedPart = null;

function showTooltip(partId, pin = false) {
  const definition = availableHotspots().find((item) => item.id === partId);
  const tooltip = stage.querySelector('#material-tooltip');
  const content = stage.querySelector('#tooltip-content');
  if (!definition || !tooltip || !content) return;

  if (pin) pinnedPart = partId;
  const material = definition.material;
  content.innerHTML = `
    <p class="material-tooltip__part">${definition.part} · ${escapeHtml(material.type)}</p>
    <h3>${escapeHtml(material.name)}</h3>
    <p class="material-tooltip__price">${escapeHtml(formatCurrency(material.price))} / ${escapeHtml(material.unit)}</p>
    <dl>
      <div><dt>Công dụng</dt><dd>${escapeHtml(material.use)}</dd></div>
      <div><dt>Độ phù hợp khí hậu</dt><dd>${escapeHtml(material.climateSuitability)}</dd></div>
      ${material.note ? `<div><dt>Lưu ý</dt><dd>${escapeHtml(material.note)}</dd></div>` : ''}
    </dl>
  `;
  tooltip.hidden = false;

  stage.querySelectorAll('.hotspot').forEach((button) => {
    const active = button.dataset.part === partId;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-expanded', String(active));
    if (active) {
      button.setAttribute('aria-describedby', 'material-tooltip');
    } else {
      button.removeAttribute('aria-describedby');
    }
  });
}

function hideTooltip() {
  pinnedPart = null;
  const tooltip = stage.querySelector('#material-tooltip');
  if (tooltip) tooltip.hidden = true;
  stage.querySelectorAll('.hotspot').forEach((button) => {
    button.classList.remove('is-active');
    button.setAttribute('aria-expanded', 'false');
    button.removeAttribute('aria-describedby');
  });
}

// Delegate một lần cho toàn màn hình: hotspot mới render không cần gắn listener riêng.
scope.on(stage, 'pointerover', (event) => {
  const button = event.target.closest('.hotspot');
  if (button) showTooltip(button.dataset.part);
});
scope.on(stage, 'focusin', (event) => {
  const button = event.target.closest('.hotspot');
  if (button) showTooltip(button.dataset.part);
});
scope.on(stage, 'pointerout', (event) => {
  if (!event.target.closest('.hotspot') || pinnedPart) return;
  hideTooltip();
});
scope.on(stage, 'focusout', (event) => {
  if (!event.target.closest('.hotspot') || pinnedPart) return;
  hideTooltip();
});
scope.on(stage, 'click', (event) => {
  const button = event.target.closest('.hotspot');
  if (button) {
    const partId = button.dataset.part;
    const tooltip = stage.querySelector('#material-tooltip');
    if (pinnedPart === partId && tooltip && !tooltip.hidden) hideTooltip();
    else showTooltip(partId, true);
    return;
  }
  if (event.target.closest('.material-tooltip__close')) hideTooltip();
});
scope.on(document, 'keydown', (event) => {
  if (event.key === 'Escape') hideTooltip();
});
scope.on(document, 'click', (event) => {
  if (!stage.contains(event.target)) hideTooltip();
});

function renderBuilding() {
  const available = availableHotspots();
  if (!available.length) {
    renderEmpty(stage, {
      title: 'Chưa có dữ liệu mặt cắt',
      message: 'Cần ít nhất một vật liệu đã duyệt để hiển thị thông tin tương tác.',
      actionLabel: 'Tải lại',
      onAction: () => stageController.refresh()
    });
    return;
  }

  pinnedPart = null;
  clearRegion(stage);
  stage.removeAttribute('aria-busy');
  stage.innerHTML = `
    ${buildingSvg()}
    ${available.map((definition) => `
      <button class="hotspot hotspot--${definition.id}" type="button"
        data-part="${definition.id}" aria-controls="material-tooltip" aria-expanded="false"
        aria-label="${definition.part}: ${escapeHtml(definition.material.name)}">
        ${definition.index}
      </button>
    `).join('')}
    <div id="material-tooltip" class="material-tooltip" role="tooltip" hidden>
      <button class="material-tooltip__close" type="button" aria-label="Đóng thông tin vật liệu">×</button>
      <div id="tooltip-content"></div>
    </div>
  `;
}

function renderMaterials() {
  clearRegion(grid);
  const query = normalize(searchInput.value);
  const filtered = approvedMaterials.filter((material) => {
    const searchable = normalize(`${material.name} ${material.type} ${material.use} ${material.climateSuitability}`);
    return (!query || searchable.includes(query))
      && (!typeSelect.value || material.type === typeSelect.value);
  });

  materialCount.textContent = `${approvedMaterials.length} vật liệu`;
  results.textContent = `Hiển thị ${filtered.length} / ${approvedMaterials.length} vật liệu đã duyệt`;

  if (!filtered.length) {
    const hasFilters = Boolean(query || typeSelect.value);
    renderEmpty(grid, {
      title: hasFilters ? 'Không tìm thấy vật liệu' : 'Chưa có vật liệu được duyệt',
      message: hasFilters
        ? 'Thử từ khóa khác hoặc đặt lại bộ lọc để xem toàn bộ vật liệu đã duyệt.'
        : 'Vật liệu sẽ xuất hiện sau khi được giảng viên phê duyệt.',
      actionLabel: hasFilters ? 'Đặt lại bộ lọc' : 'Tải lại',
      onAction: hasFilters ? resetFilters : () => gridController.refresh()
    });
    return;
  }

  grid.innerHTML = filtered.map((material) => `
    <article class="material-card">
      <div class="material-card__head">
        <div>
          <span class="badge">${escapeHtml(material.type)}</span>
          <h3>${escapeHtml(material.name)}</h3>
        </div>
        <span class="material-card__price">${escapeHtml(formatCurrency(material.price))} / ${escapeHtml(material.unit)}</span>
      </div>
      <p><strong>Công dụng:</strong> ${escapeHtml(material.use)}</p>
      ${material.note ? `<p>${escapeHtml(material.note)}</p>` : ''}
      <p class="material-card__climate">
        <strong>Phù hợp khí hậu</strong>
        ${escapeHtml(material.climateSuitability)}
      </p>
    </article>
  `).join('');
  grid.removeAttribute('aria-busy');
}

const stageController = createViewStateController(stage, {
  id: 'material-stage',
  load: loadApprovedMaterials,
  skeleton: () => renderSkeleton(stage, 1, 'material'),
  render: renderBuilding,
  empty: () => renderEmpty(stage, {
    title: 'Chưa có dữ liệu mặt cắt',
    message: 'Cần ít nhất một vật liệu đã duyệt để hiển thị thông tin tương tác.',
    actionLabel: 'Tải lại',
    onAction: () => stageController.refresh()
  }),
  error: (error) => renderError(stage, error, { onRetry: () => stageController.refresh() })
});

const gridController = createViewStateController(grid, {
  id: 'material-grid',
  load: loadApprovedMaterials,
  skeleton: () => {
    renderSkeleton(grid, 6, 'material');
    results.textContent = 'Đang tải vật liệu…';
    materialCount.textContent = 'Đang tải…';
  },
  render: () => {
    setControlsDisabled(false);
    renderMaterials();
  },
  empty: () => {
    setControlsDisabled(false);
    materialCount.textContent = '0 vật liệu';
    results.textContent = 'Chưa có vật liệu đã duyệt.';
    renderEmpty(grid, {
      title: 'Chưa có vật liệu được duyệt',
      message: 'Danh sách vật liệu công khai đang chờ cập nhật.',
      actionLabel: 'Tải lại',
      onAction: () => gridController.refresh()
    });
  },
  error: (error) => {
    setControlsDisabled(true);
    materialCount.textContent = '—';
    results.textContent = 'Không thể tải vật liệu';
    renderError(grid, error, { onRetry: () => gridController.refresh() });
  }
});

scope.on(searchInput, 'input', renderMaterials);
scope.on(typeSelect, 'change', renderMaterials);

await Promise.all([stageController?.refresh(), gridController?.refresh()]);
