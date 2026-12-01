// Player state, movement, harvesting, eating, and melee combat.
import { sfx } from './audio.js';
import { addFloater, isNight } from './world.js';

export function createPlayer(world) {
  return {
    x: world.width / 2,
    y: world.height / 2,
    radius: 15,
    aim: 0,
    hp: 100,
    hunger: 92,
    warmth: 88,
    torchSec: 0,
    swingTimer: 0,
    swingCooldown: 0,
    hurtFlash: 0,
    kills: 0,
    gatheredCount: 0,
    craftedCount: 0,
    inv: { wood: 3, stone: 2, berries: 2, hide: 0 },
  };
}

export function swingAction(world, player, threats) {
  if (player.swingCooldown > 0) return;
  player.swingTimer = 0.22;
  player.swingCooldown = 0.34;
  sfx.chop();

  const hitX = player.x + Math.cos(player.aim) * 44;
  const hitY = player.y + Math.sin(player.aim) * 44;

  // Hit threats first
  for (const t of threats) {
    if (Math.hypot(t.x - hitX, t.y - hitY) <= t.radius + 32) {
      t.hp -= 16;
      const pushAng = Math.atan2(t.y - player.y, t.x - player.x);
      t.x += Math.cos(pushAng) * 22;
      t.y += Math.sin(pushAng) * 22;
      addFloater(world, t.x, t.y - 14, '-16', '#fde047');
    }
  }

  // Harvest resource nodes
  for (let i = world.nodes.length - 1; i >= 0; i--) {
    const n = world.nodes[i];
    if (Math.hypot(n.x - hitX, n.y - hitY) <= n.radius + 32) {
      n.hp -= 1;
      if (n.kind === 'tree') {
        player.inv.wood += 2;
        addFloater(world, n.x, n.y - 14, '+2 Wood', '#a3e635');
      } else if (n.kind === 'rock') {
        player.inv.stone += 2;
        addFloater(world, n.x, n.y - 14, '+2 Stone', '#cbd5e1');
      } else {
        player.inv.berries += 2;
        addFloater(world, n.x, n.y - 14, '+2 Berries', '#f472b6');
      }
      player.gatheredCount += 2;
      sfx.pickup();
      if (n.hp <= 0) world.nodes.splice(i, 1);
    }
  }
}

export function eatBerries(world, player) {
  if (player.inv.berries <= 0) return false;
  player.inv.berries -= 1;
  player.hunger = Math.min(100, player.hunger + 22);
  player.hp = Math.min(100, player.hp + 8);
  sfx.pickup();
  addFloater(world, player.x, player.y - 20, '+22 Food', '#34d399');
  return true;
}

export function updatePlayer(world, player, input, threats, dt) {
  let mx = 0;
  let my = 0;
  if (input.keys.has('KeyW') || input.keys.has('ArrowUp')) my -= 1;
  if (input.keys.has('KeyS') || input.keys.has('ArrowDown')) my += 1;
  if (input.keys.has('KeyA') || input.keys.has('ArrowLeft')) mx -= 1;
  if (input.keys.has('KeyD') || input.keys.has('ArrowRight')) mx += 1;

  const sprinting = input.keys.has('ShiftLeft') || input.keys.has('ShiftRight');
  const speed = sprinting ? 235 : 168;
  const len = Math.hypot(mx, my);
  if (len > 0) {
    player.x = Math.max(36, Math.min(world.width - 36, player.x + (mx / len) * speed * dt));
    player.y = Math.max(36, Math.min(world.height - 36, player.y + (my / len) * speed * dt));
  }

  player.aim = Math.atan2(input.mouseWorldY - player.y, input.mouseWorldX - player.x);
  player.swingTimer = Math.max(0, player.swingTimer - dt);
  player.swingCooldown = Math.max(0, player.swingCooldown - dt);
  player.hurtFlash = Math.max(0, player.hurtFlash - dt);
  player.torchSec = Math.max(0, player.torchSec - dt);

  if (input.swingPressed) {
    swingAction(world, player, threats);
    input.swingPressed = false;
  }

  // Hunger & Warmth survival drain
  player.hunger = Math.max(0, player.hunger - dt * (sprinting && len > 0 ? 1.45 : 0.75));
  let nearFire = false;
  for (const s of world.structures) {
    if (s.kind === 'campfire' && s.fuel > 0 && Math.hypot(player.x - s.x, player.y - s.y) < 165) {
      nearFire = true;
      break;
    }
  }
  const night = isNight(world);
  if (nearFire || player.torchSec > 0) {
    player.warmth = Math.min(100, player.warmth + dt * (nearFire ? 14 : 4));
  } else {
    player.warmth = Math.max(0, player.warmth - dt * (night ? 3.2 : 0.9));
  }

  if (player.hunger <= 0 || player.warmth <= 0) {
    player.hp = Math.max(0, player.hp - dt * 4.5);
  }
}

