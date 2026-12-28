// Bộ xử lý AI mang tính quy tắc (deterministic, không gọi API ngoài):
// Validation → Processing → Result → Explanation dựa trên core/rules.js và dữ liệu data/db.json.
// Mọi kết quả đều giải thích được, có trích dẫn bài giảng/vật liệu và tuân thủ 10 quy tắc mặt bằng.

import { BLOCK_TYPES } from './blocks.js';
import { evaluatePlan } from './rules.js';

const COLOR_BY_TYPE = new Map(BLOCK_TYPES.map((item) => [item.type, item.color]));
const MAX_INPUT = 500;
const MIN_INPUT = 10;

const KEYWORDS = [
  { key: 'green', pattern: /cây xanh|vườn|giếng trời|sân vườn|mở|thoáng/i, label: 'Ưu tiên cây xanh & lấy sáng' },
  { key: 'multiGen', pattern: /thế hệ|gia đình|ông bà|3 thế hệ|nhiều thế hệ/i, label: 'Nhiều thế hệ / nhiều phòng ngủ' },
  { key: 'narrow', pattern: /nhà ống|hẹp|sâu|đô thị|phố/i, label: 'Nhà ống / lô hẹp' },
  { key: 'minimal', pattern: /tối giản|minimal|gọn|đơn giản/i, label: 'Tối giản, ít khối' },
  { key: 'cultural', pattern: /văn hóa|hội trường|trưng bày|cộng đồng|làng nghề/i, label: 'Không gian công cộng / văn hoá' },
  { key: 'work', pattern: /studio|làm việc|văn phòng|xưởng/i, label: 'Không gian làm việc' },
  { key: 'ventilation', pattern: /gió|thông gió|mát|nhiệt đới|đón gió/i, label: 'Thông gió tự nhiên' }
];

const TEMPLATES = {
  'nha-ong': [
    { type: 'living-room', label: 'Phòng khách', x: 5, y: 5, w: 40, h: 35 },
    { type: 'courtyard', label: 'Giếng trời', x: 50, y: 5, w: 20, h: 35 },
    { type: 'bedroom', label: 'Phòng ngủ', x: 75, y: 5, w: 20, h: 35 },
    { type: 'corridor', label: 'Hành lang', x: 5, y: 45, w: 90, h: 10 },
    { type: 'garden', label: 'Sân sau', x: 5, y: 60, w: 45, h: 30 },
    { type: 'bedroom', label: 'Phòng làm việc', x: 55, y: 60, w: 40, h: 30 }
  ],
  'van-hoa': [
    { type: 'hall', label: 'Hội trường', x: 5, y: 5, w: 45, h: 40 },
    { type: 'exhibition', label: 'Trưng bày', x: 55, y: 5, w: 40, h: 40 },
    { type: 'courtyard', label: 'Sân đình', x: 5, y: 50, w: 35, h: 40 },
    { type: 'corridor', label: 'Hành lang', x: 45, y: 50, w: 50, h: 12 },
    { type: 'garden', label: 'Sân vườn', x: 45, y: 67, w: 50, h: 23 },
    { type: 'living-room', label: 'Sảnh tiếp khách', x: 5, y: 92, w: 30, h: 5 }
  ],
  'nha-vuon': [
    { type: 'living-room', label: 'Phòng khách', x: 5, y: 5, w: 30, h: 25 },
    { type: 'bedroom', label: 'Phòng ngủ 1', x: 40, y: 5, w: 25, h: 25 },
    { type: 'garden', label: 'Sân vườn', x: 70, y: 5, w: 25, h: 45 },
    { type: 'corridor', label: 'Hành lang', x: 5, y: 35, w: 60, h: 10 },
    { type: 'bedroom', label: 'Phòng ngủ 2', x: 5, y: 50, w: 30, h: 25 },
    { type: 'courtyard', label: 'Giếng trời', x: 40, y: 50, w: 25, h: 25 },
    { type: 'bedroom', label: 'Phòng ngủ 3', x: 5, y: 80, w: 30, h: 15 },
    { type: 'garden', label: 'Vườn sau', x: 40, y: 80, w: 55, h: 15 }
  ]
};

const clone = (value) => JSON.parse(JSON.stringify(value));

/** Bước 2 · Validation: kiểm tra độ dài, ký tự nguy hiểm và trích xuất yêu cầu. */
export function validatePrompt(input) {
  const text = String(input ?? '').trim();
  const errors = [];
  if (!text) errors.push('Vui lòng mô tả ý tưởng thiết kế trước khi gửi.');
  if (text.length < MIN_INPUT) errors.push(`Mô tả cần tối thiểu ${MIN_INPUT} ký tự để sinh phương án.`);
  if (text.length > MAX_INPUT) errors.push(`Mô tả tối đa ${MAX_INPUT} ký tự (hiện ${text.length}).`);
  if (/<[^>]*>|javascript:|https?:\/\//i.test(text)) errors.push('Không chấp nhận thẻ HTML, liên kết hoặc mã thực thi trong mô tả.');

  const requirements = KEYWORDS.filter((item) => item.pattern.test(text)).map((item) => item.label);
  return {
    ok: errors.length === 0,
    errors,
    text,
    requirements: requirements.length ? requirements : ['Phương án nhà ở cơ bản theo 10 quy tắc môn học']
  };
}

function chooseTemplate(validation) {
  const text = validation.text;
  if (/văn hóa|hội trường|trưng bày|cộng đồng|làng nghề/i.test(text)) return 'van-hoa';
  if (/nhà ống|hẹp|sâu|đô thị|phố/i.test(text)) return 'nha-ong';
  if (/thế hệ|gia đình|ông bà|3 thế hệ|nhiều thế hệ/i.test(text)) return 'nha-vuon';
  return 'nha-vuon';
}

/** Bước 3 · Processing: sinh khối chức năng từ template + hiệu chỉnh theo yêu cầu. */
export function processPrompt(validation) {
  const key = chooseTemplate(validation);
  const blocks = clone(TEMPLATES[key]).map((block, index) => ({
    ...block,
    _id: `ai-${key}-${index + 1}`,
    color: COLOR_BY_TYPE.get(block.type) || '#d9b48f'
  }));

  // Nếu người dùng nhấn mạnh cây xanh mà tỉ lệ chưa đạt, mở rộng khối xanh cuối.
  const evaluation = evaluatePlan(blocks);
  if (validation.requirements.some((item) => item.includes('cây xanh')) && evaluation.metrics.greenRatio < 15) {
    const green = [...blocks].reverse().find((block) => block.type === 'garden' || block.type === 'courtyard');
    if (green) {
      green.w = Math.min(100 - green.x, green.w + 10);
      green.h = Math.min(100 - green.y, green.h + 5);
    }
  }

  const finalEvaluation = evaluatePlan(blocks);
  return {
    template: key,
    blocks,
    metrics: finalEvaluation.metrics,
    evaluation: finalEvaluation,
    steps: [
      'Phân tích từ khoá công năng, khí hậu và bối cảnh từ mô tả.',
      `Chọn cấu trúc mẫu "${key}" phù hợp với yêu cầu đã trích xuất.`,
      'Sinh các khối chức năng trong khung 0–100% theo kích thước tối thiểu 5%.',
      `Chạy evaluatePlan(): ${finalEvaluation.pass} đạt / ${finalEvaluation.warn} nhắc / ${finalEvaluation.fail} lỗi.`
    ]
  };
}

/** Bước 5 · Explanation: diễn giải bằng ngôn ngữ tự nhiên + trích dẫn tri thức từ db.json. */
export function explainResult(validation, result, data = {}) {
  const { metrics, evaluation } = result;
  const failed = evaluation.results.filter((rule) => rule.status === 'fail');
  const warned = evaluation.results.filter((rule) => rule.status === 'warn');
  const sentences = [
    `Từ yêu cầu "${validation.text.slice(0, 120)}${validation.text.length > 120 ? '…' : ''}", hệ thống trích xuất ${validation.requirements.length} nhóm tiêu chí: ${validation.requirements.join('; ')}.`,
    `Phương án gồm ${metrics.count} khối, phủ ${metrics.area}% mặt bằng với ${metrics.greenRatio}% diện tích dành cho sân vườn/giếng trời — ${metrics.greenRatio >= 15 ? 'đạt' : 'chưa đạt'} ngưỡng tối thiểu 15%.`,
    `Đối chiếu 10 quy tắc kỹ thuật: ${evaluation.pass} đạt, ${warned.length} nhắc nhở, ${failed.length} lỗi chặn.`
  ];

  if (warned.length) sentences.push(`Lưu ý cải thiện: ${warned.map((rule) => rule.detail).join(' ')}`);
  if (failed.length) sentences.push(`Cần sửa trước khi nộp: ${failed.map((rule) => rule.detail).join(' ')}`);

  const citations = [];
  const matchingLessons = (data.lessons || []).filter((lesson) => lesson.status === 'published').slice(0, 3);
  matchingLessons.forEach((lesson) => citations.push({ type: 'lesson', id: lesson.id, label: lesson.title }));
  (data.materials || []).filter((item) => item.status === 'approved').slice(0, 2).forEach((item) => {
    citations.push({ type: 'material', id: item.id, label: item.name });
  });
  (data.concepts || []).slice(0, 1).forEach((item) => {
    citations.push({ type: 'concept', id: item.id, label: item.title });
  });

  return {
    text: sentences.join(' '),
    citations,
    checklist: evaluation.results.map((rule) => ({ id: rule.id, label: rule.label, status: rule.status, detail: rule.detail }))
  };
}
