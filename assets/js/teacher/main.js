import { requireRole } from '../auth.js';
import { getAll } from '../api.js';
import { createViewStateController } from '../ui/view-state.js';
import { renderEmpty, renderError, renderSkeleton } from '../ui.js';
import { escapeHtml } from '../utils.js';

const user = await requireRole('teacher');
const metrics = document.querySelector('#metrics-region');
const chart = document.querySelector('#teacher-chart');
const queue = document.querySelector('#review-queue');

function percent(value, total) {
  return total ? Math.round((value / total) * 100) : 0;
}

function chartRow(label, value, total, tone = '') {
  const percentage = percent(value, total);
  return `
    <div class="teacher-chart-row">
      <div class="teacher-chart-row__label">
        <strong>${escapeHtml(label)}</strong>
        <span>${value}/${total} · ${percentage}%</span>
      </div>
      <div class="teacher-chart-track" role="progressbar" aria-label="${escapeHtml(label)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${percentage}">
        <span class="${tone}" style="width:${percentage}%"></span>
      </div>
    </div>
  `;
}

let dashboardPromise = null;

function loadDashboardData() {
  if (!dashboardPromise) {
    dashboardPromise = Promise.all([getAll('lessons'), getAll('projects'), getAll('assignments'), getAll('submissions'), getAll('users')])
      .then(([lessons, projects, assignments, submissions, users]) => ({
        lessons,
        projects,
        users: new Map(users.map((item) => [item.id, item])),
        assignments: new Map(assignments.map((item) => [item.id, item])),
        pending: submissions.filter((submission) => submission.status === 'pending'),
        graded: submissions.filter((submission) => submission.status === 'graded'),
        totalSubmissions: submissions.length
      }))
      .catch((error) => {
        dashboardPromise = null;
        throw error;
      });
  }
  return dashboardPromise;
}

const metricsController = createViewStateController(metrics, {
  id: 'metrics-region',
  load: loadDashboardData,
  skeleton: () => renderSkeleton(metrics, 4, 'card'),
  render: (data) => {
    const cards = [
      [data.lessons.length, 'Bài giảng môn học'],
      [data.projects.length, 'Công trình mẫu'],
      [data.pending.length, 'Đồ án chờ chấm'],
      [data.graded.length, 'Đồ án đã chấm']
    ];
    metrics.innerHTML = cards.map(([value, label]) => `
      <article class="metric-card">
        <strong class="metric-card__value">${Number(value)}</strong>
        <span class="metric-card__label">${escapeHtml(label)}</span>
      </article>
    `).join('');
    metrics.removeAttribute('aria-busy');
  },
  empty: () => renderEmpty(metrics, {
    title: 'Chưa có dữ liệu giảng dạy',
    message: 'Bài giảng, công trình và bài nộp sẽ được tóm tắt tại đây khi có nội dung.'
  }),
  error: (error) => renderError(metrics, error, { onRetry: () => metricsController.refresh() })
});

const chartController = createViewStateController(chart, {
  id: 'teacher-chart',
  load: loadDashboardData,
  skeleton: () => renderSkeleton(chart, 2, 'chapter'),
  render: (data) => {
    const publishedLessons = data.lessons.filter((lesson) => lesson.status === 'published').length;
    const publishedProjects = data.projects.filter((project) => project.status === 'published').length;
    chart.innerHTML = [
      chartRow('Bài giảng đã công bố', publishedLessons, data.lessons.length),
      chartRow('Công trình đã công bố', publishedProjects, data.projects.length, 'is-sage'),
      chartRow('Đồ án chờ chấm', data.pending.length, data.totalSubmissions, 'is-ochre'),
      chartRow('Đồ án đã chấm', data.graded.length, data.totalSubmissions, 'is-charcoal')
    ].join('');
    chart.removeAttribute('aria-busy');
  },
  empty: () => renderEmpty(chart, {
    title: 'Chưa có dữ liệu để vẽ biểu đồ',
    message: 'Tiến độ công bố và chấm bài sẽ hiển thị khi có bản ghi đầu tiên.'
  }),
  error: (error) => renderError(chart, error, { onRetry: () => chartController.refresh() })
});

const queueController = createViewStateController(queue, {
  id: 'review-queue',
  load: async () => {
    const data = await loadDashboardData();
    return { pending: data.pending, users: data.users, assignments: data.assignments, gradedCount: data.graded.length };
  },
  skeleton: () => renderSkeleton(queue, 3, 'card'),
  render: ({ pending, users, assignments }) => {
    queue.innerHTML = pending.slice(0, 5).map((submission) => {
      const student = users.get(submission.userId);
      const assignment = assignments.get(submission.assignmentId);
      return `
        <a class="teacher-queue-item" href="teacher-review.html?submission=${encodeURIComponent(submission.id)}">
          <span class="teacher-queue-item__avatar">${escapeHtml(student?.name?.slice(0, 1) || 'SV')}</span>
          <span>
            <strong>${escapeHtml(student?.name || submission.userId)}</strong>
            <small>${escapeHtml(assignment?.title || submission.assignmentId)}</small>
          </span>
          <span class="badge badge--accent">Chờ chấm</span>
        </a>
      `;
    }).join('');
    queue.removeAttribute('aria-busy');
  },
  empty: () => renderEmpty(queue, {
    title: 'Không còn bài chờ chấm',
    message: queueController.lastData?.gradedCount
      ? 'Tất cả bài nộp hiện có đã được chấm điểm.'
      : 'Chưa có bài nộp nào từ sinh viên.'
  }),
  error: (error) => renderError(queue, error, { onRetry: () => queueController.refresh() })
});

if (user) {
  document.querySelectorAll('[data-user-name]').forEach((element) => {
    element.textContent = user.name;
  });
  await Promise.all([
    metricsController?.refresh(),
    chartController?.refresh(),
    queueController?.refresh()
  ]);
}
