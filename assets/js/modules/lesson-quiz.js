/**
 * modules/lesson-quiz.js
 * Quiz ôn tập sau mỗi chương (25 câu) + Quiz tổng ôn kiểm tra (~100 câu, tổ hợp toàn bộ chương).
 *
 * Kết quả lưu localStorage (key: archstudio_quiz_v1) theo dạng:
 *   { [userId]: { [quizId]: { score, total, answers, ts } } }
 */

import { escapeHtml } from '../utils.js';
import { CHAPTER_QUIZ_BANK, buildFinalQuizQuestions } from './quiz-bank/index.js';

const QUIZ_KEY = 'archstudio_quiz_v1';

export const FINAL_QUIZ_ID = 'final-review';

// ----- localStorage -----

function readDb() {
  try {
    const value = JSON.parse(localStorage.getItem(QUIZ_KEY) || '{}');
    return (value && typeof value === 'object' && !Array.isArray(value)) ? value : {};
  } catch {
    return {};
  }
}

function saveResult(userId, quizId, score, total, answers) {
  const db = readDb();
  if (!db[userId] || typeof db[userId] !== 'object') db[userId] = {};
  db[userId][quizId] = { score, total, answers, ts: Date.now() };
  try {
    localStorage.setItem(QUIZ_KEY, JSON.stringify(db));
  } catch {
    /* bỏ qua nếu localStorage đầy */
  }
}

export function getQuizResult(userId, quizId) {
  const result = readDb()[userId]?.[quizId];
  return result && typeof result === 'object' && Number.isFinite(Number(result.score)) ? result : null;
}

export function getChapterQuizResult(userId, lessonId) {
  return getQuizResult(userId, lessonId);
}

// ----- HTML helpers -----

function choiceLetter(index) {
  return String.fromCharCode(65 + index);
}

function questionHtml(question, qIndex, { answered = false, chosenIndex = null, showChapter = false } = {}) {
  const chapterTag = showChapter && question.chapter
    ? `<span class="cq-q-tag">${escapeHtml(question.chapter)}</span>`
    : '';

  const choicesHtml = question.choices.map((choice, index) => {
    let cls = 'cq-choice';
    if (answered) {
      if (index === question.answer) cls += ' is-correct';
      else if (chosenIndex === index) cls += ' is-wrong';
    }
    return `
      <button type="button" class="${cls}" data-choice="${index}"
        ${answered ? 'disabled' : ''}
        aria-label="${choiceLetter(index)}. ${escapeHtml(choice)}">
        <span class="cq-choice__letter">${choiceLetter(index)}</span>
        <span>${escapeHtml(choice)}</span>
      </button>`;
  }).join('');

  const icon = answered
    ? (chosenIndex === null ? '•' : (chosenIndex === question.answer ? '✓' : '✗'))
    : '';

  return `
    <div class="cq-question ${answered ? 'is-answered' : ''}" data-q="${qIndex}">
      <p class="cq-q-text"><strong>${qIndex + 1}.</strong> ${chapterTag}${escapeHtml(question.q)}</p>
      <div class="cq-choices">${choicesHtml}</div>
      <div class="cq-explain" ${answered ? '' : 'hidden'}>
        <span class="cq-explain__icon" aria-hidden="true">${icon}</span>
        <span>${escapeHtml(question.explain)}</span>
      </div>
    </div>`;
}

function panelHtml(config, questions, prevResult) {
  const done = Boolean(prevResult);
  const passed = done && prevResult.score >= Math.ceil(questions.length * 0.67);
  const prevTotal = Number(prevResult?.total) || questions.length;
  const chosenAnswers = Array.isArray(prevResult?.answers) ? prevResult.answers : [];

  return `
    <section class="cq-panel" aria-label="${escapeHtml(config.title)}">
      <div class="cq-header">
        <div>
          <span class="eyebrow">${escapeHtml(config.eyebrow)}</span>
          <h3 class="cq-title">${escapeHtml(config.title)}</h3>
          <p class="cq-intro">${escapeHtml(config.description)}</p>
        </div>
        ${done
          ? `<div class="cq-prev">
               <span>Lần trước: <strong>${Number(prevResult.score)}/${prevTotal}</strong> câu đúng</span>
               <button type="button" class="cq-redo">Làm lại</button>
             </div>`
          : '<span class="badge badge--sage">Chưa làm</span>'}
      </div>
      <div class="cq-questions">
        ${questions.map((question, index) => questionHtml(question, index, {
          answered: done,
          chosenIndex: done ? (Number.isInteger(chosenAnswers[index]) ? chosenAnswers[index] : null) : null,
          showChapter: Boolean(config.showChapter)
        })).join('')}
      </div>
      ${done
        ? `<div class="cq-result">
             <div class="cq-result__box ${passed ? 'is-pass' : 'is-fail'}">
               <strong>${Number(prevResult.score)}/${questions.length}</strong>
               <span>${passed ? 'Đạt yêu cầu — tiếp tục ôn để nhớ lâu hơn.' : 'Cần ôn thêm — nhấn Làm lại để thử lại.'}</span>
               <button type="button" class="cq-redo">Làm lại</button>
             </div>
           </div>`
        : `<div class="cq-progress-bar">
             <span class="cq-answered-count">0/${questions.length} câu đã trả lời</span>
             <span class="cq-hint">Chọn một đáp án cho mỗi câu — xem kết quả và giải thích ngay.</span>
           </div>`}
    </section>`;
}

function renderQuiz(host, config, userId, { retake = false } = {}) {
  const questions = config.questions;
  if (!questions?.length) return;

  let prevResult = retake ? null : getQuizResult(userId, config.id);
  // Bỏ qua kết quả cũ nếu số câu đã thay đổi (ví dụ trước đây ngân hàng chỉ có 5 câu).
  if (prevResult && Number(prevResult.total) !== questions.length) prevResult = null;

  host.removeAttribute('aria-busy');
  host.innerHTML = panelHtml(config, questions, prevResult);

  const panel = host.querySelector('.cq-panel');
  if (!panel) return;

  panel.querySelectorAll('.cq-redo').forEach((redoButton) => {
    redoButton.addEventListener('click', () => renderQuiz(host, config, userId, { retake: true }));
  });

  if (prevResult) return;

  const answers = new Array(questions.length).fill(null);

  function updateCount() {
    const doneCount = answers.filter((answer) => answer !== null).length;
    const countEl = panel.querySelector('.cq-answered-count');
    if (countEl) countEl.textContent = `${doneCount}/${questions.length} câu đã trả lời`;
    return doneCount;
  }

  panel.querySelectorAll('.cq-choice').forEach((button) => {
    button.addEventListener('click', () => {
      const questionEl = button.closest('.cq-question');
      if (!questionEl || questionEl.classList.contains('is-answered')) return;
      const qIndex = Number(questionEl.dataset.q);
      const chosen = Number(button.dataset.choice);
      const question = questions[qIndex];
      if (!question) return;

      answers[qIndex] = chosen;
      questionEl.classList.add('is-answered');

      questionEl.querySelectorAll('.cq-choice').forEach((choiceButton) => {
        const choiceIndex = Number(choiceButton.dataset.choice);
        choiceButton.disabled = true;
        choiceButton.classList.remove('is-selected');
        if (choiceIndex === question.answer) {
          choiceButton.classList.add('is-correct');
        } else if (choiceIndex === chosen) {
          choiceButton.classList.add('is-wrong');
        }
      });
      button.classList.add('is-selected');

      const explainEl = questionEl.querySelector('.cq-explain');
      if (explainEl) {
        explainEl.hidden = false;
        const iconEl = explainEl.querySelector('.cq-explain__icon');
        if (iconEl) iconEl.textContent = chosen === question.answer ? '✓' : '✗';
      }

      const doneCount = updateCount();
      if (doneCount === questions.length) {
        let score = 0;
        questions.forEach((item, index) => {
          if (answers[index] === item.answer) score += 1;
        });
        saveResult(userId, config.id, score, questions.length, answers);
        config.onComplete?.(score, questions.length);
        renderQuiz(host, config, userId);
      }
    });
  });
}

// ----- Public API -----

/** Gắn quiz ôn tập của một chương vào container. */
export function mountChapterQuiz(container, lesson, userId, options = {}) {
  if (!container || !lesson) return;
  const questions = CHAPTER_QUIZ_BANK[lesson.id];
  if (!questions?.length) return;

  renderQuiz(container, {
    id: lesson.id,
    eyebrow: 'Quiz ôn tập chương',
    title: lesson.title,
    description: `Gồm ${questions.length} câu hỏi trắc nghiệm để củng cố kiến thức ngay sau khi học xong chương này.`,
    questions,
    onComplete: options.onComplete
  }, userId);
}

/** Gắn quiz tổng ôn kiểm tra (tổ hợp toàn bộ chương đã công bố). */
export function mountFinalQuiz(container, lessons, userId, options = {}) {
  if (!container) return;
  const lessonIds = (lessons || []).map((lesson) => lesson.id);
  const questions = buildFinalQuizQuestions(lessonIds);
  if (!questions?.length) return;

  const chapterCount = new Set(questions.map((question) => question.lessonId)).size;
  renderQuiz(container, {
    id: FINAL_QUIZ_ID,
    eyebrow: 'Quiz tổng ôn kiểm tra',
    title: 'Quiz tổng hợp toàn bộ chương',
    description: `${questions.length} câu hỏi tổ hợp kiến thức ${chapterCount} chương đã học, dùng để ôn tập trước bài kiểm tra.`,
    questions,
    showChapter: true,
    onComplete: options.onComplete
  }, userId);
}
