// Discoveries: what a finished scan pays, what it writes in the log, and the
// special finds that change the next move (bigger tanks, a hidden planet).
import { GOAL } from './world-data.js';

export function makeLog() {
  return [];
}

export function addLog(state, text, gain, warn = false) {
  state.log.unshift({ text, gain: gain || '', warn, day: state.day });
  if (state.log.length > 30) state.log.length = 30;
}

export function chartedCount(state) {
  return state.sites.filter((site) => site.charted).length;
}

export function objectiveText(state) {
  const charted = chartedCount(state);
  if (charted >= GOAL.charted && state.samples >= GOAL.samples) {
    return 'Survey full. Bring it home to Lantern Dock.';
  }
  if (!state.choirRevealed && charted >= 3) {
    return 'A signal repeats from the dark. Find the Signal Spire.';
  }
  return `Chart ${GOAL.charted} wonders and gather ${GOAL.samples} samples.`;
}

/**
 * Record a completed scan of a site. Returns a short toast line.
 * Repeatable scoops (gas giant, comet) pay fuel on a cooldown instead.
 */
export function completeScan(state, site) {
  if (site.charted && site.scoop) {
    const fuel = Math.min(state.maxFuel - state.fuel, 46);
    state.fuel += fuel;
    site.cooldown = 26;
    addLog(state, `${site.short}: scoop pass gathered clean fuel from the ${site.kind === 'gas' ? 'rings' : 'tail'}.`, `+${Math.round(fuel)} fuel`);
    return `+${Math.round(fuel)} fuel scooped`;
  }
  site.charted = true;
  state.samples += site.samples;
  let gain = `+${site.samples} samples`;
  if (site.effect === 'tanks') {
    state.maxFuel += 40;
    state.fuel += 40;
    gain += ' · tanks +40';
  }
  if (site.effect === 'signal' || (chartedCount(state) >= 4 && !state.choirRevealed)) {
    revealChoir(state);
    gain += ' · signal traced';
  }
  if (site.scoop) {
    const fuel = Math.min(state.maxFuel - state.fuel, 46);
    state.fuel += fuel;
    site.cooldown = 26;
    gain += ` · +${Math.round(fuel)} fuel`;
  }
  addLog(state, site.log, gain);
  return `${site.short} charted · +${site.samples} samples`;
}

export function revealChoir(state) {
  if (state.choirRevealed) return;
  state.choirRevealed = true;
  const choir = state.sites.find((site) => site.id === 'choir');
  if (choir) choir.hidden = false;
  addLog(state, 'Triangulation: the answering signal comes from The Quiet Choir, far north-east.', 'new planet', false);
}
