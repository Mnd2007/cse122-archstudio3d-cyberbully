// Trạng thái thanh bên: thu gọn trên desktop (nhớ localStorage) và overlay trên mobile.

const SIDEBAR_STORAGE_KEY = 'archstudio_sidebar_collapsed';
const SIDEBAR_OVERLAY_QUERY = '(max-width: 1023px)';

export function isSidebarOverlayViewport() {
  return window.matchMedia(SIDEBAR_OVERLAY_QUERY).matches;
}

function readSidebarCollapsed() {
  try {
    return localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

function saveSidebarCollapsed(collapsed) {
  try {
    localStorage.setItem(SIDEBAR_STORAGE_KEY, String(collapsed));
  } catch {
    // Storage bị chặn thì bỏ qua; phiên hiện tại vẫn giữ trạng thái đã chọn.
  }
}

export function syncSidebarToggleState() {
  const toggle = document.querySelector('#sidebarToggle');
  if (!toggle) return;

  const overlay = isSidebarOverlayViewport();
  const isExpanded = overlay
    ? document.body.classList.contains('sidebar-open')
    : !document.body.classList.contains('sidebar-collapsed');

  toggle.setAttribute('aria-expanded', String(isExpanded));
  toggle.setAttribute('aria-label', isExpanded
    ? (overlay ? 'Đóng menu bên trái' : 'Thu gọn thanh bên trái')
    : (overlay ? 'Mở menu bên trái' : 'Mở rộng thanh bên trái'));
}

export function restoreSidebarState() {
  if (!document.body.classList.contains('has-sidebar')) return;

  document.body.classList.toggle('sidebar-collapsed', readSidebarCollapsed());
  document.querySelector('#app-sidebar')?.classList.remove('is-open');
  document.querySelector('.sidebar-backdrop')?.setAttribute('hidden', '');
  document.body.classList.remove('sidebar-open');
  syncSidebarToggleState();
}

export function closeSidebar() {
  document.querySelector('#app-sidebar')?.classList.remove('is-open');
  document.querySelector('.sidebar-backdrop')?.setAttribute('hidden', '');
  document.body.classList.remove('sidebar-open');
  syncSidebarToggleState();
}

export function closeNavigation() {
  document.querySelector('#primary-navigation')?.classList.remove('is-open');
  document.querySelector('[data-action="toggle-nav"]')?.setAttribute('aria-expanded', 'false');
}

/** Bấm nút toggle: mobile mở overlay, desktop thu gọn và ghi nhớ cho lần sau. */
export function toggleSidebar() {
  if (isSidebarOverlayViewport()) {
    const sidebar = document.querySelector('#app-sidebar');
    const backdrop = document.querySelector('.sidebar-backdrop');
    const isOpen = sidebar?.classList.toggle('is-open');

    if (isOpen) backdrop?.removeAttribute('hidden');
    else backdrop?.setAttribute('hidden', '');

    document.body.classList.toggle('sidebar-open', Boolean(isOpen));
  } else {
    saveSidebarCollapsed(document.body.classList.toggle('sidebar-collapsed'));
    closeNavigation();
  }

  syncSidebarToggleState();
}

export function toggleNavigation(button) {
  const nav = document.querySelector('#primary-navigation');
  const isOpen = nav?.classList.toggle('is-open');
  button?.setAttribute('aria-expanded', String(Boolean(isOpen)));
}
