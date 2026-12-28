// Flashcard ôn tập môn học: lật thẻ, lọc/tìm kiếm, đánh dấu đã nhớ, CRUD qua api.js.
// Kết quả ôn được lưu vào collection quizAttempts (type = 'flashcard') trong db.json.

import { create, remove, update } from '../api.js';
import { canManageContent, queryRecords } from './learning-data.js';
import { escapeHtml } from '../utils.js';

const CATEGORIES = [
  'Lịch sử và lý luận',
  'Tổ chức không gian',
  'Bản vẽ kỹ thuật',
  'Kết cấu và vật liệu'
];

export function createFlashcardsView(host, { data, user, scope, onChange = () => {}, initialFilter = {} } = {}) {
  if (!host) return { setFilter: () => {}, refresh: () => {} };

  const canEdit = canManageContent(user);
  const state = {
    q: '',
    category: initialFilter.category || 'all',
    lessonId: initialFilter.lessonId || 'all',
    page: 1,
    index: 0,
    flipped: false,
    knownIds: new Set(),
    shuffled: false,
    list: []
  };

  function currentCards() {
    const result = queryRecords(data.flashcards.filter((item) => item.status !== 'archived'), {
      q: state.q,
      entity: 'flashcards',
      filters: {
        category: state.category,
        lessonId: state.lessonId
      },
      sortBy: 'id',
      page: state.page,
      pageSize: 6
    });
    state.list = state.shuffled ? [...result.items].sort(() => Math.random() - 0.5) : result.items;
    state.index = Math.min(state.index, Math.max(0, state.list.length - 1));
    return result;
  }

  function card() {
    return state.list[state.index] || null;
  }

  function render() {
    const result = currentCards();
    const active = card();
    const categoryOptions = [...new Set([...CATEGORIES, ...data.flashcards.map((item) => item.category)])];
    const lessonOptions = data.lessons.map((lesson) => ({ id: lesson.id, label: lesson.title.replace(/^Chương \d+\s*·\s*/, '') }));

    host.innerHTML = `
      <div class="lh-toolbar">
        <label class="lh-field lh-field--grow">
          <span>Tìm kiếm thẻ</span>
          <input type="search" data-fc-search value="${escapeHtml(state.q)}" placeholder="Từ khoá, câu hỏi, gợi ý…" />
        </label>
        <label class="lh-field">
          <span>Chủ đề</span>
          <select data-fc-category>
            <option value="all">Tất cả</option>
            ${categoryOptions.map((item) => `<option value="${escapeHtml(item)}" ${state.category === item ? 'selected' : ''}>${escapeHtml(item)}</option>`).join('')}
          </select>
        </label>
        <label class="lh-field">
          <span>Bài giảng</span>
          <select data-fc-lesson>
            <option value="all">Tất cả</option>
            ${lessonOptions.map((item) => `<option value="${escapeHtml(item.id)}" ${state.lessonId === item.id ? 'selected' : ''}>${escapeHtml(item.label)}</option>`).join('')}
          </select>
        </label>
        ${canEdit ? '<button class="button button--small button--primary" type="button" data-fc-create>+ Thêm thẻ</button>' : ''}
      </div>

      <div class="lh-meta-row">
        <span>${result.total} thẻ · Trang ${result.page}/${result.pageCount} · Đã nhớ ${state.knownIds.size}</span>
        <div class="lh-inline-actions">
          <button class="button button--small button--outline" type="button" data-fc-shuffle aria-pressed="${state.shuffled}">${state.shuffled ? 'Tắt xáo trộn' : 'Xáo trộn'}</button>
          ${result.pageCount > 1 ? `<button class="button button--small button--outline" type="button" data-fc-page data-delta="-1" ${result.page <= 1 ? 'disabled' : ''}>←</button><button class="button button--small button--outline" type="button" data-fc-page data-delta="1" ${result.page >= result.pageCount ? 'disabled' : ''}>→</button>` : ''}
        </div>
      </div>

      ${active ? `
        <div class="fc-stage" data-fc-card data-card-id="${escapeHtml(active.id)}">
          <div class="fc-stage__top">
            <span class="badge badge--accent">${escapeHtml(active.category)}</span>
            <span class="muted">${state.index + 1} / ${state.list.length} · ${escapeHtml(active.lessonId || 'Ôn tổng hợp')}</span>
          </div>
          <button class="fc-flip" type="button" data-fc-flip aria-live="polite">
            <span class="eyebrow">${state.flipped ? 'Đáp án' : 'Câu hỏi'}</span>
            <strong>${escapeHtml(state.flipped ? active.back : active.front)}</strong>
            ${state.flipped && active.hint ? `<small>Gợi ý: ${escapeHtml(active.hint)}</small>` : ''}
            <span class="fc-flip__hint">Nhấn để ${state.flipped ? 'xem câu hỏi' : 'lật đáp án'}</span>
          </button>
          <div class="fc-stage__actions">
            <button class="button button--small button--outline" type="button" data-fc-nav data-delta="-1" ${state.index === 0 ? 'disabled' : ''}>Thẻ trước</button>
            <button class="button button--small button--primary" type="button" data-fc-known>${state.knownIds.has(active.id) ? '✓ Đã nhớ' : 'Đánh dấu đã nhớ'}</button>
            <button class="button button--small button--outline" type="button" data-fc-nav data-delta="1" ${state.index >= state.list.length - 1 ? 'disabled' : ''}>Thẻ tiếp</button>
            ${canEdit ? `<button class="button button--small button--outline" type="button" data-fc-edit>Sửa</button><button class="button button--small button--danger" type="button" data-fc-delete>Xoá</button>` : ''}
          </div>
        </div>
      ` : '<div class="empty-state"><h3>Không có thẻ phù hợp</h3><p>Thử đổi từ khoá hoặc bộ lọc.</p></div>'}

      <details class="lh-form-panel" data-fc-form-panel>
        <summary>${canEdit ? 'Biên tập thẻ (CRUD)' : 'Danh sách thẻ trong trang'}</summary>
        ${canEdit ? `
          <form class="lh-form" data-fc-form>
            <input type="hidden" name="id" />
            <label class="lh-field"><span>Câu hỏi (mặt trước)</span><input name="front" required maxlength="240" /></label>
            <label class="lh-field"><span>Đáp án (mặt sau)</span><textarea name="back" rows="3" required maxlength="800"></textarea></label>
            <label class="lh-field"><span>Gợi ý</span><input name="hint" maxlength="240" /></label>
            <label class="lh-field"><span>Chủ đề</span><input name="category" list="fc-categories" required maxlength="80" /></label>
            <datalist id="fc-categories">${categoryOptions.map((item) => `<option value="${escapeHtml(item)}"></option>`).join('')}</datalist>
            <label class="lh-field"><span>Bài giảng</span>
              <select name="lessonId">
                <option value="">— Không gắn bài —</option>
                ${lessonOptions.map((item) => `<option value="${escapeHtml(item.id)}">${escapeHtml(item.label)}</option>`).join('')}
              </select>
            </label>
            <div class="lh-inline-actions">
              <button class="button button--small button--primary" type="submit">Lưu thẻ</button>
              <button class="button button--small button--outline" type="button" data-fc-cancel>Huỷ</button>
            </div>
            <p class="lh-feedback" data-fc-feedback role="status"></p>
          </form>
        ` : ''}
        <ul class="lh-compact-list">
          ${state.list.map((item, index) => `
            <li><button type="button" data-fc-pick="${index}" class="${index === state.index ? 'is-current' : ''}">${index + 1}. ${escapeHtml(item.front)}</button></li>
          `).join('')}
        </ul>
      </details>
    `;
  }

  async function saveReview(active) {
    if (!active || state.knownIds.has(active.id)) return;
    state.knownIds.add(active.id);
    if (user?.role === 'visitor') {
      render();
      return;
    }
    try {
      await create('quizAttempts', {
        userId: user?.id || 'guest',
        type: 'flashcard',
        lessonId: active.lessonId || '',
        score: state.knownIds.size,
        total: data.flashcards.length,
        answers: [{ cardId: active.id, selected: 'Đã nhớ', correct: true }],
        createdAt: new Date().toISOString(),
        status: 'completed'
      });
      onChange();
    } catch (error) {
      state.knownIds.delete(active.id);
      console.error('[flashcards] lưu tiến độ thất bại:', error);
    }
    render();
  }

  async function submitForm(event) {
    event.preventDefault();
    const form = event.target;
    const feedback = host.querySelector('[data-fc-feedback]');
    const payload = Object.fromEntries(new FormData(form).entries());
    const id = payload.id;
    delete payload.id;
    payload.hint = payload.hint || '';
    payload.lessonId = payload.lessonId || '';
    payload.createdBy = user?.id || 'guest';
    payload.status = 'active';

    try {
      if (id) await update('flashcards', id, payload);
      else await create('flashcards', payload);
      form.reset();
      host.querySelector('[data-fc-form-panel]')?.removeAttribute('open');
      onChange();
      render();
    } catch (error) {
      if (feedback) feedback.textContent = error.message;
    }
  }

  scope.delegate(host, 'input', '[data-fc-search]', (event) => {
    state.q = event.target.value;
    state.page = 1;
    state.index = 0;
    state.flipped = false;
    const position = event.target.selectionStart;
    render();
    const input = host.querySelector('[data-fc-search]');
    input?.focus();
    input?.setSelectionRange(position, position);
  });
  scope.delegate(host, 'change', '[data-fc-category]', (event) => {
    state.category = event.target.value;
    state.page = 1;
    state.index = 0;
    state.flipped = false;
    render();
  });
  scope.delegate(host, 'change', '[data-fc-lesson]', (event) => {
    state.lessonId = event.target.value;
    state.page = 1;
    state.index = 0;
    state.flipped = false;
    render();
  });
  scope.delegate(host, 'click', '[data-fc-flip]', () => {
    state.flipped = !state.flipped;
    render();
  });
  scope.delegate(host, 'click', '[data-fc-nav]', (_event, element) => {
    state.index = Math.min(Math.max(0, state.index + Number(element.dataset.delta)), state.list.length - 1);
    state.flipped = false;
    render();
  });
  scope.delegate(host, 'click', '[data-fc-page]', (_event, element) => {
    state.page = Math.max(1, state.page + Number(element.dataset.delta));
    state.index = 0;
    state.flipped = false;
    render();
  });
  scope.delegate(host, 'click', '[data-fc-pick]', (_event, element) => {
    state.index = Number(element.dataset.fcPick);
    state.flipped = false;
    render();
  });
  scope.delegate(host, 'click', '[data-fc-known]', () => saveReview(card()));
  scope.delegate(host, 'click', '[data-fc-shuffle]', () => {
    state.shuffled = !state.shuffled;
    state.flipped = false;
    render();
  });
  scope.delegate(host, 'click', '[data-fc-create]', () => {
    const form = host.querySelector('[data-fc-form]');
    form?.reset();
    host.querySelector('[data-fc-form-panel]')?.setAttribute('open', '');
    host.querySelector('[name="front"]')?.focus();
  });
  scope.delegate(host, 'click', '[data-fc-edit]', () => {
    const active = card();
    const form = host.querySelector('[data-fc-form]');
    if (!active || !form) return;
    form.elements.id.value = active.id;
    form.elements.front.value = active.front;
    form.elements.back.value = active.back;
    form.elements.hint.value = active.hint || '';
    form.elements.category.value = active.category;
    form.elements.lessonId.value = active.lessonId || '';
    host.querySelector('[data-fc-form-panel]')?.setAttribute('open', '');
  });
  scope.delegate(host, 'click', '[data-fc-cancel]', () => {
    host.querySelector('[data-fc-form]')?.reset();
    host.querySelector('[data-fc-form-panel]')?.removeAttribute('open');
  });
  scope.delegate(host, 'click', '[data-fc-delete]', async () => {
    const active = card();
    if (!active || !window.confirm(`Xoá thẻ "${active.front}"?`)) return;
    try {
      await remove('flashcards', active.id);
      state.index = 0;
      state.flipped = false;
      onChange();
      render();
    } catch (error) {
      console.error('[flashcards] xoá thất bại:', error);
    }
  });
  scope.delegate(host, 'submit', '[data-fc-form]', submitForm);

  render();
  return {
    setFilter(patch) {
      Object.assign(state, patch);
      state.page = 1;
      state.index = 0;
      state.flipped = false;
      render();
    },
    refresh: render
  };
}
