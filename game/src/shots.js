// The screenshot scenes behind ?shot=start|play|storm|end. Each one plays the real
// rules forward from a fresh world for a fixed number of steps, steered by a simple
// autopilot (aim at the nearest sac, keep a fighting distance, dash clear when one
// gets too close), so the frame is what a short game really looks like and the same
// seed always gives the same frame.
import { FIELD, STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 26;
const STORM_SECONDS = 34;
const END_LIMIT_SECONDS = 600;

function nearestSpore(state) {
  const player = state.player;
  let best = null;
  let bestD = Infinity;
  for (const s of state.spores) {
    if (!s.active) continue;
    const d = Math.hypot(s.x - player.x, s.y - player.y);
    if (d < bestD) {
      bestD = d;
      best = s;
    }
  }
  return best === null ? null : { spore: best, distance: bestD };
}

/**
 * The autopilot's input for this step. The careful pilot aims at the nearest sac,
 * holds a fighting distance, is pushed away from every close sac and orb in two
 * dimensions, and dashes clear when one gets right on top of it; the doomed pilot
 * (end scene) drifts straight at the nearest sac, never dashes and barely fires.
 */
function autopilot(state, doomed) {
  const player = state.player;
  const found = nearestSpore(state);
  const aim = found === null ? { x: FIELD.width / 2, y: FIELD.height / 2 } : { x: found.spore.x, y: found.spore.y };
  if (doomed) {
    const dx = found === null ? 0 : aim.x - player.x;
    const dy = found === null ? 0 : aim.y - player.y;
    const len = Math.hypot(dx, dy) || 1;
    return { move: { x: (dx / len) * 0.5, y: (dy / len) * 0.5 }, aim, fire: false, dash: false };
  }
  // Repulsion from every close sac and orb, stronger the nearer it is.
  let rx = 0;
  let ry = 0;
  let closest = Infinity;
  for (const s of state.spores) {
    if (!s.active) continue;
    const dx = player.x - s.x;
    const dy = player.y - s.y;
    const d = Math.hypot(dx, dy) || 1;
    if (d < closest) closest = d;
    const threat = s.radius + 140;
    if (d < threat) {
      const w = (threat - d) / threat;
      rx += (dx / d) * w;
      ry += (dy / d) * w;
    }
  }
  for (const o of state.orbs) {
    if (!o.active) continue;
    const dx = player.x - o.x;
    const dy = player.y - o.y;
    const d = Math.hypot(dx, dy) || 1;
    if (d < closest) closest = d;
    const threat = 130;
    if (d < threat) {
      const w = (threat - d) / threat;
      rx += (dx / d) * w;
      ry += (dy / d) * w;
    }
  }
  // Attraction: close in on the nearest sac when far, back off when crowded.
  let ax = 0;
  let ay = 0;
  if (found !== null) {
    const dx = found.spore.x - player.x;
    const dy = found.spore.y - player.y;
    const d = found.distance || 1;
    const toward = d > 260 ? 1 : d < 170 ? -1 : 0;
    ax = (dx / d) * toward;
    ay = (dy / d) * toward;
    // Strafe sideways while fighting, so the ship does not sit still.
    const strafe = Math.sin(state.elapsed * 1.8) * 0.5;
    ax += (-dy / d) * strafe;
    ay += (dx / d) * strafe;
  }
  let mx = rx * 1.8 + ax;
  let my = ry * 1.8 + ay;
  const len = Math.hypot(mx, my);
  if (len > 0.01) {
    mx /= len;
    my /= len;
  } else {
    mx = 0;
    my = 0;
  }
  const dash = closest < 85 && player.dashCooldown <= 0;
  return { move: { x: mx, y: my }, aim, fire: true, dash };
}

/**
 * Set `world` to the named scene (start, play, storm or end; any other name is start)
 * and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  if (name !== 'play' && name !== 'storm' && name !== 'end') {
    world.reset();
    const idle = { move: { x: 0, y: 0 }, aim: { x: FIELD.width / 2, y: 200 }, fire: false, dash: false };
    for (let i = 0; i < START_SECONDS / STEP; i += 1) world.step(STEP, idle, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'storm') {
    world.jumpToWave(5);
    for (let i = 0; i < STORM_SECONDS / STEP; i += 1) {
      if (world.step(STEP, autopilot(world.state, false), false) & EVENT_OVER) break;
    }
    return { screen: world.state.lives === 0 ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
  }
  world.reset();
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  const doomed = name === 'end';
  for (let i = 0; i < limit / STEP; i += 1) {
    if (world.step(STEP, autopilot(world.state, doomed), false) & EVENT_OVER) break;
  }
  const over = world.state.lives === 0;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
