import { requireRole } from '../auth.js';
import { getAll } from '../api.js';
import { createPageScope } from '../core/scope.js';
import { createViewStateController } from '../ui/view-state.js';
import { renderEmpty, renderError, renderSkeleton } from '../ui.js';
import { getLessonProgress, setLessonCompleted } from './storage.js';
import { escapeHtml, getQueryParam } from '../utils.js';
import { mountChapterQuiz } from '../modules/lesson-quiz.js';

const user = await requireRole('student');
const list = document.querySelector('#lesson-list');
const detail = document.querySelector('#lesson-detail');
const progressLabel = document.querySelector('#lesson-progress-label');
const scope = createPageScope('student-lessons');
let lessons = [];
let projects = [];
let materials = [];
let currentLessonId = null;
let progress = {};

function updateProgressLabel() {
  const completed = lessons.filter((lesson) => progress[lesson.id]).length;
  progressLabel.textContent = `${completed}/${lessons.length} bài học hoàn thành`;
}

function renderLessonList() {
  if (!lessons.length) {
    renderEmpty(list, {
      title: 'Chưa có bài học nào',
      message: 'Các bài học đã công bố sẽ xuất hiện tại đây.'
    });
    return;
  }

  list.innerHTML = lessons.map((lesson, index) => `
    <button class="lesson-list__item ${lesson.id === currentLessonId ? 'is-active' : ''}" type="button" data-lesson-id="${escapeHtml(lesson.id)}" ${lesson.id === currentLessonId ? 'aria-current="true"' : ''}>
      <span>${String(index + 1).padStart(2, '0')}</span>
      <div>
        <strong>${escapeHtml(lesson.title)}</strong>
        <small>${escapeHtml(lesson.category)}</small>
      </div>
      ${progress[lesson.id] ? '<b aria-label="Đã hoàn thành">✓</b>' : ''}
    </button>
  `).join('');
  list.removeAttribute('aria-busy');
  updateProgressLabel();
}

function renderProjectAnalysis(lesson) {
  const project = projects.find((item) => item.id === lesson.projectRefId);

  if (!project) {
    return `
      <section class="lesson-project">
        <span class="eyebrow">Phân tích đính kèm</span>
        <h2>Chưa có công trình tham chiếu</h2>
        <p>Bài học này chưa được liên kết với công trình mẫu. Bạn vẫn có thể dùng nguyên lý trong nội dung để quan sát các không gian xung quanh.</p>
      </section>
    `;
  }

  const usedMaterials = Array.isArray(project.materialsUsed)
    ? project.materialsUsed.map((id) => materials.find((material) => material.id === id)).filter(Boolean)
    : [];

  return `
    <section class="lesson-project" aria-labelledby="attached-project-title">
      <div class="lesson-project__head">
        <div>
          <span class="eyebrow">Phân tích công trình mẫu</span>
          <h2 id="attached-project-title">${escapeHtml(project.name)}</h2>
          <p>${escapeHtml(project.location)} · ${escapeHtml(project.style)} · ${Number(project.area).toLocaleString('vi-VN')} m²</p>
        </div>
        <a class="button button--outline button--small" href="student-project-gallery.html?project=${encodeURIComponent(project.id)}">Mở Gallery</a>
      </div>
      <img class="lesson-project__image" src="${escapeHtml(project.photos?.[0] || 'assets/images/projects/modern.svg')}" alt="Phối cảnh ${escapeHtml(project.name)}">
      <div class="lesson-project__analysis">
        <div>
          <h3>Đọc phương án</h3>
          <p>${escapeHtml(project.note)}</p>
        </div>
        <div>
          <h3>Liên hệ với bài học</h3>
          <p>Quan sát cách ${escapeHtml(project.name)} tổ chức không gian, kết cấu và vật liệu; đối chiếu với nguyên lý “${escapeHtml(lesson.title)}” để rút ra quyết định thiết kế phù hợp với ngữ cảnh.</p>
        </div>
      </div>
      <div class="lesson-material-tags">
        ${usedMaterials.length
          ? usedMaterials.map((material) => `<span class="badge">${escapeHtml(material.name)}</span>`).join('')
          : '<span class="badge">Vật liệu đang cập nhật</span>'}
      </div>
    </section>
  `;
}

function renderDocumentViewer(lesson) {
  if (!lesson.documentUrl) return '';

  const url = escapeHtml(lesson.documentUrl);
  return `
    <section class="lesson-viewer" aria-label="Tài liệu bài giảng">
      <div class="lesson-viewer__bar">
        <span class="eyebrow">Tài liệu bài giảng · PDF</span>
        <div class="lesson-viewer__actions">
          <button class="button button--outline button--small" type="button" data-viewer-toggle>Toàn màn hình</button>
          <a class="button button--outline button--small" href="${url}" target="_blank" rel="noopener">Mở tab mới</a>
          <a class="button button--outline button--small" href="${url}" download>Tải về</a>
        </div>
      </div>
      <iframe class="lesson-viewer__frame" src="${url}" title="Tài liệu ${escapeHtml(lesson.title)}" loading="lazy"></iframe>
    </section>
  `;
}

function renderLessonBody(lesson) {
  return `
    <div class="lesson-content">
      <span class="eyebrow">Nội dung bài học</span>
      <p>${escapeHtml(lesson.content)}</p>
    </div>
    <div class="lesson-takeaways">
      <h3>Gợi ý quan sát khi học</h3>
      <ul>
        <li>Xác định vấn đề không gian mà nguyên lý này giải quyết.</li>
        <li>Tìm ít nhất một chi tiết cụ thể trong công trình đính kèm.</li>
        <li>Ghi lại phương án bạn sẽ thử trong Concept Studio.</li>
      </ul>
    </div>
    ${renderProjectAnalysis(lesson)}
  `;
}

function completeButtonMarkup(lesson) {
  const completed = Boolean(progress[lesson.id]);
  return `
    <button id="complete-lesson" class="button ${completed ? 'button--outline' : 'button--primary'}" type="button" data-lesson-id="${escapeHtml(lesson.id)}">
      ${completed ? '✓ Đã hoàn thành' : 'Đánh dấu hoàn thành'}
    </button>
  `;
}

function renderLessonDetail() {
  const lesson = lessons.find((item) => item.id === currentLessonId);

  if (!lesson) {
    renderEmpty(detail, {
      title: 'Chưa có bài học để hiển thị',
      message: 'Hãy chọn một bài học ở danh sách bên trái.'
    });
    return;
  }

  closeViewerFullscreen();

  const index = lessons.findIndex((item) => item.id === lesson.id);
  const previous = lessons[index - 1];
  const next = lessons[index + 1];
  const body = renderLessonBody(lesson);

  detail.innerHTML = `
    <div class="lesson-detail__top">
      <div>
        <span class="badge badge--accent">${escapeHtml(lesson.category)}</span>
        <h2>${escapeHtml(lesson.title)}</h2>
        <p>${escapeHtml(lesson.summary)}</p>
      </div>
      ${completeButtonMarkup(lesson)}
    </div>
    ${renderDocumentViewer(lesson)}
    ${lesson.documentUrl
      ? `<details class="lesson-extra">
          <summary>Nội dung bài học và công trình minh họa</summary>
          <div class="lesson-extra__body">${body}</div>
        </details>`
      : body}
    <section id="chapter-quiz-mount" class="chapter-quiz-section" aria-label="Quiz ôn tập chương" aria-live="polite"></section>
    <div class="lesson-navigation">
      <button class="button button--outline" type="button" data-lesson-nav="previous" ${previous ? '' : 'disabled'}>← Bài trước</button>
      <span>Bài ${index + 1} / ${lessons.length}</span>
      <button class="button button--outline" type="button" data-lesson-nav="next" ${next ? '' : 'disabled'}>Bài tiếp →</button>
    </div>
  `;
  detail.removeAttribute('aria-busy');

  const quizMount = detail.querySelector('#chapter-quiz-mount');
  if (quizMount) mountChapterQuiz(quizMount, lesson, user.id || 'guest');
}

function setViewerFullscreen(active) {
  const viewer = detail.querySelector('.lesson-viewer');
  if (!viewer) return;
  viewer.classList.toggle('is-fullscreen', active);
  document.body.classList.toggle('viewer-fullscreen', active);
  const toggle = viewer.querySelector('[data-viewer-toggle]');
  if (toggle) toggle.textContent = active ? 'Thoát toàn màn hình' : 'Toàn màn hình';
}

function closeViewerFullscreen() {
  document.body.classList.remove('viewer-fullscreen');
}

function selectLesson(lessonId, updateUrl = true) {
  if (!lessons.some((lesson) => lesson.id === lessonId)) return;
  currentLessonId = lessonId;
  renderLessonList();
  renderLessonDetail();

  if (updateUrl) {
    const url = new URL(window.location.href);
    url.searchParams.set('lesson', lessonId);
    window.history.replaceState({}, '', url);
  }
}

function goRelativeLesson(offset) {
  const index = lessons.findIndex((lesson) => lesson.id === currentLessonId);
  const target = lessons[index + offset];
  if (target) selectLesson(target.id);
}

let lessonDataPromise = null;

function loadLessonData() {
  if (!lessonDataPromise) {
    lessonDataPromise = Promise.all([getAll('lessons'), getAll('projects'), getAll('materials')])
      .then(([lessonData, projectData, materialData]) => {
        lessons = lessonData.filter((lesson) => lesson.status === 'published');
        projects = projectData.filter((project) => project.status === 'published');
        materials = materialData;
        progress = getLessonProgress(user.id);
        return lessons;
      })
      .catch((error) => {
        lessonDataPromise = null;
        throw error;
      });
  }
  return lessonDataPromise;
}

function ensureCurrentLesson() {
  if (lessons.some((lesson) => lesson.id === currentLessonId)) return;
  const requestedId = getQueryParam('lesson');
  currentLessonId = lessons.some((lesson) => lesson.id === requestedId) ? requestedId : lessons[0]?.id || null;
}

const lessonListController = createViewStateController(list, {
  id: 'lesson-list',
  load: loadLessonData,
  skeleton: () => {
    renderSkeleton(list, 5, 'card');
    progressLabel.textContent = 'Đang tải tiến độ…';
  },
  render: () => {
    ensureCurrentLesson();
    renderLessonList();
  },
  empty: () => {
    progressLabel.textContent = '0/0 bài học hoàn thành';
    renderEmpty(list, { title: 'Chưa có bài học nào', message: 'Nội dung môn học đang chờ công bố.' });
  },
  error: (error) => {
    progressLabel.textContent = 'Không thể tải tiến độ';
    renderError(list, error, { onRetry: () => lessonListController.refresh() });
  }
});

const lessonDetailController = createViewStateController(detail, {
  id: 'lesson-detail',
  load: loadLessonData,
  skeleton: () => renderSkeleton(detail, 2, 'chapter'),
  render: () => {
    ensureCurrentLesson();
    renderLessonList();
    renderLessonDetail();
  },
  empty: () => renderEmpty(detail, { title: 'Chưa có nội dung', message: 'Hãy quay lại sau khi giảng viên công bố bài học.' }),
  error: (error) => renderError(detail, error, { onRetry: () => lessonDetailController.refresh() })
});

scope.delegate(list, 'click', '[data-lesson-id]', (event, button) => selectLesson(button.dataset.lessonId));
scope.delegate(detail, 'click', '#complete-lesson', (event, button) => {
  const lessonId = button.dataset.lessonId;
  progress = setLessonCompleted(user.id, lessonId, !progress[lessonId]);
  renderLessonList();
  button.outerHTML = completeButtonMarkup(lessons.find((item) => item.id === lessonId));
});
scope.delegate(detail, 'click', '[data-viewer-toggle]', (event, button) => {
  setViewerFullscreen(!button.closest('.lesson-viewer').classList.contains('is-fullscreen'));
});
scope.on(document, 'keydown', (event) => {
  if (event.key === 'Escape' && document.body.classList.contains('viewer-fullscreen')) {
    setViewerFullscreen(false);
  }
});
scope.delegate(detail, 'click', '[data-lesson-nav="previous"]', () => goRelativeLesson(-1));
scope.delegate(detail, 'click', '[data-lesson-nav="next"]', () => goRelativeLesson(1));

if (user) await Promise.all([lessonListController?.refresh(), lessonDetailController?.refresh()]);
