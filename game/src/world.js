// The game's rules and state, with no drawing and no browser in it: the spore ship,
// the drifting spore sacs (large ones split into small ones when shot), the cores
// they drop, the shots and the spore orbs. step() advances one fixed step and
// returns what happened as bit flags, so the caller can react without the world
// knowing about screens or sound. Pools are allocated once, at boot.
import { COMBO, CORE, FIELD, LIVES, PLAYER, POOL, SPORE, WAVE } from './config.js';

export const EVENT_HIT = 1;
export const EVENT_CORE = 2;
export const EVENT_OVER = 4;
export const EVENT_WAVE = 8;
export const EVENT_SPLIT = 16;
export const EVENT_SHOOT = 32;

const KIND_LARGE = 0;
const KIND_SMALL = 1;

function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

export function createWorld(random) {
  const player = {
    x: FIELD.width / 2, y: FIELD.height / 2, vx: 0, vy: 0, angle: -Math.PI / 2,
    fireTimer: 0, dashTimer: 0, dashCooldown: 0, invulnerable: 0,
  };
  const spores = [];
  for (let i = 0; i < POOL.spores; i += 1) {
    spores.push({ active: false, kind: KIND_LARGE, x: 0, y: 0, vx: 0, vy: 0, health: 1, radius: 0, rot: 0, rotSpeed: 0, spitTimer: 0, wobble: 0 });
  }
  const bullets = [];
  for (let i = 0; i < POOL.bullets; i += 1) {
    bullets.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0 });
  }
  const orbs = [];
  for (let i = 0; i < POOL.orbs; i += 1) {
    orbs.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0 });
  }
  const cores = [];
  for (let i = 0; i < POOL.cores; i += 1) {
    cores.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0 });
  }
  const particles = [];
  for (let i = 0; i < POOL.particles; i += 1) {
    particles.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 1, size: 2, color: '#ffffff' });
  }
  const state = {
    player, spores, bullets, orbs, cores, particles,
    score: 0, lives: LIVES, wave: 1, elapsed: 0,
    combo: 1, comboTimer: 0, coresCollected: 0,
    toSpawn: 0, spawnTimer: 0, waveState: 'fight', clearTimer: 0,
    lastDeath: '', banner: { text: '', t: 0 },
  };

  function free(pool) {
    for (let i = 0; i < pool.length; i += 1) if (!pool[i].active) return pool[i];
    return null;
  }

  function burst(x, y, color, count, speed) {
    for (let i = 0; i < count; i += 1) {
      const p = free(particles);
      if (p === null) return;
      const angle = random() * Math.PI * 2;
      const v = speed * (0.3 + random() * 0.7);
      p.active = true;
      p.x = x; p.y = y;
      p.vx = Math.cos(angle) * v; p.vy = Math.sin(angle) * v;
      p.maxLife = 0.4 + random() * 0.5;
      p.life = p.maxLife;
      p.size = 2 + random() * 3;
      p.color = color;
    }
  }

  function spawnSpore(kind, x, y, vx, vy) {
    const s = free(spores);
    if (s === null) return;
    s.active = true;
    s.kind = kind;
    s.x = x; s.y = y; s.vx = vx; s.vy = vy;
    s.health = kind === KIND_LARGE ? SPORE.largeHealth : SPORE.smallHealth;
    s.radius = kind === KIND_LARGE ? SPORE.largeRadius : SPORE.smallRadius;
    s.rot = random() * Math.PI * 2;
    s.rotSpeed = (random() - 0.5) * 1.6;
    s.spitTimer = SPORE.spitInterval * (0.6 + random() * 0.8);
    s.wobble = random() * Math.PI * 2;
  }

  function spawnEdgeSpore() {
    // Enter from a random edge, drifting roughly toward the middle.
    const side = Math.floor(random() * 4);
    let x = 0;
    let y = 0;
    if (side === 0) { x = random() * FIELD.width; y = -50; }
    else if (side === 1) { x = FIELD.width + 50; y = random() * FIELD.height; }
    else if (side === 2) { x = random() * FIELD.width; y = FIELD.height + 50; }
    else { x = -50; y = random() * FIELD.height; }
    const speed = SPORE.largeSpeed + state.wave * 4;
    const angle = Math.atan2(FIELD.height / 2 - y, FIELD.width / 2 - x) + (random() - 0.5) * 1.1;
    spawnSpore(KIND_LARGE, x, y, Math.cos(angle) * speed, Math.sin(angle) * speed);
  }

  function dropCore(x, y, chance) {
    if (random() > chance) return;
    const c = free(cores);
    if (c === null) return;
    const angle = random() * Math.PI * 2;
    c.active = true;
    c.x = x; c.y = y;
    c.vx = Math.cos(angle) * 40; c.vy = Math.sin(angle) * 40;
    c.life = CORE.life;
  }

  function startWave(n) {
    state.wave = n;
    state.toSpawn = Math.min(WAVE.maxSpores, WAVE.baseSpores + WAVE.perWave * (n - 1));
    state.spawnTimer = 0.5;
    state.waveState = 'fight';
    state.banner = { text: `WAVE ${n}`, t: 2.0 };
  }

  function reset() {
    player.x = FIELD.width / 2;
    player.y = FIELD.height / 2;
    player.vx = 0; player.vy = 0;
    player.angle = -Math.PI / 2;
    player.fireTimer = 0; player.dashTimer = 0; player.dashCooldown = 0; player.invulnerable = 0;
    for (const s of spores) s.active = false;
    for (const b of bullets) b.active = false;
    for (const o of orbs) o.active = false;
    for (const c of cores) c.active = false;
    for (const p of particles) p.active = false;
    state.score = 0;
    state.lives = LIVES;
    state.elapsed = 0;
    state.combo = 1; state.comboTimer = 0; state.coresCollected = 0;
    state.lastDeath = '';
    startWave(1);
  }

  /** Jump straight to a later wave (the storm screenshot scene). */
  function jumpToWave(n) {
    reset();
    startWave(n);
  }

  function destroySpore(s, events) {
    s.active = false;
    const large = s.kind === KIND_LARGE;
    state.score += large ? SPORE.largePoints : SPORE.smallPoints;
    burst(s.x, s.y, large ? '#ff5d8f' : '#ff9e5e', large ? 22 : 12, large ? 260 : 200);
    if (large) {
      for (let i = 0; i < SPORE.splitCount; i += 1) {
        const angle = (i / SPORE.splitCount) * Math.PI * 2 + random() * 0.6;
        const speed = SPORE.smallSpeed * (0.7 + random() * 0.5);
        spawnSpore(KIND_SMALL, s.x, s.y, Math.cos(angle) * speed, Math.sin(angle) * speed);
      }
      dropCore(s.x, s.y, 0.55);
      return events | EVENT_SPLIT;
    }
    dropCore(s.x, s.y, 0.25);
    return events;
  }

  function hurtPlayer(cause, events) {
    state.lives -= 1;
    player.invulnerable = PLAYER.invulnerable;
    state.lastDeath = cause;
    state.combo = 1;
    state.comboTimer = 0;
    burst(player.x, player.y, '#5cf2c8', 26, 300);
    if (state.lives <= 0) return events | EVENT_HIT | EVENT_OVER;
    return events | EVENT_HIT;
  }

  /**
   * One fixed step. `input` is { move: {x,y}, aim: {x,y}, fire, dash }.
   * With `harmless` set (the title screen's backdrop) spores drift but nothing
   * touches the player and nothing scores.
   */
  function step(dt, input, harmless) {
    let events = 0;
    state.elapsed += dt;
    if (state.banner.t > 0) state.banner.t -= dt;
    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) state.combo = 1;
    }

    // --- the ship ---
    const move = input.move;
    const dashing = player.dashTimer > 0;
    if (input.dash && player.dashCooldown <= 0 && (move.x !== 0 || move.y !== 0)) {
      player.dashTimer = PLAYER.dashTime;
      player.dashCooldown = PLAYER.dashCooldown;
      player.invulnerable = Math.max(player.invulnerable, PLAYER.dashTime + 0.08);
      const len = Math.hypot(move.x, move.y) || 1;
      player.vx = (move.x / len) * PLAYER.dashSpeed;
      player.vy = (move.y / len) * PLAYER.dashSpeed;
    }
    if (dashing) {
      player.dashTimer -= dt;
    } else {
      player.vx += move.x * PLAYER.accel * dt;
      player.vy += move.y * PLAYER.accel * dt;
      const speed = Math.hypot(player.vx, player.vy);
      if (speed > PLAYER.speed) {
        player.vx = (player.vx / speed) * PLAYER.speed;
        player.vy = (player.vy / speed) * PLAYER.speed;
      }
      // Drag, so the ship stops when the keys let go.
      player.vx *= Math.pow(0.12, dt);
      player.vy *= Math.pow(0.12, dt);
    }
    player.x = Math.min(FIELD.width - PLAYER.radius, Math.max(PLAYER.radius, player.x + player.vx * dt));
    player.y = Math.min(FIELD.height - PLAYER.radius, Math.max(PLAYER.radius, player.y + player.vy * dt));
    player.angle = Math.atan2(input.aim.y - player.y, input.aim.x - player.x);
    if (player.dashCooldown > 0) player.dashCooldown -= dt;
    if (player.invulnerable > 0) player.invulnerable = Math.max(0, player.invulnerable - dt);

    // --- firing ---
    player.fireTimer -= dt;
    if (input.fire && player.fireTimer <= 0 && !harmless) {
      const b = free(bullets);
      if (b !== null) {
        const nose = PLAYER.radius + 6;
        b.active = true;
        b.x = player.x + Math.cos(player.angle) * nose;
        b.y = player.y + Math.sin(player.angle) * nose;
        b.vx = Math.cos(player.angle) * PLAYER.bulletSpeed;
        b.vy = Math.sin(player.angle) * PLAYER.bulletSpeed;
        b.life = 1.1;
        player.fireTimer = PLAYER.fireInterval;
        events |= EVENT_SHOOT;
      }
    }

    // --- spawning ---
    if (harmless) {
      let ambient = 0;
      for (const s of spores) if (s.active) ambient += 1;
      if (ambient < 8) spawnEdgeSpore();
    } else if (state.waveState === 'fight' && state.toSpawn > 0) {
      state.spawnTimer -= dt;
      if (state.spawnTimer <= 0) {
        spawnEdgeSpore();
        state.toSpawn -= 1;
        state.spawnTimer = Math.max(0.45, SPORE.spawnInterval - state.wave * 0.06) * (0.8 + random() * 0.4);
      }
    }

    // --- spores ---
    for (const s of spores) {
      if (!s.active) continue;
      s.rot += s.rotSpeed * dt;
      s.wobble += dt;
      s.x += (s.vx + Math.sin(s.wobble * 1.7) * 18) * dt;
      s.y += (s.vy + Math.cos(s.wobble * 1.3) * 18) * dt;
      // Drift back in when one wanders off the field.
      if (s.x < -70 || s.x > FIELD.width + 70 || s.y < -70 || s.y > FIELD.height + 70) {
        const angle = Math.atan2(FIELD.height / 2 - s.y, FIELD.width / 2 - s.x);
        const speed = s.kind === KIND_LARGE ? SPORE.largeSpeed : SPORE.smallSpeed;
        s.vx = Math.cos(angle) * speed;
        s.vy = Math.sin(angle) * speed;
      }
      if (!harmless && s.kind === KIND_LARGE) {
        s.spitTimer -= dt;
        if (s.spitTimer <= 0 && s.x > 0 && s.x < FIELD.width && s.y > 0 && s.y < FIELD.height) {
          const o = free(orbs);
          if (o !== null) {
            const angle = Math.atan2(player.y - s.y, player.x - s.x);
            o.active = true;
            o.x = s.x; o.y = s.y;
            o.vx = Math.cos(angle) * SPORE.orbSpeed;
            o.vy = Math.sin(angle) * SPORE.orbSpeed;
            o.life = 6;
          }
          s.spitTimer = SPORE.spitInterval * (0.8 + random() * 0.5);
        }
      }
      if (!harmless && player.invulnerable === 0 && !dashing) {
        if (distance(s.x, s.y, player.x, player.y) < s.radius + PLAYER.radius - 4) {
          events = destroySpore(s, events);
          events = hurtPlayer('Spore impact', events);
          if (events & EVENT_OVER) break;
        }
      }
    }
    if (events & EVENT_OVER) return events;

    // --- bullets ---
    for (const b of bullets) {
      if (!b.active) continue;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
      if (b.life <= 0 || b.x < -20 || b.x > FIELD.width + 20 || b.y < -20 || b.y > FIELD.height + 20) {
        b.active = false;
        continue;
      }
      for (const s of spores) {
        if (!s.active) continue;
        if (distance(b.x, b.y, s.x, s.y) < s.radius + 5) {
          b.active = false;
          s.health -= 1;
          burst(b.x, b.y, '#ffe066', 4, 120);
          if (s.health <= 0) events = destroySpore(s, events);
          break;
        }
      }
    }

    // --- spore orbs ---
    for (const o of orbs) {
      if (!o.active) continue;
      o.x += o.vx * dt;
      o.y += o.vy * dt;
      o.life -= dt;
      if (o.life <= 0 || o.x < -20 || o.x > FIELD.width + 20 || o.y < -20 || o.y > FIELD.height + 20) {
        o.active = false;
        continue;
      }
      if (!harmless && player.invulnerable === 0 && !dashing) {
        if (distance(o.x, o.y, player.x, player.y) < PLAYER.radius + 6) {
          o.active = false;
          events = hurtPlayer('Spore orb', events);
          if (events & EVENT_OVER) break;
        }
      }
    }
    if (events & EVENT_OVER) return events;

    // --- cores ---
    for (const c of cores) {
      if (!c.active) continue;
      c.life -= dt;
      if (c.life <= 0) { c.active = false; continue; }
      const d = distance(c.x, c.y, player.x, player.y);
      if (d < CORE.magnet) {
        const pull = 420 * (1 - d / CORE.magnet) + 120;
        c.vx += ((player.x - c.x) / (d || 1)) * pull * dt * 10;
        c.vy += ((player.y - c.y) / (d || 1)) * pull * dt * 10;
      }
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.vx *= Math.pow(0.2, dt);
      c.vy *= Math.pow(0.2, dt);
      if (!harmless && d < CORE.collect) {
        c.active = false;
        state.coresCollected += 1;
        state.combo = Math.min(COMBO.max, state.combo + 1);
        state.comboTimer = COMBO.window;
        state.score += CORE.points * state.combo;
        burst(c.x, c.y, '#7df9ff', 8, 140);
        events |= EVENT_CORE;
      }
    }

    // --- particles ---
    for (const p of particles) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) { p.active = false; continue; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= Math.pow(0.1, dt);
      p.vy *= Math.pow(0.1, dt);
    }

    // --- wave clear ---
    if (!harmless && state.waveState === 'fight' && state.toSpawn === 0) {
      let left = 0;
      for (const s of spores) if (s.active) left += 1;
      if (left === 0) {
        state.waveState = 'clear';
        state.clearTimer = WAVE.clearPause;
      }
    }
    if (!harmless && state.waveState === 'clear') {
      state.clearTimer -= dt;
      if (state.clearTimer <= 0) {
        startWave(state.wave + 1);
        events |= EVENT_WAVE;
      }
    }

    return events;
  }

  reset();
  return { state, reset, step, startWave, jumpToWave };
}
