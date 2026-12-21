// Bảng quy tắc realtime: node keyed theo data-rule-id, mỗi lần kéo khối chỉ đổi class + text.
// Sinh viên thấy "Trợ lý quy tắc", giảng viên thấy "Chuẩn kỹ thuật" — cùng một bộ kết quả.

import { RULE_LABELS } from '../core/rules.js';

const STATUS_TEXT = { pass: 'Đạt', warn: 'Lưu ý', fail: 'Lỗi', idle: 'Chờ' };
const STATUS_MARK = { pass: '✓', warn: '!', fail: '×', idle: '·' };

export function createRuleHelper(host, { eyebrow = 'Trợ lý quy tắc', heading = 'Kiểm tra mặt bằng', scope, onFocus = () => {} } = {}) {
  host.classList.add('rule-helper');
  host.replaceChildren();

  const head = document.createElement('div');
  head.className = 'rule-helper__head';
  const eyebrowNode = document.createElement('span');
  eyebrowNode.className = 'eyebrow';
  eyebrowNode.textContent = eyebrow;
  const summary = document.createElement('strong');
  summary.dataset.ruleSummary = '';
  summary.setAttribute('role', 'status');
  summary.setAttribute('aria-live', 'polite');
  const title = document.createElement('h3');
  title.textContent = heading;
  head.append(eyebrowNode, title, summary);

  const list = document.createElement('ul');
  list.className = 'rule-helper__list';
  const items = new Map();
  RULE_LABELS.forEach(([id, label]) => {
    const item = document.createElement('li');
    item.className = 'rule-item is-idle';
    item.dataset.ruleId = id;
    const mark = document.createElement('span');
    mark.className = 'rule-item__mark';
    mark.setAttribute('aria-hidden', 'true');
    mark.textContent = STATUS_MARK.idle;
    const body = document.createElement('span');
    body.className = 'rule-item__body';
    const name = document.createElement('strong');
    name.textContent = label;
    const detail = document.createElement('small');
    detail.textContent = 'Chưa có khối để kiểm tra.';
    body.append(name, detail);
    item.append(mark, body);
    list.append(item);
    items.set(id, { item, mark, detail });
  });

  const note = document.createElement('p');
  note.className = 'rule-helper__note';
  host.append(head, list, note);

  scope?.delegate(list, 'click', '[data-rule-id]', (event, item) => onFocus(item.dataset.ruleId));

  function update(evaluation) {
    const results = evaluation?.results || [];
    results.forEach((result) => {
      const entry = items.get(result.id);
      if (!entry) return;
      const status = STATUS_TEXT[result.status] ? result.status : 'idle';
      entry.item.className = `rule-item is-${status}`;
      entry.item.setAttribute('aria-label', `${STATUS_TEXT[status]}: ${result.label}`);
      entry.mark.textContent = STATUS_MARK[status];
      if (entry.detail.textContent !== result.detail) entry.detail.textContent = result.detail;
      entry.item.classList.toggle('has-keys', Boolean(result.keys?.length));
    });
    summary.textContent = evaluation?.metrics?.count
      ? `${evaluation.pass} đạt · ${evaluation.warn} lưu ý · ${evaluation.fail} lỗi`
      : 'Chưa có khối';
    note.textContent = !evaluation?.metrics?.count
      ? 'Thêm khối chức năng để bắt đầu kiểm tra.'
      : evaluation.ready
        ? 'Mặt bằng đã đạt các quy tắc chặn. Vẫn có thể tinh chỉnh theo lưu ý.'
        : 'Còn lỗi chặn — xử lý các mục đánh dấu × trước khi nộp bài.';
  }

  return { element: host, update };
}