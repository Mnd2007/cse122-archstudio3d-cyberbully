// Toán học tọa độ dùng chung cho CAD (2D, đơn vị %) và phối cảnh (3D, đơn vị mét).

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, Number.isFinite(Number(value)) ? Number(value) : min));
}

export function percentToPx(percent, sizePx) {
  return (clamp(percent, 0, 100) / 100) * sizePx;
}

export function pxToPercent(px, sizePx) {
  return sizePx ? clamp((px / sizePx) * 100, 0, 100) : 0;
}

/** Làm tròn px về bội số lưới gần nhất (config.canvasGridSizePx). */
export function snapToGrid(px, gridSizePx) {
  const grid = clamp(gridSizePx, 1, 200);
  return Math.round(px / grid) * grid;
}

/** Snap một giá trị % theo lưới pixel của khung vẽ có kích thước sizePx. */
export function snapPercent(percent, gridSizePx, sizePx) {
  if (!sizePx) return clamp(percent, 0, 100);
  return pxToPercent(snapToGrid(percentToPx(percent, sizePx), gridSizePx), sizePx);
}

export function roomRect(room, sizePx) {
  return {
    x: percentToPx(room.x, sizePx),
    y: percentToPx(room.y, sizePx),
    w: percentToPx(room.w, sizePx),
    h: percentToPx(room.h, sizePx)
  };
}

export function roomCenter(room) {
  return { x: room.x + room.w / 2, y: room.y + room.h / 2 };
}

export function roomAreaLabel(room) {
  const area = Number.isFinite(Number(room.area)) && Number(room.area) > 0
    ? Number(room.area)
    : (room.w * room.h) / 100;
  return `${area.toLocaleString('vi-VN', { maximumFractionDigits: 1 })} m²`;
}

/** Điểm % trên mặt bằng → tọa độ thế giới (mét), tâm mô hình tại gốc. */
export function planToWorld(xPercent, yPercent, elevation, geometry) {
  const { width, depth } = geometry.site;
  return {
    x: (clamp(xPercent, 0, 100) / 100 - 0.5) * width,
    y: elevation,
    z: (clamp(yPercent, 0, 100) / 100 - 0.5) * depth
  };
}

export function roomWorldRect(room, geometry) {
  const level = geometry.levels.find((item) => item.id === room.level) || geometry.levels[0];
  const elevation = level?.elevation || 0;
  const corners = [
    [room.x, room.y],
    [room.x + room.w, room.y],
    [room.x + room.w, room.y + room.h],
    [room.x, room.y + room.h]
  ];
  return {
    elevation,
    height: level?.height || 3.4,
    bottom: corners.map(([x, y]) => planToWorld(x, y, elevation, geometry)),
    top: corners.map(([x, y]) => planToWorld(x, y, elevation + (level?.height || 3.4), geometry))
  };
}

/** Bán kính mô hình để tính tỉ lệ khung nhìn, tránh mô hình tràn viewport. */
export function modelSpan(geometry) {
  const totalHeight = geometry.levels.reduce((sum, level) => sum + level.height, 0);
  return Math.max(geometry.site.width, geometry.site.depth, totalHeight * 1.6, 8);
}
