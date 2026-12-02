// Ember Dash — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const PLAYER = {
  radius: 13,
  accel: 2600,
  maxSpeed: 430,
  friction: 5.2,
  dashSpeed: 980,
  dashTime: 0.18,
  dashCooldown: 1.1,
  invulnerable: 2.0,
  trail: 14,
};

export const LIVES = 3;

/** Seconds a combo survives without a catch; every catch restarts it. */
export const COMBO_WINDOW = 4;
/** One combo step every 4 catches; the multiplier caps here. */
export const COMBO_STEP = 4;
export const COMBO_MAX = 5;

export const EMBER = {
  radius: 9,
  points: 10,
  cluster: 3,
  clusterExtra: 2,
  interval: 1.15,
  intervalScale: 0.9,
  minInterval: 0.45,
  drift: 26,
};

export const GOLD = {
  radius: 12,
  points: 50,
  /** A gold ember shows up about this often, per second, from wave 2 on. */
  chance: 0.16,
};

export const SPIKE = {
  radius: 17,
  minSpeed: 95,
  speedPerWave: 16,
  speedJitter: 55,
  interval: 1.7,
  intervalScale: 0.86,
  minInterval: 0.55,
  /** Waves from which the extra hazard kinds appear. */
  orbiterWave: 3,
  chaserWave: 4,
};

export const POWERUP = {
  radius: 13,
  /** Seconds between power-up drops, plus jitter. */
  interval: 19,
  intervalJitter: 7,
  magnetSeconds: 6,
  slowSeconds: 5,
  magnetRadius: 260,
};

/** Embers to catch to clear a wave: base plus this many per wave. */
export const WAVE = { base: 8, perWave: 2, clearBonus: 100, max: 99 };

/** How many things can exist at once; the pools are allocated once, at boot. */
export const POOL = { embers: 40, spikes: 36, powerups: 4, particles: 320, popups: 24, stars: 110 };

export const PALETTE = {
  backdrop: '#070312',
  nebulaA: '#1a0b3d',
  nebulaB: '#0b1d3d',
  player: '#4de8ff',
  playerCore: '#eafcff',
  ember: '#ffc94d',
  emberCore: '#fff3c4',
  gold: '#ffe066',
  spike: '#ff3d7e',
  spikeCore: '#ff8fb8',
  shield: '#7dff8a',
  magnet: '#b78cff',
  slow: '#6fd3ff',
  panel: 'rgba(10, 8, 28, 0.72)',
  text: '#f2f6ff',
  muted: '#9aa3c0',
  danger: '#ff5d7a',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'ember-dash.best';
