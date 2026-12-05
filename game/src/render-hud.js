// The instrument panel: resource figures, the plotted course card, and the
// survey log. DOM updates only when a value actually changes.
import { GOAL, scanRadius } from './world-data.js';
import { distanceTo, estimateFuel, speedOf } from './ship-physics.js';
import { chartedCount } from './survey-log.js';

const el = (id) => document.getElementById(id);
const cache = new Map();

function setText(id, value) {
  const text = String(value);
  if (cache.get(id) === text) return;
  cache.set(id, text);
  el(id).textContent = text;
}

export function showToast(text) {
  const toast = el('toast');
  toast.textContent = text;
  toast.classList.add('show');
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove('show'), 2600);
}

export function renderHud(state) {
  setText('fuel-num', Math.ceil(state.fuel));
  setText('hull-num', Math.max(0, Math.ceil(state.hull)));
  setText('samples-num', state.samples);
  setText('charted-num', chartedCount(state));
  setText('day-num', state.day);
  const fuelBar = el('fuel-bar');
  const fuelPct = `${Math.max(0, Math.min(100, (state.fuel / state.maxFuel) * 100))}%`;
  if (cache.get('fuel-bar') !== fuelPct) {
    cache.set('fuel-bar', fuelPct);
    fuelBar.style.width = fuelPct;
  }
  document.querySelector('.fuel-chip .chip-max').textContent = `/ ${state.maxFuel}`;
  document.querySelectorAll('.chip-max')[2].textContent = `/ ${GOAL.samples}`;
  document.querySelectorAll('.chip-max')[3].textContent = `/ ${GOAL.charted}`;

  const target = state.target;
  setText('target-name', target.name);
  setText('target-desc', target.desc);
  setText('target-dist', Math.round(distanceTo(state.ship, target)));
  setText('target-fuel', estimateFuel(state.ship, target));
  setText('target-yield', target.charted && target.scoop ? 'fuel scoop' : target.yieldText);
  const autopilotBtn = el('autopilot-btn');
  autopilotBtn.textContent = state.autopilot ? 'Autopilot ON (T)' : 'Autopilot (T)';
  autopilotBtn.classList.toggle('engaged', state.autopilot);

  const dist = distanceTo(state.ship, target);
  const speed = speedOf(state.ship);
  let status;
  if (state.scan) status = `Scanning ${state.scan.site.short}… hold position.`;
  else if (target.id === 'dock') status = 'Dock by flying into the lantern ring.';
  else if (target.charted && !target.scoop) status = 'Already charted. Plot a course somewhere new.';
  else if (target.cooldown > 0) status = `Scoop recharging: ${Math.ceil(target.cooldown)}s.`;
  else if (dist > scanRadius(target)) status = `Fly into the dashed scan ring (${Math.round(dist - scanRadius(target))} to go).`;
  else if (speed > 95) status = `Too fast to scan (${Math.round(speed)}). Brake with SPACE.`;
  else status = 'In range and slow enough. Press E to scan.';
  setText('scan-status', status);
  el('scan-btn').disabled = Boolean(state.scan) || target.id === 'dock'
    || (target.charted && !target.scoop) || target.cooldown > 0;

  const logKey = state.log.map((entry) => entry.text).join('|');
  if (cache.get('log') !== logKey) {
    cache.set('log', logKey);
    const list = el('log-list');
    list.innerHTML = '';
    for (const entry of state.log.slice(0, 4)) {
      const item = document.createElement('li');
      if (entry.warn) item.className = 'warn';
      const text = document.createElement('span');
      text.textContent = entry.text;
      item.appendChild(text);
      if (entry.gain) {
        const gain = document.createElement('span');
        gain.className = 'gain';
        gain.textContent = ` ${entry.gain}`;
        item.appendChild(gain);
      }
      list.appendChild(item);
    }
    setText('log-count', `${state.log.length} ${state.log.length === 1 ? 'entry' : 'entries'}`);
  }
}

export function showOverlay(kicker, title, body, stats, buttonText) {
  el('overlay-kicker').textContent = kicker;
  el('overlay-title').textContent = title;
  el('overlay-body').textContent = body;
  const statsEl = el('overlay-stats');
  statsEl.innerHTML = '';
  for (const [label, value] of stats) {
    const cell = document.createElement('span');
    const big = document.createElement('b');
    big.textContent = value;
    cell.appendChild(big);
    cell.appendChild(document.createTextNode(label));
    statsEl.appendChild(cell);
  }
  el('overlay-button').textContent = buttonText;
  el('overlay').hidden = false;
}

export function hideOverlay() {
  el('overlay').hidden = true;
}
