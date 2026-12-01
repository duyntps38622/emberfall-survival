// Seeded procedural world, resource nodes, structures, and weather particles.

export function createRng(seed = 1337) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createWorld(seed = 42) {
  const rng = createRng(seed);
  const width = 2600;
  const height = 2600;
  const nodes = [];
  const structures = [];
  const pickups = [];
  const particles = [];

  for (let i = 0; i < 95; i++) {
    const x = 140 + rng() * (width - 280);
    const y = 140 + rng() * (height - 280);
    if (Math.hypot(x - width / 2, y - height / 2) < 130) continue;
    const roll = rng();
    if (roll < 0.48) {
      nodes.push({ id: `tree-${i}`, kind: 'tree', x, y, radius: 26, hp: 3, maxHp: 3 });
    } else if (roll < 0.78) {
      nodes.push({ id: `rock-${i}`, kind: 'rock', x, y, radius: 22, hp: 4, maxHp: 4 });
    } else {
      nodes.push({ id: `bush-${i}`, kind: 'bush', x, y, radius: 18, hp: 2, maxHp: 2 });
    }
  }

  for (let i = 0; i < 85; i++) {
    particles.push({
      x: rng() * 1280,
      y: rng() * 720,
      vx: -18 - rng() * 22,
      vy: 26 + rng() * 34,
      size: 1.5 + rng() * 2.5,
      alpha: 0.25 + rng() * 0.45,
    });
  }

  return {
    width,
    height,
    day: 1,
    timeOfDay: 0.28, // 0..1 (0.0-0.55 day, 0.55-0.65 dusk, 0.65-1.0 night)
    dayLengthSec: 75,
    weather: 'Frostfall',
    nodes,
    structures,
    pickups,
    particles,
    floaters: [],
    rng,
  };
}

export function isNight(world) {
  return world.timeOfDay >= 0.62;
}

export function darknessAlpha(world) {
  const t = world.timeOfDay;
  if (t < 0.52) return 0.04;
  if (t < 0.65) return 0.04 + ((t - 0.52) / 0.13) * 0.74;
  if (t < 0.90) return 0.78;
  return 0.78 - ((t - 0.90) / 0.10) * 0.74;
}

export function updateWorld(world, dt) {
  world.timeOfDay += dt / world.dayLengthSec;
  if (world.timeOfDay >= 1) {
    world.timeOfDay -= 1;
    world.day += 1;
    world.weather = world.day % 2 === 0 ? 'Ash Storm' : 'Frostfall';
  }

  for (const s of world.structures) {
    if (s.kind === 'campfire' && s.fuel > 0) {
      s.fuel = Math.max(0, s.fuel - dt * 0.6);
    }
  }

  for (const p of world.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.x < 0) p.x += 1280;
    if (p.y > 720) p.y -= 720;
  }

  for (let i = world.floaters.length - 1; i >= 0; i--) {
    const f = world.floaters[i];
    f.y -= 28 * dt;
    f.life -= dt;
    if (f.life <= 0) world.floaters.splice(i, 1);
  }
}

export function addFloater(world, x, y, text, color = '#fbbf24') {
  world.floaters.push({ x, y, text, color, life: 1.0 });
}

