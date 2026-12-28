// Mô phỏng từng bước thiết kế mặt bằng trên Canvas/SVG: từ nhu cầu đến 10 quy tắc kỹ thuật.
// Dùng chung core/blocks.js + core/rules.js với Concept Studio và Trợ lý quy tắc để số liệu nhất quán.

import { BLOCK_TYPES, GREEN_TYPES, blockArea } from '../core/blocks.js';
import { DEFAULT_SYSTEM_CONFIG } from '../core/constants.js';
import { evaluatePlan, PLAN_LIMITS } from '../core/rules.js';
import { escapeHtml } from '../utils.js';

const COLOR_BY_TYPE = new Map(BLOCK_TYPES.map((item) => [item.type, item.color]));

export const DEFAULT_SAMPLE_BLOCKS = [
  { type: 'living-room', label: 'Phòng khách', x: 5, y: 5, w: 30, h: 25, color: '#d9b48f' },
  { type: 'bedroom', label: 'Phòng ngủ 1', x: 40, y: 5, w: 25, h: 25, color: '#d9c7a7' },
  { type: 'garden', label: 'Sân vườn', x: 70, y: 5, w: 25, h: 45, color: '#879d82' },
  { type: 'corridor', label: 'Hành lang', x: 5, y: 35, w: 60, h: 10, color: '#b8b4ad' },
  { type: 'bedroom', label: 'Phòng ngủ 2', x: 5, y: 50, w: 30, h: 25, color: '#d9c7a7' },
  { type: 'courtyard', label: 'Giếng trời', x: 40, y: 50, w: 25, h: 25, color: '#9bb7a4' }
];

function decorate(blocks) {
  return blocks.map((block, index) => ({
    ...block,
    color: block.color || COLOR_BY_TYPE.get(block.type) || '#d9b48f',
    _id: block._id || `sim-${index + 1}`
  }));
}

/** Chia tiến trình thiết kế thành 6 bước có nghĩa, mỗi bước lộ thêm một nhóm khối. */
export function buildSteps(sourceBlocks = DEFAULT_SAMPLE_BLOCKS) {
  const blocks = decorate(sourceBlocks);
  const groups = [
    { key: 'shell', test: () => false },
    { key: 'living', test: (block) => block.type === 'living-room' },
    { key: 'private', test: (block) => block.type === 'bedroom' || block.type === 'kitchen' || block.type === 'stair' },
    { key: 'circulation', test: (block) => block.type === 'corridor' || block.type === 'hall' },
    { key: 'green', test: (block) => GREEN_TYPES.has(block.type) },
    { key: 'audit', test: () => true }
  ];

  const cumulative = [];
  const timeline = groups.map((group) => {
    if (group.key === 'audit') {
      cumulative.push(...blocks.filter((block) => !cumulative.some((item) => item._id === block._id)));
    } else {
      cumulative.push(...blocks.filter((block) => group.test(block) && !cumulative.some((item) => item._id === block._id)));
    }
    return { key: group.key, blocks: cumulative.map((item) => ({ ...item })) };
  });

  const descriptions = {
    shell: {
      title: 'Bước 1 · Đọc đề bài và dựng khung mặt bằng',
      text: `Xác định khung 100% × 100%, ô lưới ${DEFAULT_SYSTEM_CONFIG.canvasGridSizePx}px và mục tiêu: nhà ở có sinh hoạt chung, không gian ngủ, giao thông và cây xanh ≥ ${PLAN_LIMITS.minGreenRatio}%.`
    },
    living: {
      title: 'Bước 2 · Đặt không gian sinh hoạt chung',
      text: 'Phòng khách đóng vai trò trung tâm, đặt gần sân/hiên để đón sáng và thông gió; kiểm tra cạnh tối thiểu 5%.'
    },
    private: {
      title: 'Bước 3 · Bố trí phòng ngủ & khối phụ trợ',
      text: 'Tách phòng ngủ về hai cạnh để giảm xung đột riêng tư – chung; cân nhắc hướng và khoảng cách tới phòng khách.'
    },
    circulation: {
      title: 'Bước 4 · Nối các khối bằng hành lang',
      text: 'Hành lang đảm bảo tiếp cận mọi phòng mà không đi xuyên phòng khách; đồng thời theo dõi mật độ bố trí 30–85%.'
    },
    green: {
      title: 'Bước 5 · Chèn sân vườn & giếng trời',
      text: `Thêm cây xanh/giếng trời để đạt tỉ lệ ≥ ${PLAN_LIMITS.minGreenRatio}% diện tích khối, giúp lấy sáng và làm mát tự nhiên.`
    },
    audit: {
      title: 'Bước 6 · Đối chiếu 10 quy tắc & nghiệm thu',
      text: 'Chạy bộ evaluatePlan() trên toàn bộ mặt bằng: kiểm tra biên, kích thước, chồng lấn, mật độ, tỉ lệ cạnh và các khối bắt buộc.'
    }
  };

  return timeline.map((step, index) => ({
    ...step,
    index,
    ...descriptions[step.key],
    evaluation: evaluatePlan(step.blocks)
  }));
}

function svgBlocks(blocks, violationKeys) {
  return blocks.map((block, index) => {
    const key = block._id || `sim-${index + 1}`;
    const isViolation = violationKeys.has(key);
    const fill = block.color || '#d9b48f';
    return `
      <g class="sim-block ${isViolation ? 'is-violation' : ''}" data-block-key="${escapeHtml(key)}">
        <rect x="${block.x}" y="${block.y}" width="${block.w}" height="${block.h}" rx="1.5"
          fill="${escapeHtml(fill)}" fill-opacity="0.86" stroke="${isViolation ? '#A43F36' : '#3F4743'}"
          stroke-width="${isViolation ? 1.4 : 0.6}" />
        <text x="${block.x + block.w / 2}" y="${block.y + block.h / 2 + 1.2}" text-anchor="middle"
          font-size="3.4" font-weight="700" fill="#1E2022">${escapeHtml(block.label || block.type)}</text>
        <text x="${block.x + block.w / 2}" y="${block.y + block.h / 2 + 6}" text-anchor="middle"
          font-size="2.6" fill="#3F4743">${blockArea(block).toFixed(1)}%</text>
      </g>
    `;
  }).join('');
}

export function createStepSimulation(host, { scope, blocks = DEFAULT_SAMPLE_BLOCKS, title = 'Mô phỏng thiết kế từng bước' } = {}) {
  if (!host) return { goTo: () => {}, setBlocks: () => {} };

  let steps = buildSteps(blocks);
  let current = 0;
  let timerId = null;

  function stop() {
    if (timerId !== null) {
      scope?.clear(timerId);
      timerId = null;
    }
  }

  function render() {
    const step = steps[current];
    const { metrics, results, pass, warn, fail, ready } = step.evaluation;
    const violationKeys = new Set(results.flatMap((rule) => (rule.status === 'fail' ? rule.keys : [])));
    const visibleKeys = new Set(step.blocks.map((block, index) => block._id || `sim-${index + 1}`));
    const onlyVisibleViolations = new Set([...violationKeys].filter((key) => visibleKeys.has(key)));

    host.innerHTML = `
      <div class="sim-header">
        <div><span class="eyebrow">${escapeHtml(title)}</span><h3>${escapeHtml(step.title)}</h3></div>
        <div class="lh-inline-actions">
          <button class="button button--small button--outline" type="button" data-sim-first ${current === 0 ? 'disabled' : ''}>« Đầu</button>
          <button class="button button--small button--outline" type="button" data-sim-prev ${current === 0 ? 'disabled' : ''}>← Trước</button>
          <button class="button button--small button--primary" type="button" data-sim-play>${timerId !== null ? 'Tạm dừng' : 'Phát tự động'}</button>
          <button class="button button--small button--outline" type="button" data-sim-next ${current === steps.length - 1 ? 'disabled' : ''}>Tiếp →</button>
          <button class="button button--small button--outline" type="button" data-sim-last ${current === steps.length - 1 ? 'disabled' : ''}>Cuối »</button>
        </div>
      </div>

      <ol class="sim-steps" aria-label="Các bước mô phỏng">
        ${steps.map((item) => `
          <li><button type="button" data-sim-goto="${item.index}" class="${item.index === current ? 'is-current' : ''} ${item.index < current ? 'is-done' : ''}"
            aria-current="${item.index === current ? 'step' : 'false'}">${item.index + 1}. ${escapeHtml(item.key.toUpperCase())}</button></li>
        `).join('')}
      </ol>

      <div class="sim-layout">
        <svg class="sim-canvas" viewBox="-4 -4 108 114" role="img" aria-label="Mặt bằng mô phỏng bước ${current + 1}">
          <rect class="sim-site" x="0" y="0" width="100" height="100" rx="1" />
          ${Array.from({ length: 9 }, (_, i) => `<line class="sim-grid" x1="${(i + 1) * 10}" y1="0" x2="${(i + 1) * 10}" y2="100" />`).join('')}
          ${Array.from({ length: 9 }, (_, i) => `<line class="sim-grid" x1="0" y1="${(i + 1) * 10}" x2="100" y2="${(i + 1) * 10}" />`).join('')}
          ${svgBlocks(step.blocks, onlyVisibleViolations)}
          <text x="0" y="109" class="sim-caption">${escapeHtml(step.title)} · ${step.blocks.length} khối · ${metrics.area}% diện tích</text>
        </svg>

        <aside class="sim-explain" aria-live="polite">
          <p>${escapeHtml(step.text)}</p>
          <div class="sim-metrics">
            <span>Khối: <strong>${metrics.count}</strong></span>
            <span>Phủ: <strong>${metrics.area}%</strong></span>
            <span>Cây xanh: <strong>${metrics.greenRatio}%</strong></span>
            <span>Quy tắc: <strong>${pass} đạt / ${warn} nhắc / ${fail} lỗi</strong></span>
          </div>
          <div class="sim-rules">
            ${current === steps.length - 1 ? results.map((rule) => `
              <div class="sim-rule sim-rule--${rule.status}">
                <span class="sim-rule__icon">${rule.status === 'pass' ? '✓' : rule.status === 'warn' ? '!' : '✕'}</span>
                <div><strong>${escapeHtml(rule.label)}</strong><small>${escapeHtml(rule.detail)}</small></div>
              </div>
            `).join('') : `<p class="muted">Tiếp tục các bước để xem đầy đủ 10 quy tắc kiểm tra.</p>`}
          </div>
          ${current === steps.length - 1 ? `<p class="sim-verdict ${ready ? 'is-ready' : 'is-blocked'}">${ready ? '✓ Phương án đạt điều kiện nộp đồ án.' : '✕ Phương án còn vi phạm, cần chỉnh sửa trước khi nộp.'}</p>` : ''}
        </aside>
      </div>
    `;
  }

  function goTo(index) {
    stop();
    current = Math.min(Math.max(0, Number(index) || 0), steps.length - 1);
    render();
  }

  function togglePlay() {
    if (timerId !== null) {
      stop();
      render();
      return;
    }
    if (current >= steps.length - 1) current = 0;
    timerId = scope.every(() => {
      if (current >= steps.length - 1) {
        stop();
        render();
        return;
      }
      current += 1;
      render();
    }, 2100);
    render();
  }

  scope.delegate(host, 'click', '[data-sim-goto]', (_event, element) => goTo(element.dataset.simGoto));
  scope.delegate(host, 'click', '[data-sim-first]', () => goTo(0));
  scope.delegate(host, 'click', '[data-sim-prev]', () => goTo(current - 1));
  scope.delegate(host, 'click', '[data-sim-next]', () => goTo(current + 1));
  scope.delegate(host, 'click', '[data-sim-last]', () => goTo(steps.length - 1));
  scope.delegate(host, 'click', '[data-sim-play]', togglePlay);
  scope.onDispose(stop);

  render();
  return {
    goTo,
    setBlocks(nextBlocks) {
      stop();
      steps = buildSteps(nextBlocks);
      current = 0;
      render();
    }
  };
}
