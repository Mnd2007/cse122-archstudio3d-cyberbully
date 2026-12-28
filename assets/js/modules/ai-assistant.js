// Tiện ích mở rộng AI 7 bước: Input → Validation → Processing → Result → Explanation → Accept/Edit/Reject → Save.
// Toàn bộ xử lý chạy trên core/ai-engine.js + core/rules.js, lưu kết quả vào db.json qua facade api.js.

import { create, update } from '../api.js';
import { explainResult, processPrompt, validatePrompt } from '../core/ai-engine.js';
import { evaluatePlan } from '../core/rules.js';
import { PHASES, SAMPLE_PROMPTS, renderAiWorkbench } from './ai-views.js';

export function createAiAssistant(host, { data, user, scope, onChange = () => {} } = {}) {
  if (!host) return { reset: () => {} };

  const state = {
    phase: 1,
    input: SAMPLE_PROMPTS[0],
    conceptId: data.concepts[0]?.id || '',
    validation: null,
    processing: null,
    result: null,
    explanation: null,
    decision: '',
    editedFields: [],
    rejectReason: '',
    saving: false,
    saved: null,
    notice: '',
    timers: []
  };

  function clearTimers() {
    state.timers.forEach((id) => scope.clear(id));
    state.timers = [];
  }

  function render() {
    host.innerHTML = renderAiWorkbench(state, { data, user });
  }

  function setPhase(next) {
    clearTimers();
    state.phase = Math.min(Math.max(1, Number(next) || 1), PHASES.length);
    render();
  }

  function submitInput() {
    state.validation = validatePrompt(state.input);
    state.phase = 2;
    render();
  }

  function startProcessing() {
    if (!state.validation?.ok) return;
    state.result = processPrompt(state.validation);
    state.explanation = explainResult(state.validation, state.result, data);
    state.processing = { steps: state.result.steps, done: 0 };
    state.decision = '';
    state.editedFields = [];
    state.saved = null;
    state.phase = 3;
    render();

    state.result.steps.forEach((_, index) => {
      state.timers.push(scope.later(() => {
        if (state.processing) state.processing.done = index + 1;
        render();
        if (index === state.result.steps.length - 1) {
          state.timers.push(scope.later(() => {
            state.phase = 4;
            render();
          }, 500));
        }
      }, 420 * (index + 1)));
    });
  }

  async function saveDecision(decision) {
    if (!state.result || state.saving) return;
    if (user?.role === 'visitor') {
      state.notice = 'Khách tham quan không có quyền ghi dữ liệu. Vui lòng đăng nhập tài khoản sinh viên, giảng viên hoặc quản trị.';
      render();
      return;
    }
    if (decision === 'rejected' && !state.rejectReason.trim()) {
      state.notice = 'Vui lòng nhập lý do từ chối trước khi lưu.';
      render();
      return;
    }
    state.saving = true;
    state.decision = decision === 'edit' ? 'edited' : decision;
    state.notice = '';
    render();

    const blocks = state.result.blocks.map(({ _id, ...block }) => block);
    let conceptUpdated = false;
    try {
      if (state.conceptId && (state.decision === 'accepted' || state.decision === 'edited')) {
        await update('concepts', state.conceptId, { blocks });
        conceptUpdated = true;
      }
      const record = await create('aiSuggestions', {
        userId: user?.id || 'guest',
        conceptId: state.conceptId || '',
        input: state.validation.text,
        validation: { ok: state.validation.ok, errors: state.validation.errors, requirements: state.validation.requirements },
        result: { blocks, metrics: state.result.metrics },
        explanation: state.explanation.text,
        decision: state.decision,
        editedFields: state.editedFields,
        rejectReason: state.rejectReason.trim(),
        createdAt: new Date().toISOString()
      });
      state.saved = { id: record.id, decision: state.decision, conceptUpdated };
      state.phase = 7;
      onChange();
    } catch (error) {
      state.notice = `Không thể lưu: ${error.message}`;
      state.phase = 6;
    } finally {
      state.saving = false;
      render();
    }
  }

  function applyEdits() {
    const rows = host.querySelectorAll('[data-ai-row]');
    const nextBlocks = state.result.blocks.map((block, index) => {
      const row = rows[index];
      if (!row) return block;
      const updated = { ...block };
      row.querySelectorAll('[data-ai-edit]').forEach((input) => {
        const field = input.dataset.aiEdit;
        const value = field === 'label' ? input.value.trim() : Number(input.value);
        if (value !== block[field]) {
          state.editedFields.push(`${index + 1}.${field}`);
          updated[field] = value;
        }
      });
      return updated;
    });
    const evaluation = evaluatePlan(nextBlocks);
    state.result = { ...state.result, blocks: nextBlocks, evaluation, metrics: evaluation.metrics };
    state.explanation = explainResult(state.validation, state.result, data);
    state.notice = `Đã cập nhật ${state.editedFields.length} trường; quay lại bước phê duyệt.`;
    state.phase = 6;
    render();
  }

  scope.delegate(host, 'input', '[data-ai-input]', (event) => { state.input = event.target.value; });
  scope.delegate(host, 'change', '[data-ai-concept]', (event) => { state.conceptId = event.target.value; });
  scope.delegate(host, 'input', '[data-ai-reason]', (event) => { state.rejectReason = event.target.value; });
  scope.delegate(host, 'click', '[data-ai-sample]', (_event, element) => {
    state.input = SAMPLE_PROMPTS[Number(element.dataset.aiSample)];
    state.phase = 1;
    render();
  });
  scope.delegate(host, 'click', '[data-ai-submit]', submitInput);
  scope.delegate(host, 'click', '[data-ai-process]', startProcessing);
  scope.delegate(host, 'click', '[data-ai-phase]', (_event, element) => setPhase(element.dataset.aiPhase));
  scope.delegate(host, 'click', '[data-ai-decision]', (_event, element) => {
    const decision = element.dataset.aiDecision;
    if (decision === 'edit') {
      state.decision = 'edit';
      state.phase = 4;
      state.notice = '';
      render();
      return;
    }
    saveDecision(decision);
  });
  scope.delegate(host, 'click', '[data-ai-apply-edit]', applyEdits);
  scope.delegate(host, 'click', '[data-ai-reset]', () => {
    clearTimers();
    Object.assign(state, {
      phase: 1, validation: null, processing: null, result: null, explanation: null,
      decision: '', editedFields: [], rejectReason: '', saved: null, notice: ''
    });
    render();
  });
  scope.onDispose(clearTimers);

  render();
  return { setPhase, reset: () => setPhase(1) };
}
