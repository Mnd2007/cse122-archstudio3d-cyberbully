// Tiện ích mở rộng AI 7 bước: Input → Validation → Processing → Result → Explanation → Accept/Edit/Reject → Save.
// Toàn bộ xử lý chạy trên core/ai-engine.js + core/rules.js, lưu kết quả vào db.json qua facade api.js.

import { create, update } from '../api.js';
import { explainResult, processPrompt, validatePrompt } from '../core/ai-engine.js';
import { evaluatePlan } from '../core/rules.js';
import { scopeSuggestions } from './learning-data.js';
import { escapeHtml } from '../utils.js';

const PHASES = [
  'Input', 'Validation', 'Processing', 'Result', 'Explanation', 'Accept / Edit / Reject', 'Save'
];

const SAMPLE_PROMPTS = [
  'Nhà vườn 3 thế hệ, ưu tiên cây xanh, phòng khách chung và thông gió tự nhiên',
  'Nhà ống tối giản cho đô thị, cần giếng trời lấy sáng giữa nhà',
  'Nhà văn hóa làng nghề có hội trường, không gian trưng bày và sân cây xanh'
];

const clone = (value) => JSON.parse(JSON.stringify(value));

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

  function setPhase(next) {
    clearTimers();
    state.phase = Math.min(Math.max(1, Number(next) || 1), PHASES.length);
    render();
  }

  function renderStepper() {
    return `<ol class="ai-stepper" aria-label="Luồng xử lý AI 7 bước">
      ${PHASES.map((label, index) => {
        const num = index + 1;
        const status = num === state.phase ? 'is-current' : num < state.phase ? 'is-done' : '';
        return `<li class="${status}"><button type="button" data-ai-phase="${num}" ${num > state.phase ? 'disabled' : ''} aria-current="${num === state.phase ? 'step' : 'false'}"><span>${num}</span>${escapeHtml(label)}</button></li>`;
      }).join('')}
    </ol>`;
  }

  function renderInput() {
    return `
      <div class="ai-block">
        <span class="eyebrow">Bước 1 · Input</span>
        <h3>Mô tả ý tưởng thiết kế</h3>
        <label class="lh-field">
          <span>Yêu cầu công năng, bối cảnh, khí hậu (10–${500} ký tự)</span>
          <textarea data-ai-input rows="4" maxlength="500" placeholder="Ví dụ: Nhà vườn 3 thế hệ, ưu tiên cây xanh và thông gió tự nhiên…">${escapeHtml(state.input)}</textarea>
        </label>
        <div class="ai-chips">
          ${SAMPLE_PROMPTS.map((text, index) => `<button class="chip" type="button" data-ai-sample="${index}">${escapeHtml(text.split(',')[0])}</button>`).join('')}
        </div>
        <label class="lh-field">
          <span>Gắn vào ý tưởng đồ án (tuỳ chọn, sẽ lưu khối vào bản ghi)</span>
          <select data-ai-concept>
            <option value="">— Không gắn —</option>
            ${data.concepts.map((item) => `<option value="${escapeHtml(item.id)}" ${state.conceptId === item.id ? 'selected' : ''}>${escapeHtml(item.title)}</option>`).join('')}
          </select>
        </label>
        <div class="lh-inline-actions"><button class="button button--primary" type="button" data-ai-submit>Kiểm tra &amp; sinh phương án →</button></div>
      </div>
    `;
  }

  function renderValidation() {
    const v = state.validation;
    if (!v) return '';
    const checks = [
      { label: 'Có nội dung mô tả', ok: Boolean(v.text) },
      { label: `Độ dài ${v.text.length}/500 ký tự (tối thiểu 10)`, ok: !v.errors.some((e) => e.includes('ký tự')) },
      { label: 'Không chứa HTML, liên kết hoặc mã thực thi', ok: !v.errors.some((e) => e.includes('HTML')) }
    ];
    return `
      <div class="ai-block">
        <span class="eyebrow">Bước 2 · Validation</span>
        <h3>Kiểm tra đầu vào ${v.ok ? '<span class="badge badge--success">Hợp lệ</span>' : '<span class="badge badge--danger">Từ chối</span>'}</h3>
        <ul class="ai-checklist">
          ${checks.map((c) => `<li class="${c.ok ? 'is-ok' : 'is-error'}"><span>${c.ok ? '✓' : '✕'}</span>${escapeHtml(c.label)}</li>`).join('')}
        </ul>
        ${v.errors.length ? `<p class="lh-feedback is-error" role="alert">${v.errors.map(escapeHtml).join(' ')}</p>` : `
          <p><strong>Yêu cầu trích xuất:</strong> ${v.requirements.map((item) => `<span class="badge">${escapeHtml(item)}</span>`).join(' ')}</p>
          <div class="lh-inline-actions"><button class="button button--primary" type="button" data-ai-process>Tiếp tục: xử lý →</button> <button class="button button--outline" type="button" data-ai-phase="1">← Sửa đầu vào</button></div>
        `}
      </div>
    `;
  }

  function renderProcessing() {
    const p = state.processing;
    if (!p) return '';
    const doneCount = p.done;
    return `
      <div class="ai-block">
        <span class="eyebrow">Bước 3 · Processing</span>
        <h3>Sinh phương án theo 10 quy tắc</h3>
        <ol class="ai-pipeline">
          ${p.steps.map((text, index) => `
            <li class="${index < doneCount ? 'is-done' : index === doneCount ? 'is-active' : ''}">
              <span>${index < doneCount ? '✓' : index === doneCount ? '⋯' : '·'}</span>${escapeHtml(text)}
            </li>
          `).join('')}
        </ol>
        ${doneCount >= p.steps.length ? '<div class="lh-inline-actions"><button class="button button--primary" type="button" data-ai-phase="4">Xem kết quả →</button></div>' : ''}
      </div>
    `;
  }

  function renderPlanSvg(blocks, evaluation) {
    const violationKeys = new Set(evaluation.results.flatMap((rule) => (rule.status === 'fail' ? rule.keys : [])));
    return `
      <svg class="sim-canvas ai-preview" viewBox="-4 -4 108 112" role="img" aria-label="Mặt bằng phương án AI">
        <rect class="sim-site" x="0" y="0" width="100" height="100" rx="1" />
        ${Array.from({ length: 9 }, (_, i) => `<line class="sim-grid" x1="${(i + 1) * 10}" y1="0" x2="${(i + 1) * 10}" y2="100" />`).join('')}
        ${Array.from({ length: 9 }, (_, i) => `<line class="sim-grid" x1="0" y1="${(i + 1) * 10}" x2="100" y2="${(i + 1) * 10}" />`).join('')}
        ${blocks.map((block, index) => {
          const key = block._id || `ai-${index + 1}`;
          const bad = violationKeys.has(key);
          return `<g class="sim-block ${bad ? 'is-violation' : ''}">
            <rect x="${block.x}" y="${block.y}" width="${block.w}" height="${block.h}" rx="1.5"
              fill="${escapeHtml(block.color || '#d9b48f')}" fill-opacity="0.86" stroke="${bad ? '#A43F36' : '#3F4743'}" stroke-width="${bad ? 1.4 : 0.6}" />
            <text x="${block.x + block.w / 2}" y="${block.y + block.h / 2 + 1.2}" text-anchor="middle" font-size="3.4" font-weight="700" fill="#1E2022">${escapeHtml(block.label || block.type)}</text>
          </g>`;
        }).join('')}
        <text x="0" y="108" class="sim-caption">${blocks.length} khối · ${evaluation.metrics.area}% phủ · ${evaluation.metrics.greenRatio}% cây xanh</text>
      </svg>
    `;
  }

  function renderResult() {
    const r = state.result;
    if (!r) return '';
    const editing = state.decision === 'edit';
    return `
      <div class="ai-block">
        <span class="eyebrow">Bước 4 · Result</span>
        <h3>Phương án đề xuất ${editing ? '<span class="badge badge--accent">Đang chỉnh sửa</span>' : ''}</h3>
        <div class="ai-metrics">
          <span>Khối: <strong>${r.metrics.count}</strong></span>
          <span>Phủ: <strong>${r.metrics.area}%</strong></span>
          <span>Cây xanh: <strong>${r.metrics.greenRatio}%</strong></span>
          <span>Pass / Warn / Fail: <strong>${r.evaluation.pass} / ${r.evaluation.warn} / ${r.evaluation.fail}</strong></span>
        </div>
        <div class="sim-layout">
          ${renderPlanSvg(r.blocks, r.evaluation)}
          <div class="ai-table-wrap">
            <table class="ai-table">
              <thead><tr><th>Khối</th><th>Loại</th><th>x</th><th>y</th><th>w</th><th>h</th></tr></thead>
              <tbody>
                ${r.blocks.map((block, index) => `
                  <tr data-ai-row="${index}">
                    <td>${editing ? `<input type="text" data-ai-edit="label" value="${escapeHtml(block.label || '')}" maxlength="60" />` : escapeHtml(block.label || block.type)}</td>
                    <td>${escapeHtml(block.type)}</td>
                    ${['x', 'y', 'w', 'h'].map((field) => `<td>${editing ? `<input type="number" data-ai-edit="${field}" value="${block[field]}" min="${field === 'x' || field === 'y' ? 0 : 5}" max="100" step="1" />` : block[field]}</td>`).join('')}
                  </tr>
                `).join('')}
              </tbody>
            </table>
            ${editing ? '<p class="muted">Sửa giá trị ô để cập nhật mặt bằng; hệ thống tính lại 10 quy tắc ngay lập tức.</p>' : ''}
          </div>
        </div>
        <div class="lh-inline-actions">
          ${state.phase === 4 ? `<button class="button button--primary" type="button" data-ai-phase="5">Xem giải thích →</button>` : ''}
          ${editing ? `<button class="button button--primary" type="button" data-ai-apply-edit>Áp dụng chỉnh sửa</button>` : ''}
        </div>
      </div>
    `;
  }

  function renderExplanation() {
    const e = state.explanation;
    if (!e) return '';
    return `
      <div class="ai-block">
        <span class="eyebrow">Bước 5 · Explanation</span>
        <h3>Giải thích &amp; trích dẫn tri thức</h3>
        <p class="ai-explain">${escapeHtml(e.text)}</p>
        <div class="ai-explain-grid">
          <div>
            <h4>Đối chiếu 10 quy tắc</h4>
            <ul class="ai-checklist">
              ${e.checklist.map((item) => `<li class="${item.status === 'pass' ? 'is-ok' : item.status === 'warn' ? 'is-warn' : 'is-error'}"><span>${item.status === 'pass' ? '✓' : item.status === 'warn' ? '!' : '✕'}</span><strong>${escapeHtml(item.label)}</strong> — ${escapeHtml(item.detail)}</li>`).join('')}
            </ul>
          </div>
          <div>
            <h4>Tài liệu tham khảo trong db.json</h4>
            <ul class="lh-compact-list">
              ${e.citations.map((cite) => `<li><span class="badge">${escapeHtml(cite.type)}</span> ${escapeHtml(cite.label)} <small>(${escapeHtml(cite.id)})</small></li>`).join('')}
            </ul>
          </div>
        </div>
        <div class="lh-inline-actions"><button class="button button--primary" type="button" data-ai-phase="6">Quyết định: Accept / Edit / Reject →</button></div>
      </div>
    `;
  }

  function renderDecision() {
    return `
      <div class="ai-block">
        <span class="eyebrow">Bước 6 · Accept / Edit / Reject</span>
        <h3>Người dùng phê duyệt phương án</h3>
        <p>${user?.role === 'visitor' ? 'Tài khoản khách tham quan chỉ xem trước: đăng nhập sinh viên/giảng viên/quản trị để lưu kết quả vào db.json.' : 'Kết quả chỉ được ghi vào db.json sau khi bạn chọn chấp nhận, chỉnh sửa hoặc từ chối có lý do.'}</p>
        <label class="lh-field">
          <span>Lý do (bắt buộc nếu từ chối)</span>
          <input type="text" data-ai-reason value="${escapeHtml(state.rejectReason)}" maxlength="240" placeholder="Ví dụ: muốn thêm hiên trước nhà…" />
        </label>
        <div class="lh-inline-actions">
          <button class="button button--primary" type="button" data-ai-decision="accepted">✓ Chấp nhận</button>
          <button class="button button--outline" type="button" data-ai-decision="edit">✎ Chỉnh sửa khối</button>
          <button class="button button--danger" type="button" data-ai-decision="rejected">✕ Từ chối</button>
        </div>
        ${state.notice ? `<p class="lh-feedback" role="status">${escapeHtml(state.notice)}</p>` : ''}
      </div>
    `;
  }

  function renderSave() {
    const s = state.saved;
    return `
      <div class="ai-block">
        <span class="eyebrow">Bước 7 · Save</span>
        <h3>Lưu vào db.json &amp; nhật ký</h3>
        ${state.saving ? '<p>Đang lưu…</p>' : s ? `
          <ul class="ai-checklist">
            <li class="is-ok"><span>✓</span>Đã lưu bản ghi <strong>${escapeHtml(s.id)}</strong> vào collection <code>aiSuggestions</code> với quyết định <strong>${escapeHtml(s.decision)}</strong>.</li>
            ${s.conceptUpdated ? `<li class="is-ok"><span>✓</span>Đã cập nhật <code>blocks</code> cho ý tưởng <strong>${escapeHtml(state.conceptId)}</strong>.</li>` : ''}
            <li class="is-ok"><span>✓</span>Hoạt động được ghi vào <code>auditLogs</code> bởi store.js.</li>
          </ul>
          <div class="lh-inline-actions"><button class="button button--primary" type="button" data-ai-reset>Tạo phương án mới</button></div>
        ` : '<p>Chưa có dữ liệu được lưu.</p>'}
      </div>
    `;
  }

  function renderHistory() {
    const history = scopeSuggestions(data.aiSuggestions, user)
      .slice()
      .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
      .slice(0, 6);
    return `
      <section class="lh-history">
        <h3>Lịch sử gợi ý AI đã lưu (${scopeSuggestions(data.aiSuggestions, user).length})</h3>
        ${history.length ? `<ul class="lh-compact-list">
          ${history.map((item) => `<li><strong>${escapeHtml(item.id)}</strong> · <span class="badge">${escapeHtml(item.decision)}</span> ${escapeHtml(item.input.slice(0, 90))}${item.input.length > 90 ? '…' : ''}</li>`).join('')}
        </ul>` : '<p class="muted">Chưa có gợi ý nào được lưu.</p>'}
      </section>
    `;
  }

  function render() {
    const sections = {
      1: renderInput,
      2: renderValidation,
      3: renderProcessing,
      4: renderResult,
      5: renderExplanation,
      6: renderDecision,
      7: renderSave
    };
    const visible = state.phase === 4 && state.decision === 'edit'
      ? [renderResult(), renderDecision()]
      : [sections[state.phase]()];

    host.innerHTML = `<div class="ai-workbench">${renderStepper()}${visible.join('')}${renderHistory()}</div>`;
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
    state.result = {
      ...state.result,
      blocks: nextBlocks,
      evaluation: evaluatePlan(nextBlocks),
      metrics: evaluatePlan(nextBlocks).metrics
    };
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
