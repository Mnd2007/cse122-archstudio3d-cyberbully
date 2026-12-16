import { requireRole } from '../auth.js';
import { create, getAll } from '../api.js';
import { createPageScope } from '../core/scope.js';
import { createViewStateController } from '../ui/view-state.js';
import { renderEmpty, renderError, renderSkeleton, setButtonLoading, showFormAlert, hideFormAlert } from '../ui.js';
import {
  assignmentDetailHtml,
  assignmentItemHtml,
  historyItemHtml
} from '../ui/submission-templates.js';
import { getQueryParam } from '../utils.js';

const user = await requireRole('student');
const assignmentList = document.querySelector('#assignment-list');
const assignmentDetail = document.querySelector('#assignment-detail');
const submissionHistory = document.querySelector('#submission-history');
const assignmentCount = document.querySelector('#assignment-count');
const scope = createPageScope('student-assignments');

let assignments = [];
let concepts = [];
let submissions = [];
let selectedAssignmentId = null;

function latestSubmissions(assignmentId) {
  return submissions
    .filter((submission) => submission.userId === user.id && submission.assignmentId === assignmentId)
    .reverse();
}

function renderAssignmentList() {
  assignmentCount.textContent = `${assignments.length} bài`;
  if (!assignments.length) {
    renderEmpty(assignmentList, {
      title: 'Chưa có bài tập',
      message: 'Giảng viên chưa công bố bài tập nào cho môn học.'
    });
    return;
  }

  assignmentList.innerHTML = assignments.map((assignment) => assignmentItemHtml({
    assignment,
    latest: latestSubmissions(assignment.id)[0],
    isSelected: assignment.id === selectedAssignmentId
  })).join('');
}

function renderAssignmentDetail() {
  const assignment = assignments.find((item) => item.id === selectedAssignmentId);
  if (!assignment) {
    renderEmpty(assignmentDetail, {
      title: 'Chọn một bài tập',
      message: 'Xem yêu cầu, hạn nộp và gửi Concept của bạn ở khu vực này.'
    });
    return;
  }

  assignmentDetail.innerHTML = assignmentDetailHtml({
    assignment,
    submissions: latestSubmissions(assignment.id),
    concepts
  });
  assignmentDetail.removeAttribute('aria-busy');
}

function renderHistory() {
  const history = submissions.filter((submission) => submission.userId === user.id).reverse();
  if (!history.length) {
    renderEmpty(submissionHistory, {
      title: 'Chưa có bài nào được nộp',
      message: 'Các bản nộp và điểm số của bạn sẽ xuất hiện tại đây.'
    });
    return;
  }

  submissionHistory.innerHTML = history.map((submission) => historyItemHtml({
    submission,
    assignment: assignments.find((item) => item.id === submission.assignmentId),
    concept: concepts.find((item) => item.id === submission.conceptRef)
  })).join('');
}

async function submitAssignment(event, form) {
  event.preventDefault();
  const status = assignmentDetail.querySelector('#assignment-status');
  const conceptRef = form.elements.conceptRef.value;
  const note = form.elements.note.value.trim();
  if (!conceptRef) {
    showFormAlert(status, 'Vui lòng chọn một Concept để gửi kèm.');
    form.elements.conceptRef.focus();
    return;
  }
  if (note.length < 10) {
    showFormAlert(status, 'Thuyết minh cần có ít nhất 10 ký tự.');
    form.elements.note.focus();
    return;
  }

  const submitButton = form.querySelector('button[type="submit"]');
  setButtonLoading(submitButton, true, 'Đang gửi…');
  hideFormAlert(status);

  try {
    const submission = await create('submissions', {
      userId: user.id,
      assignmentId: selectedAssignmentId,
      conceptRef,
      fileUrl: '',
      note,
      criteriaScores: [],
      totalScore: 0,
      feedback: 'Chưa chấm điểm.',
      status: 'pending'
    });
    submissions.push(submission);
    renderAssignmentList();
    renderAssignmentDetail();
    renderHistory();
    showFormAlert(assignmentDetail.querySelector('#assignment-status'), 'Đã nộp bài tập thành công. Giảng viên sẽ chấm và công bố kết quả.', 'success');
  } catch (error) {
    showFormAlert(status, error.message);
  } finally {
    if (submitButton.isConnected) setButtonLoading(submitButton, false);
  }
}

function selectAssignment(id) {
  selectedAssignmentId = id;
  renderAssignmentList();
  renderAssignmentDetail();
}

let assignmentDataPromise = null;

function loadAssignmentData() {
  if (!assignmentDataPromise) {
    assignmentDataPromise = Promise.all([getAll('assignments'), getAll('concepts'), getAll('submissions')])
      .then(([assignmentData, conceptData, submissionData]) => {
        assignments = assignmentData;
        concepts = conceptData.filter((concept) => concept.userId === user.id);
        submissions = submissionData;
        const requestedId = getQueryParam('assignment');
        if (!assignments.some((item) => item.id === selectedAssignmentId)) {
          selectedAssignmentId = assignments.some((item) => item.id === requestedId) ? requestedId : assignments[0]?.id || null;
        }
        return assignments;
      })
      .catch((error) => {
        assignmentDataPromise = null;
        throw error;
      });
  }
  return assignmentDataPromise;
}

function emptyAssignments(region, retry) {
  assignmentCount.textContent = '0 bài';
  renderEmpty(region, {
    title: 'Chưa có bài tập',
    message: 'Giảng viên chưa công bố bài tập nào cho môn học.',
    actionLabel: 'Tải lại',
    onAction: retry
  });
}

const listController = createViewStateController(assignmentList, {
  id: 'assignment-list',
  load: loadAssignmentData,
  skeleton: () => {
    renderSkeleton(assignmentList, 3, 'card');
    assignmentCount.textContent = 'Đang tải…';
  },
  render: renderAssignmentList,
  empty: () => emptyAssignments(assignmentList, () => listController.refresh()),
  error: (error) => {
    assignmentCount.textContent = '—';
    renderError(assignmentList, error, { onRetry: () => listController.refresh() });
  }
});

const detailController = createViewStateController(assignmentDetail, {
  id: 'assignment-detail',
  load: loadAssignmentData,
  skeleton: () => renderSkeleton(assignmentDetail, 2, 'card'),
  render: renderAssignmentDetail,
  empty: () => emptyAssignments(assignmentDetail, () => detailController.refresh()),
  error: (error) => renderError(assignmentDetail, error, { onRetry: () => detailController.refresh() })
});

const historyController = createViewStateController(submissionHistory, {
  id: 'submission-history',
  load: async () => {
    await loadAssignmentData();
    return submissions.filter((submission) => submission.userId === user.id);
  },
  skeleton: () => renderSkeleton(submissionHistory, 2, 'card'),
  render: renderHistory,
  empty: () => renderEmpty(submissionHistory, {
    title: 'Chưa có bài nào được nộp',
    message: 'Các bản nộp và điểm số của bạn sẽ xuất hiện tại đây.'
  }),
  error: (error) => renderError(submissionHistory, error, { onRetry: () => historyController.refresh() })
});

scope.delegate(assignmentList, 'click', '[data-select-assignment]', (event, button) => selectAssignment(button.dataset.selectAssignment));
scope.delegate(submissionHistory, 'click', '[data-view-assignment]', (event, button) => {
  selectAssignment(button.dataset.viewAssignment);
  assignmentDetail.scrollIntoView({ behavior: 'smooth', block: 'start' });
});
scope.delegate(assignmentDetail, 'submit', '#submission-form', submitAssignment);

if (user) {
  await Promise.all([
    listController?.refresh(),
    detailController?.refresh(),
    historyController?.refresh()
  ]);
}
