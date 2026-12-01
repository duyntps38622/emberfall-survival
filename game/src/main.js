// Fixed-timestep game loop + deterministic ?shot=day|night|craft screenshot hooks.
import { performCraft, RECIPES } from './crafting.js';
import { renderHud } from './hud.js';
import { createPlayer, eatBerries, updatePlayer } from './player.js';
import { renderScene } from './render.js';
import { spawnThreat, updateThreats } from './threats.js';
import { addFloater, createWorld, updateWorld } from './world.js';

const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const hudEl = document.getElementById('hud');

let world;
let player;
let threats;
let tick = 0;
let lastTime = performance.now();

const input = {
  keys: new Set(),
  mouseWorldX: 0,
  mouseWorldY: 0,
  swingPressed: false,
};

function initGame() {
  world = createWorld(42);
  player = createPlayer(world);
  threats = [];
  tick = 0;

  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (shot === 'day') {
    world.timeOfDay = 0.54; // Golden dusk transition showing rich world + campfire glow
    player.inv = { wood: 7, stone: 4, berries: 5, hide: 1 };
    player.gatheredCount = 14;
    player.craftedCount = 2;
    player.swingTimer = 0.18;
    player.aim = -0.3;
    world.structures.push({ id: 'fire-1', kind: 'campfire', x: player.x - 72, y: player.y + 34, radius: 20, hp: 60, fuel: 95 });
    world.structures.push({ id: 'wall-1', kind: 'palisade', x: player.x + 86, y: player.y - 38, radius: 24, hp: 90, fuel: 0 });
    const wolf = spawnThreat(world, player, 'stalker');
    wolf.x = player.x + 175;
    wolf.y = player.y - 60;
    threats.push(wolf);
    addFloater(world, player.x + 18, player.y - 34, '+2 Wood', '#a3e635');
  } else if (shot === 'night') {
    world.day = 2;
    world.timeOfDay = 0.76;
    world.weather = 'Ash Storm';
    player.hp = 74;
    player.hunger = 68;
    player.warmth = 84;
    player.torchSec = 45;
    player.inv = { wood: 5, stone: 3, berries: 4, hide: 3 };
    player.gatheredCount = 26;
    player.craftedCount = 3;
    player.kills = 2;
    world.structures.push({ id: 'fire-1', kind: 'campfire', x: player.x - 55, y: player.y + 24, radius: 20, hp: 60, fuel: 85 });
    world.structures.push({ id: 'wall-1', kind: 'palisade', x: player.x + 70, y: player.y - 25, radius: 24, hp: 90, fuel: 0 });
    world.structures.push({ id: 'wall-2', kind: 'palisade', x: player.x + 70, y: player.y + 25, radius: 24, hp: 90, fuel: 0 });
    const brute = spawnThreat(world, player, 'brute');
    brute.x = player.x + 145;
    brute.y = player.y - 10;
    brute.telegraph = 0.25;
    const wolf = spawnThreat(world, player, 'stalker');
    wolf.x = player.x + 180;
    wolf.y = player.y + 95;
    threats.push(brute, wolf);
  } else if (shot === 'craft') {
    world.day = 3;
    world.timeOfDay = 0.58;
    player.hp = 88;
    player.hunger = 82;
    player.warmth = 95;
    player.inv = { wood: 9, stone: 6, berries: 4, hide: 4 };
    player.gatheredCount = 38;
    player.craftedCount = 4;
    player.kills = 3;
    world.structures.push({ id: 'fire-1', kind: 'campfire', x: player.x, y: player.y + 52, radius: 20, hp: 60, fuel: 100 });
    world.structures.push({ id: 'wall-1', kind: 'palisade', x: player.x - 70, y: player.y - 30, radius: 24, hp: 90, fuel: 0 });
    world.structures.push({ id: 'wall-2', kind: 'palisade', x: player.x + 70, y: player.y - 30, radius: 24, hp: 90, fuel: 0 });
    const wolf = spawnThreat(world, player, 'stalker');
    wolf.x = player.x - 190;
    wolf.y = player.y + 85;
    threats.push(wolf);
    addFloater(world, player.x, player.y - 36, 'Built Palisade', '#cbd5e1');
  }
}

window.addEventListener('keydown', (e) => {
  input.keys.add(e.code);
  if (e.code === 'Space') input.swingPressed = true;
  if (e.code === 'KeyE') eatBerries(world, player);
  const recipe = RECIPES.find((r) => r.key === e.key);
  if (recipe) performCraft(world, player, recipe.id);
});
window.addEventListener('keyup', (e) => input.keys.delete(e.code));
canvas.addEventListener('mousemove', (e) => {
  const rect = canvas.getBoundingClientRect();
  const sx = ((e.clientX - rect.left) / rect.width) * canvas.width;
  const sy = ((e.clientY - rect.top) / rect.height) * canvas.height;
  input.mouseWorldX = player.x - canvas.width / 2 + sx;
  input.mouseWorldY = player.y - canvas.height / 2 + sy;
});
canvas.addEventListener('mousedown', () => {
  input.swingPressed = true;
});

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  const params = new URLSearchParams(window.location.search);
  const frozen = params.has('shot');

  if (!frozen && player.hp > 0) {
    tick += dt;
    updateWorld(world, dt);
    updatePlayer(world, player, input, threats, dt);
    updateThreats(world, player, threats, dt);
  }

  renderScene(ctx, world, player, threats, tick);
  renderHud(hudEl, world, player, initGame);
  requestAnimationFrame(frame);
}

initGame();
requestAnimationFrame(frame);

