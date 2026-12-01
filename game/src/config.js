// SPORESTORM: every tuning number and colour in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule below
// depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const PLAYER = {
  radius: 16,
  speed: 340,
  accel: 2600,
  fireInterval: 0.12,
  bulletSpeed: 720,
  dashSpeed: 820,
  dashTime: 0.22,
  dashCooldown: 1.4,
  invulnerable: 1.6,
};

export const LIVES = 3;

export const SPORE = {
  largeRadius: 34,
  smallRadius: 16,
  largeHealth: 3,
  smallHealth: 1,
  largeSpeed: 55,
  smallSpeed: 135,
  splitCount: 3,
  spawnInterval: 1.15,
  spitInterval: 2.6,
  orbSpeed: 175,
  largePoints: 100,
  smallPoints: 50,
};

export const CORE = { radius: 10, points: 25, life: 9, magnet: 170, collect: 30 };

/** A core collected inside the window raises the multiplier; let it lapse and it falls back to x1. */
export const COMBO = { window: 4, max: 8 };

export const WAVE = { clearPause: 2.2, baseSpores: 5, perWave: 3, maxSpores: 26 };

/** Pools are allocated once, at boot; nothing here allocates during play. */
export const POOL = { spores: 48, bullets: 96, orbs: 64, cores: 32, particles: 180 };

export const PALETTE = {
  backdrop: '#070b16',
  space: '#0b1024',
  nebula1: '#141b3d',
  nebula2: '#1d1440',
  player: '#5cf2c8',
  playerCore: '#eafff6',
  bullet: '#ffe066',
  spore: '#ff5d8f',
  sporeSmall: '#ff9e5e',
  orb: '#c86bff',
  core: '#7df9ff',
  panel: '#101830',
  panelEdge: '#2c3a5e',
  text: '#f2f5ff',
  muted: '#9aa5c4',
  danger: '#ff4d6d',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'sporestorm.best';
