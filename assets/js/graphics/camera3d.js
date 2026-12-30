// Camera phối cảnh: yaw/pitch có giới hạn, phép chiếu phối cảnh nhẹ và sắp xếp họa sĩ (painter).

import { clamp } from './geometry.js';

export const CAMERA_DEFAULT = Object.freeze({ yaw: -36, pitch: 24, zoom: 1 });
export const CAMERA_LIMITS = Object.freeze({ yaw: [-180, 180], pitch: [-78, 82], zoom: [0.55, 2.4] });

export function normalizeCamera(camera = {}) {
  return {
    yaw: clamp(camera.yaw ?? CAMERA_DEFAULT.yaw, ...CAMERA_LIMITS.yaw),
    pitch: clamp(camera.pitch ?? CAMERA_DEFAULT.pitch, ...CAMERA_LIMITS.pitch),
    zoom: clamp(camera.zoom ?? CAMERA_DEFAULT.zoom, ...CAMERA_LIMITS.zoom)
  };
}

export function createCamera(overrides = {}) {
  return normalizeCamera({ ...CAMERA_DEFAULT, ...overrides });
}

export function createView(width, height, span) {
  const safeWidth = Math.max(120, width);
  const safeHeight = Math.max(120, height);
  return {
    width: safeWidth,
    height: safeHeight,
    cx: safeWidth / 2,
    cy: safeHeight * 0.56,
    unitPx: Math.min(safeWidth, safeHeight) / (Math.max(6, span) * 1.5),
    focal: Math.max(6, span) * 2.8
  };
}

/** Chiếu một điểm thế giới (mét) ra pixel; depth dùng để sắp xếp mặt trước/sau. */
export function project3dPoint(point, camera, view) {
  const yaw = (camera.yaw * Math.PI) / 180;
  const pitch = (camera.pitch * Math.PI) / 180;
  const cosY = Math.cos(yaw);
  const sinY = Math.sin(yaw);
  const cosP = Math.cos(pitch);
  const sinP = Math.sin(pitch);

  const xr = point.x * cosY + point.z * sinY;
  const zr = -point.x * sinY + point.z * cosY;
  const yr = point.y * cosP - zr * sinP;
  const depth = point.y * sinP + zr * cosP;

  const scale = view.focal / Math.max(view.focal * 0.25, view.focal + depth);
  return {
    x: view.cx + xr * scale * view.unitPx * camera.zoom,
    y: view.cy - yr * scale * view.unitPx * camera.zoom,
    depth
  };
}

/** Trả về chuỗi `points` cho <polygon> kèm độ sâu trung bình và trọng tâm màn hình. */
export function poly3dPoints(points, camera, view) {
  let sumX = 0;
  let sumY = 0;
  let sumDepth = 0;
  const parts = points.map((point) => {
    const projected = project3dPoint(point, camera, view);
    sumX += projected.x;
    sumY += projected.y;
    sumDepth += projected.depth;
    return `${projected.x.toFixed(2)},${projected.y.toFixed(2)}`;
  });
  return {
    points: parts.join(' '),
    depth: sumDepth / points.length,
    cx: sumX / points.length,
    cy: sumY / points.length
  };
}
