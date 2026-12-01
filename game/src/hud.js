// Diegetic HUD: Health, Hunger, Warmth, Day/Night Clock, Inventory, Crafting, and Game Over.
import { canCraft, performCraft, RECIPES } from './crafting.js';
import { isNight } from './world.js';

export function renderHud(hudEl, world, player, onRestart) {
  const phaseLabel = isNight(world) ? 'NIGHT (THREATS ACTIVE)' : world.timeOfDay > 0.52 ? 'DUSK' : 'DAYLIGHT';
  const invEntries = [
    ['Wood', player.inv.wood],
    ['Stone', player.inv.stone],
    ['Berries', player.inv.berries],
    ['Hide', player.inv.hide],
  ];

  hudEl.innerHTML = `
    <div class="hud-top">
      <div class="vitals-card">
        <div class="bar-row"><span>HEALTH</span><div class="bar-track"><div class="bar-fill fill-hp" style="width:${Math.round(player.hp)}%"></div></div><span>${Math.round(player.hp)}</span></div>
        <div class="bar-row"><span>HUNGER</span><div class="bar-track"><div class="bar-fill fill-hunger" style="width:${Math.round(player.hunger)}%"></div></div><span>${Math.round(player.hunger)}</span></div>
        <div class="bar-row"><span>WARMTH</span><div class="bar-track"><div class="bar-fill fill-warmth" style="width:${Math.round(player.warmth)}%"></div></div><span>${Math.round(player.warmth)}</span></div>
      </div>
      <div class="clock-card">
        <div class="clock-day">DAY ${world.day} · ${phaseLabel}</div>
        <div class="clock-sub">${world.weather} · Gathered ${player.gatheredCount} · Built ${player.craftedCount} · Slain ${player.kills}</div>
        <div class="clock-sub">WASD Move · Click/Space Strike · E Eat Berry · 1-4 Craft</div>
      </div>
    </div>
    <div class="hud-bottom">
      <div class="inv-card">
        <div class="inv-grid">
          ${invEntries.map(([k, v]) => `<div class="slot"><div class="slot-name">${k}</div><div class="slot-qty">${v}</div></div>`).join('')}
        </div>
      </div>
      <div class="craft-card">
        <div class="craft-row">
          ${RECIPES.map((r) => {
            const ok = canCraft(player.inv, r.id);
            return `<button type="button" class="craft-btn ${ok ? 'ready' : ''}" data-craft="${r.id}" ${ok ? '' : 'disabled'}><div class="craft-title">[${r.key}] ${r.label}</div><div class="craft-cost">${r.costText}</div></button>`;
          }).join('')}
        </div>
      </div>
    </div>
  `;

  hudEl.querySelectorAll('[data-craft]').forEach((btn) => {
    btn.addEventListener('click', () => {
      performCraft(world, player, btn.getAttribute('data-craft'));
    });
  });

  if (player.hp <= 0) {
    const end = document.createElement('div');
    end.className = 'overlay-end';
    end.innerHTML = `
      <div class="end-box">
        <h2>FROZEN IN THE DARK</h2>
        <p>Survived ${world.day} day(s) · Gathered ${player.gatheredCount} · Built ${player.craftedCount} · Slain ${player.kills}</p>
        <button type="button" class="btn-restart" id="btn-restart">Play Again</button>
      </div>
    `;
    hudEl.appendChild(end);
    end.querySelector('#btn-restart')?.addEventListener('click', onRestart);
  }
}

