// Biểu mẫu chấm điểm: nhập điểm từng tiêu chí, nhận xét, tổng điểm realtime và kiểm tra trước khi lưu.
// Tách khỏi teacher/review.js để trang chỉ còn điều phối dữ liệu.

import { clearFieldError, showFormAlert } from '../ui.js';
import { roundScore } from '../utils.js';

export function updateReviewTotal(region) {
  const totalElement = region.querySelector('#review-total');
  if (!totalElement) return;
  totalElement.textContent = roundScore([...region.querySelectorAll('.criterion-score-input')]
    .reduce((sum, input) => sum + (Number(input.value) || 0), 0));
}

function setFieldError(region, input, message) {
  let errorElement = region.querySelector(`#${input.id}-error`);
  if (!errorElement) {
    errorElement = document.createElement('p');
    errorElement.className = 'form__error';
    errorElement.id = `${input.id}-error`;
    (input.closest('.criterion-score-row') || input.closest('.form__field') || input.parentElement).append(errorElement);
  }
  input.classList.add('is-invalid');
  input.setAttribute('aria-invalid', 'true');
  errorElement.textContent = message;
  errorElement.hidden = false;
  input.setAttribute('aria-describedby', errorElement.id);
}

function validateScoreInput(region, input) {
  const value = Number(input.value);
  const max = Number(input.dataset.max);
  if (input.value === '' || !Number.isFinite(value) || value < 0 || value > max) {
    setFieldError(region, input, `Điểm phải nằm trong khoảng 0 đến ${max}.`);
    return false;
  }
  clearFieldError(input);
  return true;
}

export function collectCriteriaScores(region) {
  return [...region.querySelectorAll('.criterion-score-row')].map((row) => ({
    criterion: row.querySelector('.criterion-score-input').dataset.criterion,
    score: Number(row.querySelector('.criterion-score-input').value),
    comment: row.querySelector('.criterion-comment-input').value.trim()
  }));
}

/** Trả về { ok, feedback } hoặc { ok: false } sau khi đánh dấu trường đầu tiên sai. */
export function validateReviewForm(region, criteriaScores) {
  const formStatus = region.querySelector('#review-form-status');
  const feedbackInput = region.querySelector('#review-feedback');
  const feedback = feedbackInput.value.trim();
  let firstInvalid = null;

  region.querySelectorAll('.criterion-score-row').forEach((row, index) => {
    const scoreInput = row.querySelector('.criterion-score-input');
    const commentInput = row.querySelector('.criterion-comment-input');
    if (!validateScoreInput(region, scoreInput)) firstInvalid ||= scoreInput;
    if (criteriaScores[index].comment.length < 5) {
      setFieldError(region, commentInput, 'Nhận xét cho tiêu chí cần ít nhất 5 ký tự.');
      firstInvalid ||= commentInput;
    } else {
      clearFieldError(commentInput);
    }
  });

  if (feedback.length < 10) {
    setFieldError(region, feedbackInput, 'Nhận xét chung cần ít nhất 10 ký tự.');
    firstInvalid ||= feedbackInput;
  } else {
    clearFieldError(feedbackInput);
  }

  if (!firstInvalid) return { ok: true, feedback };
  showFormAlert(formStatus, 'Vui lòng kiểm tra các trường được đánh dấu trước khi lưu điểm.');
  firstInvalid.focus();
  return { ok: false };
}

export function bindReviewForm(scope, region, { onSubmit }) {
  scope.delegate(region, 'input', '.criterion-score-input', (event, input) => {
    updateReviewTotal(region);
    if (input.value !== '') validateScoreInput(region, input);
  });
  scope.delegate(region, 'input', '.criterion-comment-input', (event, input) => {
    if (input.value.trim().length >= 5) clearFieldError(input);
  });
  scope.delegate(region, 'input', '#review-feedback', (event, input) => {
    if (input.value.trim().length >= 10) clearFieldError(input);
  });
  scope.delegate(region, 'submit', '#review-form', (event, form) => onSubmit(event, form));
}