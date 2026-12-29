import type { GameState } from '../types';
import {
  TOWN_GRID_CONFIG,
  getAllTownCells,
  getCityOccupancySummary,
  getTownState,
  worldToCell,
  type CellStatus,
} from './townGrid';

interface ProjectedPt {
  x: number;
  y: number;
  ok: boolean;
}

const STATUS_STYLE: Record<
  CellStatus,
  { fill: string; stroke: string; text: string; miniFill: string; labelPt: string }
> = {
  FREE: {
    fill: 'rgba(16, 185, 129, 0.16)',
    stroke: 'rgba(52, 211, 153, 0.80)',
    text: '#a7f3d0',
    miniFill: '#10b981',
    labelPt: 'Livre',
  },
  OCCUPIED: {
    fill: 'rgba(245, 158, 11, 0.24)',
    stroke: 'rgba(251, 191, 36, 0.92)',
    text: '#fde68a',
    miniFill: '#f59e0b',
    labelPt: 'Ocupado',
  },
  RESERVED: {
    fill: 'rgba(168, 85, 247, 0.24)',
    stroke: 'rgba(192, 132, 252, 0.92)',
    text: '#e9d5ff',
    miniFill: '#a855f7',
    labelPt: 'Reservado',
  },
  PATH: {
    fill: 'rgba(254, 240, 138, 0.14)',
    stroke: 'rgba(253, 224, 71, 0.65)',
    text: '#fef08a',
    miniFill: '#eab308',
    labelPt: 'Caminho/Píer',
  },
  WATER: {
    fill: 'rgba(56, 189, 248, 0.14)',
    stroke: 'rgba(56, 189, 248, 0.55)',
    text: '#bae6fd',
    miniFill: '#0284c7',
    labelPt: 'Água',
  },
  BLOCKED_TERRAIN: {
    fill: 'rgba(248, 113, 113, 0.18)',
    stroke: 'rgba(248, 113, 113, 0.72)',
    text: '#fecaca',
    miniFill: '#dc2626',
    labelPt: 'Encosta/Muro',
  },
};

function projectPoint3D(
  wx: number,
  wy: number,
  wz: number,
  vpMat: ArrayLike<number>,
  width: number,
  height: number,
): ProjectedPt {
  const cx = vpMat[0] * wx + vpMat[4] * wy + vpMat[8] * wz + vpMat[12];
  const cy = vpMat[1] * wx + vpMat[5] * wy + vpMat[9] * wz + vpMat[13];
  const cw = vpMat[3] * wx + vpMat[7] * wy + vpMat[11] * wz + vpMat[15];
  if (!Number.isFinite(cw) || cw <= 0.18) {
    return { x: 0, y: 0, ok: false };
  }
  const ndcX = cx / cw;
  const ndcY = cy / cw;
  return {
    x: (ndcX * 0.5 + 0.5) * width,
    y: (0.5 - ndcY * 0.5) * height,
    ok: ndcX > -1.4 && ndcX < 1.4 && ndcY > -1.4 && ndcY < 1.4,
  };
}

export function drawTownGridDebugOverlay(
  canvasEl: HTMLCanvasElement | null,
  vpMat: ArrayLike<number> | null,
  game: GameState,
  activeBiomeIsCanyon: boolean,
): void {
  if (!canvasEl) return;
  const shouldShow = Boolean(game && game.debugTownGrid && activeBiomeIsCanyon && !game.inHouse && !game.titleScreen);
  if (!shouldShow || !vpMat) {
    if (!canvasEl.classList.contains('hidden')) {
      canvasEl.classList.add('hidden');
    }
    return;
  }
  if (canvasEl.classList.contains('hidden')) {
    canvasEl.classList.remove('hidden');
  }

  const rect = canvasEl.getBoundingClientRect();
  const w = Math.max(320, Math.round(rect.width || canvasEl.clientWidth || 960));
  const h = Math.max(200, Math.round(rect.height || canvasEl.clientHeight || 540));
  if (canvasEl.width !== w || canvasEl.height !== h) {
    canvasEl.width = w;
    canvasEl.height = h;
  }

  const ctx = canvasEl.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, w, h);

  const cells = getAllTownCells(game);
  const playerCoord = worldToCell(game.player?.x ?? 0, game.player?.z ?? 0);

  // 1. Project 3D cell tiles onto the terrain/pier/water surfaces
  ctx.lineWidth = 1.1;
  ctx.font = 'bold 10px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (const c of cells) {
    const yOff = c.y + 0.04;
    const p0 = projectPoint3D(c.minX, yOff, c.minZ, vpMat, w, h);
    const p1 = projectPoint3D(c.maxX, yOff, c.minZ, vpMat, w, h);
    const p2 = projectPoint3D(c.maxX, yOff, c.maxZ, vpMat, w, h);
    const p3 = projectPoint3D(c.minX, yOff, c.maxZ, vpMat, w, h);
    if (!p0.ok && !p1.ok && !p2.ok && !p3.ok) continue;
    if (!p0.ok || !p1.ok || !p2.ok || !p3.ok) continue;

    const st = STATUS_STYLE[c.status];
    const isPlayerHere = c.coord === playerCoord;

    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.lineTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.lineTo(p3.x, p3.y);
    ctx.closePath();
    ctx.fillStyle = isPlayerHere ? 'rgba(34, 211, 238, 0.34)' : st.fill;
    ctx.fill();
    ctx.strokeStyle = isPlayerHere ? '#22d3ee' : st.stroke;
    ctx.lineWidth = isPlayerHere ? 2.2 : 1.05;
    ctx.stroke();

    const pc = projectPoint3D(c.x, yOff + 0.02, c.z, vpMat, w, h);
    if (pc.ok && pc.x > 16 && pc.x < w - 16 && pc.y > 16 && pc.y < h - 16) {
      ctx.fillStyle = 'rgba(2, 6, 23, 0.78)';
      ctx.fillRect(pc.x - 13, pc.y - 7, 26, 14);
      ctx.fillStyle = isPlayerHere ? '#67e8f9' : st.text;
      ctx.fillText(c.coord, pc.x, pc.y + 0.5);
    }
  }

  // 2. Highlight multi-cell buildings and reserved plots with crisp footprint rectangles + names
  const state = getTownState(game);
  ctx.font = 'bold 10px system-ui, sans-serif';
  for (const b of Object.values(state.placedBuildings)) {
    const by = Math.max(0.65, b.position.y + 0.08);
    const wr = b.worldRect;
    const b0 = projectPoint3D(wr.minX, by, wr.minZ, vpMat, w, h);
    const b1 = projectPoint3D(wr.maxX, by, wr.minZ, vpMat, w, h);
    const b2 = projectPoint3D(wr.maxX, by, wr.maxZ, vpMat, w, h);
    const b3 = projectPoint3D(wr.minX, by, wr.maxZ, vpMat, w, h);
    if (b0.ok && b1.ok && b2.ok && b3.ok) {
      ctx.beginPath();
      ctx.moveTo(b0.x, b0.y);
      ctx.lineTo(b1.x, b1.y);
      ctx.lineTo(b2.x, b2.y);
      ctx.lineTo(b3.x, b3.y);
      ctx.closePath();
      ctx.strokeStyle = b.preserved ? 'rgba(251, 191, 36, 0.92)' : 'rgba(56, 189, 248, 0.96)';
      ctx.lineWidth = 2.0;
      ctx.stroke();
    }
    const labelPt = projectPoint3D(b.position.x, b.position.y + 1.55, b.position.z, vpMat, w, h);
    if (labelPt.ok && labelPt.x > 40 && labelPt.x < w - 40 && labelPt.y > 22 && labelPt.y < h - 22) {
      const txt = `${b.name.split('(')[0].trim()} [${b.anchorCell}${b.cells.length > 1 ? `×${b.cells.length}` : ''}]`;
      const tw = ctx.measureText(txt).width + 10;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
      ctx.fillRect(labelPt.x - tw * 0.5, labelPt.y - 9, tw, 16);
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 1;
      ctx.strokeRect(labelPt.x - tw * 0.5, labelPt.y - 9, tw, 16);
      ctx.fillStyle = '#fef3c7';
      ctx.fillText(txt, labelPt.x, labelPt.y);
    }
  }

  // 3. Project N / S / L / O cardinal badges around the grid edges
  const cardinalPts: Array<{ label: string; x: number; y: number; z: number; col: string }> = [
    { label: 'N (-Z)', x: 11.0, y: 1.65, z: -10.8, col: '#38bdf8' },
    { label: 'S (+Z)', x: 11.0, y: 1.65, z: 10.8, col: '#f472b6' },
    { label: 'L (+X)', x: 20.6, y: 1.65, z: 0.0, col: '#fbbf24' },
    { label: 'O (-X)', x: -0.6, y: 0.85, z: 0.0, col: '#34d399' },
  ];
  ctx.font = 'bold 11px ui-monospace, monospace';
  for (const cp of cardinalPts) {
    const pp = projectPoint3D(cp.x, cp.y, cp.z, vpMat, w, h);
    if (!pp.ok || pp.x < 24 || pp.x > w - 24 || pp.y < 16 || pp.y > h - 16) continue;
    const tw = ctx.measureText(cp.label).width + 12;
    ctx.fillStyle = 'rgba(2, 6, 23, 0.90)';
    ctx.fillRect(pp.x - tw * 0.5, pp.y - 10, tw, 20);
    ctx.strokeStyle = cp.col;
    ctx.lineWidth = 1.4;
    ctx.strokeRect(pp.x - tw * 0.5, pp.y - 10, tw, 20);
    ctx.fillStyle = cp.col;
    ctx.fillText(cp.label, pp.x, pp.y);
  }

  // 4. Compact Top-Left 10x10 Blueprint Mini-Map & Legend (clear of right-hand F9 panel)
  if (w >= 540) {
    const cellPx = 14;
    const mapW = TOWN_GRID_CONFIG.cols * cellPx;
    const mapH = TOWN_GRID_CONFIG.rows * cellPx;
    const panelW = mapW + 30;
    const panelH = mapH + 62;
    const ox = 12;
    const oy = 56;

    ctx.fillStyle = 'rgba(6, 11, 28, 0.88)';
    ctx.fillRect(ox, oy, panelW, panelH);
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.72)';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(ox, oy, panelW, panelH);

    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 10px ui-monospace, monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`GRADE CIDADE • ${playerCoord || 'LAGO'}`, ox + 8, oy + 12);

    ctx.textAlign = 'center';
    ctx.font = '9px ui-monospace, monospace';
    const gx = ox + 20;
    const gy = oy + 28;
    for (let ci = 0; ci < TOWN_GRID_CONFIG.cols; ci++) {
      ctx.fillStyle = '#94a3b8';
      ctx.fillText(TOWN_GRID_CONFIG.colLabels[ci], gx + ci * cellPx + cellPx * 0.5, gy - 6);
    }
    for (let ri = 0; ri < TOWN_GRID_CONFIG.rows; ri++) {
      ctx.fillStyle = '#94a3b8';
      ctx.fillText(String(ri + 1), gx - 9, gy + ri * cellPx + cellPx * 0.5 + 1);
    }

    for (const c of cells) {
      const px = gx + c.col * cellPx;
      const py = gy + c.row * cellPx;
      ctx.fillStyle = STATUS_STYLE[c.status].miniFill;
      ctx.globalAlpha = c.status === 'PATH' ? 0.55 : 0.75;
      ctx.fillRect(px + 1, py + 1, cellPx - 2, cellPx - 2);
      ctx.globalAlpha = 1;
      if (c.coord === playerCoord) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.8;
        ctx.strokeRect(px + 0.5, py + 0.5, cellPx - 1, cellPx - 1);
      }
    }

    const summary = getCityOccupancySummary(game);
    ctx.textAlign = 'left';
    ctx.font = '9px ui-monospace, monospace';
    ctx.fillStyle = '#34d399';
    ctx.fillText(`Liv:${summary.counts.FREE}`, ox + 8, gy + mapH + 14);
    ctx.fillStyle = '#fbbf24';
    ctx.fillText(`Ocu:${summary.counts.OCCUPIED}`, ox + 52, gy + mapH + 14);
    ctx.fillStyle = '#c084fc';
    ctx.fillText(`Res:${summary.counts.RESERVED}`, ox + 98, gy + mapH + 14);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText('N(-Z)↑ S(+Z)↓ O(-X)← L(+X)→', ox + 8, gy + mapH + 27);
  }
}
