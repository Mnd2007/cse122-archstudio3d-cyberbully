import { escapeHtml } from './utils.js';

export function renderSkeleton(container, count = 3, variant = 'card') {
  if (!container) return;

  container.setAttribute('aria-busy', 'true');
  container.innerHTML = `
    <div class="skeleton-grid skeleton-grid--${escapeHtml(variant)}" role="status" aria-label="Đang tải dữ liệu">
      <span class="sr-only">Đang tải dữ liệu…</span>
      ${Array.from({ length: count }, () => `
        <div class="skeleton-card" aria-hidden="true">
          <span class="skeleton skeleton--image"></span>
          <span class="skeleton skeleton--line skeleton--short"></span>
          <span class="skeleton skeleton--line"></span>
          <span class="skeleton skeleton--line skeleton--medium"></span>
        </div>
      `).join('')}
    </div>
  `;
}

export function renderEmpty(container, { title = 'Chưa có dữ liệu', message = 'Hiện chưa có nội dung phù hợp để hiển thị.', actionLabel = '', onAction = null } = {}) {
  if (!container) return;

  container.removeAttribute('aria-busy');
  container.innerHTML = `
    <div class="empty-state" role="status">
      <span class="empty-state__mark" aria-hidden="true"></span>
      <h2>${escapeHtml(title)}</h2>
      <p>${escapeHtml(message)}</p>
      ${actionLabel ? `<button class="button button--outline" type="button" data-empty-action>${escapeHtml(actionLabel)}</button>` : ''}
    </div>
  `;

  if (onAction) {
    container.querySelector('[data-empty-action]')?.addEventListener('click', onAction);
  }
}

export function renderError(container, error, { title = 'Không thể tải dữ liệu', onRetry = null } = {}) {
  if (!container) return;

  const message = error instanceof Error ? error.message : String(error || 'Đã xảy ra lỗi không xác định.');
  container.removeAttribute('aria-busy');
  container.innerHTML = `
    <div class="error-state" role="alert">
      <span class="error-state__mark" aria-hidden="true">!</span>
      <div>
        <h2>${escapeHtml(title)}</h2>
        <p>${escapeHtml(message)}</p>
      </div>
      ${onRetry ? '<button class="button button--outline button--small" type="button" data-retry-action>Thử lại</button>' : ''}
    </div>
  `;

  if (onRetry) {
    container.querySelector('[data-retry-action]')?.addEventListener('click', onRetry);
  }
}

export function clearRegion(container) {
  if (!container) return;
  container.removeAttribute('aria-busy');
  container.innerHTML = '';
}

export function setButtonLoading(button, isLoading, loadingLabel = 'Đang xử lý…') {
  if (!button) return;

  if (!button.dataset.originalLabel) {
    button.dataset.originalLabel = button.textContent.trim();
  }

  button.disabled = isLoading;
  button.classList.toggle('is-loading', isLoading);
  button.setAttribute('aria-busy', String(isLoading));
  button.innerHTML = isLoading
    ? `<span class="spinner" aria-hidden="true"></span><span>${escapeHtml(loadingLabel)}</span>`
    : `<span>${escapeHtml(button.dataset.originalLabel)}</span>`;
}

export function setFieldError(input, message) {
  if (!input) return;

  const field = input.closest('.form__field');
  let errorElement = document.querySelector(`#${input.id}-error`);

  if (!errorElement && field) {
    errorElement = document.createElement('p');
    errorElement.className = 'form__error';
    errorElement.id = `${input.id}-error`;
    field.append(errorElement);
  }

  input.classList.add('is-invalid');
  input.setAttribute('aria-invalid', 'true');

  if (errorElement) {
    errorElement.textContent = message;
    errorElement.hidden = false;
    input.setAttribute('aria-describedby', errorElement.id);
  }
}

export function clearFieldError(input) {
  if (!input) return;

  const errorElement = document.querySelector(`#${input.id}-error`);
  input.classList.remove('is-invalid');
  input.removeAttribute('aria-invalid');

  if (errorElement) {
    errorElement.hidden = true;
    errorElement.textContent = '';
    input.removeAttribute('aria-describedby');
  }
}

export function showFormAlert(container, message, type = 'error') {
  if (!container) return;

  container.textContent = message;
  container.className = `alert alert--${type} is-visible`;
}

export function hideFormAlert(container) {
  if (!container) return;
  container.textContent = '';
  container.className = 'alert';
}
