// The screenshot scenes behind ?shot=start|play|wave|end. Each one plays the
// real rules forward from a fresh world for a fixed number of steps, steered by
// a simple autopilot (chase the nearest ember, swerve away from any spike that
// gets close, dash at gold when the way is clear), so the frame is what a short
// game really looks like and the same seed always gives the same frame.

import { STEP } from './config.js';
import { EVENT_OVER, KIND_GOLD } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 24;
const WAVE_SECONDS = 46;
const END_LIMIT_SECONDS = 600;
const SAMPLE = 1 / 30;

/** How far a spike may be before the pilot starts swerving away from it. */
const DANGER_RADIUS = 150;

/** The pilot's steering for this step: toward the target ember, pushed away from near spikes. */
function autopilot(state, reckless) {
  const player = state.player;
  let target = null;
  let bestScore = Infinity;
  for (let i = 0; i < state.embers.length; i += 1) {
    const e = state.embers[i];
    if (!e.active) continue;
    const d = Math.hypot(e.x - player.x, e.y - player.y);
    const value = e.kind === KIND_GOLD ? d * 0.4 : d;
    if (value < bestScore) {
      bestScore = value;
      target = e;
    }
  }
  let x = 0;
  let y = 0;
  if (target) {
    const d = Math.max(1, Math.hypot(target.x - player.x, target.y - player.y));
    x = (target.x - player.x) / d;
    y = (target.y - player.y) / d;
  }
  let dash = false;
  if (!reckless) {
    for (let i = 0; i < state.spikes.length; i += 1) {
      const s = state.spikes[i];
      if (!s.active) continue;
      const dx = player.x - s.x;
      const dy = player.y - s.y;
      const d = Math.hypot(dx, dy);
      if (d < DANGER_RADIUS && d > 1) {
        const push = (DANGER_RADIUS - d) / DANGER_RADIUS;
        x += (dx / d) * push * 1.6;
        y += (dy / d) * push * 1.6;
      }
    }
    if (target && target.kind === KIND_GOLD && player.dashCooldown <= 0) {
      let blocked = false;
      for (let i = 0; i < state.spikes.length; i += 1) {
        const s = state.spikes[i];
        if (!s.active) continue;
        if (Math.hypot(s.x - player.x, s.y - player.y) < 110) blocked = true;
      }
      dash = !blocked;
    }
  }
  const len = Math.hypot(x, y);
  if (len > 1) {
    x /= len;
    y /= len;
  }
  return { steer: { x, y }, dash };
}

/**
 * Set `world` to the named scene (start, play, wave or end; any other name is
 * start) and return the screen to draw over it and the best score to show.
 * The wave scene plays longer, so it shows a later wave with more on screen;
 * the end scene's pilot is reckless — it chases embers and never swerves — so
 * it is caught out once the spikes speed up, as a hurried player is.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'wave' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) world.step(STEP, { x: 0, y: 0 }, false, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const reckless = name === 'end';
  const limit = name === 'end' ? END_LIMIT_SECONDS : name === 'wave' ? WAVE_SECONDS : PLAY_SECONDS;
  for (let i = 0; i < limit / STEP; i += 1) {
    const pilot = autopilot(world.state, reckless);
    if (world.step(STEP, pilot.steer, pilot.dash, false) & EVENT_OVER) break;
  }
  const over = world.state.lives === 0;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
