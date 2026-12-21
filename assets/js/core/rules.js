// Bộ quy tắc mặt bằng dùng chung: Trợ lý quy tắc realtime (sinh viên) và Chuẩn kỹ thuật (giảng viên).
// Thuần hàm, không đụng DOM; trả về kết quả để hai màn hình tự hiển thị và tô đậm khối vi phạm.

import { GREEN_TYPES, blockArea, blockKey, overlapArea } from './blocks.js';

export const PLAN_LIMITS = Object.freeze({
  minSize: 5,
  maxBlocks: 24,
  minCoverage: 30,
  maxCoverage: 85,
  minGreenRatio: 15,
  maxAspect: 6,
  overlapTolerance: 0.4
});

const round = (value) => Math.round(value * 10) / 10;

export function planMetrics(blocks) {
  const list = Array.isArray(blocks) ? blocks : [];
  const area = list.reduce((sum, block) => sum + blockArea(block), 0);
  const greenArea = list.filter((block) => GREEN_TYPES.has(block.type)).reduce((sum, block) => sum + blockArea(block), 0);
  const overlaps = [];

  for (let i = 0; i < list.length; i += 1) {
    for (let j = i + 1; j < list.length; j += 1) {
      const shared = overlapArea(list[i], list[j]);
      if (shared > PLAN_LIMITS.overlapTolerance) {
        overlaps.push({
          area: round(shared),
          keys: [blockKey(list[i], i), blockKey(list[j], j)],
          labels: [list[i].label, list[j].label]
        });
      }
    }
  }

  return {
    count: list.length,
    area: round(area),
    greenRatio: area ? round((greenArea / area) * 100) : 0,
    overlaps,
    types: new Set(list.map((block) => block.type)),
    outside: list.filter((block) => block.x < 0 || block.y < 0 || block.x + block.w > 100.01 || block.y + block.h > 100.01),
    undersized: list.filter((block) => block.w < PLAN_LIMITS.minSize || block.h < PLAN_LIMITS.minSize),
    thin: list.filter((block) => Math.max(block.w / block.h, block.h / block.w) > PLAN_LIMITS.maxAspect)
  };
}

function keysOf(list, group) {
  const wanted = new Set(group);
  return list.map((block, index) => (wanted.has(block) ? blockKey(block, index) : null)).filter(Boolean);
}

const has = (metrics, ...types) => types.some((type) => metrics.types.has(type));

/** Mỗi quy tắc một hàm thuần: (metrics, list) → { status, detail, keys }. */
const RULES = [
  {
    id: 'bounds',
    label: 'Khối nằm trong khung mặt bằng',
    test: (m, list) => ({
      status: m.outside.length ? 'fail' : 'pass',
      detail: m.outside.length ? `${m.outside.length} khối tràn ra ngoài khung 0–100%.` : 'Tất cả khối nằm gọn trong khung.',
      keys: keysOf(list, m.outside)
    })
  },
  {
    id: 'min-size',
    label: `Kích thước tối thiểu ${PLAN_LIMITS.minSize}%`,
    test: (m, list) => ({
      status: m.undersized.length ? 'fail' : 'pass',
      detail: m.undersized.length ? `${m.undersized.length} khối có cạnh nhỏ hơn ${PLAN_LIMITS.minSize}%.` : 'Không có khối nào quá nhỏ.',
      keys: keysOf(list, m.undersized)
    })
  },
  {
    id: 'overlap',
    label: 'Không chồng lấn diện tích',
    test: (m) => ({
      status: m.overlaps.length ? 'fail' : 'pass',
      detail: m.overlaps.length
        ? `${m.overlaps.length} cặp chồng lấn: ${m.overlaps.slice(0, 2).map((item) => `${item.labels[0]} ↔ ${item.labels[1]} (${item.area}%)`).join('; ')}.`
        : 'Các khối tách biệt, không đè lên nhau.',
      keys: [...new Set(m.overlaps.flatMap((item) => item.keys))]
    })
  },
  {
    id: 'coverage',
    label: `Mật độ bố trí ${PLAN_LIMITS.minCoverage}–${PLAN_LIMITS.maxCoverage}%`,
    test: (m) => ({
      status: m.area < PLAN_LIMITS.minCoverage || m.area > PLAN_LIMITS.maxCoverage ? 'warn' : 'pass',
      detail: `Đang phủ ${m.area}% mặt bằng${m.area < PLAN_LIMITS.minCoverage ? ' — còn nhiều khoảng trống.' : m.area > PLAN_LIMITS.maxCoverage ? ' — khá dày, nên chừa sân vườn.' : '.'}`,
      keys: []
    })
  },
  {
    id: 'living',
    label: 'Có không gian sinh hoạt chung',
    test: (m) => ({
      status: has(m, 'living-room') ? 'pass' : 'fail',
      detail: has(m, 'living-room') ? 'Đã có phòng khách.' : 'Thiếu phòng khách cho đồ án nhà ở.',
      keys: []
    })
  },
  {
    id: 'sleep',
    label: 'Có không gian nghỉ ngơi',
    test: (m) => ({
      status: has(m, 'bedroom') ? 'pass' : 'warn',
      detail: has(m, 'bedroom') ? 'Đã có phòng ngủ.' : 'Chưa có phòng ngủ.',
      keys: []
    })
  },
  {
    id: 'circulation',
    label: 'Có hành lang / khối giao thông',
    test: (m) => ({
      status: has(m, 'corridor', 'stair') ? 'pass' : 'warn',
      detail: has(m, 'corridor', 'stair') ? 'Đã có khối giao thông.' : 'Chưa có hành lang nối các khối.',
      keys: []
    })
  },
  {
    id: 'green',
    label: `Cây xanh & giếng trời ≥ ${PLAN_LIMITS.minGreenRatio}%`,
    test: (m, list) => ({
      status: m.greenRatio >= PLAN_LIMITS.minGreenRatio ? 'pass' : 'warn',
      detail: `Sân vườn + giếng trời chiếm ${m.greenRatio}% diện tích khối.`,
      keys: m.greenRatio >= PLAN_LIMITS.minGreenRatio ? [] : keysOf(list, list.filter((block) => GREEN_TYPES.has(block.type)))
    })
  },
  {
    id: 'aspect',
    label: `Tỉ lệ cạnh tối đa ${PLAN_LIMITS.maxAspect}:1`,
    test: (m, list) => ({
      status: m.thin.length ? 'warn' : 'pass',
      detail: m.thin.length ? `${m.thin.length} khối quá mảnh, khó bố trí nội thất.` : 'Tỉ lệ các khối hợp lý.',
      keys: keysOf(list, m.thin)
    })
  },
  {
    id: 'count',
    label: `Tối đa ${PLAN_LIMITS.maxBlocks} khối`,
    test: (m) => ({
      status: m.count > PLAN_LIMITS.maxBlocks ? 'warn' : 'pass',
      detail: `${m.count} khối chức năng.`,
      keys: []
    })
  }
];

export const RULE_LABELS = Object.freeze(RULES.map(({ id, label }) => [id, label]));

/** status: pass | warn | fail | idle (chưa có khối). `ready` = không còn lỗi chặn. */
export function evaluatePlan(blocks) {
  const list = Array.isArray(blocks) ? blocks : [];
  const metrics = planMetrics(list);
  const results = RULES.map(({ id, label, test }) => (
    metrics.count
      ? { id, label, ...test(metrics, list) }
      : { id, label, status: 'idle', detail: 'Chưa có khối để kiểm tra.', keys: [] }
  ));
  const fail = results.filter((item) => item.status === 'fail').length;
  const warn = results.filter((item) => item.status === 'warn').length;

  return { metrics, results, fail, warn, pass: results.length - fail - warn, ready: metrics.count > 0 && fail === 0 };
}