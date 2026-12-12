import { create, getAll } from './api.js';

const SESSION_KEY = 'archstudio_session';
const RETURN_URL_KEY = 'archstudio_return_url';
const ROLES = new Set(['visitor', 'student', 'teacher', 'admin']);

const ROLE_HOME_PAGES = {
  visitor: 'visitor-course-overview.html',
  student: 'student-dashboard.html',
  teacher: 'teacher-dashboard.html',
  admin: 'admin-dashboard.html'
};

function publicUser(user) {
  const { password, ...safeUser } = user;
  return safeUser;
}

function isSafeLocalPath(path) {
  if (typeof path !== 'string' || !path || path.startsWith('//') || path.includes('..') || path.includes('\\')) {
    return false;
  }

  const pathname = path.split(/[?#]/)[0];
  return !/^[a-z][a-z\d+.-]*:/i.test(path) && pathname.endsWith('.html');
}

export function getCurrentUser() {
  try {
    const session = sessionStorage.getItem(SESSION_KEY);

    if (!session) {
      return null;
    }

    const user = JSON.parse(session);

    if (!user?.id || !ROLES.has(user.role) || !user.email) {
      sessionStorage.removeItem(SESSION_KEY);
      return null;
    }

    return user;
  } catch {
    sessionStorage.removeItem(SESSION_KEY);
    return null;
  }
}

export function isAuthenticated() {
  return getCurrentUser() !== null;
}

export function hasRole(role) {
  const user = getCurrentUser();
  return Boolean(user && user.role === role);
}

export function getHomePath(role) {
  return ROLE_HOME_PAGES[role] || 'index.html';
}

export function getSafeReturnPath() {
  const candidate = sessionStorage.getItem(RETURN_URL_KEY);
  sessionStorage.removeItem(RETURN_URL_KEY);

  return isSafeLocalPath(candidate) ? candidate : null;
}

function saveReturnPath() {
  const currentPath = `${window.location.pathname.split('/').pop() || 'index.html'}${window.location.search}`;

  if (currentPath !== 'login.html' && isSafeLocalPath(currentPath)) {
    sessionStorage.setItem(RETURN_URL_KEY, currentPath);
  }
}

export async function login(email, password) {
  const normalizedEmail = String(email || '').trim().toLowerCase();

  if (!normalizedEmail || !password) {
    throw new Error('Vui lòng nhập đầy đủ email và mật khẩu.');
  }

  const users = await getAll('users');
  const user = users.find(
    (item) => item.email.toLowerCase() === normalizedEmail && item.password === password
  );

  if (!user || user.status !== 'active') {
    throw new Error('Email, mật khẩu không đúng hoặc tài khoản chưa được kích hoạt.');
  }

  const safeUser = publicUser(user);
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(safeUser));
  window.dispatchEvent(new CustomEvent('archstudio:auth-changed', { detail: safeUser }));
  return safeUser;
}

export async function register({ name, email, password, role = 'student' }) {
  const normalizedName = String(name || '').trim();
  const normalizedEmail = String(email || '').trim().toLowerCase();

  if (!['student', 'visitor'].includes(role)) {
    throw new Error('Vai trò đăng ký không hợp lệ.');
  }

  const users = await getAll('users');

  if (users.some((user) => user.email.toLowerCase() === normalizedEmail)) {
    throw new Error('Email này đã được sử dụng. Vui lòng chọn email khác.');
  }

  const user = await create('users', {
    role,
    name: normalizedName,
    email: normalizedEmail,
    password,
    avatar: `assets/images/avatars/${role}.svg`,
    status: 'active'
  });

  const safeUser = publicUser(user);
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(safeUser));
  window.dispatchEvent(new CustomEvent('archstudio:auth-changed', { detail: safeUser }));
  return safeUser;
}

export function updateSessionUser(user) {
  const safeUser = publicUser(user);
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(safeUser));
  window.dispatchEvent(new CustomEvent('archstudio:auth-changed', { detail: safeUser }));
  return safeUser;
}

export function logout(options = {}) {
  const { redirect = true } = options;
  sessionStorage.removeItem(SESSION_KEY);
  sessionStorage.removeItem(RETURN_URL_KEY);
  window.dispatchEvent(new CustomEvent('archstudio:auth-changed', { detail: null }));

  if (redirect) {
    window.location.replace('login.html');
  }
}

export function redirectToDashboard(role) {
  window.location.replace(getHomePath(role));
}

export function redirectToForbidden(requiredRoles = []) {
  const currentUser = getCurrentUser();
  const required = Array.isArray(requiredRoles) ? requiredRoles.join(',') : requiredRoles;
  const params = new URLSearchParams({ required });

  if (currentUser) {
    params.set('actual', currentUser.role);
  }

  window.location.replace(`403.html?${params.toString()}`);
}

export async function requireAuth(allowedRoles = []) {
  const user = getCurrentUser();

  if (!user) {
    saveReturnPath();
    window.location.replace('login.html');
    return null;
  }

  const roles = Array.isArray(allowedRoles) ? allowedRoles : [allowedRoles];

  if (roles.length > 0 && !roles.includes(user.role)) {
    redirectToForbidden(roles);
    return null;
  }

  return user;
}

export async function requireRole(role) {
  return requireAuth([role]);
}

export async function requireGuest() {
  const user = getCurrentUser();

  if (user) {
    redirectToDashboard(user.role);
    return null;
  }

  return true;
}
