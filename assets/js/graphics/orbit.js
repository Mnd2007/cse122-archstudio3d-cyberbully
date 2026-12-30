// Điều khiển xoay/kéo/zoom cho phối cảnh 3D: pointer + wheel + phím mũi tên,
// có giảm chấn (damping) và mọi listener đều thuộc scope của viewer.

import { CAMERA_DEFAULT, normalizeCamera } from './camera3d.js';
import { clamp } from './geometry.js';

const DRAG_YAW = 0.42;
const DRAG_PITCH = 0.3;
const EASE = 0.34;

export function createOrbitController(surface, { camera, scope, onFrame, onCommit, isLocked = () => false }) {
  const target = { ...camera };
  let animating = false;
  let dragging = false;
  let lastX = 0;
  let lastY = 0;

  function step() {
    const dy = target.yaw - camera.yaw;
    const dp = target.pitch - camera.pitch;
    const dz = target.zoom - camera.zoom;
    if (Math.abs(dy) < 0.02 && Math.abs(dp) < 0.02 && Math.abs(dz) < 0.002) {
      Object.assign(camera, target);
      animating = false;
      onFrame(camera);
      return;
    }
    camera.yaw += dy * EASE;
    camera.pitch += dp * EASE;
    camera.zoom += dz * EASE;
    onFrame(camera);
    scope.frame(step);
  }

  function kick() {
    if (animating || scope.disposed) return;
    animating = true;
    scope.frame(step);
  }

  /** Vẽ ngay lập tức (dùng khi tab vừa hiện, rAF không chạy trên bề mặt ẩn). */
  function sync() {
    Object.assign(camera, target);
    onFrame(camera);
  }

  function commit(delta) {
    if (isLocked()) return false;
    Object.assign(target, normalizeCamera({
      yaw: target.yaw + (delta.yaw || 0),
      pitch: target.pitch + (delta.pitch || 0),
      zoom: delta.zoom ? target.zoom * delta.zoom : target.zoom
    }));
    kick();
    onCommit?.(target);
    return true;
  }

  scope.on(surface, 'pointerdown', (event) => {
    if (isLocked() || event.button !== 0) return;
    dragging = true;
    lastX = event.clientX;
    lastY = event.clientY;
    surface.setPointerCapture?.(event.pointerId);
    surface.classList.add('is-grabbing');
  });

  scope.on(surface, 'pointermove', (event) => {
    if (!dragging) return;
    const dx = event.clientX - lastX;
    const dy = event.clientY - lastY;
    lastX = event.clientX;
    lastY = event.clientY;
    commit({ yaw: dx * DRAG_YAW, pitch: dy * DRAG_PITCH });
  });

  const endDrag = (event) => {
    if (!dragging) return;
    dragging = false;
    surface.releasePointerCapture?.(event.pointerId);
    surface.classList.remove('is-grabbing');
  };
  scope.on(surface, 'pointerup', endDrag);
  scope.on(surface, 'pointercancel', endDrag);

  scope.on(surface, 'wheel', (event) => {
    if (isLocked()) return;
    event.preventDefault();
    commit({ zoom: Math.exp(-clamp(event.deltaY, -240, 240) * 0.0016) });
  }, { passive: false });

  scope.on(surface, 'keydown', (event) => {
    const big = event.shiftKey ? 3 : 1;
    const moves = {
      ArrowLeft: { yaw: -5 * big },
      ArrowRight: { yaw: 5 * big },
      ArrowUp: { pitch: 4 * big },
      ArrowDown: { pitch: -4 * big },
      '+': { zoom: 1.12 },
      '=': { zoom: 1.12 },
      '-': { zoom: 0.89 }
    };
    if (event.key === 'Home' || event.key === '0') {
      event.preventDefault();
      if (isLocked()) return;
      Object.assign(target, CAMERA_DEFAULT);
      kick();
      onCommit?.(target);
      return;
    }
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    commit(move);
  });

  return {
    sync,
    commit,
    getTarget: () => ({ ...target }),
    setTarget(next) {
      Object.assign(target, normalizeCamera(next));
      kick();
    },
    reset() {
      Object.assign(target, CAMERA_DEFAULT);
      kick();
      onCommit?.(target);
    }
  };
}
