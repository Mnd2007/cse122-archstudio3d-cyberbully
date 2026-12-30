/**
 * student/review.js
 * Trang ôn tập của sinh viên: quiz theo từng chương và quiz tổng ôn toàn bộ chương.
 */

import { requireRole } from '../auth.js';
import { getAll } from '../api.js';
import { escapeHtml, getQueryParam } from '../utils.js';
import { createPageScope } from '../core/scope.js';
import { renderEmpty, renderError, renderSkeleton } from '../ui.js';
import {
  FINAL_QUIZ_ID,
  getChapterQuizResult,
  getQuizResult,
  mountChapterQuiz,
  mountFinalQuiz
} from '../modules/lesson-quiz.js';
import { CHAPTER_QUIZ_BANK, buildFinalQuizQuestions } from '../modules/quiz-bank/index.js';

const user = await requireRole('student');
const summaryBadge = document.querySelector('#review-summary-badge');
const chapterList = document.querySelector('#review-chapter-list');
const chapterMount = document.querySelector('#review-chapter-mount');
const finalMount = document.querySelector('#review-final-mount');
const scope = createPageScope('student-review');

let lessons = [];
let currentChapterId = null;

function shortTitle(lesson) {
  return String(lesson?.title || '').replace(/^Chương\s+\d+\s*[–—-]\s*/i, '').trim() || lesson?.title || '';
}

function chapterProgress(lesson) {
  const total = CHAPTER_QUIZ_BANK[lesson.id]?.length || 0;
  const result = getChapterQuizResult(user.id, lesson.id);
  if (!total || !result || Number(result.total) !== total) {
    return { total, done: false, score: 0, percent: 0 };
  }
  const score = Math.min(total, Math.max(0, Number(result.score) || 0));
  return { total, done: true, score, percent: Math.round((score / total) * 100) };
}

function updateSummary() {
  if (!summaryBadge) return;

  if (!lessons.length) {
    summaryBadge.textContent = 'Chưa có dữ liệu ôn tập';
    return;
  }

  const completedChapters = lessons.filter((lesson) => chapterProgress(lesson).done).length;
  const finalTotal = buildFinalQuizQuestions(lessons.map((lesson) => lesson.id)).length;
  const finalResult = getQuizResult(user.id, FINAL_QUIZ_ID);
  const finalDone = Boolean(finalTotal && finalResult && Number(finalResult.total) === finalTotal);
  const totalQuizzes = lessons.length + (finalTotal ? 1 : 0);
  const completedQuizzes = completedChapters + (finalDone ? 1 : 0);
  summaryBadge.textContent = `Đã hoàn thành ${completedQuizzes}/${totalQuizzes} bài ôn tập`;
}

function renderChapterList() {
  if (!chapterList) return;

  if (!lessons.length) {
    renderEmpty(chapterList, {
      title: 'Chưa có chương ôn tập',
      message: 'Các chương đã công bố sẽ xuất hiện tại đây.'
    });
    return;
  }

  chapterList.removeAttribute('aria-busy');
  chapterList.innerHTML = lessons.map((lesson, index) => {
    const progress = chapterProgress(lesson);
    const active = lesson.id === currentChapterId;
    const category = lesson.category || `Chương ${index + 1}`;
    const status = progress.done
      ? `${progress.score}/${progress.total} câu · ${progress.percent}%`
      : 'Chưa làm';

    return `
      <button type="button"
        class="review-chapter-card ${active ? 'is-active' : ''} ${progress.done ? 'is-done' : ''}"
        data-review-chapter="${escapeHtml(lesson.id)}"
        aria-pressed="${active}">
        <span class="review-chapter-card__index">${String(index + 1).padStart(2, '0')}</span>
        <span class="review-chapter-card__body">
          <span class="eyebrow">${escapeHtml(category)}</span>
          <strong>${escapeHtml(shortTitle(lesson))}</strong>
          <small class="review-chapter-card__meta">${progress.total} câu · ${status}</small>
        </span>
      </button>
    `;
  }).join('');
}

function selectChapter(lessonId, { updateUrl = true, scroll = false } = {}) {
  const lesson = lessons.find((item) => item.id === lessonId);
  if (!lesson || !chapterMount) return;

  currentChapterId = lessonId;
  renderChapterList();

  if (CHAPTER_QUIZ_BANK[lesson.id]?.length) {
    mountChapterQuiz(chapterMount, lesson, user.id, {
      onComplete: () => {
        renderChapterList();
        updateSummary();
      }
    });
  } else {
    renderEmpty(chapterMount, {
      title: 'Chưa có câu hỏi ôn tập',
      message: 'Chương này chưa có ngân hàng câu hỏi. Hãy quay lại sau.'
    });
  }

  if (updateUrl) {
    const url = new URL(window.location.href);
    url.searchParams.set('chapter', lessonId);
    window.history.replaceState({}, '', url);
  }

  if (scroll) {
    chapterMount.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

async function initReview() {
  if (!chapterList || !chapterMount || !finalMount) return;

  if (summaryBadge) summaryBadge.textContent = 'Đang tải tiến độ…';
  renderSkeleton(chapterList, 4, 'card');
  renderSkeleton(chapterMount, 2, 'card');
  renderSkeleton(finalMount, 3, 'card');

  try {
    const lessonData = await getAll('lessons');
    lessons = lessonData.filter((lesson) => lesson.status === 'published');

    if (!lessons.length) {
      updateSummary();
      renderEmpty(chapterList, {
        title: 'Chưa có chương ôn tập',
        message: 'Nội dung môn học đang chờ công bố.'
      });
      renderEmpty(chapterMount, {
        title: 'Chưa có quiz',
        message: 'Quiz theo chương sẽ xuất hiện khi bài học được công bố.'
      });
      renderEmpty(finalMount, {
        title: 'Chưa có quiz tổng ôn',
        message: 'Đề tổng hợp sẽ xuất hiện khi bài học được công bố.'
      });
      return;
    }

    const requestedId = getQueryParam('chapter');
    const fallbackLesson = lessons.find((lesson) => CHAPTER_QUIZ_BANK[lesson.id]?.length) || lessons[0];
    currentChapterId = lessons.some((lesson) => lesson.id === requestedId) ? requestedId : fallbackLesson.id;

    selectChapter(currentChapterId, { updateUrl: false });
    mountFinalQuiz(finalMount, lessons, user.id, { onComplete: updateSummary });
    updateSummary();
  } catch (error) {
    if (summaryBadge) summaryBadge.textContent = 'Không thể tải dữ liệu ôn tập';
    renderError(chapterList, error, { onRetry: initReview });
    renderError(chapterMount, error, { onRetry: initReview });
    renderError(finalMount, error, { onRetry: initReview });
  }
}

scope.delegate(chapterList, 'click', '[data-review-chapter]', (event, button) => {
  selectChapter(button.dataset.reviewChapter, { scroll: true });
});

if (user) await initReview();
