// Screenshot scenes (?shot=cover-a|cover-b|cover-c|scan|win). Each one plays
// the real rules forward: sites are charted through completeScan so the log,
// samples, and fuel on screen are what a real survey would show, then the
// skiff is placed mid-burn and the frame is held for the camera.
import { addLog } from './survey-log.js';

function chart(state, completeScan, ids) {
  for (const id of ids) {
    const site = state.sites.find((entry) => entry.id === id);
    if (site && !site.charted) completeScan(state, site);
  }
}

function placeShip(state, x, y, angle, boosting) {
  state.ship.x = x;
  state.ship.y = y;
  state.ship.vx = Math.cos(angle) * 120;
  state.ship.vy = Math.sin(angle) * 120;
  state.ship.angle = angle;
  state.ship.thrusting = true;
  state.ship.boosting = Boolean(boosting);
  for (let i = 0; i < 22; i += 1) {
    state.particles.push({
      x: x - Math.cos(angle) * (20 + i * 7),
      y: y - Math.sin(angle) * (20 + i * 7) + Math.sin(i * 1.7) * 5,
      vx: 0, vy: 0, life: 0.9 - i * 0.03, maxLife: 0.9,
      size: 3.2 - i * 0.08, color: i % 3 ? '#ffb347' : '#7ee7dc',
    });
  }
}

export function stageShotScene(state, shot, helpers) {
  const { completeScan, showOverlay, chartedCount } = helpers;
  state.paused = true;
  if (shot === 'cover-a') {
    chart(state, completeScan, ['veyra', 'ossin', 'mothlight', 'saffra']);
    state.fuel = 132; state.hull = 91; state.day = 4;
    state.target = state.sites.find((site) => site.id === 'ember');
    placeShip(state, 1865, 1175, 0.42, true);
  } else if (shot === 'cover-b') {
    chart(state, completeScan, ['veyra', 'thale']);
    state.fuel = 118; state.hull = 100; state.day = 2;
    state.target = state.sites.find((site) => site.id === 'brumek');
    placeShip(state, 745, 1415, -0.55, false);
  } else if (shot === 'cover-c') {
    chart(state, completeScan, ['ilo', 'brumek', 'gravel']);
    state.fuel = 96; state.hull = 82; state.day = 5;
    state.target = state.sites.find((site) => site.id === 'nima');
    placeShip(state, 1705, 565, -0.18, true);
  } else if (shot === 'scan') {
    chart(state, completeScan, ['veyra', 'ossin', 'saffra', 'spire']);
    state.fuel = 104; state.hull = 88; state.day = 6;
    const nima = state.sites.find((site) => site.id === 'nima');
    state.target = nima;
    placeShip(state, nima.x - 128, nima.y + 62, -0.45, false);
    state.ship.thrusting = false;
    state.scan = { site: nima, t: 1.15, duration: 1.7 };
  } else if (shot === 'win') {
    chart(state, completeScan, ['veyra', 'ossin', 'thale', 'brumek', 'saffra', 'ilo', 'nima', 'spire', 'choir']);
    state.fuel = 58; state.hull = 76; state.day = 7;
    state.target = state.sites.find((site) => site.id === 'dock');
    placeShip(state, 640, 1545, 2.6, false);
    state.ship.thrusting = false;
    addLog(state, `Docked at Lantern with ${chartedCount(state)} wonders and ${state.samples} samples.`, 'survey complete');
    showOverlay('SURVEY COMPLETE', 'The Reach is charted',
      'The Lamprey came home with a logbook full of glass forests, singing stones, and one planet nobody had ever seen. Rating: Seasoned surveyor.',
      [['SAMPLES', state.samples], ['CHARTED', chartedCount(state)], ['DAYS', state.day], ['HULL', '76%']],
      'Fly a new survey');
  }
  const banner = document.querySelector('#mission-banner strong');
  if (banner && shot !== 'win') {
    banner.textContent = 'Chart 8 wonders · gather 20 samples · return to Lantern Dock.';
  }
}
