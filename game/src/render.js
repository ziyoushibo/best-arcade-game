// Drawing only: the world's state and the current screen in, pixels out. The 1280x720
// playfield is scaled to fit the window and centred, the margin filled with the
// backdrop colour. Everything is hand-drawn vector art on the canvas: a neon
// starfield, spiky spore sacs, the spore ship, glowing cores. Canvas text draws
// the HUD and the panels.
import { FIELD, FONT, LIVES, PALETTE } from './config.js';
import { createRandom } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

/** The panel's width; its height grows with its lines. */
const PANEL = { width: 640, top: 150, line: 36, bottom: 76 };

function cachedLabel(prefix) {
  let value = null;
  let text = '';
  return function label(next) {
    if (next !== value) {
      value = next;
      text = prefix + next;
    }
    return text;
  };
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const scoreLabel = cachedLabel('SCORE ');
  const waveLabel = cachedLabel('WAVE ');
  const comboLabel = cachedLabel('COMBO x');
  const finalLabel = cachedLabel('FINAL SCORE ');
  const bestLabel = cachedLabel('BEST ');

  // A fixed starfield, seeded once so every run paints the same sky.
  const starRandom = createRandom(1337);
  const stars = [];
  for (let i = 0; i < 130; i += 1) {
    stars.push({
      x: starRandom() * FIELD.width,
      y: starRandom() * FIELD.height,
      r: 0.6 + starRandom() * 1.6,
      tw: starRandom() * Math.PI * 2,
    });
  }

  let background = null;
  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
    background = null;
  }

  const fonts = new Map();
  function font(size, weight) {
    const key = `${weight || ''}${size}`;
    if (!fonts.has(key)) fonts.set(key, `${weight ? `${weight} ` : ''}${size}px ${FONT}`);
    return fonts.get(key);
  }

  function text(value, x, y, size, color, align, weight) {
    context.font = font(size, weight);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  function drawBackground(elapsed) {
    if (background === null) {
      background = context.createLinearGradient(0, 0, 0, FIELD.height);
      background.addColorStop(0, PALETTE.space);
      background.addColorStop(0.55, PALETTE.nebula1);
      background.addColorStop(1, PALETTE.nebula2);
    }
    context.fillStyle = background;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    // Two soft nebula glows.
    for (const [x, y, r, color] of [
      [980, 150, 260, 'rgba(200, 107, 255, 0.10)'],
      [220, 560, 300, 'rgba(92, 242, 200, 0.08)'],
    ]) {
      const glow = context.createRadialGradient(x, y, 0, x, y, r);
      glow.addColorStop(0, color);
      glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      context.fillStyle = glow;
      context.fillRect(x - r, y - r, r * 2, r * 2);
    }
    for (const star of stars) {
      const alpha = 0.35 + 0.4 * Math.abs(Math.sin(elapsed * 0.8 + star.tw));
      context.globalAlpha = alpha;
      context.fillStyle = '#dfe8ff';
      context.beginPath();
      context.arc(star.x, star.y, star.r, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
  }

  function drawSpore(s) {
    const spikes = 9;
    context.beginPath();
    for (let i = 0; i <= spikes * 2; i += 1) {
      const angle = s.rot + (i / (spikes * 2)) * Math.PI * 2;
      const radius = i % 2 === 0 ? s.radius : s.radius * 0.72;
      const x = s.x + Math.cos(angle) * radius;
      const y = s.y + Math.sin(angle) * radius;
      if (i === 0) context.moveTo(x, y);
      else context.lineTo(x, y);
    }
    context.closePath();
    context.fillStyle = s.kind === 0 ? PALETTE.spore : PALETTE.sporeSmall;
    context.fill();
    context.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    context.lineWidth = 2;
    context.stroke();
    // Nucleus: a darker pulsing heart, brighter on the big sacs.
    context.fillStyle = s.kind === 0 ? '#8f1038' : '#7a3c10';
    context.beginPath();
    context.arc(s.x, s.y, s.radius * 0.42, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = 'rgba(255, 255, 255, 0.75)';
    context.beginPath();
    context.arc(s.x - s.radius * 0.14, s.y - s.radius * 0.14, s.radius * 0.16, 0, Math.PI * 2);
    context.fill();
  }

  function drawPlayer(player, elapsed) {
    // Blink while invulnerable after a hit: hidden on every other tenth of a second.
    if (player.invulnerable > 0 && Math.floor(player.invulnerable * 10) % 2 === 0) return;
    context.save();
    context.translate(player.x, player.y);
    context.rotate(player.angle);
    // Engine flame, flickering with time.
    const flame = 14 + Math.sin(elapsed * 40) * 5;
    context.fillStyle = '#ffb347';
    context.beginPath();
    context.moveTo(-14, -6);
    context.lineTo(-14 - flame, 0);
    context.lineTo(-14, 6);
    context.closePath();
    context.fill();
    // Hull: a sleek dart.
    context.fillStyle = PALETTE.player;
    context.beginPath();
    context.moveTo(22, 0);
    context.lineTo(-12, -13);
    context.lineTo(-6, 0);
    context.lineTo(-12, 13);
    context.closePath();
    context.fill();
    context.strokeStyle = PALETTE.playerCore;
    context.lineWidth = 2;
    context.stroke();
    // Cockpit.
    context.fillStyle = PALETTE.playerCore;
    context.beginPath();
    context.arc(6, 0, 5, 0, Math.PI * 2);
    context.fill();
    context.restore();
    // Dash cooldown ring under the ship.
    if (player.dashCooldown > 0) {
      context.strokeStyle = 'rgba(92, 242, 200, 0.5)';
      context.lineWidth = 3;
      context.beginPath();
      context.arc(player.x, player.y, 26, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - player.dashCooldown / 1.4));
      context.stroke();
    }
  }

  function drawField(state) {
    drawBackground(state.elapsed);
    for (const c of state.cores) {
      if (!c.active) continue;
      const pulse = 1 + Math.sin(state.elapsed * 6 + c.x) * 0.15;
      context.save();
      context.translate(c.x, c.y);
      context.rotate(state.elapsed * 2);
      context.scale(pulse, pulse);
      context.fillStyle = PALETTE.core;
      context.beginPath();
      context.moveTo(0, -12);
      context.lineTo(9, 0);
      context.lineTo(0, 12);
      context.lineTo(-9, 0);
      context.closePath();
      context.fill();
      context.fillStyle = '#ffffff';
      context.beginPath();
      context.arc(0, 0, 3.5, 0, Math.PI * 2);
      context.fill();
      context.restore();
    }
    for (const b of state.bullets) {
      if (!b.active) continue;
      context.strokeStyle = PALETTE.bullet;
      context.lineWidth = 4;
      context.lineCap = 'round';
      context.beginPath();
      context.moveTo(b.x - b.vx * 0.012, b.y - b.vy * 0.012);
      context.lineTo(b.x, b.y);
      context.stroke();
    }
    for (const o of state.orbs) {
      if (!o.active) continue;
      const pulse = 1 + Math.sin(state.elapsed * 8 + o.x * 0.05) * 0.2;
      context.fillStyle = PALETTE.orb;
      context.beginPath();
      context.arc(o.x, o.y, 8 * pulse, 0, Math.PI * 2);
      context.fill();
      context.strokeStyle = 'rgba(200, 107, 255, 0.5)';
      context.lineWidth = 2;
      context.beginPath();
      context.arc(o.x, o.y, 12 * pulse, 0, Math.PI * 2);
      context.stroke();
    }
    for (const s of state.spores) {
      if (!s.active) continue;
      drawSpore(s);
    }
    for (const p of state.particles) {
      if (!p.active) continue;
      context.globalAlpha = Math.max(0, p.life / p.maxLife);
      context.fillStyle = p.color;
      context.beginPath();
      context.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
    drawPlayer(state.player, state.elapsed);
    // Wave banner, fading in the middle of the screen.
    if (state.banner.t > 0) {
      context.globalAlpha = Math.min(1, state.banner.t);
      text(state.banner.text, FIELD.width / 2, 300, 64, PALETTE.text, 'center', '800');
      context.globalAlpha = 1;
    }
  }

  function drawHud(state) {
    context.textBaseline = 'alphabetic';
    // Score, big and dead centre at the top.
    text(scoreLabel(state.score), FIELD.width / 2, 52, 44, PALETTE.text, 'center', '800');
    // Lives, top-left corner, as hearts.
    let hearts = '';
    for (let i = 0; i < LIVES; i += 1) hearts += i < state.lives ? '♥' : '♡';
    text(hearts, 24, 46, 34, PALETTE.danger, 'left', '800');
    text(comboLabel(state.combo), 24, 84, 22, state.combo > 1 ? PALETTE.core : PALETTE.muted, 'left', '700');
    // Wave, top-right corner.
    text(waveLabel(state.wave), FIELD.width - 24, 46, 30, PALETTE.text, 'right', '800');
    text('SHIFT dash', FIELD.width - 24, 84, 20, PALETTE.muted, 'right');
  }

  function drawPanel(title, lines, prompt) {
    const height = PANEL.top + lines.length * PANEL.line + PANEL.bottom;
    const x = (FIELD.width - PANEL.width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = 'rgba(7, 11, 22, 0.72)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.fillStyle = PALETTE.panel;
    context.fillRect(x, y, PANEL.width, height);
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    context.strokeRect(x, y, PANEL.width, height);
    context.textBaseline = 'alphabetic';
    text(title, FIELD.width / 2, y + 78, 52, PALETTE.text, 'center', '800');
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], FIELD.width / 2, y + PANEL.top + index * PANEL.line, 22, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 38, 24, PALETTE.core, 'center', '700');
  }

  const TITLE_LINES = [
    'Blast the spore sacs. Big ones split into small ones.',
    'Grab the glowing cores to raise your combo multiplier.',
    'WASD or arrows to fly · mouse to aim · hold click or Space to fire',
    'Shift to dash through danger · R to restart · P to pause',
    '',
  ];
  const PAUSED_LINES = ['The spores will wait for you.'];
  const OVER_LINES = ['', '', ''];

  /** Paint one frame: the field, then the HUD or a panel for the screen the game is on. */
  function draw(state, screen, best) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawField(state);
    drawHud(state);
    if (screen === SCREEN_TITLE) {
      TITLE_LINES[4] = bestLabel(best);
      drawPanel('SPORESTORM', TITLE_LINES, 'Click or press Space to launch');
    } else if (screen === SCREEN_PAUSED) {
      drawPanel('PAUSED', PAUSED_LINES, 'Press P to keep flying');
    } else if (screen === SCREEN_OVER) {
      OVER_LINES[0] = state.lastDeath ? `Hull breach — ${state.lastDeath.toLowerCase()}.` : '';
      OVER_LINES[1] = finalLabel(state.score);
      OVER_LINES[2] = bestLabel(best);
      drawPanel('GAME OVER', OVER_LINES, 'Press R to fly again');
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, view };
}
