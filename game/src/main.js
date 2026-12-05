// The Lantern Reach: game state, input, and the main loop that ties thrust,
// scanning, hazards, and the win condition together.
import { SITES, WORLD, GOAL, scanRadius, siteById } from './world-data.js';
import { makeShip, stepShip, speedOf, distanceTo } from './ship-physics.js';
import { addLog, chartedCount, completeScan, objectiveText } from './survey-log.js';
import { renderWorld, VIEW } from './render-world.js';
import { renderHud, showToast, showOverlay, hideOverlay } from './render-hud.js';
import { playScanPing, playDiscovery, playThud, playClick, playWin, setMuted, isMuted } from './audio.js';
import { stageShotScene } from './shots.js';

const canvas = document.getElementById('map');
const ctx = canvas.getContext('2d');
const keys = new Set();
let mouse = null;
let state = null;
let lastTime = performance.now();
let elapsed = 0;

export function makeAsteroids() {
  const rocks = [];
  for (let i = 0; i < 26; i += 1) {
    const angle = (i / 26) * Math.PI * 2;
    const radius = 120 + (i % 5) * 55;
    rocks.push({
      x: 1920 + Math.cos(angle) * radius * 1.5,
      y: 430 + Math.sin(angle) * radius * 0.72,
      vx: Math.cos(angle + 1.57) * (14 + (i % 4) * 5),
      vy: Math.sin(angle + 1.57) * (10 + (i % 3) * 5),
      r: 9 + (i % 4) * 4,
      rot: i * 0.7,
      seed: i + 3,
    });
  }
  return rocks;
}

export function newGame() {
  const sites = SITES.map((site) => ({ ...site, charted: false, cooldown: 0, near: false }));
  const dock = sites.find((site) => site.id === 'dock');
  const fresh = {
    sites,
    ship: makeShip(dock.x + 150, dock.y - 90),
    cam: { x: 0, y: 0 },
    target: sites.find((site) => site.id === 'veyra'),
    fuel: 150, maxFuel: 180, hull: 100, samples: 0, day: 1, dayTimer: 0,
    log: [], particles: [], asteroids: makeAsteroids(), events: [],
    autopilot: false, scan: null, paused: false, over: false, tow: false,
    choirRevealed: false, shake: 0, flareTimer: 0, startedAt: elapsed,
  };
  fresh.ship.vx = 55;
  fresh.ship.vy = -38;
  addLog(fresh, 'Day 1: cast off from Lantern Dock. Veyra plotted, 150 fuel aboard.', 'survey open');
  return fresh;
}

function burst(x, y, color, count, power) {
  for (let i = 0; i < count; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    const speed = power * (0.3 + Math.random() * 0.7);
    state.particles.push({
      x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
      life: 0.9, maxLife: 0.9, size: 2 + Math.random() * 2.6, color,
    });
  }
}

export function startScan() {
  if (state.over || state.scan) return;
  const target = state.target;
  if (target.id === 'dock') { showToast('Lantern Dock is home, not a scan target'); return; }
  if (target.charted && !target.scoop) { showToast(`${target.short} is already charted`); return; }
  if (target.cooldown > 0) { showToast(`Scoop recharging, ${Math.ceil(target.cooldown)}s`); return; }
  if (distanceTo(state.ship, target) > scanRadius(target)) {
    showToast(`Too far to scan ${target.short}, enter the dashed ring`);
    return;
  }
  if (speedOf(state.ship) > 95) { showToast('Too fast to scan, brake with SPACE'); return; }
  state.scan = { site: target, t: 0, duration: 1.7 };
  state.autopilot = false;
  playScanPing();
}

function finishScan() {
  const site = state.scan.site;
  state.scan = null;
  const toast = completeScan(state, site);
  burst(site.x, site.y, '#7dffd4', 34, 150);
  burst(state.ship.x, state.ship.y, '#ffc857', 16, 90);
  showToast(toast);
  playDiscovery();
  const banner = document.querySelector('#mission-banner strong');
  banner.textContent = objectiveText(state);
}

function towHome(reason) {
  state.over = true;
  state.tow = true;
  const lost = Math.min(4, state.samples);
  state.samples -= lost;
  addLog(state, `${reason} A tow hauled the Lamprey home.`, lost ? `-${lost} samples` : 'no samples lost', true);
  showOverlay('TOWED HOME', 'The Reach keeps its secrets',
    `${reason} The dock crew patched the hull and refilled the tanks, but the tow fee came out of your samples. The chart so far is safe in the log.`,
    [['SAMPLES', state.samples], ['CHARTED', chartedCount(state)], ['DAY', state.day]],
    'Cast off again');
  playThud();
}

function resumeFromTow() {
  const dock = state.sites.find((site) => site.id === 'dock');
  state.ship = makeShip(dock.x + 150, dock.y - 90);
  state.fuel = Math.max(state.fuel, 90);
  state.hull = 100;
  state.over = false;
  state.tow = false;
  state.autopilot = false;
  state.scan = null;
  hideOverlay();
  showToast('Patched, refuelled, cast off');
}

function checkWin() {
  const dock = state.sites.find((site) => site.id === 'dock');
  if (chartedCount(state) < GOAL.charted || state.samples < GOAL.samples) return;
  if (distanceTo(state.ship, dock) > scanRadius(dock)) return;
  state.over = true;
  const days = state.day;
  const rating = days <= 5 ? 'Master cartographer' : days <= 8 ? 'Seasoned surveyor' : 'Stubborn explorer';
  addLog(state, `Docked at Lantern with ${chartedCount(state)} wonders and ${state.samples} samples.`, 'survey complete');
  showOverlay('SURVEY COMPLETE', 'The Reach is charted',
    `The Lamprey came home with a logbook full of glass forests, singing stones, and one planet nobody had ever seen. Rating: ${rating}.`,
    [['SAMPLES', state.samples], ['CHARTED', chartedCount(state)], ['DAYS', days], ['HULL', `${Math.ceil(state.hull)}%`]],
    'Fly a new survey');
  playWin();
}

function stepHazards(dt) {
  const ship = state.ship;
  for (const rock of state.asteroids) {
    rock.x += rock.vx * dt;
    rock.y += rock.vy * dt;
    rock.rot += dt * 0.5;
    const dx = rock.x - 1920;
    const dy = (rock.y - 430) / 0.72;
    if (Math.hypot(dx, dy) > 430) { rock.vx *= -1; rock.vy *= -1; }
    const dist = Math.hypot(rock.x - ship.x, rock.y - ship.y);
    if (dist < rock.r + 17 && ship.invuln <= 0) {
      state.hull -= 9;
      ship.invuln = 1.1;
      state.shake = 7;
      const push = 150 / Math.max(20, dist);
      ship.vx += (ship.x - rock.x) * push * 0.4;
      ship.vy += (ship.y - rock.y) * push * 0.4;
      burst(ship.x, ship.y, '#ff9d5c', 18, 130);
      addLog(state, 'Asteroid strike in the Gravel Choir. Plating held.', '-9 hull', true);
      showToast('Asteroid strike, hull -9');
      playThud();
    }
  }
  const ember = state.sites.find((site) => site.id === 'ember');
  if (distanceTo(ship, ember) < 190) {
    state.flareTimer += dt;
    if (state.flareTimer > 1) {
      state.flareTimer = 0;
      state.hull -= 3;
      showToast('Ember is cooking the hull, pull away');
    }
  } else {
    state.flareTimer = 0;
  }
  for (const site of state.sites) {
    if (site.cooldown > 0) site.cooldown -= dt;
    site.near = !site.hidden && distanceTo(ship, site) < scanRadius(site) + 130;
  }
}

function readInput() {
  const input = { x: 0, y: 0, boost: keys.has('shift'), brake: keys.has(' ') };
  if (keys.has('a') || keys.has('arrowleft')) input.x -= 1;
  if (keys.has('d') || keys.has('arrowright')) input.x += 1;
  if (keys.has('w') || keys.has('arrowup')) input.y -= 1;
  if (keys.has('s') || keys.has('arrowdown')) input.y += 1;
  if (mouse && !input.x && !input.y) {
    const dx = mouse.x + state.cam.x - state.ship.x;
    const dy = mouse.y + state.cam.y - state.ship.y;
    if (Math.hypot(dx, dy) > 26) { input.x = dx; input.y = dy; }
  }
  if ((input.x || input.y) && state.autopilot) state.autopilot = false;
  return input;
}

function update(dt) {
  if (state.paused || state.over) return;
  const burn = stepShip(state, readInput(), dt);
  state.fuel = Math.max(0, state.fuel - burn);
  for (const event of state.events.splice(0)) {
    if (event.type === 'arrived') showToast(`Arrived at ${state.target.short}, slow and scan with E`);
  }
  if (state.ship.thrusting && Math.random() < 0.75) {
    const back = state.ship.angle + Math.PI;
    state.particles.push({
      x: state.ship.x + Math.cos(back) * 18, y: state.ship.y + Math.sin(back) * 18,
      vx: Math.cos(back) * 60 + state.ship.vx * 0.3, vy: Math.sin(back) * 60 + state.ship.vy * 0.3,
      life: 0.55, maxLife: 0.55, size: 2.4, color: state.ship.boosting ? '#7ee7dc' : '#ffb347',
    });
  }
  for (const particle of state.particles) {
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.life -= dt;
  }
  state.particles = state.particles.filter((particle) => particle.life > 0);
  stepHazards(dt);
  if (state.scan) {
    state.scan.t += dt;
    if (distanceTo(state.ship, state.scan.site) > scanRadius(state.scan.site) + 60) {
      state.scan = null;
      showToast('Scan lost, you drifted out of range');
    } else if (state.scan.t >= state.scan.duration) {
      finishScan();
    }
  }
  state.dayTimer += dt;
  if (state.dayTimer >= 45) {
    state.dayTimer = 0;
    state.day += 1;
    addLog(state, `Day ${state.day} in the Reach. Fuel ${Math.ceil(state.fuel)}, samples ${state.samples}.`, '');
  }
  if (state.hull <= 0) towHome('The hull gave out.');
  else if (state.fuel <= 0 && speedOf(state.ship) < 22
    && distanceTo(state.ship, state.sites.find((site) => site.id === 'dock')) > scanRadius(siteById('dock'))) {
    towHome('The tanks ran dry far from home.');
  }
  checkWin();
}

function updateCamera() {
  const targetX = state.ship.x - VIEW.width / 2 + state.ship.vx * 0.35;
  const targetY = state.ship.y - VIEW.height / 2 + state.ship.vy * 0.35;
  state.cam.x += (targetX - state.cam.x) * 0.08;
  state.cam.y += (targetY - state.cam.y) * 0.08;
  state.cam.x = Math.min(WORLD.width - VIEW.width + 160, Math.max(-160, state.cam.x));
  state.cam.y = Math.min(WORLD.height - VIEW.height + 160, Math.max(-160, state.cam.y));
  if (state.shake > 0) {
    state.cam.x += (Math.random() - 0.5) * state.shake;
    state.cam.y += (Math.random() - 0.5) * state.shake;
    state.shake *= 0.86;
    if (state.shake < 0.3) state.shake = 0;
  }
}

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  elapsed += dt;
  update(dt);
  updateCamera();
  renderWorld(ctx, state, elapsed);
  renderHud(state);
  requestAnimationFrame(frame);
}

function fitStage() {
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
  document.getElementById('stage').style.transform = `scale(${scale})`;
}

function selectSite(site) {
  if (!site || site.hidden) return;
  state.target = site;
  playClick();
  showToast(`Course plotted: ${site.short}`);
}

canvas.addEventListener('pointerdown', (event) => {
  const rect = canvas.getBoundingClientRect();
  const scaleX = VIEW.width / rect.width;
  const scaleY = VIEW.height / rect.height;
  const wx = (event.clientX - rect.left) * scaleX + state.cam.x;
  const wy = (event.clientY - rect.top) * scaleY + state.cam.y;
  let best = null;
  let bestDist = 1e9;
  for (const site of state.sites) {
    if (site.hidden) continue;
    const dist = Math.hypot(site.x - wx, site.y - wy);
    if (dist < Math.max(70, site.r + 34) && dist < bestDist) { best = site; bestDist = dist; }
  }
  if (best) {
    selectSite(best);
  } else {
    mouse = { x: (event.clientX - rect.left) * scaleX, y: (event.clientY - rect.top) * scaleY };
  }
});
canvas.addEventListener('pointermove', (event) => {
  if (!mouse) return;
  const rect = canvas.getBoundingClientRect();
  mouse = {
    x: (event.clientX - rect.left) * (VIEW.width / rect.width),
    y: (event.clientY - rect.top) * (VIEW.height / rect.height),
  };
});
window.addEventListener('pointerup', () => { mouse = null; });

function toggleAutopilot() {
  if (state.over) return;
  state.autopilot = !state.autopilot;
  showToast(state.autopilot ? `Autopilot engaged for ${state.target.short}` : 'Autopilot off, you have the helm');
  playClick();
}

function restart() {
  state = newGame();
  hideOverlay();
  document.getElementById('help').hidden = true;
  showToast('New survey, cast off from Lantern Dock');
}

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
  keys.add(key);
  if (event.repeat) return;
  if (key === 'e') startScan();
  else if (key === 't') toggleAutopilot();
  else if (key === 'p') { state.paused = !state.paused; showToast(state.paused ? 'Paused' : 'Under way'); }
  else if (key === 'h') document.getElementById('help').hidden = !document.getElementById('help').hidden;
  else if (key === 'm') { setMuted(!isMuted()); document.getElementById('sound-btn').textContent = isMuted() ? 'Sound off (M)' : 'Sound on (M)'; }
  else if (key === 'r') restart();
});
window.addEventListener('keyup', (event) => keys.delete(event.key.toLowerCase()));
window.addEventListener('resize', fitStage);

document.getElementById('scan-btn').addEventListener('click', startScan);
document.getElementById('autopilot-btn').addEventListener('click', toggleAutopilot);
document.getElementById('help-btn').addEventListener('click', () => { document.getElementById('help').hidden = false; });
document.getElementById('help-close').addEventListener('click', () => { document.getElementById('help').hidden = true; });
document.getElementById('pause-btn').addEventListener('click', () => { state.paused = !state.paused; showToast(state.paused ? 'Paused' : 'Under way'); });
document.getElementById('restart-btn').addEventListener('click', restart);
document.getElementById('sound-btn').addEventListener('click', () => {
  setMuted(!isMuted());
  document.getElementById('sound-btn').textContent = isMuted() ? 'Sound off (M)' : 'Sound on (M)';
});
document.getElementById('overlay-button').addEventListener('click', () => {
  if (state.tow) resumeFromTow();
  else restart();
});

state = newGame();
fitStage();
const shot = new URLSearchParams(window.location.search).get('shot');
if (shot) stageShotScene(state, shot, { completeScan, showOverlay, chartedCount });
updateCamera();
state.cam.x = Math.min(WORLD.width - VIEW.width + 160, Math.max(-160, state.ship.x - VIEW.width / 2));
state.cam.y = Math.min(WORLD.height - VIEW.height + 160, Math.max(-160, state.ship.y - VIEW.height / 2));
renderWorld(ctx, state, 12);
renderHud(state);
requestAnimationFrame(frame);

// A small handle for automated play-testing; harmless in normal play.
window.__lanternReach = {
  get state() { return state; },
  startScan, restart, toggleAutopilot,
  select(id) { selectSite(state.sites.find((site) => site.id === id)); },
};
