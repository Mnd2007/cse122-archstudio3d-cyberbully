import { requireRole } from '../auth.js';
import { getAll, update } from '../api.js';
import { createPageScope, createScope } from '../core/scope.js';
import { bindReviewForm, collectCriteriaScores, validateReviewForm } from '../ui/review-form.js';
import { createReviewPlan } from '../ui/review-plan.js';
import { missingRubricHtml, reviewDetailHtml, submissionRowHtml } from '../ui/review-templates.js';
import { renderEmpty, renderError, renderSkeleton, setButtonLoading, showFormAlert } from '../ui.js';
import { createViewStateController } from '../ui/view-state.js';
import { getQueryParam, roundScore } from '../utils.js';

const user = await requireRole('teacher');
const listRegion = document.querySelector('#submission-list');
const detailRegion = document.querySelector('#review-detail');
const statusBox = document.querySelector('#review-status');
const countBadge = document.querySelector('#review-count');
const searchInput = document.querySelector('#review-search');
const statusFilter = document.querySelector('#review-status-filter');
const scope = createPageScope('teacher-review');

let submissions = [];
let assignments = new Map();
let users = new Map();
let concepts = new Map();
let selectedId = null;
let selectedSubmission = null;
let planScope = null;

function normalize(value) {
  return String(value || '').normalize('NFD').replace(/\u0300-\u036f/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
}

function sortedSubmissions() {
  return [...submissions].sort((a, b) => {
    if (a.status !== b.status) return a.status === 'pending' ? -1 : 1;
    return String(b.id).localeCompare(String(a.id));
  });
}

function renderSubmissionList() {
  const query = normalize(searchInput.value);
  const status = statusFilter.value;
  const filtered = sortedSubmissions().filter((submission) => {
    if (status !== 'all' && submission.status !== status) return false;
    const student = users.get(submission.userId);
    const assignment = assignments.get(submission.assignmentId);
    const concept = concepts.get(submission.conceptRef);
    return !query || normalize(`${student?.name || ''} ${assignment?.title || ''} ${concept?.title || ''}`).includes(query);
  });
  const pending = submissions.filter((submission) => submission.status === 'pending').length;
  countBadge.textContent = `${pending} chờ chấm · ${submissions.length} bài nộp`;

  if (!filtered.length) {
    renderEmpty(listRegion, {
      title: 'Không có bài nộp phù hợp',
      message: 'Thử thay đổi từ khóa hoặc bộ lọc trạng thái để xem bài khác.',
      actionLabel: 'Xóa bộ lọc',
      onAction: () => {
        searchInput.value = '';
        statusFilter.value = 'all';
        renderSubmissionList();
      }
    });
    return;
  }

  listRegion.innerHTML = filtered.map((submission) => submissionRowHtml({
    submission,
    student: users.get(submission.userId),
    assignment: assignments.get(submission.assignmentId),
    isSelected: submission.id === selectedId
  })).join('');
  listRegion.removeAttribute('aria-busy');
}

/** Mặt bằng + pin dùng scope riêng để hủy sạch trước mỗi lần dựng lại detail. */
function mountReviewPlan(submission, concept) {
  if (!concept || !detailRegion.querySelector('#review-concept-plan')) return;
  planScope = createScope('review-plan');
  createReviewPlan({
    root: detailRegion,
    scope: planScope,
    submission,
    concept,
    onSaved: (saved) => {
      submissions = submissions.map((item) => item.id === saved.id ? saved : item);
      selectedSubmission = saved;
      renderSubmissionList();
    }
  });
}

function renderReviewDetail() {
  planScope?.dispose();
  planScope = null;
  const submission = submissions.find((item) => item.id === selectedId);
  if (!submission) {
    renderEmpty(detailRegion, { title: 'Chọn một bài nộp', message: 'Thông tin sinh viên, bản phác thảo và biểu mẫu chấm điểm sẽ xuất hiện tại đây.' });
    return;
  }

  const student = users.get(submission.userId);
  const assignment = assignments.get(submission.assignmentId);
  const concept = concepts.get(submission.conceptRef);
  const criteria = Array.isArray(assignment?.criteria) ? assignment.criteria : [];
  const previousScores = Array.isArray(submission.criteriaScores) ? submission.criteriaScores : [];
  const maxScore = roundScore(criteria.reduce((sum, criterion) => sum + Number(criterion.maxScore || 0), 0));
  if (!criteria.length || maxScore <= 0) {
    detailRegion.innerHTML = missingRubricHtml(student?.name, submission.userId);
    return;
  }

  detailRegion.innerHTML = reviewDetailHtml({
    submission,
    student,
    assignment,
    concept,
    criteria,
    previousScores,
    maxScore,
    totalScore: roundScore(submission.totalScore)
  });
  detailRegion.removeAttribute('aria-busy');
  mountReviewPlan(submission, concept);
}

function selectSubmission(id, updateUrl = true) {
  selectedId = id;
  selectedSubmission = submissions.find((item) => item.id === id) || null;
  if (updateUrl) {
    const url = new URL(window.location.href);
    if (id) url.searchParams.set('submission', id);
    else url.searchParams.delete('submission');
    window.history.replaceState({}, '', url);
  }
  renderSubmissionList();
  renderReviewDetail();
}

async function saveReview(event, form) {
  event.preventDefault();
  if (!selectedSubmission) return;
  const criteriaScores = collectCriteriaScores(detailRegion);
  const validation = validateReviewForm(detailRegion, criteriaScores);
  if (!validation.ok) return;

  const button = form.querySelector('button[type="submit"]');
  const totalScore = roundScore(criteriaScores.reduce((sum, item) => sum + item.score, 0));
  setButtonLoading(button, true, 'Đang lưu…');
  try {
    const saved = await update('submissions', selectedSubmission.id, { criteriaScores, totalScore, feedback: validation.feedback, status: 'graded' });
    if (!saved) throw new Error('Không tìm thấy bài nộp để cập nhật.');
    submissions = submissions.map((item) => item.id === saved.id ? saved : item);
    selectedSubmission = saved;
    renderSubmissionList();
    renderReviewDetail();
    showFormAlert(statusBox, `Đã lưu ${totalScore} điểm và chuyển bài nộp sang trạng thái đã chấm.`, 'success');
  } catch (error) {
    showFormAlert(detailRegion.querySelector('#review-form-status'), error.message);
    if (button.isConnected) setButtonLoading(button, false);
  }
}

function ensureSelection() {
  if (submissions.some((item) => item.id === selectedId)) return;
  const requested = getQueryParam('submission');
  selectedId = submissions.some((item) => item.id === requested)
    ? requested
    : sortedSubmissions().find((item) => item.status === 'pending')?.id || submissions[0]?.id || null;
  selectedSubmission = submissions.find((item) => item.id === selectedId) || null;
}

let reviewDataPromise = null;

function loadReviewData() {
  if (!reviewDataPromise) {
    reviewDataPromise = Promise.all([getAll('submissions'), getAll('assignments'), getAll('concepts'), getAll('users')])
      .then(([submissionData, assignmentData, conceptData, userData]) => {
        submissions = submissionData;
        assignments = new Map(assignmentData.map((item) => [item.id, item]));
        concepts = new Map(conceptData.map((item) => [item.id, item]));
        users = new Map(userData.map((item) => [item.id, item]));
        ensureSelection();
        return submissions;
      })
      .catch((error) => {
        reviewDataPromise = null;
        throw error;
      });
  }
  return reviewDataPromise;
}

const submissionListController = createViewStateController(listRegion, {
  id: 'submission-list',
  load: loadReviewData,
  skeleton: () => renderSkeleton(listRegion, 5, 'card'),
  render: renderSubmissionList,
  empty: () => {
    countBadge.textContent = '0 chờ chấm · 0 bài nộp';
    renderEmpty(listRegion, {
      title: 'Chưa có bài nộp',
      message: 'Sinh viên chưa gửi đồ án cho các bài tập đang công bố.'
    });
  },
  error: (error) => renderError(listRegion, error, { onRetry: () => submissionListController.refresh() })
});

const reviewDetailController = createViewStateController(detailRegion, {
  id: 'review-detail',
  load: async () => {
    await loadReviewData();
    return selectedId ? submissions.filter((item) => item.id === selectedId) : [];
  },
  skeleton: () => renderSkeleton(detailRegion, 2, 'card'),
  render: renderReviewDetail,
  empty: () => renderEmpty(detailRegion, {
    title: submissions.length ? 'Chọn một bài nộp' : 'Chưa có bài nộp',
    message: 'Thông tin sinh viên, bản phác thảo và biểu mẫu chấm điểm sẽ xuất hiện tại đây.'
  }),
  error: (error) => renderError(detailRegion, error, { onRetry: () => reviewDetailController.refresh() })
});

scope.delegate(listRegion, 'click', '[data-select-submission]', (event, button) => selectSubmission(button.dataset.selectSubmission));
scope.on(searchInput, 'input', renderSubmissionList);
scope.on(statusFilter, 'change', renderSubmissionList);
scope.onDispose(() => planScope?.dispose());
bindReviewForm(scope, detailRegion, { onSubmit: saveReview });

if (user) {
  await Promise.all([submissionListController?.refresh(), reviewDetailController?.refresh()]);
}