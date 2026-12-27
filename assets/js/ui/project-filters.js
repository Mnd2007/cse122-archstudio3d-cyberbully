// Bộ lọc công trình dùng chung cho Khách / Sinh viên / Giảng viên (bỏ dấu tiếng Việt).

import { escapeHtml } from '../utils.js';

export function normalizeSearch(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

export function matchesArea(project, areaValue) {
  if (areaValue === 'small') return project.area < 150;
  if (areaValue === 'medium') return project.area >= 150 && project.area <= 500;
  if (areaValue === 'large') return project.area > 500;
  return true;
}

export function filterProjects(projects, { query = '', style = '', area = '' } = {}) {
  const needle = normalizeSearch(query);
  return projects.filter((project) => {
    const searchable = normalizeSearch(`${project.name} ${project.location} ${project.style} ${project.note}`);
    return (!needle || searchable.includes(needle))
      && (!style || project.style === style)
      && matchesArea(project, area);
  });
}

export function styleOptionsHtml(projects) {
  const styles = [...new Set(projects.map((project) => project.style))].sort((a, b) => a.localeCompare(b, 'vi'));
  return '<option value="">Tất cả phong cách</option>'
    + styles.map((style) => `<option value="${escapeHtml(style)}">${escapeHtml(style)}</option>`).join('');
}
