// Layered 2D canvas renderer with dynamic night lightmap, weather, and silhouettes.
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

export function renderScene(ctx, world, player, threats, tick) {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  const camX = player.x - w / 2;
  const camY = player.y - h / 2;

  // Ground biome
  ctx.fillStyle = '#141d26';
  ctx.fillRect(0, 0, w, h);

  ctx.save();
  ctx.translate(-camX, -camY);

  // Subtle terrain grid & frost patches
  const startX = Math.floor(camX / 96) * 96;
  const startY = Math.floor(camY / 96) * 96;
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.055)';
  ctx.lineWidth = 1;
  for (let gx = startX; gx < camX + w + 96; gx += 96) {
    ctx.beginPath();
    ctx.moveTo(gx, camY);
    ctx.lineTo(gx, camY + h);
    ctx.stroke();
  }
  for (let gy = startY; gy < camY + h + 96; gy += 96) {
    ctx.beginPath();
    ctx.moveTo(camX, gy);
    ctx.lineTo(camX + w, gy);
    ctx.stroke();
  }

  // World border
  ctx.strokeStyle = 'rgba(239, 68, 68, 0.35)';
  ctx.lineWidth = 4;
  ctx.strokeRect(20, 20, world.width - 40, world.height - 40);

  // Structures (Campfires & Palisades)
  for (const s of world.structures) {
    if (s.kind === 'campfire') {
      if (s.fuel > 0) {
        ctx.beginPath();
        ctx.arc(s.x, s.y, 135, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(245, 158, 11, 0.16)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      ctx.fillStyle = '#475569';
      for (let a = 0; a < 6; a++) {
        const ang = (a / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(s.x + Math.cos(ang) * 14, s.y + Math.sin(ang) * 14, 5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(s.x - 10, s.y - 6);
      ctx.lineTo(s.x + 10, s.y + 6);
      ctx.moveTo(s.x + 10, s.y - 6);
      ctx.lineTo(s.x - 10, s.y + 6);
      ctx.stroke();

      if (s.fuel > 0) {
        const flicker = Math.sin(tick * 11 + s.x) * 2.5;
        ctx.fillStyle = '#f97316';
        ctx.beginPath();
        ctx.moveTo(s.x - 9, s.y + 4);
        ctx.quadraticCurveTo(s.x, s.y - 20 - flicker, s.x + 9, s.y + 4);
        ctx.fill();
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(s.x, s.y - 2, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (s.kind === 'palisade') {
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.fillRect(s.x - 21, s.y - 11, 44, 28);
      ctx.fillStyle = '#78350f';
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 2;
      ctx.fillRect(s.x - 22, s.y - 14, 44, 26);
      ctx.strokeRect(s.x - 22, s.y - 14, 44, 26);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(s.x - 22, s.y - 4, 44, 4);
    }
  }

  // Resource nodes
  for (const n of world.nodes) {
    if (Math.abs(n.x - player.x) > w * 0.7 || Math.abs(n.y - player.y) > h * 0.7) continue;
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.beginPath();
    ctx.ellipse(n.x + 4, n.y + 10, n.radius * 0.9, n.radius * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();

    if (n.kind === 'tree') {
      ctx.fillStyle = '#5c3a21';
      ctx.fillRect(n.x - 5, n.y - 2, 10, 14);
      ctx.fillStyle = '#14532d';
      ctx.beginPath();
      ctx.arc(n.x, n.y - 8, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#166534';
      ctx.beginPath();
      ctx.arc(n.x - 4, n.y - 13, 15, 0, Math.PI * 2);
      ctx.fill();
    } else if (n.kind === 'rock') {
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.moveTo(n.x - 18, n.y + 8);
      ctx.lineTo(n.x - 10, n.y - 15);
      ctx.lineTo(n.x + 12, n.y - 12);
      ctx.lineTo(n.x + 19, n.y + 8);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#64748b';
      ctx.beginPath();
      ctx.arc(n.x - 2, n.y - 4, 8, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#15803d';
      ctx.beginPath();
      ctx.arc(n.x, n.y, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f43f5e';
      for (const [bx, by] of [[-5, -4], [5, -2], [0, 5], [-3, 4]]) {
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
      ctx.arc(t.x, t.y, t.radius + 12 * (1 - t.telegraph / 0.42), 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.75)';
      ctx.lineWidth = 2;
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
      ctx.strokeStyle = '#fca5a5';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(8, -14);
      ctx.lineTo(22, -9);
      ctx.moveTo(8, 14);
      ctx.lineTo(22, 9);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.ellipse(0, 0, 17, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(8, -5, 3, 3);
      ctx.fillRect(8, 2, 3, 3);
    }
    ctx.restore();
  }

  // Player
  ctx.save();
  ctx.translate(player.x, player.y);
  if (player.swingTimer > 0) {
    ctx.beginPath();
    ctx.arc(0, 0, 44, player.aim - 0.75, player.aim + 0.75);
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.75)';
    ctx.lineWidth = 6;
    ctx.stroke();
  }
  ctx.rotate(player.aim);
  ctx.fillStyle = player.hurtFlash > 0 ? '#ef4444' : '#0ea5e9';
  ctx.beginPath();
  ctx.arc(0, 0, player.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Axe / Tool
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(10, 6);
  ctx.lineTo(26, 10);
  ctx.stroke();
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

    cutLight(w / 2, h / 2, player.torchSec > 0 ? 250 : 155);
    for (const s of world.structures) {
      if (s.kind === 'campfire' && s.fuel > 0) {
        cutLight(s.x - camX, s.y - camY, 225);
      }
    }
    ctx.drawImage(lightCanvas, 0, 0);
  }

  // Weather particles (Frostfall / Ash)
  ctx.fillStyle = world.weather === 'Ash Storm' ? 'rgba(251, 146, 60, 0.45)' : 'rgba(226, 232, 240, 0.55)';
  for (const p of world.particles) {
    ctx.globalAlpha = p.alpha;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}
