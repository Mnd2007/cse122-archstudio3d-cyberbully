import { getAll } from '../api.js';
import { createPageScope } from '../core/scope.js';
import { createViewStateController } from '../ui/view-state.js';
import { renderEmpty, renderError, renderSkeleton } from '../ui.js';
import { escapeHtml } from '../utils.js';

const roadmap = document.querySelector('#lesson-roadmap');
const roadmapMeta = document.querySelector('#roadmap-meta');
const publishedCount = document.querySelector('#published-lesson-count');
const scope = createPageScope('visitor-course');

function setChapterCount(text) {
  publishedCount.textContent = text;
}

const chapterController = createViewStateController(roadmap, {
  id: 'chapter-list',
  load: async () => {
    const [lessons, projects] = await Promise.all([getAll('lessons'), getAll('projects')]);
    const publishedLessons = lessons.filter((lesson) => lesson.status === 'published');
    const projectMap = new Map(projects.map((project) => [project.id, project]));
    return { lessons: publishedLessons, projectMap };
  },
  skeleton: () => {
    renderSkeleton(roadmap, 6, 'chapter');
    roadmapMeta.textContent = 'Đang tải lộ trình…';
    publishedCount.textContent = 'Đang tải…';
  },
  render: ({ lessons, projectMap }) => {
    setChapterCount(`${lessons.length} chương`);
    roadmapMeta.textContent = `${lessons.length} chương · Dữ liệu xem trước`;
    roadmap.innerHTML = lessons.map((lesson, index) => {
      const project = projectMap.get(lesson.projectRefId);

      return `
        <article class="chapter-card">
          <span class="chapter-card__number" aria-hidden="true">${String(index + 1).padStart(2, '0')}</span>
          <div>
            <div class="chapter-card__header">
              <div>
                <span class="badge">${escapeHtml(lesson.category)}</span>
                <h3>${escapeHtml(lesson.title)}</h3>
                <p>${escapeHtml(lesson.summary)}</p>
              </div>
              <span class="badge badge--sage">Đã công bố</span>
            </div>
            <div class="chapter-card__footer">
              <span class="badge badge--accent">Chương ${String(index + 1).padStart(2, '0')}</span>
              ${project ? `<span class="badge">Công trình: ${escapeHtml(project.name)}</span>` : ''}
            </div>
            <details class="chapter-preview">
              <summary aria-expanded="false">Xem nội dung xem trước</summary>
              <p>${escapeHtml(lesson.content)}</p>
              ${project ? `<a href="visitor-project-gallery.html">Khám phá công trình ${escapeHtml(project.name)} →</a>` : ''}
            </details>
          </div>
        </article>
      `;
    }).join('');
    roadmap.removeAttribute('aria-busy');
  },
  empty: () => {
    setChapterCount('0 chương');
    renderEmpty(roadmap, {
      title: 'Chưa có chương nào được công bố',
      message: 'Giảng viên sẽ công bố nội dung môn học tại đây khi sẵn sàng.',
      actionLabel: 'Tải lại',
      onAction: () => chapterController.refresh()
    });
  },
  error: (error) => {
    roadmapMeta.textContent = 'Không thể tải lộ trình';
    publishedCount.textContent = '—';
    renderError(roadmap, error, { onRetry: () => chapterController.refresh() });
  }
});

// toggle không nổi bong bóng nên nghe ở pha capture: một listener cho mọi <details>.
scope.on(roadmap, 'toggle', (event) => {
  const details = event.target;
  if (!(details instanceof HTMLDetailsElement)) return;
  details.querySelector('summary')?.setAttribute('aria-expanded', String(details.open));
}, { capture: true });

chapterController?.refresh();
