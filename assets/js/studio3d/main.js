import { requireAuth } from '../auth.js';

// Trang khai báo vai trò được phép qua data-role (student hoặc teacher).
const role = document.body.dataset.role;
const user = await requireAuth([role]);

if (user) {
  const frame = document.querySelector('#studio3d-frame');
  const offline = document.querySelector('#studio3d-offline');
  const fullBtn = document.querySelector('#studio3d-fullscreen');

  // App 3D tải Three.js/Tailwind từ CDN: báo rõ nếu máy không có mạng.
  const showOffline = () => offline.classList.add('is-visible');
  if (!navigator.onLine) showOffline();
  window.addEventListener('offline', showOffline);
  window.addEventListener('online', () => offline.classList.remove('is-visible'));

  fullBtn?.addEventListener('click', () => {
    if (frame.requestFullscreen) frame.requestFullscreen().catch(() => window.open(frame.src, '_blank', 'noopener'));
    else window.open(frame.src, '_blank', 'noopener');
  });
}
