// Nội thất nhìn xuyên / mặt cắt: sàn phòng, vách ngăn, khối nội thất và nhãn phòng.

import { shade } from './color.js';
import { planToWorld } from './geometry.js';

export function roomAnchorId(room) {
  return `${room.id}-floor`;
}

function roomWorld(room, geometry, elevation) {
  return {
    a: planToWorld(room.x, room.y, elevation, geometry),
    b: planToWorld(room.x + room.w, room.y, elevation, geometry),
    c: planToWorld(room.x + room.w, room.y + room.h, elevation, geometry),
    d: planToWorld(room.x, room.y + room.h, elevation, geometry)
  };
}

function boxFaces(id, center, size, baseY, height, fill, stroke, extra) {
  const { x, z } = center;
  const hx = size.w / 2;
  const hz = size.d / 2;
  const top = baseY + height;
  const corner = (dx, dz, y) => ({ x: x + dx, y, z: z + dz });
  return [
    {
      id: `${id}-top`, role: 'furniture', fill: shade(fill, 0.18), stroke,
      points: [corner(-hx, -hz, top), corner(hx, -hz, top), corner(hx, hz, top), corner(-hx, hz, top)], ...extra
    },
    {
      id: `${id}-front`, role: 'furniture', fill: shade(fill, -0.05), stroke,
      points: [corner(-hx, hz, baseY), corner(hx, hz, baseY), corner(hx, hz, top), corner(-hx, hz, top)], ...extra
    },
    {
      id: `${id}-side`, role: 'furniture', fill: shade(fill, -0.22), stroke,
      points: [corner(hx, -hz, baseY), corner(hx, hz, baseY), corner(hx, hz, top), corner(hx, -hz, top)], ...extra
    }
  ];
}

const FURNITURE = {
  'living-room': { w: 2.4, d: 0.9, h: 0.75, color: '#7d5a44' },
  kitchen: { w: 2.2, d: 0.7, h: 0.9, color: '#9aa5a8' },
  bedroom: { w: 1.8, d: 2.1, h: 0.5, color: '#c2b8a3' },
  bath: { w: 0.9, d: 0.9, h: 0.6, color: '#b8c4c8' },
  storage: { w: 1.2, d: 0.6, h: 1.8, color: '#8a7a63' },
  studio: { w: 1.8, d: 0.8, h: 0.75, color: '#6f7d82' },
  hall: { w: 1.4, d: 1.4, h: 0.35, color: '#a89684' },
  terrace: { w: 1.6, d: 1.6, h: 0.3, color: '#879d82' },
  garden: { w: 1.8, d: 1.8, h: 0.4, color: '#6b8f71' }
};

/** Mặt nội thất; chỉ hiện khi shellMode là xray hoặc cutaway. */
export function buildInteriorFaces(geometry, state) {
  const mode = state.shellMode || 'full';
  const interiorOn = mode !== 'full';
  const faces = [];

  geometry.rooms.forEach((room) => {
    const level = geometry.levels.find((item) => item.id === room.level) || geometry.levels[0];
    const selected = state.level === 'all' || state.level === room.level;
    const visible = interiorOn && selected;
    const elevation = level.elevation;
    const world = roomWorld(room, geometry, elevation + 0.04);
    const extra = { level: room.level, room: room.id, visible, strokeWidth: 0.5 };

    faces.push({
      id: roomAnchorId(room),
      role: 'room',
      title: `${room.name} · ${level.name}`,
      fill: shade(room.color, 0.28),
      stroke: shade(room.color, -0.3),
      points: [world.a, world.b, world.c, world.d],
      ...extra
    });

    const wallHeight = mode === 'cutaway' ? level.height * 0.62 : level.height * 0.94;
    const wallTop = elevation + wallHeight;
    const opacity = mode === 'cutaway' ? 0.92 : 0.3;
    faces.push({
      id: `${room.id}-wall-back`,
      role: 'partition',
      fill: shade(room.color, -0.08),
      stroke: shade(room.color, -0.35),
      opacity,
      points: [world.a, world.b, { ...world.b, y: wallTop }, { ...world.a, y: wallTop }],
      ...extra
    });
    faces.push({
      id: `${room.id}-wall-left`,
      role: 'partition',
      fill: shade(room.color, -0.2),
      stroke: shade(room.color, -0.35),
      opacity,
      points: [world.d, world.a, { ...world.a, y: wallTop }, { ...world.d, y: wallTop }],
      ...extra
    });

    const furniture = FURNITURE[room.type] || FURNITURE.hall;
    const center = planToWorld(room.x + room.w / 2, room.y + room.h / 2, elevation, geometry);
    const scale = Math.min(1, (room.w / 100) * geometry.site.width / (furniture.w * 1.6), (room.h / 100) * geometry.site.depth / (furniture.d * 1.6));
    faces.push(...boxFaces(
      `${room.id}-furniture`,
      center,
      { w: furniture.w * scale, d: furniture.d * scale },
      elevation + 0.05,
      furniture.h,
      furniture.color,
      shade(furniture.color, -0.4),
      { ...extra, opacity: mode === 'cutaway' ? 1 : 0.55 }
    ));
  });

  return faces;
}

/** Nhãn phòng + cao độ tầng, đặt tại trọng tâm phòng trong không gian 3D. */
export function buildSceneLabels(geometry, state) {
  const interiorOn = (state.shellMode || 'full') !== 'full';
  const labels = geometry.rooms.map((room) => {
    const level = geometry.levels.find((item) => item.id === room.level) || geometry.levels[0];
    return {
      id: `${room.id}-label`,
      text: room.name,
      size: 10,
      fill: '#12222b',
      visible: interiorOn && (state.level === 'all' || state.level === room.level),
      at: planToWorld(room.x + room.w / 2, room.y + room.h / 2, level.elevation + 0.9, geometry)
    };
  });

  geometry.levels.forEach((level) => {
    labels.push({
      id: `${level.id}-elevation`,
      text: `${level.name} · +${level.elevation.toFixed(2)}m`,
      size: 10,
      fill: '#5b6b73',
      visible: state.level === 'all' || state.level === level.id,
      at: planToWorld(-6, 50, level.elevation + 0.2, geometry)
    });
  });
  return labels;
}
