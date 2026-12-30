import { requireRole } from '../auth.js';
import { getAll } from '../api.js';
import { createViewStateController } from '../ui/view-state.js';
import { renderEmpty, renderError, renderSkeleton } from '../ui.js';
import { getLessonProgress } from './storage.js';
import { escapeHtml, formatDate } from '../utils.js';

const user = await requireRole('student');
const metrics = document.querySelector('#metrics-region');
const progressRegion = document.querySelector('#progress-region');
const upcomingRegion = document.querySelector('#upcoming-assignments');
const scoresRegion = document.querySelector('#graded-submissions');

function deadlineMeta(deadline) {
  const date = new Date(deadline);
  const difference = Math.ceil((date.getTime() - Date.now()) / 86400000);

  if (Number.isNaN(date.getTime())) return { label: 'Chưa có hạn', className: '' };
  if (difference < 0) return { label: `Quá hạn ${Math.abs(difference)} ngày`, className: 'is-overdue' };
  if (difference === 0) return { label: 'Hết hạn hôm nay', className: 'is-soon' };
  return { label: `Còn ${difference} ngày`, className: difference <= 3 ? 'is-soon' : '' };
}

let dataPromise = null;

/** Một lượt fetch cho cả 4 vùng; mỗi controller chỉ lo phần render của mình. */
function loadDashboardData() {
  if (!dataPromise) {
    dataPromise = Promise.all([getAll('lessons'), getAll('concepts'), getAll('assignments'), getAll('submissions')])
      .then(([lessons, concepts, assignments, submissions]) => {
        const publishedLessons = lessons.filter((lesson) => lesson.status === 'published');
        const userSubmissions = submissions.filter((submission) => submission.userId === user.id);
        const graded = userSubmissions.filter((submission) => submission.status === 'graded');
        const progress = getLessonProgress(user.id);
        const completed = publishedLessons.filter((lesson) => progress[lesson.id]).length;
        return {
          lessons: publishedLessons,
          concepts: concepts.filter((concept) => concept.userId === user.id),
          assignments: assignments.slice().sort((a, b) => new Date(a.deadline) - new Date(b.deadline)),
          submissions: userSubmissions,
          graded: graded.slice().sort((a, b) => Number(b.totalScore || 0) - Number(a.totalScore || 0)),
          submittedAssignmentIds: new Set(userSubmissions.map((submission) => submission.assignmentId)),
          assignmentMap: new Map(assignments.map((assignment) => [assignment.id, assignment])),
          stats: {
            completed,
            totalLessons: publishedLessons.length,
            average: graded.length
              ? Math.round(graded.reduce((sum, submission) => sum + Number(submission.totalScore || 0), 0) / graded.length)
              : null,
            progressPercent: publishedLessons.length ? Math.round((completed / publishedLessons.length) * 100) : 0
          }
        };
      })
      .catch((error) => {
        dataPromise = null;
        throw error;
      });
  }
  return dataPromise;
}

const metricController = createViewStateController(metrics, {
  id: 'metrics-region',
  load: loadDashboardData,
  skeleton: () => renderSkeleton(metrics, 4, 'card'),
  render: (data) => {
    const cards = [
      [`${data.stats.completed}/${data.stats.totalLessons}`, 'Bài học đã hoàn thành'],
      [String(data.concepts.length), 'Concept đã phác thảo'],
      [String(data.submissions.length), 'Bài tập đã nộp'],
      [data.stats.average ?? '—', 'Điểm trung bình đồ án']
    ];
    metrics.innerHTML = cards.map(([value, label]) => `
      <article class="metric-card">
        <strong class="metric-card__value">${escapeHtml(String(value))}</strong>
        <span class="metric-card__label">${escapeHtml(label)}</span>
      </article>
    `).join('');
    metrics.removeAttribute('aria-busy');
  },
  empty: () => renderEmpty(metrics, {
    title: 'Chưa có số liệu học tập',
    message: 'Cần có bài giảng và bài tập được công bố để tổng hợp số liệu.'
  }),
  error: (error) => renderError(metrics, error, { onRetry: () => metricController.refresh() })
});

const progressController = createViewStateController(progressRegion, {
  id: 'progress-region',
  load: loadDashboardData,
  skeleton: () => renderSkeleton(progressRegion, 1, 'card'),
  render: (data) => {
    const percent = data.stats.progressPercent;
    progressRegion.innerHTML = `
      <div class="student-progress-card__head">
        <div>
          <span class="eyebrow">Tiến độ môn học</span>
          <h2>${data.stats.completed} / ${data.stats.totalLessons} bài học đã hoàn thành</h2>
        </div>
        <strong>${percent}%</strong>
      </div>
      <div class="progress-track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${percent}" aria-label="Tiến độ bài học">
        <span style="width:${percent}%"></span>
      </div>
      <div class="student-progress-card__actions">
        <a class="button button--outline button--small" href="student-lesson-view.html">Tiếp tục học bài</a>
        <a class="button button--primary button--small" href="student-review.html">Ôn tập ngay</a>
      </div>
    `;
    progressRegion.removeAttribute('aria-busy');
  },
  empty: () => renderEmpty(progressRegion, {
    title: 'Chưa có tiến độ',
    message: 'Bài giảng sẽ xuất hiện khi giảng viên công bố nội dung môn học.'
  }),
  error: (error) => renderError(progressRegion, error, { onRetry: () => progressController.refresh() })
});

const upcomingController = createViewStateController(upcomingRegion, {
  id: 'upcoming-assignments',
  load: loadDashboardData,
  skeleton: () => renderSkeleton(upcomingRegion, 3, 'card'),
  render: (data) => {
    upcomingRegion.innerHTML = data.assignments.map((assignment) => {
      const deadline = deadlineMeta(assignment.deadline);
      const submitted = data.submittedAssignmentIds.has(assignment.id);
      return `
        <article class="student-list-item">
          <div>
            <span class="badge">${escapeHtml(formatDate(assignment.deadline))}</span>
            <h3>${escapeHtml(assignment.title)}</h3>
            <p>${escapeHtml(assignment.description)}</p>
          </div>
          <div class="student-list-item__meta">
            <span class="badge ${deadline.className}">${escapeHtml(deadline.label)}</span>
            ${submitted ? '<span class="badge badge--sage">Đã nộp</span>' : ''}
            <a class="button button--outline button--small" href="student-assignment-do.html?assignment=${encodeURIComponent(assignment.id)}">${submitted ? 'Xem bài' : 'Làm bài'}</a>
          </div>
        </article>
      `;
    }).join('');
    upcomingRegion.removeAttribute('aria-busy');
  },
  empty: () => renderEmpty(upcomingRegion, {
    title: 'Chưa có bài tập môn học',
    message: 'Bài tập được công bố sẽ xuất hiện tại đây.',
    actionLabel: 'Xem bài đã nộp',
    onAction: () => scoresRegion.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }),
  error: (error) => renderError(upcomingRegion, error, { onRetry: () => upcomingController.refresh() })
});

const scoresController = createViewStateController(scoresRegion, {
  id: 'graded-submissions',
  load: async () => {
    const data = await loadDashboardData();
    return { graded: data.graded, assignmentMap: data.assignmentMap };
  },
  skeleton: () => renderSkeleton(scoresRegion, 2, 'card'),
  render: ({ graded, assignmentMap }) => {
    scoresRegion.innerHTML = graded.map((submission) => {
      const assignment = assignmentMap.get(submission.assignmentId);
      const criteria = Array.isArray(submission.criteriaScores) ? submission.criteriaScores : [];
      return `
        <article class="student-score-card">
          <div class="student-score-card__head">
            <div>
              <span class="badge badge--accent">Đã chấm</span>
              <h3>${escapeHtml(assignment?.title || submission.assignmentId)}</h3>
            </div>
            <strong>${Number(submission.totalScore || 0)}<small>/100</small></strong>
          </div>
          <details>
            <summary>Xem điểm theo tiêu chí và nhận xét</summary>
            <ul class="criteria-list">
              ${criteria.map((criterion) => `<li><span>${escapeHtml(criterion.criterion)}</span><strong>${Number(criterion.score || 0)}</strong></li>`).join('')}
            </ul>
            <p>${escapeHtml(submission.feedback || 'Giảng viên chưa để lại nhận xét.')}</p>
          </details>
        </article>
      `;
    }).join('');
    scoresRegion.removeAttribute('aria-busy');
  },
  empty: () => renderEmpty(scoresRegion, {
    title: 'Chưa có điểm được công bố',
    message: 'Kết quả và nhận xét của giảng viên sẽ xuất hiện sau khi bài nộp được chấm.'
  }),
  error: (error) => renderError(scoresRegion, error, { onRetry: () => scoresController.refresh() })
});

if (user) {
  document.querySelectorAll('[data-user-name]').forEach((element) => {
    element.textContent = user.name;
  });
  await Promise.all([
    metricController?.refresh(),
    progressController?.refresh(),
    upcomingController?.refresh(),
    scoresController?.refresh()
  ]);
}
