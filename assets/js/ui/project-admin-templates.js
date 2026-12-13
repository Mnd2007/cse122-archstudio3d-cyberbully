// Mẫu HTML + kiểm tra URL ảnh cho màn Quản lý công trình của Giảng viên.

import { escapeHtml } from '../utils.js';

export function projectImageSource(url) {
  if (/^https?:\/\//i.test(url)) return url;
  return url.replace(/^\//, '');
}

/** Chỉ nhận HTTPS hoặc đường dẫn tài nguyên cục bộ, chặn traversal và URL lạ. */
export function normalizePhotoUrl(value) {
  const url = String(value || '').trim();
  if (!url) throw new Error('Vui lòng nhập URL cho mỗi ảnh phối cảnh.');
  if (/^https:\/\//i.test(url)) {
    try {
      new URL(url);
      return url;
    } catch {
      throw new Error(`URL ảnh không hợp lệ: ${url}`);
    }
  }
  if ((url.startsWith('/') && !url.startsWith('//') && !url.includes('..')) || (url.startsWith('assets/') && !url.includes('..'))) return url;
  throw new Error(`URL ảnh phải là HTTPS hoặc đường dẫn tài nguyên cục bộ: ${url}`);
}

export function photoRowHtml(value = '') {
  return `
    <input class="form__control" type="text" value="${escapeHtml(value)}" placeholder="https://… hoặc assets/images/projects/…" aria-label="URL ảnh phối cảnh">
    <button class="button button--outline button--small" type="button" data-remove-photo aria-label="Xóa URL ảnh">×</button>
  `;
}

export function materialOptionHtml(material, selected = []) {
  return `
    <label class="teacher-material-option ${material.status === 'approved' ? '' : 'is-pending'}">
      <input type="checkbox" value="${escapeHtml(material.id)}" ${selected.includes(material.id) ? 'checked' : ''}>
      <span>
        <strong>${escapeHtml(material.name)}</strong>
        <small>${escapeHtml(material.type)} · ${material.status === 'approved' ? 'Đã duyệt' : 'Chờ duyệt'}</small>
      </span>
    </label>
  `;
}

export function projectAdminCardHtml(project, materialMap) {
  const photos = Array.isArray(project.photos) ? project.photos : [];
  const usedMaterials = Array.isArray(project.materialsUsed)
    ? project.materialsUsed.map((id) => materialMap.get(id)).filter(Boolean)
    : [];
  const statusLabel = project.status === 'published' ? 'Đã công bố' : project.status === 'archived' ? 'Lưu trữ' : 'Bản nháp';

  return `
    <article class="teacher-project-admin-card">
      <div class="teacher-project-admin-card__image">
        <img src="${escapeHtml(projectImageSource(photos[0] || 'assets/images/projects/modern.svg'))}" alt="Phối cảnh ${escapeHtml(project.name)}" loading="lazy">
        <span class="badge ${project.status === 'published' ? 'badge--sage' : 'badge--accent'}">${statusLabel}</span>
      </div>
      <div class="teacher-project-admin-card__body">
        <span class="badge badge--accent">${escapeHtml(project.style)}</span>
        <h2>${escapeHtml(project.name)}</h2>
        <p>${escapeHtml(project.location)} · ${Number(project.area).toLocaleString('vi-VN')} m² · ${photos.length} ảnh</p>
        <p>${escapeHtml(project.note)}</p>
        <div class="teacher-material-tags">
          ${usedMaterials.length ? usedMaterials.map((material) => `<span class="badge">${escapeHtml(material.name)}</span>`).join('') : '<span class="badge">Chưa chọn vật liệu</span>'}
        </div>
        <div class="teacher-record-card__actions">
          <button class="button button--primary button--small" type="button" data-drawing-project="${escapeHtml(project.id)}">Hồ sơ vẽ${Array.isArray(project.pins) && project.pins.length ? ` · ${project.pins.length} pin` : ''}</button>
          <button class="button button--outline button--small" type="button" data-edit-project="${escapeHtml(project.id)}">Sửa</button>
          <button class="button button--outline button--small button--danger" type="button" data-delete-project="${escapeHtml(project.id)}">Xóa</button>
        </div>
      </div>
    </article>
  `;
}
