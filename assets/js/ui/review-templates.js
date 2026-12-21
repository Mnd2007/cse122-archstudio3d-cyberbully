// Markup chỉ đọc cho màn chấm đồ án. Mọi chuỗi động đều escapeHtml; màu khối đã qua sanitizeCssColor ở tầng schema.
import { normalizeBlocks } from '../core/blocks.js';
import { sanitizeAssetPath } from '../core/sanitize.js';
import { escapeHtml, formatDate, getInitials, roundScore } from '../utils.js';

export function submissionRowHtml({ submission, student, assignment, isSelected }) {
  return `
    <button class="submission-item ${isSelected ? 'is-selected' : ''}" type="button" data-select-submission="${escapeHtml(submission.id)}" ${isSelected ? 'aria-current="true"' : ''}>
      <span class="submission-item__avatar">${escapeHtml(getInitials(student?.name))}</span>
      <span class="submission-item__body">
        <strong>${escapeHtml(student?.name || submission.userId)}</strong>
        <small>${escapeHtml(assignment?.title || submission.assignmentId)}</small>
        <span class="submission-item__meta">
          <span class="badge ${submission.status === 'pending' ? 'badge--accent' : 'badge--sage'}">${submission.status === 'pending' ? 'Chờ chấm' : 'Đã chấm'}</span>
          ${submission.status === 'graded' ? `<strong>${roundScore(submission.totalScore)} điểm</strong>` : ''}
        </span>
      </span>
    </button>
  `;
}

export function conceptPanelHtml(submission, concept) {
  if (!concept) {
    const fileUrl = sanitizeAssetPath(submission.fileUrl);
    if (!fileUrl) return '<div class="review-concept__empty">Bài nộp này không có dữ liệu Concept để dựng lại Canvas.</div>';
    return `
      <div class="review-concept">
        <img src="${escapeHtml(fileUrl)}" alt="Tệp minh họa bài nộp">
      </div>
    `;
  }

  const blocks = normalizeBlocks(concept.blocks);
  return `
    <div class="review-concept">
      <div class="review-concept__head">
        <div>
          <strong>${escapeHtml(concept.title)}</strong>
          <span>${escapeHtml(concept.style)} · ${blocks.length} khối chức năng</span>
        </div>
        <span class="badge">Chỉ đọc</span>
      </div>
      <p>${escapeHtml(concept.idea)}</p>
      <div class="review-concept__plan">
        <svg id="review-concept-plan" role="group" aria-label="Bản phác thảo mặt bằng ${escapeHtml(concept.title)} gồm ${blocks.length} khối chức năng"></svg>
      </div>
      ${blocks.length ? '' : '<p class="form__hint">Concept chưa có khối chức năng để hiển thị.</p>'}
      <div id="review-rules" aria-label="Chuẩn kỹ thuật của mặt bằng"></div>
      <div id="review-pins" aria-label="Pin chú thích của giảng viên"></div>
      <ul class="concept-block-list" aria-label="Danh sách khối chức năng">
        ${blocks.map((block) => `<li><span style="--block-color:${block.color}"></span><strong>${escapeHtml(block.label)}</strong><small>${escapeHtml(block.type)}</small></li>`).join('')}
      </ul>
    </div>
  `;
}

export function missingRubricHtml(studentName, fallbackId) {
  return `
    <article class="panel">
      <h2>${escapeHtml(studentName || fallbackId)}</h2>
      <p>Bài tập này chưa có tiêu chí đánh giá hợp lệ. Hãy cập nhật bài tập trước khi chấm.</p>
      <a class="button button--outline button--small" href="teacher-assignment-build.html">Mở xây dựng bài tập</a>
    </article>
  `;
}

/** Bảng điểm: mỗi tiêu chí một hàng nhập điểm + nhận xét, tổng điểm cập nhật trực tiếp. */
export function rubricFormHtml({ submission, criteria, previousScores, maxScore, totalScore }) {
  return `
    <form id="review-form" class="review-form" novalidate>
      <div class="review-form__head">
        <span class="eyebrow">Bảng điểm</span>
        <h3>${submission.status === 'graded' ? 'Cập nhật đánh giá' : 'Chấm bài'}</h3>
        <p>Điểm tối đa ${maxScore}. Nhập nhận xét cụ thể cho từng tiêu chí.</p>
      </div>
      <div class="criteria-score-list">
        ${criteria.map((criterion, index) => {
          const previous = previousScores.find((item) => item.criterion === criterion.name);
          return `
            <div class="criterion-score-row">
              <div class="criterion-score-row__head">
                <label for="criterion-score-${index}">${escapeHtml(criterion.name)}</label>
                <span>Tối đa ${Number(criterion.maxScore)}</span>
              </div>
              <div class="criterion-score-row__controls">
                <input class="form__control criterion-score-input" id="criterion-score-${index}" data-criterion="${escapeHtml(criterion.name)}" data-max="${Number(criterion.maxScore)}" type="number" min="0" max="${Number(criterion.maxScore)}" step="0.5" value="${previous ? Number(previous.score) : ''}" required aria-label="Điểm cho ${escapeHtml(criterion.name)}">
                <textarea class="form__control criterion-comment-input" id="criterion-comment-${index}" data-criterion="${escapeHtml(criterion.name)}" rows="2" maxlength="1000" placeholder="Nhận xét cho tiêu chí…" aria-label="Nhận xét cho ${escapeHtml(criterion.name)}" required>${escapeHtml(previous?.comment || '')}</textarea>
              </div>
            </div>
          `;
        }).join('')}
      </div>
      <div class="form__field">
        <label class="form__label" for="review-feedback">Nhận xét chung</label>
        <textarea class="form__control" id="review-feedback" rows="5" maxlength="3000" required placeholder="Tổng hợp điểm mạnh, hạn chế và hướng cải thiện…">${escapeHtml(submission.feedback === 'Chưa chấm điểm.' ? '' : submission.feedback || '')}</textarea>
      </div>
      <div class="review-total">
        <span>Tổng điểm</span>
        <strong><span id="review-total">${totalScore}</span><small>/${maxScore}</small></strong>
      </div>
      <div id="review-form-status" class="alert" role="status" aria-live="polite"></div>
      <button class="button button--primary" type="submit">${submission.status === 'graded' ? 'Cập nhật điểm' : 'Lưu điểm & hoàn tất chấm'}</button>
    </form>
  `;
}

export function reviewDetailHtml({ submission, student, assignment, concept, criteria, previousScores, maxScore, totalScore }) {
  const fileUrl = sanitizeAssetPath(submission.fileUrl);
  return `
    <article class="review-detail__head">
      <div class="review-student">
        <span class="review-student__avatar">${escapeHtml(getInitials(student?.name))}</span>
        <div>
          <span class="eyebrow">Bài nộp ${escapeHtml(submission.id)}</span>
          <h2>${escapeHtml(student?.name || submission.userId)}</h2>
          <span>${escapeHtml(student?.email || '')}</span>
        </div>
      </div>
      <span class="badge ${submission.status === 'graded' ? 'badge--sage' : 'badge--accent'}">${submission.status === 'graded' ? 'Đã chấm' : 'Chờ chấm'}</span>
    </article>

    <div class="review-detail__grid">
      <div class="review-submission">
        <section class="review-section">
          <div class="review-section__head">
            <div>
              <span class="eyebrow">Đề bài</span>
              <h3>${escapeHtml(assignment?.title || submission.assignmentId)}</h3>
            </div>
            <span class="badge">Hạn ${escapeHtml(formatDate(assignment?.deadline))}</span>
          </div>
          <p>${escapeHtml(assignment?.description || 'Không có mô tả đề bài.')}</p>
          <div class="submission-note">
            <strong>Ghi chú của sinh viên</strong>
            <p>${escapeHtml(submission.note || 'Không có ghi chú đi kèm.')}</p>
          </div>
          ${fileUrl ? `<a class="button button--outline button--small" href="${escapeHtml(fileUrl)}" target="_blank" rel="noopener">Mở tệp minh họa</a>` : ''}
        </section>

        <section class="review-section">
          <div class="review-section__head">
            <div>
              <span class="eyebrow">Concept Studio</span>
              <h3>Bản phác thảo mặt bằng</h3>
            </div>
          </div>
          ${conceptPanelHtml(submission, concept)}
        </section>
      </div>

      ${rubricFormHtml({ submission, criteria, previousScores, maxScore, totalScore })}
    </div>
  `;
}
