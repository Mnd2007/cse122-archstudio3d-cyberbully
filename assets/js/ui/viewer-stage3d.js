// Sân khấu 3D của Viewer: scene + orbit + pin, chỉ ghi thuộc tính tọa độ mỗi khung hình.

import { createCamera, createView, project3dPoint } from '../graphics/camera3d.js';
import { buildInteriorFaces, buildSceneLabels } from '../graphics/cutaway3d.js';
import { modelSpan, planToWorld, roomCenter } from '../graphics/geometry.js';
import { buildShellFaces } from '../graphics/houseSvg.js';
import { createOrbitController } from '../graphics/orbit.js';
import { createPinLayer } from '../graphics/pins.js';
import { createScene } from '../graphics/scene.js';
import { el } from '../graphics/svg.js';

function clientToSvg(svg, clientX, clientY) {
  const matrix = svg.getScreenCTM();
  if (!matrix) return null;
  const point = new DOMPoint(clientX, clientY).matrixTransform(matrix.inverse());
  return { x: point.x, y: point.y };
}

export function createStage3D(stage, {
  geometry, state, scope, getPins, isLocked, onCameraCommit, onPinAdd, onPinMove, onPinRemove, onPinSelect
}) {
  const view = createView(800, 600, modelSpan(geometry));
  const liveCamera = createCamera(state.camera);
  const svg = el('svg', {
    viewBox: '0 0 800 600', class: 'viewer-svg viewer-svg--3d', tabindex: '0', role: 'application',
    'aria-label': 'Phối cảnh 3D. Kéo để xoay, lăn để thu phóng, phím mũi tên để xoay từng bước.'
  });
  const hint = document.createElement('p');
  hint.className = 'viewer-hint';
  hint.textContent = 'Kéo để xoay · Lăn để zoom · ← → ↑ ↓ · Home về góc mặc định';
  stage.append(svg, hint);

  const scene = createScene(svg);

  function coords(anchors) {
    const result = new Map();
    getPins().forEach((pin) => {
      const anchor = pin.room ? anchors.get(`${pin.room}-floor`) : null;
      if (anchor) {
        result.set(pin.id, anchor);
        return;
      }
      const level = geometry.levels.find((item) => item.id === pin.level) || geometry.levels[0];
      result.set(pin.id, project3dPoint(planToWorld(pin.x, pin.y, level.elevation + 0.6, geometry), liveCamera, view));
    });
    return result;
  }

  function draw() {
    pinLayer.place(coords(scene.render(liveCamera, view)));
  }

  function rebuild() {
    scene.setFaces([...buildShellFaces(geometry, state), ...buildInteriorFaces(geometry, state)]);
    scene.setLabels(buildSceneLabels(geometry, state));
    flagRooms(state.flagged);
  }

  function flagRooms(ids) {
    const flagged = Array.isArray(ids) ? ids : [];
    [...scene.faceLayer.children].forEach((node) => {
      node.classList.toggle('is-flagged', Boolean(node.dataset.room) && flagged.includes(node.dataset.room));
    });
  }

  function nearestRoom(point) {
    let best = null;
    geometry.rooms.forEach((room) => {
      if (state.level !== 'all' && room.level !== state.level) return;
      const level = geometry.levels.find((item) => item.id === room.level) || geometry.levels[0];
      const center = roomCenter(room);
      const projected = project3dPoint(planToWorld(center.x, center.y, level.elevation + 0.4, geometry), liveCamera, view);
      const distance = Math.hypot(projected.x - point.x, projected.y - point.y);
      if (!best || distance < best.distance) best = { room, distance };
    });
    return best && best.distance < 90 ? best.room : null;
  }

  const pinLayer = createPinLayer(svg, {
    mode: state.pinMode,
    scope,
    tooltipHost: stage,
    toData: (clientX, clientY) => {
      const point = clientToSvg(svg, clientX, clientY);
      const room = point ? nearestRoom(point) : null;
      if (!room) return null;
      const center = roomCenter(room);
      return { x: Math.round(center.x * 10) / 10, y: Math.round(center.y * 10) / 10, room: room.id };
    },
    onSelect: onPinSelect,
    onAdd: onPinAdd,
    onMove: onPinMove,
    onRemove: onPinRemove
  });

  rebuild();
  pinLayer.setPins(getPins());
  draw();

  const orbit = createOrbitController(svg, {
    camera: liveCamera,
    scope,
    onFrame: draw,
    isLocked,
    onCommit: onCameraCommit
  });

  scope.every(() => {
    if (state.autoRotate && !isLocked()) orbit.commit({ yaw: 1.1 });
  }, 60);

  scope.onDispose(() => {
    scene.dispose();
    svg.remove();
    hint.remove();
  });

  return {
    svg,
    rebuild,
    draw,
    flagRooms,
    setPins: (pins) => pinLayer.setPins(pins),
    setTarget: (camera) => orbit.setTarget(camera),
    syncCamera: () => orbit.sync()
  };
}
