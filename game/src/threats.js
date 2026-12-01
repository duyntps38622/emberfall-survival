// Distinct nocturnal & territorial threats: Timber Stalker (pack wolf) and Ash Brute (charger).
import { sfx } from './audio.js';
import { addFloater, isNight } from './world.js';

export function spawnThreat(world, player, kind = 'stalker') {
  const angle = world.rng() * Math.PI * 2;
  const dist = 420 + world.rng() * 160;
  const x = Math.max(80, Math.min(world.width - 80, player.x + Math.cos(angle) * dist));
  const y = Math.max(80, Math.min(world.height - 80, player.y + Math.sin(angle) * dist));
  const isBrute = kind === 'brute';
  return {
    id: `${kind}-${Math.floor(world.rng() * 1e6)}`,
    kind,
    x,
    y,
    vx: 0,
    vy: 0,
    radius: isBrute ? 21 : 15,
    hp: isBrute ? 65 : 30,
    maxHp: isBrute ? 65 : 30,
    speed: isBrute ? 92 : 128,
    damage: isBrute ? 18 : 10,
    cooldown: 0,
    telegraph: 0,
  };
}

export function updateThreats(world, player, threats, dt) {
  const night = isNight(world);
  const targetCap = night ? 5 + world.day : 2;

  if (threats.length < targetCap && world.rng() < dt * (night ? 0.65 : 0.18)) {
    const kind = night && world.rng() < 0.35 ? 'brute' : 'stalker';
    threats.push(spawnThreat(world, player, kind));
  }

  for (let i = threats.length - 1; i >= 0; i--) {
    const t = threats[i];
    if (t.hp <= 0) {
      player.inv.hide += t.kind === 'brute' ? 2 : 1;
      player.kills += 1;
      addFloater(world, t.x, t.y - 10, `+${t.kind === 'brute' ? 2 : 1} Hide`, '#f87171');
      threats.splice(i, 1);
      continue;
    }

    t.cooldown = Math.max(0, t.cooldown - dt);

    // Repel Stalkers near lit campfires
    let repelled = false;
    for (const s of world.structures) {
      if (s.kind === 'campfire' && s.fuel > 0 && t.kind === 'stalker') {
        const dFire = Math.hypot(t.x - s.x, t.y - s.y);
        if (dFire < 135) {
          const ang = Math.atan2(t.y - s.y, t.x - s.x);
          t.vx = Math.cos(ang) * t.speed * 1.1;
          t.vy = Math.sin(ang) * t.speed * 1.1;
          repelled = true;
          break;
        }
      }
      if (s.kind === 'palisade' && s.hp > 0) {
        const dWall = Math.hypot(t.x - s.x, t.y - s.y);
        if (dWall < t.radius + s.radius + 6) {
          const pushAng = Math.atan2(t.y - s.y, t.x - s.x);
          t.x = s.x + Math.cos(pushAng) * (t.radius + s.radius + 7);
          t.y = s.y + Math.sin(pushAng) * (t.radius + s.radius + 7);
          if (t.cooldown <= 0) {
            s.hp -= t.damage * 0.6;
            t.cooldown = 1.0;
          }
        }
      }
    }

    const dx = player.x - t.x;
    const dy = player.y - t.y;
    const dist = Math.hypot(dx, dy) || 1;

    if (!repelled) {
      if (dist < 62) {
        t.telegraph += dt;
        if (t.telegraph >= 0.42 && t.cooldown <= 0) {
          player.hp = Math.max(0, player.hp - t.damage);
          player.hurtFlash = 0.25;
          t.cooldown = 1.15;
          t.telegraph = 0;
          sfx.hurt();
          addFloater(world, player.x, player.y - 24, `-${t.damage} HP`, '#ef4444');
        }
      } else {
        t.telegraph = Math.max(0, t.telegraph - dt * 2);
        const chaseBoost = night ? 1.12 : 0.9;
        t.vx = (dx / dist) * t.speed * chaseBoost;
        t.vy = (dy / dist) * t.speed * chaseBoost;
      }
    }

    t.x = Math.max(40, Math.min(world.width - 40, t.x + t.vx * dt));
    t.y = Math.max(40, Math.min(world.height - 40, t.y + t.vy * dt));
  }
}

