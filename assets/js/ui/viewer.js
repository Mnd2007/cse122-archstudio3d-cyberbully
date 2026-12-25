// Viewer dùng chung: 4 tab (Phối cảnh 3D / Mặt cắt 3D / Mặt bằng CAD / Bảng thông số),
// trạng thái tab + camera nhớ theo projectId, phân quyền theo vai trò.

import { resolveGeometry } from '../core/geometry.js';
import { createScope } from '../core/scope.js';
import { CAMERA_DEFAULT, normalizeCamera } from '../graphics/camera3d.js';
import { createCadPlan, planToPx, pxToPlan } from '../graphics/cadPlan.js';
import { clamp } from '../graphics/geometry.js';
import { createPinLayer } from '../graphics/pins.js';
import { downloadSvg, el } from '../graphics/svg.js';
import { escapeHtml } from '../utils.js';
import { showToast } from './toast.js';
import { createViewerControls } from './viewer-controls.js';
import { renderSpecsTable } from './viewer-specs.js';
import { createStage3D } from './viewer-stage3d.js';

const TABS = [
  ['perspective', 'Phối cảnh 3D'],
  ['cutaway', 'Mặt cắt 3D'],
  ['cad', 'Mặt bằng CAD'],
  ['specs', 'Bảng thông số']
];
const viewerStates = new Map();

function defaultState(role) {
  return {
    tab: 'perspective',
    camera: { ...CAMERA_DEFAULT },
    level: 'all',
    shellMode: 'full',
    layers: { grid: true, dims: true, furniture: true, annotations: true },
    autoRotate: false,
    pinMode: role === 'teacher' ? 'edit' : 'readonly',
    flagged: []
  };
}

function clientToSvg(svg, clientX, clientY) {
  const matrix = svg.getScreenCTM();
  if (!matrix) return null;
  const point = new DOMPoint(clientX, clientY).matrixTransform(matrix.inverse());
  return { x: point.x, y: point.y };
}

export function createProjectViewer(host, {
  project, role = 'visitor', config, scope, pins = [], materials = [], onPinsChange = () => {}
}) {
  const { geometry, derived } = resolveGeometry(project);
  const viewerScope = createScope(`viewer-${project.id}`);
  const state = viewerStates.get(project.id) || defaultState(role);
  if (role !== 'teacher') state.pinMode = 'readonly';
  if (role === 'visitor' && state.shellMode === 'xray' && config.allowGuestXray !== true) state.shellMode = 'full';
  viewerStates.set(project.id, state);

  let currentPins = pins.map((pin) => ({ ...pin }));
  let locked = false;
  let surfaceScope = null;
  let stage3d = null;
  let cad = null;
  let cadPins = null;
  let currentSvg = null;
  let pinSeq = 0;

  host.classList.add('project-viewer');
  host.innerHTML = `
    <div class="project-viewer__head">
      <div class="project-viewer__tabs" role="tablist" aria-label="Chế độ xem công trình">
        ${TABS.map(([key, label]) => `<button type="button" role="tab" class="viewer-tab" data-viewer-tab="${key}">${escapeHtml(label)}</button>`).join('')}
      </div>
      <p class="project-viewer__title">${escapeHtml(project.name)} · ${escapeHtml(geometry.shell.style)}${derived ? ' · hình học tự sinh' : ''}</p>
    </div>
    <div class="project-viewer__body">
      <div class="project-viewer__stage" data-viewer-stage></div>
      <aside class="project-viewer__controls" data-viewer-controls aria-label="Điều khiển hiển thị"></aside>
    </div>
  `;
  const stage = host.querySelector('[data-viewer-stage]');
  const controlsHost = host.querySelector('[data-viewer-controls]');

  function disposeSurface() {
    surfaceScope?.dispose();
    surfaceScope = null;
    stage3d = null;
    cad = null;
    cadPins = null;
    currentSvg = null;
    stage.replaceChildren();
  }

  function placePins() {
    if (cadPins) {
      const coords = new Map();
      currentPins.forEach((pin) => coords.set(pin.id, planToPx(pin.x, pin.y)));
      cadPins.place(coords);
      return;
    }
    stage3d?.draw();
  }

  function emitPins() {
    stage3d?.setPins(currentPins);
    cadPins?.setPins(currentPins);
    placePins();
    onPinsChange(currentPins.map((pin) => ({ ...pin })));
  }

  function addPin(data) {
    pinSeq += 1;
    currentPins = [...currentPins, {
      id: `pin-${Date.now().toString(36)}-${pinSeq}`,
      kind: 'note',
      label: `Ghi chú ${currentPins.length + 1}`,
      note: '',
      level: state.level === 'all' ? geometry.levels[0].id : state.level,
      ...data
    }];
    emitPins();
    showToast('Đã thêm pin ghi chú vào công trình.', 'success');
  }

  function movePin(id, data, final) {
    currentPins = currentPins.map((pin) => (pin.id === id ? { ...pin, ...data } : pin));
    stage3d?.setPins(currentPins);
    cadPins?.setPins(currentPins);
    placePins();
    if (final) onPinsChange(currentPins.map((pin) => ({ ...pin })));
  }

  function removePin(pin) {
    currentPins = currentPins.filter((item) => item.id !== pin.id);
    emitPins();
  }

  function selectPin(pin) {
    if (cad && pin.room) cad.setRoomState(pin.room, { selected: true });
  }

  function mountCad() {
    const svg = el('svg', {
      class: 'viewer-svg viewer-svg--cad', tabindex: '0', role: 'img',
      'aria-label': `Mặt bằng CAD ${project.name}`
    });
    stage.append(svg);
    currentSvg = svg;
    cad = createCadPlan(svg, { project, geometry });
    cad.update(state);
    geometry.rooms.forEach((room) => cad.setRoomState(room.id, { flagged: state.flagged.includes(room.id) }));
    cadPins = createPinLayer(svg, {
      mode: state.pinMode,
      scope: surfaceScope,
      tooltipHost: stage,
      toData: (clientX, clientY) => {
        const point = clientToSvg(svg, clientX, clientY);
        if (!point) return null;
        const percent = pxToPlan(point.x, point.y);
        const room = cad.roomAt(percent.x, percent.y, state.level);
        return { x: Math.round(percent.x * 10) / 10, y: Math.round(percent.y * 10) / 10, room: room?.id || null };
      },
      onSelect: selectPin,
      onAdd: addPin,
      onMove: movePin,
      onRemove: removePin
    });
    cadPins.setPins(currentPins);
    placePins();
  }

  function mountSpecs() {
    const panel = document.createElement('div');
    panel.className = 'viewer-specs';
    stage.append(panel);
    renderSpecsTable(panel, { project, geometry, derived, materials });
  }

  function activate(tab) {
    state.tab = tab;
    if (tab === 'cutaway' && state.shellMode === 'full') state.shellMode = 'cutaway';
    if (tab === 'perspective' && state.shellMode === 'cutaway') state.shellMode = 'full';
    disposeSurface();
    host.querySelectorAll('[data-viewer-tab]').forEach((button) => {
      const active = button.dataset.viewerTab === tab;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-selected', String(active));
    });
    surfaceScope = createScope('viewer-surface');
    if (tab === 'cad') mountCad();
    else if (tab === 'specs') mountSpecs();
    else {
      stage3d = createStage3D(stage, {
        geometry,
        state,
        scope: surfaceScope,
        getPins: () => currentPins,
        isLocked: () => locked,
        onCameraCommit: (target) => {
          state.camera = { ...target };
          viewerStates.set(project.id, state);
          controls.sync(state);
        },
        onPinAdd: addPin,
        onPinMove: movePin,
        onPinRemove: removePin,
        onPinSelect: selectPin
      });
      currentSvg = stage3d.svg;
    }
    controls.sync(state);
    viewerStates.set(project.id, state);
  }

  function exportSvg() {
    if (!currentSvg) {
      showToast('Tab Bảng thông số không có hình để xuất. Hãy chọn tab đồ họa.', 'info');
      return;
    }
    downloadSvg(currentSvg, `${project.id}-${state.tab}.svg`);
    showToast('Đã xuất SVG theo đúng trạng thái hiện tại.', 'success');
  }

  const controls = createViewerControls(controlsHost, {
    state, geometry, role, config, scope: viewerScope,
    onChange: (patch) => {
      if (patch.camera) {
        state.camera = normalizeCamera({ ...state.camera, ...patch.camera });
        stage3d?.setTarget(state.camera);
      }
      if (patch.layers) state.layers = { ...state.layers, ...patch.layers };
      ['level', 'shellMode', 'autoRotate', 'pinMode'].forEach((key) => {
        if (patch[key] !== undefined) state[key] = patch[key];
      });
      if (patch.level || patch.shellMode) {
        stage3d?.rebuild();
        cad?.update(state);
      }
      if (patch.layers) cad?.update(state);
      if (patch.pinMode) activate(state.tab);
      controls.sync(state);
      placePins();
      viewerStates.set(project.id, state);
    },
    onAction: (action) => {
      if (action === 'reset') {
        state.camera = { ...CAMERA_DEFAULT };
        state.level = 'all';
        state.layers = { grid: true, dims: true, furniture: true, annotations: true };
        state.autoRotate = false;
        stage3d?.setTarget(state.camera);
        stage3d?.rebuild();
        cad?.update(state);
        controls.sync(state);
        placePins();
      }
      if (action === 'random') {
        state.camera = normalizeCamera({
          yaw: Math.round(Math.random() * 360 - 180),
          pitch: Math.round(Math.random() * 70 - 10),
          zoom: clamp(0.7 + Math.random() * 1.1, 0.55, 2.4)
        });
        stage3d?.setTarget(state.camera);
        controls.sync(state);
      }
      if (action === 'export') exportSvg();
      viewerStates.set(project.id, state);
    }
  });

  viewerScope.delegate(host, 'click', '[data-viewer-tab]', (event, button) => activate(button.dataset.viewerTab));

  function dispose() {
    disposeSurface();
    viewerScope.dispose();
  }

  scope?.onDispose(dispose);
  activate(state.tab);

  return {
    element: host,
    getState: () => state,
    setPins(next) {
      currentPins = next.map((pin) => ({ ...pin }));
      stage3d?.setPins(currentPins);
      cadPins?.setPins(currentPins);
      placePins();
    },
    setLocked(value) {
      locked = Boolean(value);
      controls.setLocked(locked);
      host.classList.toggle('is-locked', locked);
    },
    flagRooms(ids) {
      state.flagged = Array.isArray(ids) ? ids : [];
      stage3d?.flagRooms(state.flagged);
      if (cad) geometry.rooms.forEach((room) => cad.setRoomState(room.id, { flagged: state.flagged.includes(room.id) }));
    },
    dispose
  };
}
