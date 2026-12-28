// Mini-quiz tự sinh từ flashcards trong db.json: xáo trộn câu hỏi + phương án nhiễu,
// chấm điểm, giải thích từng câu và lưu lịch sử vào collection quizAttempts.

import { create } from '../api.js';
import { scopeAttempts } from './learning-data.js';
import { escapeHtml } from '../utils.js';

function shuffle(items) {
  const list = [...items];
  for (let i = list.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

function truncate(value, max = 92) {
  const text = String(value ?? '');
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

/** Sinh đề từ danh sách thẻ active; mỗi câu 4 phương án gồm 1 đáp án đúng. */
export function buildQuiz(cards, { limit = 6, category = 'all' } = {}) {
  const pool = cards.filter((card) => card.status !== 'archived' && (category === 'all' || card.category === category));
  const chosen = shuffle(pool).slice(0, Math.min(limit, pool.length));

  return chosen.map((card) => {
    const distractors = shuffle(pool.filter((item) => item.id !== card.id && item.category === card.category))
      .concat(shuffle(pool.filter((item) => item.id !== card.id && item.category !== card.category)))
      .map((item) => truncate(item.back))
      .filter((value, index, list) => list.indexOf(value) === index && value !== truncate(card.back))
      .slice(0, 3);
    const options = shuffle([truncate(card.back), ...distractors]);
    return {
      cardId: card.id,
      question: card.front,
      hint: card.hint || '',
      category: card.category,
      options,
      answer: truncate(card.back),
      explanation: card.back
    };
  });
}

export function createQuizView(host, { data, user, scope, onChange = () => {} } = {}) {
  if (!host) return { start: () => {} };

  const state = {
    category: 'all',
    limit: 6,
    questions: [],
    answers: new Map(),
    submitted: false,
    score: 0
  };

  function render() {
    const history = scopeAttempts(data.quizAttempts, user)
      .filter((attempt) => attempt.type === 'quiz')
      .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
      .slice(0, 5);
    const categories = [...new Set(data.flashcards.map((item) => item.category))];
    const answered = state.answers.size;

    host.innerHTML = `
      <div class="lh-toolbar">
        <label class="lh-field">
          <span>Chủ đề</span>
          <select data-qz-category ${state.questions.length ? 'disabled' : ''}>
            <option value="all">Tất cả</option>
            ${categories.map((item) => `<option value="${escapeHtml(item)}" ${state.category === item ? 'selected' : ''}>${escapeHtml(item)}</option>`).join('')}
          </select>
        </label>
        <label class="lh-field">
          <span>Số câu</span>
          <select data-qz-limit ${state.questions.length ? 'disabled' : ''}>
            ${[4, 6, 8, 10].map((count) => `<option value="${count}" ${state.limit === count ? 'selected' : ''}>${count} câu</option>`).join('')}
          </select>
        </label>
        <button class="button button--small button--primary" type="button" data-qz-start>${state.questions.length ? 'Làm đề mới' : 'Bắt đầu làm quiz'}</button>
      </div>

      ${state.questions.length ? `
        <div class="qz-progress"><span>Đã trả lời ${answered}/${state.questions.length}</span>${state.submitted ? `<strong class="qz-score">${state.score}/${state.questions.length} điểm</strong>` : ''}</div>
        <ol class="qz-list">
          ${state.questions.map((question, index) => {
            const picked = state.answers.get(question.cardId);
            const correct = state.submitted && picked === question.answer;
            return `
              <li class="qz-item ${state.submitted ? (correct ? 'is-correct' : 'is-wrong') : ''}" data-question-id="${escapeHtml(question.cardId)}">
                <div class="qz-item__head"><span class="qz-number">Câu ${index + 1}</span><span class="badge">${escapeHtml(question.category)}</span></div>
                <p class="qz-question">${escapeHtml(question.question)}</p>
                <div class="qz-options" role="radiogroup" aria-label="${escapeHtml(question.question)}">
                  ${question.options.map((option) => `
                    <label class="qz-option ${picked === option ? 'is-picked' : ''} ${state.submitted && option === question.answer ? 'is-answer' : ''}">
                      <input type="radio" name="q-${escapeHtml(question.cardId)}" value="${escapeHtml(option)}"
                        ${picked === option ? 'checked' : ''} ${state.submitted ? 'disabled' : ''} data-qz-option="${escapeHtml(question.cardId)}" />
                      <span>${escapeHtml(option)}</span>
                    </label>
                  `).join('')}
                </div>
                ${state.submitted ? `
                  <p class="qz-explain"><strong>${correct ? 'Đúng' : 'Chưa đúng'}.</strong> ${escapeHtml(question.explanation)}</p>
                ` : `<small class="muted">Gợi ý: ${escapeHtml(question.hint || 'Nhớ lại bài giảng tương ứng.')}</small>`}
              </li>
            `;
          }).join('')}
        </ol>
        ${state.submitted ? '<p class="lh-feedback" role="status">Kết quả đã được lưu vào lịch sử học tập trong db.json.</p>' : `
          <div class="lh-inline-actions">
            <button class="button button--primary" type="button" data-qz-submit ${answered < state.questions.length ? 'disabled' : ''}>Nộp bài &amp; xem giải thích</button>
            <button class="button button--outline" type="button" data-qz-reset>Bỏ làm</button>
          </div>
        `}
      ` : '<p class="muted">Chọn chủ đề và số câu, sau đó bấm <strong>Bắt đầu làm quiz</strong>.</p>'}

      <section class="lh-history">
        <h3>Lịch sử quiz gần đây</h3>
        ${history.length ? `
          <ul class="lh-compact-list">
            ${history.map((attempt) => `<li><span>${escapeHtml(attempt.lessonId || 'Tổng hợp')} · ${attempt.score}/${attempt.total} điểm</span><small>${escapeHtml((attempt.createdAt || '').slice(0, 10))}</small></li>`).join('')}
          </ul>
        ` : '<p class="muted">Chưa có lượt làm quiz nào.</p>'}
      </section>
    `;
  }

  function start() {
    state.questions = buildQuiz(data.flashcards, { limit: state.limit, category: state.category });
    state.answers = new Map();
    state.submitted = false;
    state.score = 0;
    render();
  }

  scope.delegate(host, 'change', '[data-qz-category]', (event) => { state.category = event.target.value; });
  scope.delegate(host, 'change', '[data-qz-limit]', (event) => { state.limit = Number(event.target.value); });
  scope.delegate(host, 'click', '[data-qz-start]', start);
  scope.delegate(host, 'click', '[data-qz-reset]', () => {
    state.questions = [];
    state.answers = new Map();
    state.submitted = false;
    render();
  });
  scope.delegate(host, 'change', '[data-qz-option]', (event) => {
    state.answers.set(event.target.dataset.qzOption, event.target.value);
    render();
  });
  scope.delegate(host, 'click', '[data-qz-submit]', async () => {
    if (state.submitted || state.answers.size < state.questions.length) return;
    state.score = state.questions.filter((question) => state.answers.get(question.cardId) === question.answer).length;
    state.submitted = true;
    render();
    if (user?.role === 'visitor') {
      console.info('[quiz] Khách tham quan không lưu lịch sử quiz.');
      return;
    }
    try {
      await create('quizAttempts', {
        userId: user?.id || 'guest',
        type: 'quiz',
        lessonId: state.category === 'all' ? 'tong-hop' : (data.flashcards.find((card) => card.category === state.category)?.lessonId || ''),
        score: state.score,
        total: state.questions.length,
        answers: state.questions.map((question) => ({
          cardId: question.cardId,
          selected: state.answers.get(question.cardId),
          correct: state.answers.get(question.cardId) === question.answer
        })),
        createdAt: new Date().toISOString(),
        status: 'completed'
      });
      onChange();
    } catch (error) {
      console.error('[quiz] lưu kết quả thất bại:', error);
    }
  });

  render();
  return { start };
}
