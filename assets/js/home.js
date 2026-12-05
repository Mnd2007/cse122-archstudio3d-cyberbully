import { getAll } from './api.js';
import { getHomePath, login } from './auth.js';
import { createPageScope } from './core/scope.js';
import { createViewStateController } from './ui/view-state.js';
import { clearRegion, renderEmpty, renderError, renderSkeleton } from './ui.js';
import { escapeHtml } from './utils.js';

const featuredContainer = document.querySelector('#featured-projects');
const quickMessage = document.querySelector('#quick-access-message');
const scope = createPageScope('home');
const DEMO_PASSWORD = 'Arch@123';

function coverSrc(project) {
  return String(project.photos?.[0] || 'assets/images/projects/modern.svg').replace(/^\/+/, '');
}

function renderFeatured(projects) {
  clearRegion(featuredContainer);
  featuredContainer.innerHTML = projects.map((project) => `
    <article class="home-preview-card">
      <img src="${escapeHtml(coverSrc(project))}" alt="Phối cảnh ${escapeHtml(project.name)}" loading="lazy">
      <span class="badge badge--accent">${escapeHtml(project.style)}</span>
      <h3>${escapeHtml(project.name)}</h3>
      <p>${escapeHtml(project.location)} · ${escapeHtml(project.area)} m²</p>
      <a class="button button--outline button--small" href="visitor-project-gallery.html?project=${encodeURIComponent(project.id)}">Xem công trình</a>
    </article>
  `).join('');
}

const featuredController = createViewStateController(featuredContainer, {
  id: 'featured-projects',
  load: async () => {
    const projects = await getAll('projects');
    return projects.filter((project) => project.status === 'published').slice(0, 3);
  },
  skeleton: () => renderSkeleton(featuredContainer, 3, 'card'),
  render: renderFeatured,
  empty: () => renderEmpty(featuredContainer, {
    title: 'Chưa có công trình công khai',
    message: 'Các dự án mẫu sẽ xuất hiện tại đây khi được công bố.'
  }),
  error: (error) => renderError(featuredContainer, error, { onRetry: () => featuredController.refresh() })
});

// Một listener delegate cho mọi nút đăng nhập mẫu, thay vì gắn riêng từng nút.
scope.delegate(document, 'click', '[data-demo-email]', async (event, button) => {
  const demoButtons = [...document.querySelectorAll('[data-demo-email]')];
  demoButtons.forEach((item) => { item.disabled = true; });
  button.setAttribute('aria-busy', 'true');
  quickMessage.textContent = 'Đang đăng nhập bằng tài khoản mẫu…';

  try {
    const user = await login(button.dataset.demoEmail, DEMO_PASSWORD);
    window.location.assign(getHomePath(user.role));
  } catch (error) {
    quickMessage.textContent = error.message;
    demoButtons.forEach((item) => { item.disabled = false; });
    button.removeAttribute('aria-busy');
  }
});

featuredController?.refresh();
