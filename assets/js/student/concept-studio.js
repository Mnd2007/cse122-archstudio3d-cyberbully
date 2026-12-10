import { requireRole } from '../auth.js';
import { create, getAll, update } from '../api.js';
import { createPageScope } from '../core/scope.js';
import { getSystemConfig } from '../core/store.js';
import { createConceptEditor } from '../ui/concept-editor.js';
import { createViewStateController } from '../ui/view-state.js';
import { hideFormAlert, renderEmpty, renderError, renderSkeleton, setButtonLoading, showFormAlert } from '../ui.js';
import { escapeHtml, formatCurrency, getQueryParam } from '../utils.js';

const user = await requireRole('student');
const dataRegion = document.querySelector('#studio-data');
const app = document.querySelector('#studio-app');
const form = document.querySelector('#concept-form');
const statusBox = document.querySelector('#concept-status');
const existingSelect = document.querySelector('#existing-concept');
const materialOptions = document.querySelector('#material-options');
const canvasStep = document.querySelector('[data-step-panel="3"]');
const scope = createPageScope('concept-studio');
const systemConfig = await getSystemConfig();

const editor = createConceptEditor({
  root: canvasStep,
  scope,
  config: systemConfig,
  onMessage: (message, kind) => showFormAlert(statusBox, message, kind)
});

let concepts = [];
let materials = [];
let editingId = null;
let currentStep = 1;

function clampStep(value) {
  return Math.min(3, Math.max(1, value));
}

function renderConceptOptions() {
  existingSelect.innerHTML = '<option value="">Tạo concept mới</option>'
    + concepts.map((concept) => `<option value="${escapeHtml(concept.id)}" ${concept.id === editingId ? 'selected' : ''}>${escapeHtml(concept.title)}</option>`).join('');
}

function renderMaterialOptions() {
  materialOptions.innerHTML = materials.map((material) => `
    <label class="material-option">
      <input type="checkbox" name="materials" value="${escapeHtml(material.id)}">
      <span>
        <strong>${escapeHtml(material.name)}</strong>
        <small>${escapeHtml(material.type)} · ${escapeHtml(formatCurrency(material.price))}/${escapeHtml(material.unit)}</small>
      </span>
    </label>
  `).join('');
}

function showStep(step) {
  currentStep = clampStep(step);
  document.querySelectorAll('[data-step-panel]').forEach((panel) => {
    panel.hidden = Number(panel.dataset.stepPanel) !== currentStep;
  });
  document.querySelectorAll('.stepper [data-step]').forEach((button) => {
    const active = Number(button.dataset.step) === currentStep;
    button.classList.toggle('is-active', active);
    button.classList.toggle('is-complete', Number(button.dataset.step) < currentStep);
    if (active) button.setAttribute('aria-current', 'step');
    else button.removeAttribute('aria-current');
  });
  document.querySelector('#previous-step').hidden = currentStep === 1;
  document.querySelector('#next-step').hidden = currentStep === 3;
  document.querySelector('#save-concept').hidden = currentStep !== 3;
  document.querySelector('#step-indicator').textContent = `Bước ${currentStep} / 3`;
  hideFormAlert(statusBox);
  if (currentStep === 3) editor.refresh();
}

function selectedMaterials() {
  return [...materialOptions.querySelectorAll('input[name="materials"]:checked')].map((input) => input.value);
}

function validateStep(step) {
  if (step === 1) {
    const title = document.querySelector('#concept-title').value.trim();
    const idea = document.querySelector('#concept-idea').value.trim();
    if (title.length < 2) {
      showFormAlert(statusBox, 'Tên Concept cần có ít nhất 2 ký tự.');
      document.querySelector('#concept-title').focus();
      return false;
    }
    if (idea.length < 20) {
      showFormAlert(statusBox, 'Hãy mô tả ý tưởng chủ đạo ít nhất 20 ký tự.');
      document.querySelector('#concept-idea').focus();
      return false;
    }
  }

  if (step === 2) {
    if (!document.querySelector('#concept-style').value) {
      showFormAlert(statusBox, 'Vui lòng chọn phong cách kiến trúc.');
      document.querySelector('#concept-style').focus();
      return false;
    }
    if (!selectedMaterials().length) {
      showFormAlert(statusBox, 'Vui lòng chọn ít nhất một vật liệu chủ đạo.');
      return false;
    }
  }

  return true;
}

function syncUrl(conceptId) {
  const url = new URL(window.location.href);
  if (conceptId) url.searchParams.set('concept', conceptId);
  else url.searchParams.delete('concept');
  window.history.replaceState({}, '', url);
}

function resetConcept() {
  editingId = null;
  form.reset();
  materialOptions.querySelectorAll('input').forEach((input) => { input.checked = false; });
  existingSelect.value = '';
  editor.setBlocks([]);
  showStep(1);
  syncUrl(null);
}

function openConcept(conceptId) {
  const concept = concepts.find((item) => item.id === conceptId);
  if (!concept) return;
  editingId = concept.id;
  document.querySelector('#concept-title').value = concept.title || '';
  document.querySelector('#concept-idea').value = concept.idea || '';
  document.querySelector('#concept-style').value = concept.style || '';
  const conceptMaterials = Array.isArray(concept.materials) ? concept.materials : [];
  materialOptions.querySelectorAll('input[name="materials"]').forEach((input) => {
    input.checked = conceptMaterials.includes(input.value);
  });
  existingSelect.value = concept.id;
  editor.setBlocks(concept.blocks);
  showStep(1);
  syncUrl(concept.id);
}

scope.on(document.querySelector('#previous-step'), 'click', () => showStep(currentStep - 1));
scope.on(document.querySelector('#next-step'), 'click', () => {
  if (validateStep(currentStep)) showStep(currentStep + 1);
});
scope.delegate(document, 'click', '.stepper [data-step]', (event, button) => {
  const target = Number(button.dataset.step);
  if (target > currentStep) {
    for (let step = currentStep; step < target; step += 1) {
      if (!validateStep(step)) return;
    }
  }
  showStep(target);
});

scope.on(existingSelect, 'change', () => {
  if (existingSelect.value) openConcept(existingSelect.value);
  else resetConcept();
});
scope.on(document.querySelector('#new-concept'), 'click', resetConcept);

scope.on(form, 'submit', async (event) => {
  event.preventDefault();
  if (!validateStep(1)) {
    showStep(1);
    return;
  }
  if (!validateStep(2)) {
    showStep(2);
    return;
  }
  if (!editor.getBlocks().length) {
    showStep(3);
    showFormAlert(statusBox, 'Hãy thêm ít nhất một khối chức năng vào mặt bằng.');
    return;
  }

  const saveButton = document.querySelector('#save-concept');
  setButtonLoading(saveButton, true, 'Đang lưu…');
  hideFormAlert(statusBox);

  const payload = {
    userId: user.id,
    title: document.querySelector('#concept-title').value.trim(),
    idea: document.querySelector('#concept-idea').value.trim(),
    style: document.querySelector('#concept-style').value,
    materials: selectedMaterials(),
    blocks: editor.serialize(),
    status: concepts.find((concept) => concept.id === editingId)?.status || 'draft'
  };

  try {
    const saved = editingId
      ? await update('concepts', editingId, payload)
      : await create('concepts', payload);

    if (!saved) throw new Error('Không tìm thấy Concept để cập nhật.');
    editingId = saved.id;
    concepts = concepts.some((concept) => concept.id === saved.id)
      ? concepts.map((concept) => concept.id === saved.id ? saved : concept)
      : [...concepts, saved];
    renderConceptOptions();
    syncUrl(saved.id);
    const fails = editor.getEvaluation().fail;
    showFormAlert(
      statusBox,
      `Đã lưu Concept “${saved.title}”.${fails ? ` Còn ${fails} lỗi chuẩn kỹ thuật cần xử lý trước khi nộp bài.` : ' Mặt bằng đã đạt chuẩn kỹ thuật.'}`,
      fails ? 'info' : 'success'
    );
  } catch (error) {
    showFormAlert(statusBox, error.message);
  } finally {
    setButtonLoading(saveButton, false);
  }
});

let studioPromise = null;

/** Một lượt fetch cho cả danh sách concept và bảng vật liệu. */
function loadStudioData() {
  if (!studioPromise) {
    studioPromise = Promise.all([getAll('concepts'), getAll('materials')])
      .then(([conceptData, materialData]) => {
        concepts = conceptData.filter((concept) => concept.userId === user.id);
        materials = materialData.filter((material) => material.status === 'approved');
        return { concepts, materials };
      })
      .catch((error) => {
        studioPromise = null;
        throw error;
      });
  }
  return studioPromise;
}

function mountStudio() {
  app.hidden = false;
  editor.refresh();
}

const studioDataController = createViewStateController(dataRegion, {
  id: 'studio-data',
  load: async () => (await loadStudioData()).concepts,
  skeleton: () => {
    app.hidden = true;
    renderSkeleton(dataRegion, 2, 'card');
  },
  render: () => {
    renderConceptOptions();
    dataRegion.removeAttribute('aria-busy');
    dataRegion.innerHTML = '';
    mountStudio();

    const requestedId = getQueryParam('concept');
    if (requestedId && concepts.some((concept) => concept.id === requestedId)) {
      openConcept(requestedId);
    } else {
      resetConcept();
    }
  },
  empty: () => {
    renderConceptOptions();
    mountStudio();
    resetConcept();
    renderEmpty(dataRegion, {
      title: 'Chưa có concept đã lưu',
      message: 'Bắt đầu bước 1 để tạo concept đầu tiên cho đồ án của bạn.'
    });
  },
  error: (error) => {
    app.hidden = true;
    renderError(dataRegion, error, { onRetry: () => studioDataController.refresh() });
  }
});

const materialPickerController = createViewStateController(materialOptions, {
  id: 'material-options',
  load: async () => (await loadStudioData()).materials,
  skeleton: () => renderSkeleton(materialOptions, 4, 'card'),
  render: renderMaterialOptions,
  empty: () => renderEmpty(materialOptions, {
    title: 'Chưa có vật liệu đã duyệt',
    message: 'Bạn vẫn có thể phác thảo ý tưởng và bổ sung vật liệu sau.'
  }),
  error: (error) => renderError(materialOptions, error, { onRetry: () => materialPickerController.refresh() })
});

if (user) {
  await materialPickerController.refresh();
  await studioDataController.refresh();
}