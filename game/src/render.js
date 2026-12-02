// Everything the eye sees: the starfield, the comet and its trail, embers,
// spikes, power-ups, particles, the HUD and the four screens. It only reads
// the world's state and paints it; no rules live here.

import { FIELD, FONT, LIVES, PALETTE, PLAYER } from './config.js';
import { KIND_CHASER, KIND_GOLD, KIND_MAGNET, KIND_ORBITER, KIND_SHIELD, KIND_SLOW } from './world.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_PAUSED = 2;
export const SCREEN_OVER = 3;

const HEART = '♥';

function glow(ctx, color, blur) {
  ctx.shadowColor = color;
  ctx.shadowBlur = blur;
}

function noGlow(ctx) {
  ctx.shadowBlur = 0;
}

function circle(ctx, x, y, radius) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

function drawSpikeShape(ctx, x, y, radius, angle) {
  const spikes = 8;
  ctx.beginPath();
  for (let i = 0; i < spikes * 2; i += 1) {
    const a = angle + (i * Math.PI) / spikes;
    const r = i % 2 === 0 ? radius : radius * 0.55;
    const px = x + Math.cos(a) * r;
    const py = y + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

function drawDiamond(ctx, x, y, radius, angle) {
  ctx.beginPath();
  ctx.moveTo(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius);
  ctx.moveTo(x, y - radius);
  ctx.lineTo(x + radius, y);
  ctx.lineTo(x, y + radius);
  ctx.lineTo(x - radius, y);
  ctx.closePath();
  ctx.fill();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let scale = 1;
  let offsetX = 0;
  let offsetY = 0;

  function resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = Math.floor(w * window.devicePixelRatio);
    canvas.height = Math.floor(h * window.devicePixelRatio);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    scale = Math.min(w / FIELD.width, h / FIELD.height) * window.devicePixelRatio;
    offsetX = (canvas.width - FIELD.width * scale) / 2;
    offsetY = (canvas.height - FIELD.height * scale) / 2;
  }

  /** Convert a point in canvas CSS pixels (relative to the canvas) to field coordinates. */
  function toField(cssX, cssY) {
    const dpr = window.devicePixelRatio;
    return {
      x: (cssX * dpr - offsetX) / scale,
      y: (cssY * dpr - offsetY) / scale,
    };
  }

  function drawBackground(state) {
    const bg = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    bg.addColorStop(0, '#0d0620');
    bg.addColorStop(0.55, PALETTE.backdrop);
    bg.addColorStop(1, '#12041f');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // Two soft nebulae, fixed in place.
    const nebula = (x, y, r, color) => {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, color);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    };
    nebula(240, 180, 420, 'rgba(90, 40, 180, 0.20)');
    nebula(1060, 540, 460, 'rgba(20, 90, 160, 0.16)');
    // Twinkling stars, drifting slowly down with the player's speed.
    for (const s of state.stars) {
      const alpha = 0.35 + 0.65 * Math.abs(Math.sin(state.elapsed * 0.9 + s.twinkle));
      ctx.globalAlpha = alpha * s.depth;
      ctx.fillStyle = '#cdd8ff';
      ctx.fillRect(s.x, s.y, s.size, s.size);
    }
    ctx.globalAlpha = 1;
  }

  function drawPlayer(state) {
    const p = state.player;
    // Trail: the comet's tail, fading back along its path.
    for (let i = p.trail.length - 1; i >= 1; i -= 1) {
      const t = p.trail[i];
      const a = (1 - i / p.trail.length) * 0.5;
      ctx.globalAlpha = a;
      ctx.fillStyle = PALETTE.player;
      circle(ctx, t.x, t.y, PLAYER.radius * (1 - i / p.trail.length) * 0.9);
    }
    ctx.globalAlpha = 1;
    const blink = p.invulnerable > 0 && Math.floor(state.elapsed * 12) % 2 === 0;
    if (!blink) {
      glow(ctx, PALETTE.player, 22);
      ctx.fillStyle = PALETTE.player;
      circle(ctx, p.x, p.y, p.radius);
      noGlow(ctx);
      ctx.fillStyle = PALETTE.playerCore;
      circle(ctx, p.x, p.y, p.radius * 0.45);
      // Nose: where the comet is heading.
      ctx.fillStyle = PALETTE.playerCore;
      circle(ctx, p.x + Math.cos(p.angle) * (p.radius + 5), p.y + Math.sin(p.angle) * (p.radius + 5), 3.5);
    }
    if (p.shield) {
      ctx.strokeStyle = PALETTE.shield;
      ctx.lineWidth = 2.5;
      glow(ctx, PALETTE.shield, 12);
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius + 9, 0, Math.PI * 2);
      ctx.stroke();
      noGlow(ctx);
    }
  }

  function drawEmbers(state) {
    for (const e of state.embers) {
      if (!e.active) continue;
      const pulse = 1 + Math.sin(e.pulse) * 0.12;
      const r = e.radius * pulse;
      if (e.kind === KIND_GOLD) {
        glow(ctx, PALETTE.gold, 20);
        ctx.fillStyle = PALETTE.gold;
        drawDiamond(ctx, e.x, e.y, r + 3, e.pulse * 0.5);
        noGlow(ctx);
        ctx.fillStyle = '#fffbe0';
        drawDiamond(ctx, e.x, e.y, r * 0.5, e.pulse * 0.5);
        ctx.strokeStyle = 'rgba(255, 224, 102, 0.7)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(e.x, e.y, r + 9, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        glow(ctx, PALETTE.ember, 14);
        ctx.fillStyle = PALETTE.ember;
        circle(ctx, e.x, e.y, r);
        noGlow(ctx);
        ctx.fillStyle = PALETTE.emberCore;
        circle(ctx, e.x, e.y, r * 0.45);
      }
    }
  }

  function drawSpikes(state) {
    for (const s of state.spikes) {
      if (!s.active) continue;
      const color = s.kind === KIND_CHASER ? '#ff2e63' : PALETTE.spike;
      glow(ctx, color, 18);
      ctx.fillStyle = color;
      drawSpikeShape(ctx, s.x, s.y, s.radius, s.angle);
      noGlow(ctx);
      ctx.fillStyle = PALETTE.spikeCore;
      circle(ctx, s.x, s.y, s.radius * 0.34);
      if (s.kind === KIND_ORBITER) {
        ctx.strokeStyle = 'rgba(255, 61, 126, 0.4)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(FIELD.width / 2, FIELD.height / 2 + 20, 190, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }

  function drawPowerups(state) {
    for (const p of state.powerups) {
      if (!p.active) continue;
      const blink = p.ttl < 2 && Math.floor(state.elapsed * 8) % 2 === 0;
      if (blink) continue;
      const color = p.kind === KIND_SHIELD ? PALETTE.shield : p.kind === KIND_MAGNET ? PALETTE.magnet : PALETTE.slow;
      glow(ctx, color, 16);
      ctx.fillStyle = 'rgba(10, 8, 28, 0.85)';
      circle(ctx, p.x, p.y, p.radius + 2);
      noGlow(ctx);
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius + 2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.font = `bold ${p.radius + 4}px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const glyph = p.kind === KIND_SHIELD ? 'S' : p.kind === KIND_MAGNET ? 'M' : '◷';
      ctx.fillText(glyph, p.x, p.y + 1);
    }
  }

  function drawParticles(state) {
    for (const p of state.particles) {
      if (!p.active) continue;
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      circle(ctx, p.x, p.y, p.size);
    }
    ctx.globalAlpha = 1;
  }

  function drawPopups(state) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const p of state.popups) {
      if (!p.active) continue;
      ctx.globalAlpha = Math.min(1, p.life / 0.4);
      ctx.font = `bold ${p.size}px ${FONT}`;
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, p.x, p.y);
    }
    ctx.globalAlpha = 1;
  }

  function drawHud(state, screen, best, muted) {
    // Top bar: lives left, score centre, wave right — always on screen.
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(0, 0, FIELD.width, 56);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(0, 56, FIELD.width, 2);

    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.font = `bold 26px ${FONT}`;
    for (let i = 0; i < LIVES; i += 1) {
      ctx.fillStyle = i < state.lives ? '#ff5d7a' : 'rgba(255,255,255,0.18)';
      ctx.fillText(HEART, 24 + i * 34, 29);
    }
    if (state.player.shield) {
      ctx.fillStyle = PALETTE.shield;
      ctx.font = `bold 15px ${FONT}`;
      ctx.fillText('SHIELD', 24 + LIVES * 34 + 8, 29);
    }

    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 30px ${FONT}`;
    ctx.fillText(String(state.score).padStart(6, '0'), FIELD.width / 2, 24);
    ctx.font = `bold 13px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('SCORE', FIELD.width / 2, 46);
    if (state.combo >= 2) {
      ctx.fillStyle = '#ffd98a';
      ctx.font = `bold 20px ${FONT}`;
      ctx.fillText(`COMBO ×${Math.min(5, 1 + Math.floor(state.combo / 4))}  (${state.combo})`, FIELD.width / 2, 74);
    }

    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 24px ${FONT}`;
    ctx.fillText(`WAVE ${state.wave}`, FIELD.width - 24, 24);
    ctx.font = `bold 13px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(`${state.caughtThisWave}/${state.waveTarget} EMBERS`, FIELD.width - 24, 46);

    // Dash cooldown: a small bar under the playfield's top edge, centre-left.
    const cd = state.player.dashCooldown > 0 ? 1 - state.player.dashCooldown / PLAYER.dashCooldown : 1;
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(24, FIELD.height - 26, 130, 8);
    ctx.fillStyle = cd >= 1 ? PALETTE.player : 'rgba(77, 232, 255, 0.45)';
    ctx.fillRect(24, FIELD.height - 26, 130 * cd, 8);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `bold 12px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText('DASH [SPACE]', 24, FIELD.height - 40);

    if (state.magnetTimer > 0 || state.slowTimer > 0) {
      ctx.textAlign = 'right';
      ctx.font = `bold 14px ${FONT}`;
      if (state.magnetTimer > 0) {
        ctx.fillStyle = PALETTE.magnet;
        ctx.fillText(`MAGNET ${Math.ceil(state.magnetTimer)}s`, FIELD.width - 24, FIELD.height - 40);
      }
      if (state.slowTimer > 0) {
        ctx.fillStyle = PALETTE.slow;
        ctx.fillText(`SLOW-MO ${Math.ceil(state.slowTimer)}s`, FIELD.width - 24, FIELD.height - 62);
      }
    }
    if (muted) {
      ctx.textAlign = 'right';
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `bold 13px ${FONT}`;
      ctx.fillText('MUTED [M]', FIELD.width - 24, FIELD.height - 26);
    }

    if (state.bannerTimer > 0 && screen === SCREEN_PLAY) {
      const a = Math.min(1, state.bannerTimer / 0.5);
      ctx.globalAlpha = a;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.font = `bold 54px ${FONT}`;
      glow(ctx, '#7d5cff', 26);
      ctx.fillText(state.banner, FIELD.width / 2, FIELD.height / 2 - 60);
      noGlow(ctx);
      ctx.globalAlpha = 1;
    }
    if (state.danger && state.flash > 0.4) {
      ctx.globalAlpha = Math.min(1, state.flash);
      ctx.textAlign = 'center';
      ctx.fillStyle = PALETTE.danger;
      ctx.font = `bold 30px ${FONT}`;
      ctx.fillText(state.danger, FIELD.width / 2, 120);
      ctx.globalAlpha = 1;
    }
  }

  function drawTitle(state, best) {
    ctx.fillStyle = 'rgba(7, 3, 18, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 84px ${FONT}`;
    glow(ctx, '#4de8ff', 30);
    ctx.fillText('EMBER DASH', FIELD.width / 2, 250);
    noGlow(ctx);
    ctx.fillStyle = '#ffd98a';
    ctx.font = `bold 26px ${FONT}`;
    ctx.fillText('Catch the embers. Dodge the spikes. Dash through danger.', FIELD.width / 2, 310);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `21px ${FONT}`;
    ctx.fillText('Move  WASD / Arrows / Mouse      Dash  SPACE / Click      Pause  P      Mute  M', FIELD.width / 2, 380);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `18px ${FONT}`;
    ctx.fillText('Gold embers are worth 5× — but they hide beside the spikes.', FIELD.width / 2, 414);
    ctx.fillText('Chain catches to raise your combo multiplier. Clear each wave to advance.', FIELD.width / 2, 442);
    if (best > 0) {
      ctx.fillStyle = '#ffd98a';
      ctx.font = `bold 22px ${FONT}`;
      ctx.fillText(`BEST  ${best}`, FIELD.width / 2, 500);
    }
    const pulse = 0.7 + Math.sin(state.elapsed * 4) * 0.3;
    ctx.globalAlpha = pulse;
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold 26px ${FONT}`;
    ctx.fillText('PRESS SPACE OR CLICK TO START', FIELD.width / 2, 570);
    ctx.globalAlpha = 1;
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(7, 3, 18, 0.66)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 54px ${FONT}`;
    ctx.fillText('PAUSED', FIELD.width / 2, FIELD.height / 2 - 10);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `22px ${FONT}`;
    ctx.fillText('Press P or SPACE to keep playing', FIELD.width / 2, FIELD.height / 2 + 40);
  }

  function drawOver(state, best) {
    ctx.fillStyle = 'rgba(7, 3, 18, 0.72)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff5d7a';
    ctx.font = `bold 64px ${FONT}`;
    glow(ctx, '#ff3d7e', 24);
    ctx.fillText('GAME OVER', FIELD.width / 2, 230);
    noGlow(ctx);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `bold 18px ${FONT}`;
    ctx.fillText('FINAL SCORE', FIELD.width / 2, 300);
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold 72px ${FONT}`;
    ctx.fillText(String(state.score), FIELD.width / 2, 372);
    const isBest = state.score > 0 && state.score >= best;
    ctx.fillStyle = isBest ? '#ffd98a' : PALETTE.muted;
    ctx.font = `bold 24px ${FONT}`;
    ctx.fillText(isBest ? '★ NEW BEST! ★' : `BEST  ${best}`, FIELD.width / 2, 436);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `20px ${FONT}`;
    ctx.fillText(`Reached wave ${state.wave}  •  Caught ${state.caught} embers`, FIELD.width / 2, 492);
    const pulse = 0.7 + Math.sin(state.elapsed * 4) * 0.3;
    ctx.globalAlpha = pulse;
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold 24px ${FONT}`;
    ctx.fillText('PRESS SPACE OR CLICK TO PLAY AGAIN', FIELD.width / 2, 566);
    ctx.globalAlpha = 1;
  }

  function draw(state, screen, best, muted) {
    resize();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
    ctx.save();
    if (state.shake > 0) {
      const mag = state.shake * 7;
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }
    drawBackground(state);
    drawEmbers(state);
    drawSpikes(state);
    drawPowerups(state);
    if (screen !== SCREEN_TITLE) drawPlayer(state);
    drawParticles(state);
    drawPopups(state);
    drawHud(state, screen, best, muted);
    if (screen === SCREEN_TITLE) drawTitle(state, best);
    else if (screen === SCREEN_PAUSED) drawPaused();
    else if (screen === SCREEN_OVER) drawOver(state, best);
    ctx.restore();
    if (state.flash > 0) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = `rgba(255, 45, 85, ${state.flash * 0.22})`;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
  }

  return { draw, resize, toField };
}
