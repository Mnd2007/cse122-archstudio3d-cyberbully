// Mẫu HTML cho trang Bài tập của Sinh viên: đề bài, điểm theo tiêu chí, form nộp bài, lịch sử.
// Mọi chuỗi động đi qua escapeHtml(); điểm số hiển thị theo thang 100 của hệ thống.

import { escapeHtml, formatDate } from '../utils.js';

const STATUS_LABELS = { pending: 'Chờ chấm', graded: 'Đã chấm' };

export function deadlineMeta(deadline) {
  const date = new Date(deadline);
  if (Number.isNaN(date.getTime())) return { label: 'Chưa có hạn', className: '' };
  const difference = Math.ceil((date.getTime() - Date.now()) / 86400000);
  if (difference < 0) return { label: `Quá hạn ${Math.abs(difference)} ngày`, className: 'is-overdue' };
  if (difference === 0) return { label: 'Hết hạn hôm nay', className: 'is-soon' };
  return { label: `Còn ${difference} ngày`, className: difference <= 3 ? 'is-soon' : '' };
}

export function submissionBadge(submission) {
  return submission?.status === 'graded'
    ? `<span class="badge badge--sage">Đã chấm · ${Number(submission.totalScore || 0)}/100</span>`
    : '<span class="badge badge--accent">Đã nộp · Chờ chấm</span>';
}

export function assignmentItemHtml({ assignment, latest, isSelected }) {
  const deadline = deadlineMeta(assignment.deadline);
  return `
    <button class="assignment-list__item ${isSelected ? 'is-selected' : ''}" type="button" data-select-assignment="${escapeHtml(assignment.id)}" aria-pressed="${isSelected}">
      <span class="assignment-list__top">
        <strong>${escapeHtml(assignment.title)}</strong>
        <span class="badge ${deadline.className}">${escapeHtml(deadline.label)}</span>
      </span>
      <span class="assignment-list__bottom">
        <span>${escapeHtml(formatDate(assignment.deadline))}</span>
        ${latest ? submissionBadge(latest) : '<span class="badge">Chưa nộp</span>'}
      </span>
    </button>
  `;
}

export function gradingHtml(submission, assignment) {
  if (submission.status !== 'graded') {
    return `
      <div class="pending-grade">
        <span class="pending-grade__icon" aria-hidden="true">…</span>
        <div>
          <h3>Bài nộp đang chờ chấm</h3>
          <p>Điểm theo tiêu chí và nhận xét của giảng viên sẽ xuất hiện tại đây sau khi được công bố.</p>
        </div>
      </div>
    `;
  }

  const criteria = Array.isArray(submission.criteriaScores) ? submission.criteriaScores : [];
  const maximums = new Map((assignment.criteria || []).map((criterion) => [criterion.name, criterion.maxScore]));
  return `
    <div class="grading-result">
      <div class="grading-result__head">
        <div>
          <span class="eyebrow">Kết quả đánh giá</span>
          <h3>Điểm theo tiêu chí</h3>
        </div>
        <strong>${Number(submission.totalScore || 0)}<small>/100</small></strong>
      </div>
      <ol class="grading-list">
        ${criteria.map((item) => `
          <li>
            <div>
              <strong>${escapeHtml(item.criterion)}</strong>
              <span>${Number(item.score || 0)}/${Number(maximums.get(item.criterion) || item.maxScore || 100)}</span>
            </div>
            <p>${escapeHtml(item.comment || 'Giảng viên chưa ghi nhận xét riêng cho tiêu chí này.')}</p>
          </li>
        `).join('')}
      </ol>
      <div class="teacher-feedback">
        <strong>Nhận xét chung</strong>
        <p>${escapeHtml(submission.feedback || 'Giảng viên chưa để lại nhận xét chung.')}</p>
      </div>
    </div>
  `;
}

function conceptOptionsHtml(concepts, selectedValue) {
  return concepts.map((concept) => `
    <option value="${escapeHtml(concept.id)}" ${concept.id === selectedValue ? 'selected' : ''}>${escapeHtml(concept.title)} · ${escapeHtml(concept.style)}</option>
  `).join('');
}

export function submissionFormHtml({ concepts, selectedConceptRef = '' }) {
  if (!concepts.length) {
    return `
      <div class="empty-state empty-state--compact">
        <span class="empty-state__mark" aria-hidden="true"></span>
        <h3>Bạn chưa có Concept để gửi</h3>
        <p>Tạo ít nhất một Concept trong Studio trước khi nộp bài tập này.</p>
        <a class="button button--primary button--small" href="student-concept-studio.html">Mở Concept Studio</a>
      </div>
    `;
  }

  return `
    <form id="submission-form" class="submission-form" novalidate>
      <div class="submission-form__heading">
        <div>
          <span class="eyebrow">Gửi bài mới</span>
          <h3>Liên kết Concept & thuyết minh</h3>
        </div>
        <span class="badge badge--sage">Tạo bản ghi mới</span>
      </div>
      <div class="form__field">
        <label class="form__label" for="submission-concept">Concept đính kèm</label>
        <select class="form__control" id="submission-concept" name="conceptRef" required>
          <option value="">Chọn Concept</option>
          ${conceptOptionsHtml(concepts, selectedConceptRef)}
        </select>
      </div>
      <div class="form__field">
        <label class="form__label" for="submission-note">Thuyết minh bài nộp</label>
        <textarea class="form__control" id="submission-note" name="note" rows="5" maxlength="1500" placeholder="Giải thích lựa chọn bố cục, vật liệu và cách Concept đáp ứng yêu cầu bài tập…" required></textarea>
        <p class="form__hint">Nội dung tối thiểu 10 ký tự. Mỗi lần gửi tạo một bản ghi submissions mới.</p>
      </div>
      <div id="assignment-status" class="alert" role="status" aria-live="polite"></div>
      <button class="button button--accent" type="submit">Nộp bài tập</button>
    </form>
  `;
}

export function assignmentDetailHtml({ assignment, submissions, concepts }) {
  const deadline = deadlineMeta(assignment.deadline);
  const criteria = Array.isArray(assignment.criteria) ? assignment.criteria : [];
  return `
    <div class="assignment-detail__top">
      <span class="badge badge--accent">Đề bài</span>
      <span class="badge ${deadline.className}">${escapeHtml(deadline.label)}</span>
    </div>
    <h2>${escapeHtml(assignment.title)}</h2>
    <p class="assignment-deadline">Hạn nộp: ${escapeHtml(formatDate(assignment.deadline, { hour: '2-digit', minute: '2-digit' }))}</p>
    <p class="assignment-description">${escapeHtml(assignment.description)}</p>
    <div class="criteria-overview">
      <h3>Tiêu chí đánh giá</h3>
      <div class="criteria-overview__grid">
        ${criteria.map((criterion) => `<span><strong>${Number(criterion.maxScore)}</strong>${escapeHtml(criterion.name)}</span>`).join('')}
      </div>
    </div>
    ${submissions.length ? `
      <div class="assignment-submissions">
        ${submissions.map((submission, index) => `
          <div class="latest-submission">
            <span class="badge">${index === 0 ? 'Bản nộp mới nhất' : 'Bản nộp trước'}</span>
            ${submissionBadge(submission)}
            <p class="submission-note"><strong>Thuyết minh:</strong> ${escapeHtml(submission.note || 'Không có thuyết minh.')}</p>
            ${gradingHtml(submission, assignment)}
          </div>
        `).join('')}
      </div>
    ` : ''}
    ${submissionFormHtml({ concepts, selectedConceptRef: submissions[0]?.conceptRef || '' })}
  `;
}

export function historyItemHtml({ submission, assignment, concept }) {
  return `
    <article class="submission-history__item">
      <div>
        <span class="badge ${submission.status === 'graded' ? 'badge--sage' : 'badge--accent'}">${escapeHtml(STATUS_LABELS[submission.status] || 'Đã nộp')}</span>
        <h3>${escapeHtml(assignment?.title || submission.assignmentId)}</h3>
        <p>${escapeHtml(concept?.title || submission.conceptRef)}</p>
      </div>
      <div class="submission-history__actions">
        ${submission.status === 'graded' ? `<strong>${Number(submission.totalScore || 0)}<small>/100</small></strong>` : ''}
        <button class="button button--outline button--small" type="button" data-view-assignment="${escapeHtml(submission.assignmentId)}">Xem kết quả</button>
      </div>
    </article>
  `;
}
