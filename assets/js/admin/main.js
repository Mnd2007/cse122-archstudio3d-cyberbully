import { getHomePath, logout, requireRole, updateSessionUser } from '../auth.js';
import { getAll, resetDatabase } from '../api.js';
import { createPageScope } from '../core/scope.js';
import { renderEmpty, renderError, renderSkeleton, setButtonLoading, showFormAlert } from '../ui.js';
import { createViewStateController } from '../ui/view-state.js';
import { escapeHtml } from '../utils.js';

const user = await requireRole('admin');
const metrics = document.querySelector('#metrics-region');
const roles = document.querySelector('#role-breakdown');
const health = document.querySelector('#system-health');
const entities = document.querySelector('#entity-counts');
const statusBox = document.querySelector('#admin-status');
const resetButton = document.querySelector('#reset-database');
const scope = createPageScope('admin-dashboard');

const ROLE_LABELS = {
  visitor: 'Khách tham quan',
  student: 'Sinh viên',
  teacher: 'Giảng viên',
  admin: 'Quản trị viên'
};
const ROLE_TONES = {
  visitor: 'is-concrete',
  student: 'is-sage',
  teacher: 'is-ochre',
  admin: 'is-terracotta'
};
const ENTITY_LABELS = {
  users: 'Người dùng',
  lessons: 'Bài giảng',
  projects: 'Công trình',
  concepts: 'Concept',
  materials: 'Vật liệu',
  assignments: 'Bài tập',
  submissions: 'Bài nộp',
  flashcards: 'Flashcard',
  quizAttempts: 'Lượt quiz',
  aiSuggestions: 'Gợi ý AI'
};
const EMPTY_MESSAGE = {
  title: 'Chưa có dữ liệu hệ thống',
  message: 'Sử dụng Reset DB để nạp lại bộ dữ liệu mẫu.'
};

let database = null;

function metric(value, label, note) {
  return `
    <article class="metric-card admin-metric-card">
      <strong class="metric-card__value">${value}</strong>
      <span class="metric-card__label">${escapeHtml(label)}</span>
      <small>${escapeHtml(note)}</small>
    </article>
  `;
}

function healthItem(label, value, href, tone = '') {
  const content = `
    <span class="admin-health-item__mark ${tone}" aria-hidden="true"></span>
    <span><strong>${escapeHtml(label)}</strong><small>${value} bản ghi</small></span>`;

  return href
    ? `<a class="admin-health-item" href="${href}">${content}<span aria-hidden="true">→</span></a>`
    : `<div class="admin-health-item">${content}</div>`;
}

function countBy(records, predicate) {
  return records.filter(predicate).length;
}

function renderMetrics(data) {
  metrics.innerHTML = [
    metric(data.users.length, 'Tổng số người dùng', `${countBy(data.users, (item) => item.status === 'active')} đang hoạt động`),
    metric(data.projects.length, 'Tổng số công trình', `${countBy(data.projects, (item) => item.status === 'published')} đã công bố`),
    metric(data.materials.length, 'Tổng số vật liệu', `${countBy(data.materials, (item) => item.status === 'approved')} đã duyệt`),
    metric(data.submissions.length, 'Đồ án đã nộp', `${countBy(data.submissions, (item) => item.status === 'pending')} chờ chấm · ${countBy(data.submissions, (item) => item.status === 'graded')} đã chấm`)
  ].join('');
  metrics.removeAttribute('aria-busy');
}

function renderRoleBreakdown(data) {
  const roleCounts = Object.keys(ROLE_LABELS).map((role) => ({ role, count: countBy(data.users, (item) => item.role === role) }));
  const maxRoleCount = Math.max(1, ...roleCounts.map((item) => item.count));
  roles.innerHTML = roleCounts.map(({ role, count }) => `
    <div class="admin-role-row">
      <div><strong>${escapeHtml(ROLE_LABELS[role])}</strong><span>${count} tài khoản</span></div>
      <div class="admin-role-track" role="progressbar" aria-label="${escapeHtml(ROLE_LABELS[role])}" aria-valuemin="0" aria-valuemax="${maxRoleCount}" aria-valuenow="${count}">
        <span class="${ROLE_TONES[role]}" style="width:${Math.round((count / maxRoleCount) * 100)}%"></span>
      </div>
    </div>
  `).join('');
  roles.removeAttribute('aria-busy');
}

function renderHealth(data) {
  const pendingMaterials = countBy(data.materials, (item) => item.status === 'pending');
  const pendingSubmissions = countBy(data.submissions, (item) => item.status === 'pending');
  const disabledUsers = countBy(data.users, (item) => item.status !== 'active');
  health.innerHTML = [
    healthItem('Vật liệu chờ duyệt', pendingMaterials, 'admin-material-management.html', pendingMaterials ? 'is-ochre' : 'is-sage'),
    healthItem('Bài nộp chờ chấm', pendingSubmissions, '', pendingSubmissions ? 'is-terracotta' : 'is-sage'),
    healthItem('Tài khoản bị khóa', disabledUsers, 'admin-user-management.html', disabledUsers ? 'is-terracotta' : 'is-sage')
  ].join('');
  health.removeAttribute('aria-busy');
}

function renderEntities(data) {
  entities.innerHTML = Object.entries(ENTITY_LABELS).map(([key, label]) => `
    <div class="admin-entity-item"><span>${escapeHtml(label)}</span><strong>${data[key].length}</strong><small>${key}</small></div>
  `).join('');
  entities.removeAttribute('aria-busy');
}

let adminDataPromise = null;

function loadAdminData() {
  if (!adminDataPromise) {
    adminDataPromise = Promise.all(Object.keys(ENTITY_LABELS).map((entity) => getAll(entity)))
      .then((records) => {
        database = Object.fromEntries(Object.keys(ENTITY_LABELS).map((key, index) => [key, records[index]]));
        return database;
      })
      .catch((error) => {
        adminDataPromise = null;
        throw error;
      });
  }
  return adminDataPromise;
}

function registerController(region, id, render) {
  const controller = createViewStateController(region, {
    id,
    load: loadAdminData,
    skeleton: () => renderSkeleton(region, id === 'entity-counts' ? 7 : 3, id === 'metrics-region' ? 'card' : 'chapter'),
    render,
    empty: () => renderEmpty(region, EMPTY_MESSAGE),
    error: (error) => renderError(region, error, { onRetry: () => controller.refresh() })
  });
  controllers.push(controller);
  return controller;
}

const controllers = [];
registerController(metrics, 'metrics-region', renderMetrics);
registerController(roles, 'role-breakdown', renderRoleBreakdown);
registerController(health, 'system-health', renderHealth);
registerController(entities, 'entity-counts', renderEntities);

scope.on(resetButton, 'click', async () => {
  if (!window.confirm('Khôi phục toàn bộ dữ liệu gốc? Mọi thay đổi về tài khoản, bài học, công trình, vật liệu và bài nộp sẽ bị ghi đè.')) return;
  setButtonLoading(resetButton, true, 'Đang khôi phục…');
  try {
    const restored = await resetDatabase();
    database = restored;
    adminDataPromise = Promise.resolve(restored);
    renderAll();
    const currentAccount = restored.users.find((item) => item.id === user.id && item.status === 'active');
    showFormAlert(statusBox, currentAccount
      ? `Đã khôi phục dữ liệu gốc: ${restored.users.length} tài khoản, ${restored.projects.length} công trình, ${restored.materials.length} vật liệu và ${restored.submissions.length} bài nộp.`
      : 'Đã khôi phục dữ liệu gốc. Tài khoản phiên hiện tại không còn hoạt động nên sẽ đăng xuất.', 'success');
    if (!currentAccount) {
      logout();
      return;
    }
    updateSessionUser(currentAccount);
    if (currentAccount.role !== 'admin') window.location.replace(getHomePath(currentAccount.role));
  } catch (error) {
    showFormAlert(statusBox, error.message);
  } finally {
    setButtonLoading(resetButton, false);
  }
});

function renderAll() {
  if (!database) return;
  [renderMetrics, renderRoleBreakdown, renderHealth, renderEntities].forEach((render) => render(database));
}

if (user) {
  document.querySelectorAll('[data-user-name]').forEach((element) => {
    element.textContent = user.name;
  });
  await Promise.all(controllers.map((controller) => controller?.refresh()));
}
