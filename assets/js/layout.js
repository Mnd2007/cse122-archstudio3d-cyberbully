// Khung layout dùng chung: Navbar, Sidebar, Footer và vòng đời sự kiện toàn trang.

import { getCurrentUser, logout } from './auth.js';
import { escapeHtml } from './utils.js';
import { ROLE_LABELS, VISITOR_SIDEBAR_LINKS, navigationLinksFor, sidebarLinksFor } from './ui/layout-nav.js';
import {
  closeNavigation,
  closeSidebar,
  restoreSidebarState,
  toggleNavigation,
  toggleSidebar
} from './ui/layout-sidebar.js';

let layoutPromise = null;
let layoutEventsBound = false;

function currentFile() {
  return window.location.pathname.split('/').pop() || 'index.html';
}

function isActive(href) {
  return currentFile() === href.split('/').pop();
}

function linkAttributes(href) {
  return isActive(href) ? 'aria-current="page"' : '';
}

function avatarUrl(user) {
  if (!user?.avatar) return 'assets/images/avatars/visitor.svg';
  return user.avatar.replace(/^\//, '');
}

function brandTemplate() {
  return `
    <a class="brand" href="index.html" aria-label="ArchStudio – Trang chủ">
      <span class="brand__mark" aria-hidden="true"></span>
      <span>
        <span class="brand__name">ArchStudio</span>
        <span class="brand__course">KIẾN TRÚC · CSE122</span>
      </span>
    </a>
  `;
}

function accountTemplate(user) {
  if (!user) {
    return `
      <div class="site-nav__actions">
        <a class="button button--outline button--small" href="login.html">Đăng nhập</a>
        <a class="button button--primary button--small" href="register.html">Tạo tài khoản</a>
      </div>
    `;
  }

  return `
    <div class="site-nav__account">
      <span class="badge badge--role">${escapeHtml(ROLE_LABELS[user.role] || user.role)}</span>
      <a class="user-chip" href="profile.html" aria-label="Mở hồ sơ của ${escapeHtml(user.name)}">
        <img src="${escapeHtml(avatarUrl(user))}" alt="">
        <span class="user-chip__name">${escapeHtml(user.name)}</span>
      </a>
      <button class="button button--outline button--small" type="button" data-action="logout">Đăng xuất</button>
    </div>
  `;
}

function mountHeader() {
  const container = document.querySelector('[data-layout="header"]');
  if (!container) return;

  const user = getCurrentUser();
  const hasSidebar = Boolean(document.querySelector('[data-layout="sidebar"]'));

  container.innerHTML = `
    <header class="site-header">
      <div class="container site-header__inner">
        ${brandTemplate()}
        <div class="site-header__controls">
          ${hasSidebar ? '<button id="sidebarToggle" class="icon-button sidebar-toggle" type="button" data-action="toggle-sidebar" aria-label="Mở menu bên trái" aria-controls="app-sidebar" aria-expanded="false"><span></span><span></span><span></span></button>' : ''}
          <button class="icon-button nav-toggle" type="button" data-action="toggle-nav" aria-label="Mở menu điều hướng" aria-controls="primary-navigation" aria-expanded="false"><span></span><span></span><span></span></button>
          <nav class="site-nav" id="primary-navigation" aria-label="Điều hướng chính">
            ${navigationLinksFor(user).map((link) => `
              <a href="${link.href}" ${linkAttributes(link.href)}>${escapeHtml(link.label)}</a>
            `).join('')}
            ${accountTemplate(user)}
          </nav>
        </div>
      </div>
    </header>
  `;
}

function mountSidebar() {
  const container = document.querySelector('[data-layout="sidebar"]');
  if (!container) return;

  const user = getCurrentUser();
  const title = document.body.dataset.sidebarTitle || (user ? ROLE_LABELS[user.role] : 'Khám phá');
  const links = sidebarLinksFor(user, document.body.dataset.sidebar || 'public');

  document.body.classList.add('has-sidebar');
  container.innerHTML = `
    <aside class="sidebar" id="app-sidebar" aria-label="Điều hướng phụ">
      <div class="sidebar__head">
        <span class="eyebrow">ArchStudio</span>
        <strong>${escapeHtml(title)}</strong>
      </div>
      <nav class="sidebar__nav" aria-label="Menu ${escapeHtml(title)}">
        ${links.map((link) => `
          <a class="sidebar__link ${isActive(link.href) ? 'is-active' : ''}" href="${link.href}" ${linkAttributes(link.href)}>
            <span class="sidebar__index">${escapeHtml(link.index)}</span>
            <span>
              <strong>${escapeHtml(link.label)}</strong>
              <small>${escapeHtml(link.description)}</small>
            </span>
          </a>
        `).join('')}
      </nav>
      <div class="sidebar__note">
        <span>Môn học</span>
        <strong>CSE122</strong>
        <p>Nguyên lý Thiết kế Kiến trúc</p>
      </div>
    </aside>
    <button class="sidebar-backdrop" type="button" data-action="close-sidebar" aria-label="Đóng menu bên trái" hidden></button>
  `;
}

function mountFooter() {
  const container = document.querySelector('[data-layout="footer"]');
  if (!container) return;

  container.innerHTML = `
    <footer class="site-footer">
      <div class="container">
        <div class="site-footer__grid">
          <div class="site-footer__brand">
            ${brandTemplate()}
            <p>Hệ thống hỗ trợ giảng dạy và học tập môn Kiến trúc, kết nối tri thức với không gian thực tế.</p>
          </div>
          <nav class="site-footer__links" aria-label="Liên kết chân trang">
            <strong>Khám phá</strong>
            ${VISITOR_SIDEBAR_LINKS.map((link) => `<a href="${link.href}">${escapeHtml(link.label)}</a>`).join('')}
          </nav>
          <div class="site-footer__meta">
            <strong>CSE122</strong>
            <span>Nguyên lý Thiết kế Kiến trúc</span>
            <span>Dữ liệu mô phỏng phục vụ học tập</span>
          </div>
        </div>
        <div class="site-footer__bottom">
          <span>© ${new Date().getFullYear()} ArchStudio</span>
          <span>Kiến tạo không gian tri thức.</span>
        </div>
      </div>
    </footer>
  `;
}

function bindLayoutEvents() {
  if (layoutEventsBound) return;
  layoutEventsBound = true;

  document.addEventListener('click', (event) => {
    if (!(event.target instanceof Element)) return;

    const action = event.target.closest('[data-action]')?.dataset.action;
    if (action === 'toggle-nav') toggleNavigation(event.target.closest('[data-action="toggle-nav"]'));
    if (action === 'toggle-sidebar') toggleSidebar();
    if (action === 'close-sidebar') closeSidebar();
    if (action === 'logout') logout();

    if (event.target.closest('#primary-navigation a, .sidebar__link')) {
      closeNavigation();
      closeSidebar();
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      closeNavigation();
      closeSidebar();
    }
  });

  window.matchMedia('(max-width: 1023px)').addEventListener('change', () => {
    closeNavigation();
    closeSidebar();
  });

  window.addEventListener('resize', () => {
    closeNavigation();
    closeSidebar();
  });
}

function renderLayout() {
  mountHeader();
  mountSidebar();
  mountFooter();
  restoreSidebarState();
  bindLayoutEvents();
  document.documentElement.classList.add('layout-ready');
  window.dispatchEvent(new CustomEvent('archstudio:layout-ready'));
}

export function initLayout() {
  if (!layoutPromise) {
    layoutPromise = Promise.resolve().then(renderLayout);
  }
  return layoutPromise;
}

window.addEventListener('archstudio:auth-changed', () => {
  if (document.documentElement.classList.contains('layout-ready')) renderLayout();
});

initLayout();

// Tầng kiểm chứng nạp trễ: Evidence Drawer, Developer State Bar, thông báo migration.
import('./ui/verification.js').catch((error) => {
  console.warn('[layout] Không nạp được module kiểm chứng:', error);
});
