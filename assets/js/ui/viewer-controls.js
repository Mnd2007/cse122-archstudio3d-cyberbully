// Vùng điều khiển luôn hiển thị của Viewer: tầng, chế độ vỏ, camera, lớp CAD, pin, xuất SVG.

import { CAMERA_LIMITS } from '../graphics/camera3d.js';
import { escapeHtml } from '../utils.js';

function field(label, control, hint = '') {
  const wrapper = document.createElement('label');
  wrapper.className = 'viewer-field';
  const title = document.createElement('span');
  title.className = 'viewer-field__label';
  title.textContent = label;
  wrapper.append(title, control);
  if (hint) {
    const note = document.createElement('small');
    note.className = 'viewer-field__hint';
    note.textContent = hint;
    wrapper.append(note);
  }
  return wrapper;
}

function select(options, value) {
  const node = document.createElement('select');
  node.className = 'viewer-input';
  node.innerHTML = options.map(([key, label]) => `<option value="${escapeHtml(key)}">${escapeHtml(label)}</option>`).join('');
  node.value = value;
  return node;
}

function range(min, max, step, value) {
  const node = document.createElement('input');
  node.type = 'range';
  node.className = 'viewer-range';
  node.min = String(min);
  node.max = String(max);
  node.step = String(step);
  node.value = String(value);
  return node;
}

function toggle(checked, labelText) {
  const wrapper = document.createElement('label');
  wrapper.className = 'viewer-toggle';
  const input = document.createElement('input');
  input.type = 'checkbox';
  input.checked = checked;
  const span = document.createElement('span');
  span.textContent = labelText;
  wrapper.append(input, span);
  return { wrapper, input };
}

function actionButton(label, action, variant = 'outline') {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = `button button--${variant} button--small`;
  button.dataset.viewerAction = action;
  button.textContent = label;
  return button;
}

export function createViewerControls(host, { state, geometry, role, config, scope, onChange, onAction }) {
  const canXray = role !== 'visitor' || config.allowGuestXray === true;
  const shellOptions = [['full', 'Đặc (Full)'], ...(canXray ? [['xray', 'Xuyên thấu (X-ray)']] : []), ['cutaway', 'Mặt cắt (Cutaway)']];
  const levelSelect = select([['all', 'Tất cả tầng'], ...geometry.levels.map((level) => [level.id, level.name])], state.level);
  const shellSelect = select(shellOptions, state.shellMode);
  const yaw = range(CAMERA_LIMITS.yaw[0], CAMERA_LIMITS.yaw[1], 1, state.camera.yaw);
  const pitch = range(CAMERA_LIMITS.pitch[0], CAMERA_LIMITS.pitch[1], 1, state.camera.pitch);
  const zoom = range(CAMERA_LIMITS.zoom[0], CAMERA_LIMITS.zoom[1], 0.01, state.camera.zoom);
  const spin = toggle(state.autoRotate, 'Tự xoay chậm');
  const layerToggles = ['grid', 'dims', 'furniture', 'annotations'].map((name) => ({
    name,
    ...toggle(state.layers[name] !== false, { grid: 'Lưới trục', dims: 'Kích thước', furniture: 'Nội thất', annotations: 'Nhãn & thuyết minh' }[name])
  }));
  const pinEdit = role === 'teacher' ? toggle(state.pinMode === 'edit', 'Chế độ gắn pin (sửa)') : null;

  const cameraGroup = document.createElement('div');
  cameraGroup.className = 'viewer-group';
  cameraGroup.append(
    field('Xoay ngang (yaw)', yaw, 'Kéo chuột hoặc phím ← →'),
    field('Xoay dọc (pitch)', pitch, 'Phím ↑ ↓ · giữ Shift để xoay nhanh'),
    field('Thu phóng (zoom)', zoom, 'Lăn chuột · phím + / −')
  );

  const layerGroup = document.createElement('div');
  layerGroup.className = 'viewer-group viewer-group--toggles';
  layerToggles.forEach((item) => layerGroup.append(item.wrapper));
  layerGroup.append(spin.wrapper);
  if (pinEdit) layerGroup.append(pinEdit.wrapper);

  const resetButton = actionButton('Đặt lại', 'reset');
  const randomButton = actionButton('Góc ngẫu nhiên', 'random');
  const actions = document.createElement('div');
  actions.className = 'viewer-actions';
  actions.append(resetButton, randomButton, actionButton('Xuất SVG', 'export', 'primary'));

  host.append(
    field('Tầng hiển thị', levelSelect),
    field('Chế độ vỏ công trình', shellSelect, canXray ? '' : 'Khách chỉ xem chế độ đặc và mặt cắt.'),
    cameraGroup,
    layerGroup,
    actions
  );

  scope.on(levelSelect, 'change', () => onChange({ level: levelSelect.value }));
  scope.on(shellSelect, 'change', () => onChange({ shellMode: shellSelect.value }));
  scope.on(yaw, 'input', () => onChange({ camera: { yaw: Number(yaw.value) } }));
  scope.on(pitch, 'input', () => onChange({ camera: { pitch: Number(pitch.value) } }));
  scope.on(zoom, 'input', () => onChange({ camera: { zoom: Number(zoom.value) } }));
  scope.on(spin.input, 'change', () => onChange({ autoRotate: spin.input.checked }));
  layerToggles.forEach((item) => scope.on(item.input, 'change', () => onChange({ layers: { [item.name]: item.input.checked } })));
  if (pinEdit) scope.on(pinEdit.input, 'change', () => onChange({ pinMode: pinEdit.input.checked ? 'edit' : 'readonly' }));
  scope.delegate(host, 'click', '[data-viewer-action]', (event, button) => onAction(button.dataset.viewerAction));

  let locked = false;
  let latest = state;

  function applyDisabled(next) {
    const cameraOff = next.tab === 'cad' || next.tab === 'specs';
    [yaw, pitch, zoom, spin.input, shellSelect].forEach((node) => { node.disabled = locked || cameraOff; });
    levelSelect.disabled = locked;
    layerToggles.forEach((item) => { item.input.disabled = locked || next.tab !== 'cad'; });
    if (pinEdit) pinEdit.input.disabled = locked;
    resetButton.disabled = locked;
    randomButton.disabled = locked;
  }

  function sync(next) {
    latest = next;
    levelSelect.value = next.level;
    shellSelect.value = next.shellMode;
    yaw.value = String(Math.round(next.camera.yaw));
    pitch.value = String(Math.round(next.camera.pitch));
    zoom.value = next.camera.zoom.toFixed(2);
    spin.input.checked = Boolean(next.autoRotate);
    layerToggles.forEach((item) => { item.input.checked = next.layers[item.name] !== false; });
    if (pinEdit) pinEdit.input.checked = next.pinMode === 'edit';
    applyDisabled(next);
  }

  function setLocked(value) {
    locked = Boolean(value);
    host.classList.toggle('is-locked', locked);
    applyDisabled(latest);
  }

  sync(state);
  return { sync, setLocked, element: host };
}
