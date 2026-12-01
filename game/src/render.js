// Rich layered 2D canvas renderer: terrain patches, illustrated flora/structures,
// expressive character/beast silhouettes, additive firelight, and minimap radar.
import { darknessAlpha } from './world.js';

let lightCanvas = null;
let lightCtx = null;

function ensureLightCanvas(w, h) {
  if (!lightCanvas || lightCanvas.width !== w || lightCanvas.height !== h) {
    lightCanvas = document.createElement('canvas');
    lightCanvas.width = w;
    lightCanvas.height = h;
    lightCtx = lightCanvas.getContext('2d');
  }
}

function drawTerrain(ctx, camX, camY, w, h) {
  ctx.fillStyle = '#131c24';
  ctx.fillRect(0, 0, w, h);

  ctx.save();
  ctx.translate(-camX, -camY);

  // Deterministic terrain patches (mossy clearings & snowdrifts)
  const tile = 160;
  const sx = Math.floor(camX / tile) * tile;
  const sy = Math.floor(camY / tile) * tile;
  for (let gx = sx; gx < camX + w + tile; gx += tile) {
    for (let gy = sy; gy < camY + h + tile; gy += tile) {
      const hash = Math.abs(Math.sin(gx * 12.9898 + gy * 78.233) * 43758.5453) % 1;
      if (hash < 0.35) {
        ctx.fillStyle = 'rgba(30, 58, 58, 0.28)';
        ctx.beginPath();
        ctx.ellipse(gx + 60, gy + 70, 58, 36, hash * 3, 0, Math.PI * 2);
        ctx.fill();
      } else if (hash > 0.72) {
        ctx.fillStyle = 'rgba(203, 213, 225, 0.065)';
        ctx.beginPath();
        ctx.ellipse(gx + 90, gy + 50, 50, 28, hash * 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.restore();
}

function drawPineTree(ctx, x, y) {
  // Ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
  ctx.beginPath();
  ctx.ellipse(x + 7, y + 14, 24, 11, 0, 0, Math.PI * 2);
  ctx.fill();

  // Trunk
  ctx.fillStyle = '#4a2e1b';
  ctx.fillRect(x - 5, y - 4, 10, 18);

  // Layered evergreen boughs with snow-frosted tips
  const tiers = [
    { dy: -8, r: 24, col: '#0f3d26' },
    { dy: -19, r: 19, col: '#14532d' },
    { dy: -29, r: 13, col: '#166534' },
  ];
  for (const t of tiers) {
    ctx.fillStyle = t.col;
    ctx.beginPath();
    ctx.moveTo(x, y + t.dy - t.r);
    ctx.lineTo(x + t.r, y + t.dy + t.r * 0.45);
    ctx.lineTo(x - t.r, y + t.dy + t.r * 0.45);
    ctx.closePath();
    ctx.fill();

    // Snow highlight on top-left edge
    ctx.fillStyle = 'rgba(226, 232, 240, 0.25)';
    ctx.beginPath();
    ctx.moveTo(x, y + t.dy - t.r);
    ctx.lineTo(x - t.r * 0.45, y + t.dy);
    ctx.lineTo(x - 2, y + t.dy - t.r * 0.3);
    ctx.closePath();
    ctx.fill();
  }
}

function drawBoulder(ctx, x, y) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.ellipse(x + 5, y + 10, 22, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#475569';
  ctx.beginPath();
  ctx.moveTo(x - 20, y + 9);
  ctx.lineTo(x - 14, y - 13);
  ctx.lineTo(x + 4, y - 17);
  ctx.lineTo(x + 19, y - 4);
  ctx.lineTo(x + 21, y + 9);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#64748b';
  ctx.beginPath();
  ctx.moveTo(x - 14, y - 13);
  ctx.lineTo(x + 4, y - 17);
  ctx.lineTo(x + 8, y - 2);
  ctx.lineTo(x - 8, y + 1);
  ctx.closePath();
  ctx.fill();

  // Ore vein glint
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(x + 4, y - 7, 5, 3);
}

function drawMinimap(ctx, world, player, threats, w) {
  const size = 128;
  const mx = w - size - 18;
  const my = 96;
  ctx.save();
  ctx.fillStyle = 'rgba(10, 15, 24, 0.84)';
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.32)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(mx, my, size, size, 10);
  ctx.fill();
  ctx.stroke();

  const scale = size / 1400; // Local 1400x1400 radar window
  const cx = mx + size / 2;
  const cy = my + size / 2;

  ctx.beginPath();
  ctx.rect(mx + 2, my + 2, size - 4, size - 4);
  ctx.clip();

  // Structures
  for (const s of world.structures) {
    const px = cx + (s.x - player.x) * scale;
    const py = cy + (s.y - player.y) * scale;
    ctx.fillStyle = s.kind === 'campfire' ? '#f59e0b' : '#94a3b8';
    ctx.fillRect(px - 2.5, py - 2.5, 5, 5);
  }
  // Threats
  for (const t of threats) {
    const px = cx + (t.x - player.x) * scale;
    const py = cy + (t.y - player.y) * scale;
    ctx.fillStyle = t.kind === 'brute' ? '#ef4444' : '#fb7185';
    ctx.beginPath();
    ctx.arc(px, py, t.kind === 'brute' ? 4 : 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // Player center
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.arc(cx, cy, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function renderScene(ctx, world, player, threats, tick) {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  const camX = player.x - w / 2;
  const camY = player.y - h / 2;

  drawTerrain(ctx, camX, camY, w, h);

  ctx.save();
  ctx.translate(-camX, -camY);

  // World border
  ctx.strokeStyle = 'rgba(239, 68, 68, 0.35)';
  ctx.lineWidth = 4;
  ctx.strokeRect(20, 20, world.width - 40, world.height - 40);

  // Structures (Campfires & Palisades)
  for (const s of world.structures) {
    if (s.kind === 'campfire') {
      if (s.fuel > 0) {
        const glow = ctx.createRadialGradient(s.x, s.y, 12, s.x, s.y, 165);
        glow.addColorStop(0, 'rgba(249, 115, 22, 0.34)');
        glow.addColorStop(0.55, 'rgba(245, 158, 11, 0.12)');
        glow.addColorStop(1, 'rgba(245, 158, 11, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(s.x, s.y, 165, 0, Math.PI * 2);
        ctx.fill();

        ctx.beginPath();
        ctx.arc(s.x, s.y, 135, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(245, 158, 11, 0.24)';
        ctx.setLineDash([5, 5]);
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.fillStyle = '#475569';
      for (let a = 0; a < 7; a++) {
        const ang = (a / 7) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(s.x + Math.cos(ang) * 15, s.y + Math.sin(ang) * 15, 5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(s.x - 11, s.y - 6);
      ctx.lineTo(s.x + 11, s.y + 6);
      ctx.moveTo(s.x + 11, s.y - 6);
      ctx.lineTo(s.x - 11, s.y + 6);
      ctx.stroke();

      if (s.fuel > 0) {
        const flicker = Math.sin(tick * 11 + s.x) * 2.5;
        ctx.fillStyle = '#f97316';
        ctx.beginPath();
        ctx.moveTo(s.x - 10, s.y + 4);
        ctx.quadraticCurveTo(s.x, s.y - 24 - flicker, s.x + 10, s.y + 4);
        ctx.fill();
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(s.x, s.y - 3, 5.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (s.kind === 'palisade') {
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.fillRect(s.x - 21, s.y - 10, 44, 28);
      ctx.fillStyle = '#78350f';
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 2;
      ctx.fillRect(s.x - 22, s.y - 14, 44, 26);
      ctx.strokeRect(s.x - 22, s.y - 14, 44, 26);
      // Sharpened timber stakes + iron brace
      ctx.fillStyle = '#92400e';
      for (let lx = -16; lx <= 16; lx += 8) {
        ctx.beginPath();
        ctx.moveTo(s.x + lx - 3, s.y - 14);
        ctx.lineTo(s.x + lx, s.y - 21);
        ctx.lineTo(s.x + lx + 3, s.y - 14);
        ctx.fill();
      }
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(s.x - 22, s.y - 4, 44, 4);
    }
  }

  // Resource nodes
  for (const n of world.nodes) {
    if (Math.abs(n.x - player.x) > w * 0.7 || Math.abs(n.y - player.y) > h * 0.7) continue;
    if (n.kind === 'tree') drawPineTree(ctx, n.x, n.y);
    else if (n.kind === 'rock') drawBoulder(ctx, n.x, n.y);
    else {
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.beginPath();
      ctx.ellipse(n.x + 3, n.y + 8, 16, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#15803d';
      ctx.beginPath();
      ctx.arc(n.x, n.y, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f43f5e';
      for (const [bx, by] of [[-6, -4], [6, -2], [0, 6], [-3, 4], [4, -7]]) {
        ctx.beginPath();
        ctx.arc(n.x + bx, n.y + by, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Threats
  for (const t of threats) {
    if (t.telegraph > 0) {
      ctx.beginPath();
      ctx.arc(t.x, t.y, t.radius + 14 * (1 - t.telegraph / 0.42), 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.85)';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
    const ang = Math.atan2(player.y - t.y, player.x - t.x);
    ctx.save();
    ctx.translate(t.x, t.y);
    ctx.rotate(ang);
    if (t.kind === 'brute') {
      ctx.fillStyle = '#7f1d1d';
      ctx.beginPath();
      ctx.arc(0, 0, t.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2;
      ctx.stroke();
      // Ivory horns
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(6, -15);
      ctx.quadraticCurveTo(22, -18, 25, -8);
      ctx.moveTo(6, 15);
      ctx.quadraticCurveTo(22, 18, 25, 8);
      ctx.stroke();
      // Glowing ember eyes
      ctx.fillStyle = '#fde047';
      ctx.fillRect(10, -6, 4, 3);
      ctx.fillRect(10, 3, 4, 3);
    } else {
      // Wolf silhouette (tail, body, pointed ears, snout, glowing eyes)
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-16, 0);
      ctx.lineTo(-25, -4);
      ctx.stroke();

      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.ellipse(0, 0, 17, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      // Ears
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.moveTo(4, -9);
      ctx.lineTo(10, -15);
      ctx.lineTo(13, -7);
      ctx.moveTo(4, 9);
      ctx.lineTo(10, 15);
      ctx.lineTo(13, 7);
      ctx.fill();
      // Eyes
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(9, -5, 3, 3);
      ctx.fillRect(9, 2, 3, 3);
    }
    ctx.restore();
  }

  // Player (hooded ranger + axe + swing arc)
  ctx.save();
  ctx.translate(player.x, player.y);
  if (player.swingTimer > 0) {
    ctx.beginPath();
    ctx.arc(0, 0, 46, player.aim - 0.85, player.aim + 0.85);
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.85)';
    ctx.lineWidth = 7;
    ctx.stroke();
  }
  ctx.rotate(player.aim);
  // Backpack
  ctx.fillStyle = '#78350f';
  ctx.fillRect(-17, -9, 8, 18);
  // Hooded cloak
  ctx.fillStyle = player.hurtFlash > 0 ? '#ef4444' : '#0284c7';
  ctx.beginPath();
  ctx.arc(0, 0, player.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Fur hood trim
  ctx.fillStyle = '#bae6fd';
  ctx.beginPath();
  ctx.arc(3, 0, 8, 0, Math.PI * 2);
  ctx.fill();
  // Iron Axe
  ctx.strokeStyle = '#92400e';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(9, 7);
  ctx.lineTo(27, 11);
  ctx.stroke();
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(23, 5, 6, 9);
  ctx.restore();

  // Floating combat/gather labels
  ctx.font = 'bold 13px ui-monospace, monospace';
  ctx.textAlign = 'center';
  for (const f of world.floaters) {
    ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  // Night darkness & firelight cutout
  const alpha = darknessAlpha(world);
  if (alpha > 0.05) {
    ensureLightCanvas(w, h);
    lightCtx.globalCompositeOperation = 'source-over';
    lightCtx.clearRect(0, 0, w, h);
    lightCtx.fillStyle = `rgba(4, 7, 15, ${alpha.toFixed(3)})`;
    lightCtx.fillRect(0, 0, w, h);

    lightCtx.globalCompositeOperation = 'destination-out';
    const cutLight = (sx, sy, r) => {
      const g = lightCtx.createRadialGradient(sx, sy, r * 0.15, sx, sy, r);
      g.addColorStop(0, 'rgba(0,0,0,1)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      lightCtx.fillStyle = g;
      lightCtx.beginPath();
      lightCtx.arc(sx, sy, r, 0, Math.PI * 2);
      lightCtx.fill();
    };

    cutLight(w / 2, h / 2, player.torchSec > 0 ? 260 : 165);
    for (const s of world.structures) {
      if (s.kind === 'campfire' && s.fuel > 0) {
        cutLight(s.x - camX, s.y - camY, 240);
      }
    }
    ctx.drawImage(lightCanvas, 0, 0);
  }

  // Weather particles (Frostfall / Ash)
  ctx.fillStyle = world.weather === 'Ash Storm' ? 'rgba(251, 146, 60, 0.5)' : 'rgba(226, 232, 240, 0.55)';
  for (const p of world.particles) {
    ctx.globalAlpha = p.alpha;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Minimap / Threat radar
  drawMinimap(ctx, world, player, threats, w);
}
