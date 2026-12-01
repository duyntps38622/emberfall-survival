// Inventory recipes and tactical structure crafting.
import { sfx } from './audio.js';
import { addFloater } from './world.js';

export const RECIPES = [
  { id: 'campfire', key: '1', label: 'Campfire', cost: { wood: 4, stone: 2 }, costText: '4W 2S' },
  { id: 'palisade', key: '2', label: 'Palisade', cost: { wood: 3, stone: 1 }, costText: '3W 1S' },
  { id: 'torch', key: '3', label: 'Torch', cost: { wood: 2, stone: 1 }, costText: '2W 1S' },
  { id: 'ration', key: '4', label: 'Roast', cost: { berries: 2, wood: 1 }, costText: '2B 1W' },
];

export function canCraft(inv, recipeId) {
  const recipe = RECIPES.find((r) => r.id === recipeId);
  if (!recipe) return false;
  return Object.entries(recipe.cost).every(([k, req]) => (inv[k] || 0) >= req);
}

export function performCraft(world, player, recipeId) {
  const recipe = RECIPES.find((r) => r.id === recipeId);
  if (!recipe || !canCraft(player.inv, recipeId)) return false;

  for (const [k, req] of Object.entries(recipe.cost)) {
    player.inv[k] -= req;
  }

  const placeX = player.x + Math.cos(player.aim) * 52;
  const placeY = player.y + Math.sin(player.aim) * 52;

  if (recipeId === 'campfire') {
    world.structures.push({
      id: `fire-${world.structures.length + 1}`,
      kind: 'campfire',
      x: placeX,
      y: placeY,
      radius: 20,
      hp: 60,
      fuel: 100,
    });
    addFloater(world, placeX, placeY - 16, 'Built Campfire', '#f59e0b');
  } else if (recipeId === 'palisade') {
    world.structures.push({
      id: `wall-${world.structures.length + 1}`,
      kind: 'palisade',
      x: placeX,
      y: placeY,
      radius: 24,
      hp: 90,
      fuel: 0,
    });
    addFloater(world, placeX, placeY - 16, 'Built Palisade', '#cbd5e1');
  } else if (recipeId === 'torch') {
    player.torchSec = Math.min(120, player.torchSec + 60);
    addFloater(world, player.x, player.y - 22, '+60s Torch', '#fbbf24');
  } else if (recipeId === 'ration') {
    player.hp = Math.min(100, player.hp + 25);
    player.hunger = Math.min(100, player.hunger + 35);
    addFloater(world, player.x, player.y - 22, '+25 HP +35 Food', '#34d399');
  }

  player.craftedCount += 1;
  sfx.craft();
  return true;
}

