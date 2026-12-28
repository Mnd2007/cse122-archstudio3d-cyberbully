// Sơ đồ tri thức môn học dạng SVG: liên kết Bài giảng → Công trình → Vật liệu → Flashcard.
// Tương tác chọn nút để phóng chiếu quan hệ và nhảy tới đúng tab học tập.

import { escapeHtml } from '../utils.js';

const VIEWBOX = '0 0 1000 580';
const PALETTE = {
  lesson: { fill: '#DFE8DC', stroke: '#71856F', text: '#27362A' },
  project: { fill: '#F0E5D1', stroke: '#AA8248', text: '#44341C' },
  material: { fill: '#F3DED5', stroke: '#C86D51', text: '#4C291E' }
};

function shortText(value, max = 26) {
  const text = String(value ?? '');
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

function nodePosition(index, total, rowY, startX = 70, endX = 930) {
  const gap = total > 1 ? (endX - startX) / (total - 1) : 0;
  return { x: startX + index * gap, y: rowY };
}

function buildNodes(data) {
  const lessons = data.lessons.filter((item) => item.status === 'published');
  const projects = data.projects.filter((item) => item.status === 'published');
  const materials = data.materials.filter((item) => item.status === 'approved');

  const lessonNodes = lessons.map((lesson, index) => {
    const row = index < 4 ? 0 : 1;
    const colInRow = row === 0 ? index : index - 4;
    const rowCount = row === 0 ? Math.min(4, lessons.length) : lessons.length - 4;
    const { x, y } = nodePosition(colInRow, rowCount, row === 0 ? 100 : 250, 135, 865);
    const cards = data.flashcards.filter((card) => card.lessonId === lesson.id && card.status === 'active').length;
    return { ...lesson, kind: 'lesson', x, y, w: 172, h: 76, cards };
  });

  const projectNodes = projects.map((project, index) => {
    const { x, y } = nodePosition(index, projects.length, 390, 105, 895);
    return { ...project, kind: 'project', x, y, w: 132, h: 62 };
  });

  const materialNodes = materials.map((material, index) => {
    const { x, y } = nodePosition(index, materials.length, 510, 92, 908);
    return { ...material, kind: 'material', x, y, w: 116, h: 48 };
  });

  return { lessonNodes, projectNodes, materialNodes };
}

function edge(from, to, className) {
  const x1 = from.x + from.w / 2;
  const y1 = from.y + from.h;
  const x2 = to.x + to.w / 2;
  const y2 = to.y;
  const midY = (y1 + y2) / 2;
  return `<path class="km-edge ${className}" d="M ${x1.toFixed(1)} ${y1.toFixed(1)} C ${x1.toFixed(1)} ${midY.toFixed(1)}, ${x2.toFixed(1)} ${midY.toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}" data-from="${escapeHtml(from.id)}" data-to="${escapeHtml(to.id)}" />`;
}

function renderNode(node, label, sublabel) {
  const tone = PALETTE[node.kind];
  return `
    <g class="km-node km-node--${node.kind}" data-node-id="${escapeHtml(node.id)}" data-node-kind="${node.kind}" tabindex="0" role="button"
      aria-label="${escapeHtml(`${label} — ${sublabel}`)}">
      <rect x="${node.x - node.w / 2}" y="${node.y - node.h / 2}" width="${node.w}" height="${node.h}" rx="12"
        fill="${tone.fill}" stroke="${tone.stroke}" stroke-width="1.5" />
      <text x="${node.x}" y="${node.y - 6}" text-anchor="middle" fill="${tone.text}" font-size="12.5" font-weight="700">${escapeHtml(shortText(label, node.kind === 'lesson' ? 24 : 17))}</text>
      <text x="${node.x}" y="${node.y + 13}" text-anchor="middle" fill="${tone.text}" font-size="10.5" opacity="0.78">${escapeHtml(shortText(sublabel, 22))}</text>
    </g>
  `;
}

/** Vẽ sơ đồ vào `host`; trả về hàm huỷ sự kiện thông qua `scope`. */
export function createKnowledgeMap(host, data, { scope, onSelect = () => {} } = {}) {
  if (!host) return { select: () => {} };

  const { lessonNodes, projectNodes, materialNodes } = buildNodes(data);
  const projectMap = new Map(projectNodes.map((item) => [item.id, item]));
  const lessonMap = new Map(lessonNodes.map((item) => [item.id, item]));

  const lessonToProject = lessonNodes
    .filter((lesson) => projectMap.has(lesson.projectRefId))
    .map((lesson) => edge(lesson, projectMap.get(lesson.projectRefId), 'km-edge--lesson-project'));

  const projectToMaterial = projectNodes.flatMap((project) => (project.materialsUsed || [])
    .map((materialId) => materialNodes.find((item) => item.id === materialId))
    .filter(Boolean)
    .map((material) => edge(project, material, 'km-edge--project-material')));

  host.innerHTML = `
    <div class="km-layout">
      <svg class="km-svg" viewBox="${VIEWBOX}" role="img" aria-label="Sơ đồ liên kết bài giảng, công trình và vật liệu môn CSE122">
        <text x="70" y="34" class="km-band">01 · BÀI GIẢNG (${lessonNodes.length})</text>
        <text x="70" y="350" class="km-band">02 · CÔNG TRÌNH MẪU (${projectNodes.length})</text>
        <text x="70" y="468" class="km-band">03 · VẬT LIỆU ĐÃ DUYỆT (${materialNodes.length})</text>
        <g class="km-edges">${lessonToProject.join('')}${projectToMaterial.join('')}</g>
        <g class="km-nodes">
          ${lessonNodes.map((node) => renderNode(node, node.title.replace(/^Chương \d+\s*·\s*/, ''), node.category + (node.cards ? ` · ${node.cards} thẻ` : ''))).join('')}
          ${projectNodes.map((node) => renderNode(node, node.name, node.style)).join('')}
          ${materialNodes.map((node) => renderNode(node, node.name, node.type)).join('')}
        </g>
      </svg>
      <aside class="km-detail" data-km-detail aria-live="polite">
        <span class="eyebrow">Sơ đồ tri thức</span>
        <h3>Chọn một nút để xem liên kết</h3>
        <p>Bài giảng nối tới công trình minh hoạ; công trình nối tới vật liệu đã duyệt. Số thẻ trên mỗi bài giảng là số flashcard có sẵn để ôn tập.</p>
        <div class="km-legend">
          <span><i class="km-dot km-dot--lesson"></i>Bài giảng</span>
          <span><i class="km-dot km-dot--project"></i>Công trình</span>
          <span><i class="km-dot km-dot--material"></i>Vật liệu</span>
        </div>
      </aside>
    </div>
  `;

  const detail = host.querySelector('[data-km-detail]');
  let selectedId = null;

  function select(id) {
    selectedId = id;
    const node = [...lessonNodes, ...projectNodes, ...materialNodes].find((item) => item.id === id);
    host.querySelectorAll('.km-node').forEach((element) => {
      element.classList.toggle('is-selected', element.dataset.nodeId === id);
    });
    host.querySelectorAll('.km-edge').forEach((element) => {
      element.classList.toggle('is-active', element.dataset.from === id || element.dataset.to === id);
    });
    if (!node) return;

    const links = [];
    if (node.kind === 'lesson') {
      const project = projectMap.get(node.projectRefId);
      const cards = data.flashcards.filter((card) => card.lessonId === node.id && card.status === 'active');
      if (project) links.push(`Công trình: <strong>${escapeHtml(project.name)}</strong>`);
      links.push(`Flashcard: <strong>${cards.length} thẻ</strong>`);
      links.push(`<button class="button button--small button--outline" type="button" data-km-action="flashcards" data-value="${escapeHtml(node.id)}">Ôn flashcard bài này</button>`);
    } else if (node.kind === 'project') {
      const lessons = lessonNodes.filter((lesson) => lesson.projectRefId === node.id);
      links.push(`Bài giảng liên quan: <strong>${lessons.length}</strong>`);
      links.push(`Vật liệu sử dụng: <strong>${(node.materialsUsed || []).length}</strong>`);
      links.push(`<a class="button button--small button--outline" href="visitor-project-gallery.html">Xem công trình</a>`);
    } else {
      const usedBy = projectNodes.filter((project) => (project.materialsUsed || []).includes(node.id));
      links.push(`Dùng trong <strong>${usedBy.length}</strong> công trình mẫu`);
      links.push(`Đơn giá: <strong>${Number(node.price || 0).toLocaleString('vi-VN')} ${escapeHtml(node.unit || '')}</strong>`);
      links.push(`<a class="button button--small button--outline" href="visitor-material-library.html">Thư viện vật liệu</a>`);
    }

    detail.innerHTML = `
      <span class="eyebrow">${node.kind === 'lesson' ? 'Bài giảng' : node.kind === 'project' ? 'Công trình' : 'Vật liệu'}</span>
      <h3>${escapeHtml(node.title || node.name)}</h3>
      <p>${escapeHtml(node.summary || node.note || node.use || '')}</p>
      <div class="km-detail__links">${links.join('')}</div>
    `;
  }

  scope?.delegate(host, 'click', '.km-node', (_event, element) => select(element.dataset.nodeId));
  scope?.delegate(host, 'keydown', '.km-node', (event, element) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      select(element.dataset.nodeId);
    }
  });
  scope?.delegate(host, 'click', '[data-km-action]', (_event, element) => {
    onSelect(element.dataset.kmAction, element.dataset.value);
  });

  return {
    select,
    get selectedId() {
      return selectedId;
    }
  };
}
