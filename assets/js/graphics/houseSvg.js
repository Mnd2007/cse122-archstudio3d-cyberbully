// Vỏ công trình (tường, sàn, mái, cửa) dựng từ geometry. Trả về mô tả mặt, không đụng DOM.

import { shade } from './color.js';
import { clamp } from './geometry.js';

const WALL_SHADE = { front: 0.08, back: -0.2, left: -0.1, right: 0.14 };

export function shellPalette(geometry) {
  const palette = geometry.palette.length ? geometry.palette : ['#2f4858', '#f2ede4', '#c9a227', '#8a9a5b', '#b5651d'];
  return {
    wall: palette[1] || '#f2ede4',
    trim: palette[0] || '#2f4858',
    accent: palette[2] || '#c9a227',
    ground: palette[3] || '#8a9a5b',
    roof: palette[4] || '#b5651d'
  };
}

function footprint(geometry) {
  const { width, depth } = geometry.site;
  return { x0: -width / 2, x1: width / 2, z0: -depth / 2, z1: depth / 2 };
}

function wallPoints(box, side, y0, y1) {
  const { x0, x1, z0, z1 } = box;
  if (side === 'front') return [{ x: x0, y: y0, z: z1 }, { x: x1, y: y0, z: z1 }, { x: x1, y: y1, z: z1 }, { x: x0, y: y1, z: z1 }];
  if (side === 'back') return [{ x: x1, y: y0, z: z0 }, { x: x0, y: y0, z: z0 }, { x: x0, y: y1, z: z0 }, { x: x1, y: y1, z: z0 }];
  if (side === 'left') return [{ x: x0, y: y0, z: z1 }, { x: x0, y: y0, z: z0 }, { x: x0, y: y1, z: z0 }, { x: x0, y: y1, z: z1 }];
  return [{ x: x1, y: y0, z: z0 }, { x: x1, y: y0, z: z1 }, { x: x1, y: y1, z: z1 }, { x: x1, y: y1, z: z0 }];
}

function openingPoints(box, side, y0, offset, width, height, sill) {
  const span = side === 'front' || side === 'back' ? box.x1 - box.x0 : box.z1 - box.z0;
  const start = side === 'front' || side === 'back' ? box.x0 : box.z0;
  const center = start + (clamp(offset, 4, 96) / 100) * span;
  const half = width / 2;
  const plane = side === 'front' ? box.z1 : side === 'back' ? box.z0 : side === 'left' ? box.x0 : box.x1;
  const point = (along, up) => (side === 'front' || side === 'back'
    ? { x: along, y: up, z: plane }
    : { x: plane, y: up, z: along });
  return [
    point(center - half, y0 + sill),
    point(center + half, y0 + sill),
    point(center + half, y0 + sill + height),
    point(center - half, y0 + sill + height)
  ];
}

/** Các mặt vỏ ngoài theo trạng thái shellMode / level. */
export function buildShellFaces(geometry, state) {
  const colors = shellPalette(geometry);
  const box = footprint(geometry);
  const mode = state.shellMode || 'full';
  const faces = [];
  const push = (face) => faces.push({ strokeWidth: 0.7, opacity: 1, visible: true, ...face });

  push({
    id: 'site',
    role: 'site',
    points: [
      { x: box.x0 - 4, y: -0.12, z: box.z0 - 4 },
      { x: box.x1 + 4, y: -0.12, z: box.z0 - 4 },
      { x: box.x1 + 4, y: -0.12, z: box.z1 + 4 },
      { x: box.x0 - 4, y: -0.12, z: box.z1 + 4 }
    ],
    fill: shade(colors.ground, -0.05),
    stroke: shade(colors.ground, -0.3),
    title: 'Khu đất'
  });
  push({
    id: 'path',
    role: 'site',
    points: [
      { x: -1.1, y: -0.08, z: box.z1 },
      { x: 1.1, y: -0.08, z: box.z1 },
      { x: 1.1, y: -0.08, z: box.z1 + 4 },
      { x: -1.1, y: -0.08, z: box.z1 + 4 }
    ],
    fill: shade(colors.trim, 0.55),
    stroke: 'none'
  });

  const topLevel = geometry.levels[geometry.levels.length - 1];
  geometry.levels.forEach((level) => {
    const selected = state.level === 'all' || state.level === level.id;
    const y0 = level.elevation;
    const y1 = level.elevation + level.height;
    const wallOpacity = mode === 'xray' ? 0.2 : 1;

    push({
      id: `${level.id}-slab`,
      role: 'slab',
      level: level.id,
      visible: selected,
      points: [
        { x: box.x0, y: y0, z: box.z0 },
        { x: box.x1, y: y0, z: box.z0 },
        { x: box.x1, y: y0, z: box.z1 },
        { x: box.x0, y: y0, z: box.z1 }
      ],
      fill: shade(colors.trim, 0.35),
      stroke: shade(colors.trim, -0.2)
    });

    ['front', 'back', 'left', 'right'].forEach((side) => {
      const cut = mode === 'cutaway' && (side === 'front' || side === 'right');
      push({
        id: `${level.id}-wall-${side}`,
        role: 'wall',
        level: level.id,
        visible: selected && !cut,
        opacity: wallOpacity,
        points: wallPoints(box, side, y0, y1),
        fill: shade(colors.wall, WALL_SHADE[side]),
        stroke: shade(colors.trim, 0.1),
        title: `Tường ${side} ${level.name}`
      });
    });

    geometry.rooms.filter((room) => room.level === level.id).forEach((room) => {
      const edges = [
        { side: 'front', touches: room.y + room.h >= 97, offset: room.x + room.w / 2 },
        { side: 'back', touches: room.y <= 3, offset: room.x + room.w / 2 },
        { side: 'left', touches: room.x <= 3, offset: room.y + room.h / 2 },
        { side: 'right', touches: room.x + room.w >= 97, offset: room.y + room.h / 2 }
      ].filter((edge) => edge.touches);
      edges.forEach((edge, index) => {
        const isDoor = level.id === geometry.levels[0].id && room.type === 'living-room' && edge.side === 'front';
        const cut = mode === 'cutaway' && (edge.side === 'front' || edge.side === 'right');
        push({
          id: `${room.id}-opening-${index}`,
          role: isDoor ? 'door' : 'window',
          level: level.id,
          room: room.id,
          visible: selected && !cut,
          opacity: mode === 'xray' ? 0.35 : 0.95,
          points: openingPoints(box, edge.side, y0, edge.offset, isDoor ? 1.2 : 1.5, isDoor ? 2.2 : 1.5, isDoor ? 0 : 0.95),
          fill: isDoor ? shade(colors.roof, -0.1) : shade(colors.accent, 0.45),
          stroke: shade(colors.trim, -0.1),
          title: `${isDoor ? 'Cửa đi' : 'Cửa sổ'} · ${room.name}`
        });
      });
    });
  });

  const roofY = topLevel.elevation + topLevel.height;
  const roofVisible = state.level === 'all' || state.level === topLevel.id;
  const roofOpacity = mode === 'full' ? 1 : 0.16;
  if (geometry.shell.roofType === 'dốc') {
    const ridge = roofY + 1.9;
    push({
      id: 'roof-front', role: 'roof', visible: roofVisible, opacity: roofOpacity,
      points: [
        { x: box.x0 - 0.5, y: roofY, z: box.z1 + 0.5 },
        { x: box.x1 + 0.5, y: roofY, z: box.z1 + 0.5 },
        { x: box.x1 + 0.5, y: ridge, z: 0 },
        { x: box.x0 - 0.5, y: ridge, z: 0 }
      ],
      fill: shade(colors.roof, 0.08), stroke: shade(colors.roof, -0.35), title: 'Mái dốc'
    });
    push({
      id: 'roof-back', role: 'roof', visible: roofVisible, opacity: roofOpacity,
      points: [
        { x: box.x1 + 0.5, y: roofY, z: box.z0 - 0.5 },
        { x: box.x0 - 0.5, y: roofY, z: box.z0 - 0.5 },
        { x: box.x0 - 0.5, y: ridge, z: 0 },
        { x: box.x1 + 0.5, y: ridge, z: 0 }
      ],
      fill: shade(colors.roof, -0.22), stroke: shade(colors.roof, -0.35)
    });
  } else {
    push({
      id: 'roof-slab', role: 'roof', visible: roofVisible, opacity: roofOpacity,
      points: [
        { x: box.x0 - 0.4, y: roofY, z: box.z0 - 0.4 },
        { x: box.x1 + 0.4, y: roofY, z: box.z0 - 0.4 },
        { x: box.x1 + 0.4, y: roofY, z: box.z1 + 0.4 },
        { x: box.x0 - 0.4, y: roofY, z: box.z1 + 0.4 }
      ],
      fill: shade(colors.trim, 0.2), stroke: shade(colors.trim, -0.3), title: 'Mái phẳng'
    });
  }
  return faces;
}
