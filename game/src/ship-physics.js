// How the skiff moves: thrust, drift, boost, brake, planet gravity, and the
// autopilot that trades fuel for a safe arrival. No drawing happens here.
import { WORLD, scanRadius } from './world-data.js';

export const SHIP = {
  thrust: 240, boostThrust: 430, maxSpeed: 330, drag: 0.12,
  fuelPerSecond: 3.4, boostFuelPerSecond: 8.5, autopilotFuelPerSecond: 5.2,
};

export function makeShip(x, y) {
  return { x, y, vx: 0, vy: 0, angle: -0.6, thrusting: false, boosting: false, invuln: 0 };
}

export function speedOf(ship) {
  return Math.hypot(ship.vx, ship.vy);
}

export function distanceTo(ship, site) {
  return Math.hypot(site.x - ship.x, site.y - ship.y);
}

/** Rough fuel a plotted course should cost, shown before the player commits. */
export function estimateFuel(ship, site) {
  const dist = Math.max(0, distanceTo(ship, site) - scanRadius(site) * 0.6);
  return Math.max(2, Math.round(dist / 46));
}

function applyGravity(state, dt) {
  const ship = state.ship;
  for (const site of state.sites) {
    if (site.r < 50) continue;
    const dx = site.x - ship.x;
    const dy = site.y - ship.y;
    const dist = Math.max(90, Math.hypot(dx, dy));
    if (dist > 340) continue;
    const pull = Math.min(46, (site.r * site.r * 9) / (dist * dist));
    ship.vx += (dx / dist) * pull * dt;
    ship.vy += (dy / dist) * pull * dt;
  }
}

function autopilotVector(state) {
  const ship = state.ship;
  const target = state.target;
  const dx = target.x - ship.x;
  const dy = target.y - ship.y;
  const dist = Math.hypot(dx, dy);
  const stopAt = scanRadius(target) * 0.72;
  if (dist < stopAt) {
    if (speedOf(ship) < 16) return null;
    const brake = speedOf(ship) || 1;
    return { x: -ship.vx / brake, y: -ship.vy / brake, arrived: true };
  }
  const wanted = Math.min(250, Math.max(55, (dist - stopAt) * 0.55));
  const dvx = (dx / (dist || 1)) * wanted - ship.vx;
  const dvy = (dy / (dist || 1)) * wanted - ship.vy;
  const dv = Math.hypot(dvx, dvy);
  if (dv < 14) return { x: 0, y: 0, coasting: true };
  return { x: dvx / dv, y: dvy / dv, arrived: dist < stopAt };
}

/**
 * Advance the ship one step. input is {x, y, boost, brake} with x/y in -1..1.
 * Returns the fuel burned this step so the caller can charge the tanks.
 */
export function stepShip(state, input, dt) {
  const ship = state.ship;
  let burn = 0;
  ship.thrusting = false;
  ship.boosting = false;
  const hasFuel = state.fuel > 0;
  let ax = 0;
  let ay = 0;

  if (state.autopilot && hasFuel) {
    const steer = autopilotVector(state);
    if (!steer) {
      state.autopilot = false;
      state.events.push({ type: 'arrived' });
    } else if (!steer.coasting) {
      ax = steer.x * SHIP.thrust * 1.15;
      ay = steer.y * SHIP.thrust * 1.15;
      burn = SHIP.autopilotFuelPerSecond * dt;
      ship.thrusting = true;
      ship.angle = Math.atan2(steer.y, steer.x);
    }
  } else if ((input.x || input.y) && hasFuel) {
    const len = Math.hypot(input.x, input.y) || 1;
    const power = input.boost ? SHIP.boostThrust : SHIP.thrust;
    ax = (input.x / len) * power;
    ay = (input.y / len) * power;
    burn = (input.boost ? SHIP.boostFuelPerSecond : SHIP.fuelPerSecond) * dt;
    ship.thrusting = true;
    ship.boosting = Boolean(input.boost);
    ship.angle = Math.atan2(input.y, input.x);
  } else if (input.brake && hasFuel && speedOf(ship) > 4) {
    ax = -ship.vx * 2.4;
    ay = -ship.vy * 2.4;
    burn = 1.6 * dt;
    ship.thrusting = true;
    ship.angle = Math.atan2(-ship.vy, -ship.vx);
  }

  ship.vx += ax * dt;
  ship.vy += ay * dt;
  applyGravity(state, dt);
  const drag = Math.exp(-SHIP.drag * dt);
  ship.vx *= drag;
  ship.vy *= drag;
  const speed = speedOf(ship);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  ship.x = Math.min(WORLD.width - 30, Math.max(30, ship.x));
  ship.y = Math.min(WORLD.height - 30, Math.max(30, ship.y));
  if (ship.invuln > 0) ship.invuln -= dt;
  if (!ship.thrusting && speed > 26) ship.angle = Math.atan2(ship.vy, ship.vx);
  return burn;
}
