// Ember Dash's rules and state, with no drawing and no browser in it: the
// comet, its embers and spikes, waves, the combo, power-ups, particles and
// score. step() advances one fixed step and returns what happened as bit flags,
// so the caller can react (sound, announcements) without the world knowing
// about screens or sound. Nothing here allocates after createWorld returns.

import { COMBO_MAX, COMBO_STEP, COMBO_WINDOW, EMBER, FIELD, GOLD, LIVES, PLAYER, POOL, POWERUP, SPIKE, WAVE } from './config.js';
import { pick, range } from './random.js';

export const KIND_EMBER = 0;
export const KIND_GOLD = 1;
export const KIND_SPIKE = 2;
export const KIND_ORBITER = 3;
export const KIND_CHASER = 4;
export const KIND_SHIELD = 5;
export const KIND_MAGNET = 6;
export const KIND_SLOW = 7;

export const EVENT_CATCH = 1;
export const EVENT_GOLD = 2;
export const EVENT_HIT = 4;
export const EVENT_WAVE = 8;
export const EVENT_OVER = 16;
export const EVENT_POWER = 32;
export const EVENT_DASH = 64;

function dist2(ax, ay, bx, by) {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy;
}

export function createWorld(random) {
  const player = {
    x: FIELD.width / 2, y: FIELD.height / 2, vx: 0, vy: 0, angle: -Math.PI / 2,
    radius: PLAYER.radius, invulnerable: 0, dashTime: 0, dashCooldown: 0, shield: false,
    trail: [],
  };
  for (let i = 0; i < PLAYER.trail; i += 1) player.trail.push({ x: player.x, y: player.y });

  const embers = [];
  for (let i = 0; i < POOL.embers; i += 1) embers.push({ active: false, kind: KIND_EMBER, x: 0, y: 0, vx: 0, vy: 0, radius: EMBER.radius, pulse: 0 });
  const spikes = [];
  for (let i = 0; i < POOL.spikes; i += 1) spikes.push({ active: false, kind: KIND_SPIKE, x: 0, y: 0, vx: 0, vy: 0, radius: SPIKE.radius, angle: 0, spin: 0, phase: 0 });
  const powerups = [];
  for (let i = 0; i < POOL.powerups; i += 1) powerups.push({ active: false, kind: KIND_SHIELD, x: 0, y: 0, vx: 0, vy: 0, radius: POWERUP.radius, ttl: 0 });
  const particles = [];
  for (let i = 0; i < POOL.particles; i += 1) particles.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 1, size: 2, color: '#ffffff' });
  const popups = [];
  for (let i = 0; i < POOL.popups; i += 1) popups.push({ active: false, x: 0, y: 0, text: '', life: 0, color: '#ffffff', size: 18 });
  const stars = [];
  for (let i = 0; i < POOL.stars; i += 1) {
    stars.push({ x: random() * FIELD.width, y: random() * FIELD.height, size: range(random, 0.6, 2.2), twinkle: range(random, 0, Math.PI * 2), depth: range(random, 0.25, 1) });
  }

  const state = {
    player, embers, spikes, powerups, particles, popups, stars,
    score: 0, lives: LIVES, wave: 1, combo: 0, comboTimer: 0,
    caught: 0, caughtThisWave: 0, waveTarget: WAVE.base + WAVE.perWave,
    elapsed: 0, emberTimer: 0.4, spikeTimer: 1.2, powerTimer: POWERUP.interval,
    goldTimer: 6, magnetTimer: 0, slowTimer: 0, shake: 0, flash: 0,
    banner: '', bannerTimer: 0, danger: '',
  };

  function multiplier() {
    return Math.min(COMBO_MAX, 1 + Math.floor(state.combo / COMBO_STEP));
  }

  function free(list) {
    for (let i = 0; i < list.length; i += 1) if (!list[i].active) return list[i];
    return null;
  }

  function burst(x, y, color, count, speed, size) {
    let made = 0;
    for (let i = 0; i < particles.length && made < count; i += 1) {
      const p = particles[i];
      if (p.active) continue;
      const angle = random() * Math.PI * 2;
      const v = range(random, speed * 0.3, speed);
      p.active = true;
      p.x = x;
      p.y = y;
      p.vx = Math.cos(angle) * v;
      p.vy = Math.sin(angle) * v;
      p.maxLife = range(random, 0.35, 0.8);
      p.life = p.maxLife;
      p.size = range(random, size * 0.6, size * 1.4);
      p.color = color;
      made += 1;
    }
  }

  function popup(x, y, text, color, size) {
    const p = free(popups);
    if (!p) return;
    p.active = true;
    p.x = x;
    p.y = y;
    p.text = text;
    p.color = color;
    p.size = size ?? 18;
    p.life = 0.9;
  }

  function farFromPlayer(minDist) {
    for (let tries = 0; tries < 12; tries += 1) {
      const x = range(random, 50, FIELD.width - 50);
      const y = range(random, 90, FIELD.height - 50);
      if (dist2(x, y, player.x, player.y) > minDist * minDist) return { x, y };
    }
    return { x: range(random, 50, FIELD.width - 50), y: range(random, 90, FIELD.height - 50) };
  }

  function spawnEmberCluster() {
    const centre = farFromPlayer(140);
    const count = EMBER.cluster + (random() < 0.5 ? 1 : 0) + (random() < 0.25 ? 1 : 0);
    for (let i = 0; i < count; i += 1) {
      const e = free(embers);
      if (!e) return;
      e.active = true;
      e.kind = KIND_EMBER;
      e.x = Math.min(FIELD.width - 20, Math.max(20, centre.x + range(random, -70, 70)));
      e.y = Math.min(FIELD.height - 20, Math.max(70, centre.y + range(random, -60, 60)));
      e.vx = range(random, -EMBER.drift, EMBER.drift);
      e.vy = range(random, -EMBER.drift, EMBER.drift);
      e.radius = EMBER.radius;
      e.pulse = range(random, 0, Math.PI * 2);
    }
  }

  function spawnGold() {
    const e = free(embers);
    if (!e) return;
    // Gold pays for risk: it drops near a spike when one is around.
    let near = null;
    for (let i = 0; i < spikes.length; i += 1) if (spikes[i].active) { near = spikes[i]; break; }
    const spot = near
      ? { x: Math.min(FIELD.width - 30, Math.max(30, near.x + range(random, -110, 110))), y: Math.min(FIELD.height - 30, Math.max(80, near.y + range(random, -90, 90))) }
      : farFromPlayer(160);
    e.active = true;
    e.kind = KIND_GOLD;
    e.x = spot.x;
    e.y = spot.y;
    e.vx = range(random, -14, 14);
    e.vy = range(random, -14, 14);
    e.radius = GOLD.radius;
    e.pulse = 0;
  }

  function spawnSpike() {
    const s = free(spikes);
    if (!s) return;
    const wave = state.wave;
    let kind = KIND_SPIKE;
    const roll = random();
    if (wave >= SPIKE.chaserWave && roll < 0.22) kind = KIND_CHASER;
    else if (wave >= SPIKE.orbiterWave && roll < 0.45) kind = KIND_ORBITER;
    const edge = Math.floor(random() * 4);
    const speed = SPIKE.minSpeed + SPIKE.speedPerWave * (wave - 1) + random() * SPIKE.speedJitter;
    s.active = true;
    s.kind = kind;
    s.radius = kind === KIND_ORBITER ? 15 : SPIKE.radius;
    s.angle = random() * Math.PI * 2;
    s.spin = range(random, -2.4, 2.4);
    s.phase = range(random, 0, Math.PI * 2);
    if (kind === KIND_ORBITER) {
      s.x = FIELD.width / 2 + range(random, -260, 260);
      s.y = FIELD.height / 2 + range(random, -160, 160);
      s.vx = 0;
      s.vy = 0;
      return;
    }
    if (edge === 0) { s.x = range(random, 40, FIELD.width - 40); s.y = -30; s.vx = range(random, -50, 50); s.vy = speed; }
    else if (edge === 1) { s.x = range(random, 40, FIELD.width - 40); s.y = FIELD.height + 30; s.vx = range(random, -50, 50); s.vy = -speed; }
    else if (edge === 2) { s.x = -30; s.y = range(random, 90, FIELD.height - 40); s.vx = speed; s.vy = range(random, -40, 40); }
    else { s.x = FIELD.width + 30; s.y = range(random, 90, FIELD.height - 40); s.vx = -speed; s.vy = range(random, -40, 40); }
  }

  function spawnPowerup() {
    const p = free(powerups);
    if (!p) return;
    const spot = farFromPlayer(180);
    p.active = true;
    p.kind = pick(random, [KIND_SHIELD, KIND_MAGNET, KIND_SLOW]);
    p.x = spot.x;
    p.y = spot.y;
    p.vx = range(random, -12, 12);
    p.vy = range(random, -12, 12);
    p.ttl = 9;
  }

  function clearWave() {
    state.wave += 1;
    state.caughtThisWave = 0;
    state.waveTarget = WAVE.base + WAVE.perWave * state.wave;
    const bonus = WAVE.clearBonus * state.wave;
    state.score += bonus;
    state.banner = `WAVE ${state.wave}`;
    state.bannerTimer = 1.8;
    popup(FIELD.width / 2, FIELD.height / 2 - 40, `WAVE BONUS +${bonus}`, '#7dff8a', 26);
    burst(player.x, player.y, '#7dff8a', 26, 260, 3.5);
  }

  function reset() {
    player.x = FIELD.width / 2;
    player.y = FIELD.height / 2;
    player.vx = 0;
    player.vy = 0;
    player.angle = -Math.PI / 2;
    player.invulnerable = 0;
    player.dashTime = 0;
    player.dashCooldown = 0;
    player.shield = false;
    for (const t of player.trail) { t.x = player.x; t.y = player.y; }
    for (const e of embers) e.active = false;
    for (const s of spikes) s.active = false;
    for (const p of powerups) p.active = false;
    for (const p of particles) p.active = false;
    for (const p of popups) p.active = false;
    state.score = 0;
    state.lives = LIVES;
    state.wave = 1;
    state.combo = 0;
    state.comboTimer = 0;
    state.caught = 0;
    state.caughtThisWave = 0;
    state.waveTarget = WAVE.base + WAVE.perWave;
    state.elapsed = 0;
    state.emberTimer = 0.4;
    state.spikeTimer = 1.4;
    state.powerTimer = POWERUP.interval;
    state.goldTimer = 7;
    state.magnetTimer = 0;
    state.slowTimer = 0;
    state.shake = 0;
    state.flash = 0;
    state.banner = 'WAVE 1';
    state.bannerTimer = 1.8;
    state.danger = '';
    spawnEmberCluster();
    spawnEmberCluster();
  }

  /**
   * One fixed step. `steer` is a unit vector (or a pointer target when
   * `pointer` is set); `dash` requests a dash this step. With `harmless` set
   * (the title screen's backdrop) things drift but nothing scores or hurts.
   */
  function step(dt, steer, dash, harmless) {
    let events = 0;
    state.elapsed += dt;
    const slow = state.slowTimer > 0 ? 0.55 : 1;
    if (state.magnetTimer > 0) state.magnetTimer -= dt;
    if (state.slowTimer > 0) state.slowTimer -= dt;
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 2.4);
    if (state.flash > 0) state.flash = Math.max(0, state.flash - dt * 3);
    if (state.bannerTimer > 0) state.bannerTimer -= dt;
    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) state.combo = 0;
    }

    // --- player ---
    let ax = 0;
    let ay = 0;
    if (steer.pointer) {
      const dx = steer.x - player.x;
      const dy = steer.y - player.y;
      const d = Math.hypot(dx, dy);
      if (d > 12) {
        ax = (dx / d) * PLAYER.accel;
        ay = (dy / d) * PLAYER.accel;
      }
    } else {
      ax = steer.x * PLAYER.accel;
      ay = steer.y * PLAYER.accel;
    }
    if (player.dashTime > 0) {
      player.dashTime -= dt;
    } else {
      player.vx += ax * dt;
      player.vy += ay * dt;
      const damp = Math.exp(-PLAYER.friction * dt);
      if (ax === 0 && ay === 0) {
        player.vx *= damp;
        player.vy *= damp;
      }
      const speed = Math.hypot(player.vx, player.vy);
      if (speed > PLAYER.maxSpeed) {
        player.vx = (player.vx / speed) * PLAYER.maxSpeed;
        player.vy = (player.vy / speed) * PLAYER.maxSpeed;
      }
    }
    if (dash && player.dashCooldown <= 0 && player.dashTime <= 0 && !harmless) {
      let dx = player.vx;
      let dy = player.vy;
      const speed = Math.hypot(dx, dy);
      if (speed < 40) {
        dx = Math.cos(player.angle);
        dy = Math.sin(player.angle);
      } else {
        dx /= speed;
        dy /= speed;
      }
      player.vx = dx * PLAYER.dashSpeed;
      player.vy = dy * PLAYER.dashSpeed;
      player.dashTime = PLAYER.dashTime;
      player.dashCooldown = PLAYER.dashCooldown;
      player.invulnerable = Math.max(player.invulnerable, PLAYER.dashTime + 0.12);
      events |= EVENT_DASH;
      burst(player.x, player.y, '#4de8ff', 10, 120, 2.5);
    }
    if (player.dashCooldown > 0) player.dashCooldown -= dt;
    player.x += player.vx * dt;
    player.y += player.vy * dt;
    player.x = Math.min(FIELD.width - player.radius, Math.max(player.radius, player.x));
    player.y = Math.min(FIELD.height - player.radius, Math.max(64 + player.radius, player.y));
    if (Math.hypot(player.vx, player.vy) > 30) player.angle = Math.atan2(player.vy, player.vx);
    if (player.invulnerable > 0) player.invulnerable -= dt;
    player.trail.pop();
    player.trail.unshift({ x: player.x, y: player.y });

    // --- spawning ---
    state.emberTimer -= dt;
    if (state.emberTimer <= 0) {
      spawnEmberCluster();
      const interval = Math.max(EMBER.minInterval, EMBER.interval * EMBER.intervalScale ** (state.wave - 1));
      state.emberTimer += interval;
    }
    if (state.wave >= 2) {
      state.goldTimer -= dt;
      if (state.goldTimer <= 0) {
        spawnGold();
        state.goldTimer = range(random, 5, 9);
      }
    }
    state.spikeTimer -= dt;
    if (state.spikeTimer <= 0) {
      spawnSpike();
      const interval = Math.max(SPIKE.minInterval, SPIKE.interval * SPIKE.intervalScale ** (state.wave - 1));
      state.spikeTimer += interval;
    }
    state.powerTimer -= dt;
    if (state.powerTimer <= 0) {
      spawnPowerup();
      state.powerTimer = POWERUP.interval + random() * POWERUP.intervalJitter;
    }

    // --- embers ---
    const magnetR2 = POWERUP.magnetRadius * POWERUP.magnetRadius;
    for (let i = 0; i < embers.length; i += 1) {
      const e = embers[i];
      if (!e.active) continue;
      e.pulse += dt * 4;
      if (state.magnetTimer > 0 && dist2(e.x, e.y, player.x, player.y) < magnetR2) {
        const d = Math.max(1, Math.hypot(e.x - player.x, e.y - player.y));
        e.vx += ((player.x - e.x) / d) * 900 * dt;
        e.vy += ((player.y - e.y) / d) * 900 * dt;
      }
      e.x += e.vx * dt;
      e.y += e.vy * dt;
      if (e.x < 16 || e.x > FIELD.width - 16) e.vx = -e.vx;
      if (e.y < 76 || e.y > FIELD.height - 16) e.vy = -e.vy;
      if (harmless) continue;
      const rr = player.radius + e.radius + 6;
      if (dist2(e.x, e.y, player.x, player.y) < rr * rr) {
        e.active = false;
        state.combo += 1;
        state.comboTimer = COMBO_WINDOW;
        const mult = multiplier();
        const dashBonus = player.dashTime > 0 ? 5 : 0;
        const points = (e.kind === KIND_GOLD ? GOLD.points : EMBER.points) * mult + dashBonus;
        state.score += points;
        state.caught += 1;
        state.caughtThisWave += 1;
        burst(e.x, e.y, e.kind === KIND_GOLD ? '#ffe066' : '#ffc94d', e.kind === KIND_GOLD ? 22 : 12, 200, 3);
        popup(e.x, e.y - 14, `+${points}`, e.kind === KIND_GOLD ? '#ffe066' : '#ffd98a', e.kind === KIND_GOLD ? 22 : 16);
        events |= e.kind === KIND_GOLD ? EVENT_GOLD : EVENT_CATCH;
        if (state.caughtThisWave >= state.waveTarget) {
          clearWave();
          events |= EVENT_WAVE;
        }
      }
    }

    // --- spikes ---
    for (let i = 0; i < spikes.length; i += 1) {
      const s = spikes[i];
      if (!s.active) continue;
      s.angle += s.spin * dt;
      s.phase += dt;
      if (s.kind === KIND_ORBITER) {
        const cx = FIELD.width / 2;
        const cy = FIELD.height / 2 + 20;
        const orbitR = 190 + Math.sin(s.phase * 0.4) * 60;
        const orbitSpeed = 0.55 + state.wave * 0.05;
        const a = s.phase * orbitSpeed;
        s.x = cx + Math.cos(a) * orbitR;
        s.y = cy + Math.sin(a) * orbitR * 0.62;
      } else if (s.kind === KIND_CHASER) {
        const d = Math.max(1, Math.hypot(player.x - s.x, player.y - s.y));
        const chase = (46 + state.wave * 7) * slow;
        s.vx += ((player.x - s.x) / d) * chase * dt;
        s.vy += ((player.y - s.y) / d) * chase * dt;
        const sp = Math.hypot(s.vx, s.vy);
        const cap = (SPIKE.minSpeed + SPIKE.speedPerWave * (state.wave - 1)) * 0.85;
        if (sp > cap) {
          s.vx = (s.vx / sp) * cap;
          s.vy = (s.vy / sp) * cap;
        }
        s.x += s.vx * dt * slow;
        s.y += s.vy * dt * slow;
      } else {
        s.x += s.vx * dt * slow + Math.sin(s.phase * 1.7) * 26 * dt;
        s.y += s.vy * dt * slow;
      }
      if (s.kind !== KIND_ORBITER && (s.x < -50 || s.x > FIELD.width + 50 || s.y < -50 || s.y > FIELD.height + 50)) {
        s.active = false;
        continue;
      }
      if (harmless || player.invulnerable > 0) continue;
      const rr = player.radius + s.radius - 4;
      if (dist2(s.x, s.y, player.x, player.y) < rr * rr) {
        s.active = false;
        state.combo = 0;
        state.comboTimer = 0;
        state.shake = 1;
        state.flash = 1;
        state.danger = 'SPIKE HIT!';
        burst(player.x, player.y, '#ff3d7e', 30, 320, 4);
        if (player.shield) {
          player.shield = false;
          popup(player.x, player.y - 26, 'SHIELD SAVED YOU', '#7dff8a', 20);
          events |= EVENT_HIT;
          continue;
        }
        state.lives -= 1;
        player.invulnerable = PLAYER.invulnerable;
        events |= EVENT_HIT;
        if (state.lives <= 0) {
          events |= EVENT_OVER;
          break;
        }
      }
    }

    // --- power-ups ---
    for (let i = 0; i < powerups.length; i += 1) {
      const p = powerups[i];
      if (!p.active) continue;
      p.ttl -= dt;
      if (p.ttl <= 0) {
        p.active = false;
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.x < 16 || p.x > FIELD.width - 16) p.vx = -p.vx;
      if (p.y < 76 || p.y > FIELD.height - 16) p.vy = -p.vy;
      if (harmless) continue;
      const rr = player.radius + p.radius + 8;
      if (dist2(p.x, p.y, player.x, player.y) < rr * rr) {
        p.active = false;
        if (p.kind === KIND_SHIELD) {
          player.shield = true;
          popup(player.x, player.y - 26, 'SHIELD!', '#7dff8a', 20);
        } else if (p.kind === KIND_MAGNET) {
          state.magnetTimer = POWERUP.magnetSeconds;
          popup(player.x, player.y - 26, 'MAGNET!', '#b78cff', 20);
        } else {
          state.slowTimer = POWERUP.slowSeconds;
          popup(player.x, player.y - 26, 'SLOW-MO!', '#6fd3ff', 20);
        }
        burst(p.x, p.y, '#ffffff', 14, 180, 3);
        events |= EVENT_POWER;
      }
    }

    // --- particles and popups ---
    for (let i = 0; i < particles.length; i += 1) {
      const p = particles[i];
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.98;
      p.vy *= 0.98;
    }
    for (let i = 0; i < popups.length; i += 1) {
      const p = popups[i];
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) p.active = false;
      else p.y -= 34 * dt;
    }
    return events;
  }

  reset();
  return { state, reset, step, multiplier };
}
