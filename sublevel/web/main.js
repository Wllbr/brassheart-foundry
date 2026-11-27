// SUBLEVEL prototype: plays the engine's events with the code-drawn cast and effects.
import { Game, REELS, MAXH, W, S, P, D, TIERS, BUYS, MAXWIN } from './engine.js';
import { drawSym, drawElevator, drawDesk, drawBox, drawCrane, BAND_TINT, BAND_CELL, rr } from './art.js';
import * as sfx from './sfx.js';

const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');
let dpr = 1;
function resize() {
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr;
  canvas.style.width = innerWidth + 'px'; canvas.style.height = innerHeight + 'px';
}
addEventListener('resize', resize); resize();

const FLOORS = ['RECEPTION', 'OPEN PLAN', 'BREAK ROOM', 'HUMAN RESOURCES', 'LEGAL', 'COMPLIANCE', 'BOARD ROOM ANNEX',
  'ARCHIVE OF UNPAID OVERTIME', 'EXECUTIVE WELLNESS', 'SHAREHOLDER LOUNGE', 'QUARTERLY RESULTS', 'THE EARNINGS CALL'];
const MEMOS = ['Per my last spin...', "Let's circle back.", 'Not a culture fit.', 'Quick sync?', 'Low-hanging fruit.',
  'Moving forward...', "Let's take this offline.", 'Bandwidth issue.', 'Noted for your review.', 'Please advise.'];
const WIN_TIERS = [
  { at: 10000, name: 'HOSTILE BID', kind: 'crane' },
  { at: 1000, name: 'GOLDEN PARACHUTE', kind: 'parachute' },
  { at: 200, name: 'EMPLOYEE OF THE MONTH', kind: 'portrait' },
  { at: 50, name: 'EXCEEDS EXPECTATIONS', kind: 'stamp' },
  { at: 10, name: 'MEETS EXPECTATIONS', kind: 'star' },
];

const game = new Game();
const ui = { balance: 10000, bet: 1, turbo: false, busy: false };
const BETS = [0.2, 0.5, 1, 2, 5, 10, 20, 50, 100];
const disp = {
  h: 3, hAnim: 3, cells: [], desks: null, G: 1, chart: [1], mode: 'base', tier: -1, spinsLeft: 0,
  roundWin: 0, winShown: 0, elevs: [], tape: [], plateGlitch: 0, night: 0, shake: 0, flash: 0,
};
let now = 0, last = performance.now() / 1000;
const timers = [];
const fx = [];

const speed = () => (ui.turbo ? 2.2 : 1);
const wait = (ms) => new Promise((res) => timers.push({ at: now + ms / 1000 / speed(), res }));
const ease = (p) => 1 - Math.pow(1 - Math.min(Math.max(p, 0), 1), 3);
const clamp01 = (p) => Math.min(Math.max(p, 0), 1);
const money = (v) => '$' + v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const rnd = (a, b) => a + Math.random() * (b - a);

function emptyBoard() {
  disp.cells = Array.from({ length: REELS }, () => Array(MAXH).fill(null));
}
function mkCell(c, y, dropDelay = 0) {
  return { s: c.s, m: c.m, seed: Math.random() * 10, dropAt: now + dropDelay, win: 0, winAt: 0, redactAt: 0, walkAt: 0 };
}
function idleBoard() {
  emptyBoard();
  const b = []; const ev = [];
  game.G = 1;
  const board = game.freshBoard(3, ev);
  for (let r = 0; r < REELS; r++) for (let y = 0; y < 3; y++) disp.cells[r][y] = mkCell(board[r][y], y, -1);
}

// ---------- layout ----------
function L() {
  const Wc = canvas.width / dpr, Hc = canvas.height / dpr;
  const wide = Wc > 900;
  const top = wide ? 122 : 150, bottom = wide ? 128 : 178;
  const availW = Math.min(Wc - 24, wide ? 600 : 560), availH = Hc - top - bottom;
  const rows = Math.max(disp.hAnim, 4.5);
  const z = Math.floor(Math.min(availW / REELS, availH / rows));
  const gx = Math.round((Wc - z * REELS) / 2), gy = top + 4;
  return { Wc, Hc, wide, z, gx, gy, top, bottom };
}
const cellXY = (l, r, y) => [l.gx + r * l.z, l.gy + y * l.z];

// ---------- effects ----------
function addFx(o) { o.t0 = now; fx.push(o); return o; }
function particles(x, y, n, kind) {
  for (let i = 0; i < n; i++) {
    addFx({ kind: 'p', p: kind, x, y, vx: rnd(-120, 120), vy: rnd(-260, -40), rot: rnd(0, 6), vr: rnd(-8, 8), life: rnd(0.8, 1.6), c: kind === 'confetti' ? ['#ffd23f', '#ff3b3b', '#39ff7a', '#2e86c1', '#fff'][i % 5] : '#f4f1ea' });
  }
}
function popText(text, x, y, color = '#ffd23f', size = 26, life = 1.2) { addFx({ kind: 'text', text, x, y, color, size, life }); }
function banner(title, sub = '', life = 2, color = '#ffd23f') { return addFx({ kind: 'banner', title, sub, life, color }); }
function plate() { addFx({ kind: 'plate', life: 2.2, floor: disp.h }); }

function drawFx(l) {
  for (let i = fx.length - 1; i >= 0; i--) {
    const f = fx[i];
    const age = (now - f.t0);
    if (f.life !== undefined && age > f.life) { fx.splice(i, 1); continue; }
    const p = f.life ? age / f.life : 0;
    ctx.save();
    if (f.kind === 'p') {
      const x = f.x + f.vx * age, y = f.y + f.vy * age + 400 * age * age;
      ctx.translate(x, y); ctx.rotate(f.rot + f.vr * age); ctx.globalAlpha = 1 - p;
      ctx.fillStyle = f.c;
      if (f.p === 'paper') { ctx.fillRect(-5, -7, 10, 14); ctx.fillStyle = '#aaa'; ctx.fillRect(-3, -3, 6, 1); ctx.fillRect(-3, 0, 6, 1); }
      else ctx.fillRect(-3, -2, 6, 4);
    } else if (f.kind === 'text') {
      ctx.globalAlpha = 1 - p * p; ctx.font = `900 ${f.size}px Impact, sans-serif`; ctx.textAlign = 'center';
      ctx.lineWidth = 5; ctx.strokeStyle = '#111'; ctx.strokeText(f.text, f.x, f.y - p * 40);
      ctx.fillStyle = f.color; ctx.fillText(f.text, f.x, f.y - p * 40);
    } else if (f.kind === 'banner') {
      const a = Math.min(1, age * 5, (f.life - age) * 4);
      ctx.globalAlpha = a;
      const cy = l.gy + Math.min(disp.hAnim, 6) * l.z * 0.5;
      ctx.fillStyle = 'rgba(10,10,12,0.82)'; ctx.fillRect(0, cy - 54, l.Wc, f.sub ? 108 : 80);
      ctx.fillStyle = f.color; ctx.fillRect(0, cy - 54, l.Wc, 4); ctx.fillRect(0, cy + (f.sub ? 50 : 22), l.Wc, 4);
      ctx.textAlign = 'center'; ctx.font = `900 ${Math.min(52, l.Wc / 14)}px Impact, sans-serif`;
      ctx.fillStyle = f.color; ctx.fillText(f.title, l.Wc / 2, cy + 4);
      if (f.sub) { ctx.font = `bold 20px "Courier New", monospace`; ctx.fillStyle = '#f4f1ea'; ctx.fillText(f.sub, l.Wc / 2, cy + 36); }
    } else if (f.kind === 'plate') { // brass floor plate slams into the frame
      const s = age < 0.15 ? 1.6 - (age / 0.15) * 0.6 : 1;
      const a = Math.min(1, (f.life - age) * 3);
      ctx.globalAlpha = a;
      const cx = l.Wc / 2, cy = l.gy + Math.min(disp.hAnim, 7) * l.z * 0.5;
      ctx.translate(cx, cy); ctx.scale(s, s);
      const txt = `B${f.floor} · ${FLOORS[f.floor - 1]}`;
      ctx.font = '900 30px Impact, sans-serif'; const tw = ctx.measureText(txt).width;
      const g = ctx.createLinearGradient(0, -34, 0, 34); g.addColorStop(0, '#f3d27a'); g.addColorStop(0.5, '#b8862b'); g.addColorStop(1, '#6b4a14');
      rr(ctx, -tw / 2 - 30, -34, tw + 60, 68, 8); ctx.fillStyle = g; ctx.fill();
      ctx.strokeStyle = '#3d2a08'; ctx.lineWidth = 3; ctx.stroke();
      for (const sx of [-tw / 2 - 18, tw / 2 + 18]) { ctx.beginPath(); ctx.arc(sx, 0, 4, 0, 7); ctx.fillStyle = '#3d2a08'; ctx.fill(); }
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#2b1d05'; ctx.fillText(txt, 0, 2);
    } else if (f.kind === 'tear') { // the floor's grid line tears like perforated paper
      const y = l.gy + f.row * l.z;
      const prog = clamp01(age / 0.45);
      ctx.strokeStyle = '#111'; ctx.lineWidth = 4;
      ctx.beginPath();
      const x1 = l.gx + l.z * REELS * prog;
      for (let x = l.gx, k = 0; x <= x1; x += 10, k++) { const yy = y + (k % 2 ? 6 : -6); k ? ctx.lineTo(x, yy) : ctx.moveTo(x, yy); }
      ctx.stroke();
      ctx.globalAlpha = 1 - clamp01((age - 0.45) / 0.4);
      ctx.fillStyle = '#e8e1cf';
      for (let x = l.gx; x < x1; x += 20) ctx.fillRect(x, y - 2, 10, 4);
    } else if (f.kind === 'crane') {
      const { from, to, dur } = f;
      const q = clamp01(age / dur);
      const x = from[0] + (to[0] - from[0]) * q, y = from[1] + (to[1] - from[1]) * q - Math.sin(q * Math.PI) * 80;
      drawCrane(ctx, x, y, l.z, Math.atan2(to[1] - from[1], to[0] - from[0]) * 0.3, Math.abs(Math.sin(age * 18)));
    } else if (f.kind === 'memo') { // HR sticky note slapped on the glass
      const a = Math.min(1, age * 6, (f.life - age) * 3);
      ctx.globalAlpha = a;
      ctx.translate(f.x, f.y); ctx.rotate(f.rot);
      ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(-86, -50, 180, 110);
      ctx.fillStyle = '#ffef7a'; ctx.fillRect(-90, -55, 180, 110);
      ctx.fillStyle = '#c62828'; ctx.font = 'bold 14px "Courier New", monospace'; ctx.textAlign = 'center';
      ctx.fillText('MEMO: HR', 0, -28);
      ctx.fillStyle = '#222'; ctx.font = 'italic 17px Georgia, serif'; ctx.fillText(f.text, 0, 6);
      ctx.font = '12px "Courier New", monospace'; ctx.fillText('- Management', 30, 36);
    } else if (f.kind === 'scene') {
      f.draw(l, age, p);
    }
    ctx.restore();
  }
}

// ---------- drawing ----------
function bandOf(y) { return Math.min((y / 3) | 0, 3); }
function drawBackground(l) {
  const depth = Math.min(disp.hAnim, 12) / 12;
  const g = ctx.createLinearGradient(0, 0, 0, l.Hc);
  const top = lerpColor('#cfe6d6', '#2a0f14', depth), bot = lerpColor('#9fbfae', '#0b0507', depth);
  g.addColorStop(0, top); g.addColorStop(1, bot);
  ctx.fillStyle = g; ctx.fillRect(0, 0, l.Wc, l.Hc);
  // concrete shaft walls parallaxing past each floor
  const scroll = disp.hAnim * 40;
  ctx.fillStyle = 'rgba(0,0,0,0.08)';
  for (let y = -((scroll) % 120); y < l.Hc; y += 120) { ctx.fillRect(0, y, l.Wc, 3); }
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  for (let x = 0; x < l.Wc; x += 64) ctx.fillRect(x, 0, 1, l.Hc);
  // the walls breathe on the deepest floors
  if (disp.hAnim > 9) {
    const b = (Math.sin(now * 1.3) * 0.5 + 0.5) * (disp.hAnim - 9) / 3;
    ctx.fillStyle = `rgba(120,0,10,${0.18 * b})`; ctx.fillRect(0, 0, l.Wc, l.Hc);
  }
  if (disp.night > 0) { ctx.fillStyle = `rgba(8,12,40,${0.45 * disp.night})`; ctx.fillRect(0, 0, l.Wc, l.Hc); }
}
function lerpColor(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16)), pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return '#' + pa.map((v, i) => Math.round(v + (pb[i] - v) * t).toString(16).padStart(2, '0')).join('');
}

function drawGrid(l) {
  const { z, gx, gy } = l;
  const h = disp.h;
  const visH = disp.hAnim;
  // brass shaft frame (scuffs as it descends)
  const fw = 10;
  const fg = ctx.createLinearGradient(gx - fw, 0, gx, 0);
  fg.addColorStop(0, '#6b4a14'); fg.addColorStop(1, '#d4a84a');
  ctx.fillStyle = '#1a1412'; ctx.fillRect(gx - fw, gy - fw, z * REELS + fw * 2, z * visH + fw * 2);
  ctx.fillStyle = lerpColor('#c9a24a', '#5c3b22', Math.min(1, visH / 12));
  ctx.fillRect(gx - fw, gy - fw, fw, z * visH + fw * 2); ctx.fillRect(gx + z * REELS, gy - fw, fw, z * visH + fw * 2);
  ctx.fillRect(gx - fw, gy - fw, z * REELS + fw * 2, fw);
  ctx.fillRect(gx - fw, gy + z * visH, z * REELS + fw * 2, fw);
  ctx.save();
  ctx.beginPath(); ctx.rect(gx, gy, z * REELS, z * visH); ctx.clip();
  for (let r = 0; r < REELS; r++) for (let y = 0; y < Math.ceil(visH); y++) {
    const [x, yy] = cellXY(l, r, y);
    const b = bandOf(y);
    ctx.fillStyle = BAND_CELL[b]; ctx.fillRect(x, yy, z, z);
    ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, yy + 0.5, z - 1, z - 1);
  }
  // fluorescent tubes between rows, flickering more the deeper they are
  for (let y = 1; y < Math.ceil(visH); y++) {
    const fl = y >= 9 ? (Math.sin(now * 7.5) > 0.2 ? 1 : 0.2) : y >= 3 && Math.random() < 0.02 ? 0.2 : 1;
    ctx.fillStyle = y >= 6 ? `rgba(255,120,90,${0.35 * fl})` : `rgba(230,255,240,${0.35 * fl})`;
    ctx.fillRect(gx, gy + y * z - 1, z * REELS, 2);
  }
  // desks under symbols
  if (disp.desks) for (let r = 0; r < REELS; r++) for (let y = 0; y < h; y++) {
    const v = disp.desks[r][y]; if (v > 1) { const [x, yy] = cellXY(l, r, y); drawDesk(ctx, x, yy, z, v); }
  }
  // symbols
  for (let r = 0; r < REELS; r++) for (let y = 0; y < MAXH; y++) {
    const c = disp.cells[r][y]; if (!c) continue;
    let [x, yy] = cellXY(l, r, y);
    const da = now - c.dropAt;
    if (da < 0) continue;
    const dp = clamp01(da / 0.28);
    yy -= (1 - ease(dp)) * z * 1.2;
    ctx.globalAlpha = Math.min(1, dp * 2);
    const st = { win: 0, deep: y >= 6, seed: c.seed, winText: c.winText };
    if (c.winAt && now >= c.winAt) st.win = clamp01((now - c.winAt) / 0.9);
    if (c.walkAt && now >= c.walkAt) { // fired: packs a box and walks off the grid
      const wa = now - c.walkAt;
      const shift = Math.max(0, wa - 0.35) * z * 3.2 * (c.walkDir || 1);
      ctx.save(); ctx.translate(x + shift + z * 0.2, yy + z * 0.05 - Math.abs(Math.sin(wa * 14)) * 3); ctx.scale(0.6, 0.6);
      drawSym(ctx, c.s, c.m, 0, 0, z, now, st); ctx.restore();
      drawBox(ctx, x + shift, yy, z);
      ctx.strokeStyle = '#222'; ctx.lineWidth = 3;
      const leg = Math.sin(wa * 14) * z * 0.08;
      ctx.beginPath(); ctx.moveTo(x + shift + z * 0.38, yy + z * 0.92); ctx.lineTo(x + shift + z * 0.38 + leg, yy + z); ctx.moveTo(x + shift + z * 0.62, yy + z * 0.92); ctx.lineTo(x + shift + z * 0.62 - leg, yy + z); ctx.stroke();
    } else {
      drawSym(ctx, c.s, c.m, x, yy, z, now, st);
    }
    ctx.globalAlpha = 1;
    if (c.redactAt && now >= c.redactAt) { // black censor bars slam across, one per beat
      const ra = now - c.redactAt;
      ctx.fillStyle = '#050505';
      for (let i = 0; i < 4; i++) {
        const bp = clamp01((ra - i * 0.06) / 0.08);
        ctx.fillRect(x, yy + z * (0.08 + i * 0.22), z * bp, z * 0.17);
      }
      if (ra > 0.32) { ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.font = `bold ${z * 0.12}px "Courier New", monospace`; ctx.textAlign = 'center'; ctx.fillText('REDACTED', x + z / 2, yy + z * 0.55); ctx.textAlign = 'left'; }
    }
  }
  // elevator doors
  for (const e of disp.elevs) {
    const [x, y0] = cellXY(l, e.r, e.y0);
    drawElevator(ctx, x + 2, y0 + 2, z - 4, (e.y1 - e.y0 + 1) * z - 4, e.open, now, e.y0 >= 6);
  }
  // red tape from wilds to the cells they connect
  for (const tp of disp.tape) {
    const a = clamp01((now - tp.t0) / 0.25);
    ctx.strokeStyle = '#d7263d'; ctx.lineWidth = 4; ctx.globalAlpha = 0.9;
    const [x0, y0] = cellXY(l, tp.from[0], tp.from[1]);
    for (const c of tp.to) {
      const [x1, y1] = cellXY(l, c[0], c[1]);
      ctx.beginPath(); ctx.moveTo(x0 + z / 2, y0 + z / 2); ctx.lineTo(x0 + z / 2 + (x1 - x0) * a, y0 + z / 2 + (y1 - y0) * a); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  ctx.restore();
  // floor numbers down the side
  ctx.font = 'bold 13px "Courier New", monospace'; ctx.textAlign = 'right';
  for (let y = 0; y < Math.ceil(visH); y++) {
    ctx.fillStyle = y >= 6 ? '#ff9d8a' : '#2b3a33';
    if (disp.hAnim > 6) ctx.fillStyle = '#e8d8c8';
    ctx.fillText('B' + (y + 1), gx - 14, gy + y * z + z / 2 + 4);
  }
  ctx.textAlign = 'left';
}

function drawHUD(l) {
  const { Wc, wide } = l;
  // logo
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.font = '900 34px Impact, sans-serif'; ctx.fillStyle = '#111';
  ctx.fillText('SUBLEVEL', 18, 44);
  ctx.fillStyle = disp.hAnim > 6 ? '#ff3b3b' : '#1d6b4f'; ctx.fillText('SUBLEVEL', 16, 42);
  ctx.font = 'bold 11px "Courier New", monospace'; ctx.fillStyle = disp.hAnim > 6 ? '#e8d8c8' : '#2b3a33';
  ctx.fillText('A MEGACORP WITH FLOORS THAT GO DOWN', 17, 60);
  // floor counter (glitches past B12)
  const px = wide ? Wc - 250 : Wc - 170, py = wide ? 18 : 14;
  rr(ctx, px, py, wide ? 230 : 156, 50, 6); ctx.fillStyle = '#0d0d0d'; ctx.fill();
  ctx.font = '900 30px "Courier New", monospace'; ctx.fillStyle = '#ffb02e';
  let ft = 'B' + disp.h;
  if (disp.G > 1 || now < disp.plateGlitch) {
    const glitch = ['B13', 'B-1', '#REF!', 'B∞', '#DIV/0', 'B-13', 'NaN'];
    ft = now < disp.plateGlitch ? glitch[Math.floor(now * 20) % glitch.length] : 'B12+';
  }
  ctx.fillText(ft, px + 12, py + 35);
  ctx.font = 'bold 11px "Courier New", monospace'; ctx.fillStyle = '#ffb02e';
  ctx.fillText('FLOOR', px + 12, py + 12);
  if (wide) { ctx.fillStyle = '#8a7a5a'; ctx.fillText(FLOORS[disp.h - 1].slice(0, 18), px + 100, py + 12); }
  // earnings multiplier + stock chart
  if (disp.G > 1) {
    ctx.fillStyle = '#39ff7a'; ctx.font = '900 22px Impact, sans-serif';
    ctx.fillText('EARNINGS x' + disp.G.toFixed(1), wide ? px + 100 : px + 70, py + 38);
    const cx0 = l.gx + l.z * REELS + 20, cw = wide ? 160 : 0;
    if (cw) {
      const ch = l.z * disp.hAnim, cy0 = l.gy;
      ctx.strokeStyle = '#39ff7a'; ctx.lineWidth = 3; ctx.beginPath();
      const n = disp.chart.length, mx = Math.max(...disp.chart);
      disp.chart.forEach((v, i) => { const x = cx0 + (i / Math.max(n - 1, 1)) * cw, y = cy0 + ch - (v / mx) * ch * 0.9; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
      ctx.stroke();
    }
  }
  // payroll ticker (round win)
  const win = disp.winShown;
  if (win > 0 || disp.mode === 'bonus') {
    const tw = 300, tx = (Wc - tw) / 2, ty = wide ? 22 : 74;
    ctx.fillStyle = '#f4f1ea'; ctx.fillRect(tx, ty, tw, 40);
    ctx.fillStyle = '#c9c2b0'; for (let i = 0; i < tw; i += 14) { ctx.beginPath(); ctx.arc(tx + i + 7, ty + 4, 2.5, 0, 7); ctx.arc(tx + i + 7, ty + 36, 2.5, 0, 7); ctx.fill(); }
    ctx.textAlign = 'center'; ctx.fillStyle = '#1b1b1b'; ctx.font = 'bold 24px "Courier New", monospace';
    ctx.fillText('PAYROLL ' + money(win * ui.bet), Wc / 2, ty + 28); ctx.textAlign = 'left';
  }
  // bonus header
  if (disp.mode === 'bonus') {
    ctx.textAlign = 'center'; ctx.font = '900 20px Impact, sans-serif';
    ctx.fillStyle = ['#7fb3ff', '#ffb02e', '#ff3b3b'][disp.tier];
    ctx.fillText(`${TIERS[disp.tier].toUpperCase()} · ${disp.spinsLeft} SPIN${disp.spinsLeft === 1 ? '' : 'S'} LEFT`, Wc / 2, l.gy - 16);
    ctx.textAlign = 'left';
  }
}

function frame() {
  const t = performance.now() / 1000;
  const dt = Math.min(0.05, t - last); last = t;
  now += dt * speed();
  for (let i = timers.length - 1; i >= 0; i--) if (now >= timers[i].at) { const f = timers[i]; timers.splice(i, 1); f.res(); }
  disp.hAnim += (disp.h - disp.hAnim) * Math.min(1, dt * 6 * speed());
  if (Math.abs(disp.h - disp.hAnim) < 0.01) disp.hAnim = disp.h;
  const l = L();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (disp.shake > 0) { ctx.translate(rnd(-1, 1) * disp.shake, rnd(-1, 1) * disp.shake); disp.shake = Math.max(0, disp.shake - dt * 40); }
  drawBackground(l);
  drawGrid(l);
  drawHUD(l);
  drawFx(l);
  if (disp.flash > 0) { ctx.fillStyle = `rgba(255,255,255,${disp.flash})`; ctx.fillRect(0, 0, l.Wc, l.Hc); disp.flash = Math.max(0, disp.flash - dt * 3); }
  requestAnimationFrame(frame);
}

// ---------- event player ----------
async function playDrop(e) {
  emptyBoard();
  disp.h = e.h;
  sfx.setDepth(e.h);
  for (let r = 0; r < REELS; r++) for (let y = 0; y < e.h; y++) disp.cells[r][y] = mkCell(e.board[r][y], y, r * 0.06 + y * 0.015);
  // elevator stacks: group contiguous cells per reel
  disp.elevs = [];
  const byReel = {};
  for (const [r, y] of e.elev) (byReel[r] ||= []).push(y);
  for (const r in byReel) { const ys = byReel[r].sort((a, b) => a - b); disp.elevs.push({ r: +r, y0: ys[0], y1: ys[ys.length - 1], open: 0 }); }
  await wait(500);
  if (disp.elevs.length) {
    await wait(200);
    sfx.ding();
    const t0 = now;
    while (now - t0 < 0.7) { for (const el of disp.elevs) el.open = ease((now - t0) / 0.7); await wait(16); }
    disp.elevs = [];
    const l = L();
    for (const [r, y] of e.elev) { const c = disp.cells[r][y]; if (c) c.dropAt = now - 0.1; }
    const [x, y] = cellXY(l, e.elev[0][0], e.elev[0][1]);
    popText('DING', x + l.z / 2, y, '#ffd23f', 22);
    await wait(250);
  }
}

async function playWin(e) {
  const l = L();
  const t = now;
  disp.tape = [];
  for (const wn of e.wins) {
    const wilds = wn.cells.filter(([r, y]) => disp.cells[r][y] && disp.cells[r][y].s === W);
    for (const wc of wilds) disp.tape.push({ from: wc, to: wn.cells.filter(([r, y]) => !(r === wc[0] && y === wc[1])), t0: now });
    for (const [r, y] of wn.cells) { const c = disp.cells[r][y]; if (c && !c.winAt) { c.winAt = t; c.winText = money(e.amount * ui.bet).replace('.00', ''); } }
  }
  const big = e.wins.reduce((a, b) => (a.amount > b.amount ? a : b));
  const [x, y] = cellXY(l, big.cells[0][0], big.cells[0][1]);
  const label = '+' + money(e.amount * ui.bet) + (e.G > 1 ? `  (x${e.G.toFixed(1)})` : '');
  popText(label, l.gx + l.z * REELS / 2, Math.max(y, l.gy + 30), e.G > 1 ? '#39ff7a' : '#ffd23f', 30, 1.3);
  if (big.mult > 1) popText(`DESK MULTIPLIER x${big.mult.toFixed(big.mult % 1 ? 1 : 0)}`, l.gx + l.z * REELS / 2, Math.max(y, l.gy + 30) + 36, '#ff3b3b', 20, 1.3);
  sfx.printer();
  countTo(e.running, 0.6);
  await wait(1000);
  disp.tape = [];
  // redaction
  let k = 0;
  const cells = new Set();
  for (const wn of e.wins) for (const [r, y] of wn.cells) cells.add(r * 100 + y);
  for (const key of cells) { const c = disp.cells[(key / 100) | 0][key % 100]; if (c) { c.redactAt = now + (k++ % 6) * 0.03; } }
  sfx.redact(); setTimeout(sfx.redact, 80); setTimeout(sfx.stamp, 260);
  await wait(560);
  for (const key of cells) disp.cells[(key / 100) | 0][key % 100] = null;
}

async function playPinkSlip(e) {
  const l = L();
  const [sx, sy] = cellXY(l, e.slips[0][0], e.slips[0][1]);
  banner('LAYOFFS', 'A Pink Slip has been issued', 1.4, '#ff9ec7');
  await wait(400);
  // the slip folds into a crane and flies to every fired symbol
  for (const [r, y] of e.slips) { const c = disp.cells[r][y]; if (c) c.redactAt = now; }
  let from = [sx + l.z / 2, sy + l.z / 2];
  const order = e.fired.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  for (const [r, y] of order.slice(0, 12)) {
    const [tx, ty] = cellXY(l, r, y);
    const to = [tx + l.z / 2, ty + l.z / 2];
    addFx({ kind: 'crane', from, to, dur: 0.22, life: 0.24 });
    sfx.whoosh();
    await wait(220);
    const c = disp.cells[r][y]; if (c) { c.walkAt = now; c.walkDir = r < 3 ? -1 : 1; }
    from = to;
  }
  for (const [r, y] of order.slice(12)) { const c = disp.cells[r][y]; if (c) { c.walkAt = now; c.walkDir = r < 3 ? -1 : 1; } }
  await wait(1100);
  for (const [r, y] of e.fired) disp.cells[r][y] = null;
  for (const [r, y] of e.slips) disp.cells[r][y] = null;
}

async function playRefill(e) {
  for (const [r, y, c] of e.cells) disp.cells[r][y] = mkCell(c, y, Math.random() * 0.12);
  if (e.desks.length) {
    const l = L();
    for (const [r, y, v] of e.desks) {
      disp.desks[r][y] = v;
      const [x, yy] = cellXY(l, r, y);
      popText('DESK x' + v, x + l.z / 2, yy + l.z / 2, '#ffd23f', 18);
    }
    sfx.thump();
  }
  await wait(360);
}

async function playFloor(e) {
  const l = L();
  addFx({ kind: 'tear', row: e.h - 1, life: 0.9 });
  sfx.tear();
  await wait(380);
  disp.h = e.h; sfx.setDepth(e.h);
  disp.shake = 12;
  for (let r = 0; r < REELS; r++) disp.cells[r][e.h - 1] = mkCell(e.row[r], e.h - 1, 0.25 + r * 0.04);
  for (let i = 0; i < 6; i++) particles(l.gx + rnd(0, l.z * REELS), l.gy + (e.h - 1) * l.z, 2, 'paper');
  plate();
  sfx.thump();
  await wait(e.h >= 7 ? 900 : 700);
}

async function playOverflow(e) {
  disp.G = e.G; disp.chart.push(e.G);
  disp.plateGlitch = now + 0.8;
  sfx.glitch();
  disp.shake = 6;
  const l = L();
  popText('EARNINGS x' + e.G.toFixed(1), l.Wc / 2, l.gy + l.z * 6, '#39ff7a', 34, 1.2);
  await wait(800);
}

function countTo(v, dur) {
  const from = disp.winShown, t0 = now;
  (async () => { while (now - t0 < dur) { disp.winShown = from + (v - from) * ease((now - t0) / dur); await wait(16); } disp.winShown = v; })();
}

// Keycards float up and swipe through a reader: red, red, then green.
async function playTrigger(e) {
  const l = L();
  const cards = [];
  for (let r = 0; r < REELS; r++) for (let y = 0; y < disp.h; y++) { const c = disp.cells[r][y]; if (c && c.s === S) cards.push([r, y]); }
  if (!e.bought && cards.length) {
    for (const [r, y] of cards) disp.cells[r][y].winAt = now;
    await wait(500);
  }
  addFx({
    kind: 'scene', life: 2.2, draw: (l2, age) => {
      const cx = l2.Wc / 2, cy = l2.gy + l2.z * 2;
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(0, 0, l2.Wc, l2.Hc);
      rr(ctx, cx - 70, cy - 90, 140, 180, 12); ctx.fillStyle = '#2a2d31'; ctx.fill();
      ctx.fillStyle = '#111'; ctx.fillRect(cx - 50, cy - 10, 100, 12);
      const n = Math.max(3, e.keycards);
      for (let i = 0; i < Math.min(n, 5); i++) {
        const st = 0.25 + i * 0.32, q = clamp01((age - st) / 0.28);
        if (age < st) continue;
        const yy = cy - 70 + q * 130;
        ctx.save(); ctx.globalAlpha = 1 - clamp01((age - st - 0.3) / 0.2);
        drawSym(ctx, S, 1, cx - 30, yy - 30, 60, now, { win: 0, deep: false, seed: i });
        ctx.restore();
      }
      const okAt = 0.25 + (Math.min(n, 5) - 1) * 0.32 + 0.3;
      const ok = age > okAt;
      ctx.beginPath(); ctx.arc(cx, cy - 60, 10, 0, 7); ctx.fillStyle = ok ? '#27ff6a' : Math.floor(age * 6) % 2 ? '#ff2b2b' : '#5a1010'; ctx.fill();
      ctx.textAlign = 'center'; ctx.font = 'bold 16px "Courier New", monospace'; ctx.fillStyle = ok ? '#27ff6a' : '#ff6b6b';
      ctx.fillText(ok ? 'ACCESS GRANTED' : 'ACCESS DENIED', cx, cy + 70);
      ctx.textAlign = 'left';
    },
  });
  for (let i = 0; i < Math.min(Math.max(3, e.keycards), 5); i++) { setTimeout(() => sfx.swipe(false), (250 + i * 320) / speed()); }
  await wait(250 + Math.min(Math.max(3, e.keycards), 5) * 320 + 100);
  sfx.swipe(true);
  await wait(800);
}

async function playBonusIntro(tier, spins) {
  sfx.unlock();
  if (tier === 0) { // the clock hits 5:00, keeps going, spins backwards; a faceless janitor mops the reels
    addFx({
      kind: 'scene', life: 3.2, draw: (l, age) => {
        disp.night = clamp01(age / 1.2);
        const cx = l.Wc / 2, cy = l.gy + l.z * 2.2, R = Math.min(120, l.Wc / 5);
        ctx.fillStyle = 'rgba(5,8,25,0.55)'; ctx.fillRect(0, 0, l.Wc, l.Hc);
        ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fillStyle = '#f4f1ea'; ctx.fill(); ctx.lineWidth = 8; ctx.strokeStyle = '#222'; ctx.stroke();
        for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; ctx.fillStyle = '#222'; ctx.fillRect(cx + Math.cos(a) * R * 0.82 - 3, cy + Math.sin(a) * R * 0.82 - 3, 6, 6); }
        const spin = age < 1 ? age * 2 : 2 - (age - 1) * 9;
        const ha = -Math.PI / 2 + (5 / 12) * 6.283 + spin * 0.5, ma = -Math.PI / 2 + spin * 6.283;
        ctx.strokeStyle = '#111'; ctx.lineCap = 'round';
        ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(ha) * R * 0.5, cy + Math.sin(ha) * R * 0.5); ctx.stroke();
        ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(ma) * R * 0.75, cy + Math.sin(ma) * R * 0.75); ctx.stroke();
        if (age > 1.8) { // janitor mop sweep
          const mx = -100 + (age - 1.8) / 1.3 * (l.Wc + 200);
          ctx.fillStyle = 'rgba(160,190,210,0.5)'; ctx.fillRect(0, l.gy, mx, l.z * disp.hAnim);
          ctx.fillStyle = '#3b4a5a'; rr(ctx, mx - 20, l.gy + l.z * 1.2, 40, 90, 14); ctx.fill(); // body
          ctx.beginPath(); ctx.arc(mx, l.gy + l.z * 1.2 - 14, 18, 0, 7); ctx.fillStyle = '#d9d2c4'; ctx.fill(); // blank face
          ctx.strokeStyle = '#8a6a3a'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(mx + 10, l.gy + l.z * 1.2 + 20); ctx.lineTo(mx + 50, l.gy + l.z * 1.2 + 130); ctx.stroke();
          ctx.fillStyle = '#ddd'; ctx.fillRect(mx + 30, l.gy + l.z * 1.2 + 125, 44, 14);
        }
      },
    });
    for (let i = 0; i < 16; i++) setTimeout(sfx.clockTick, (i * 120) / speed());
    await wait(3200);
  } else if (tier === 1) { // org chart draws itself; boxes get crossed out; lines snap into the new grid
    addFx({
      kind: 'scene', life: 3.2, draw: (l, age) => {
        ctx.fillStyle = 'rgba(245,242,232,0.94)'; ctx.fillRect(0, 0, l.Wc, l.Hc);
        const cx = l.Wc / 2, y0 = l.gy + 30;
        const boxes = [[cx, y0, 'CEO']];
        const lv2 = [-1, 0, 1].map((i) => [cx + i * Math.min(220, l.Wc / 3.4), y0 + 110, ['SALES', 'OPS', 'HR'][i + 1]]);
        const lv3 = []; lv2.forEach(([x], i) => [-1, 1].forEach((j) => lv3.push([x + j * Math.min(70, l.Wc / 10), y0 + 220, ['TEAM ' + (i * 2 + (j + 1) / 2 + 1)]])));
        const all = [...boxes, ...lv2, ...lv3];
        const n = Math.floor(clamp01(age / 1.2) * all.length);
        ctx.strokeStyle = '#222'; ctx.lineWidth = 2;
        for (let i = 1; i < n; i++) {
          const parent = i <= 3 ? boxes[0] : lv2[Math.floor((i - 4) / 2)];
          ctx.beginPath(); ctx.moveTo(parent[0], parent[1] + 18); ctx.lineTo(all[i][0], all[i][1] - 18); ctx.stroke();
        }
        for (let i = 0; i < n; i++) {
          const [x, y, name] = all[i];
          ctx.fillStyle = '#fff'; ctx.fillRect(x - 50, y - 18, 100, 36); ctx.strokeRect(x - 50, y - 18, 100, 36);
          ctx.fillStyle = '#222'; ctx.font = 'bold 14px "Courier New", monospace'; ctx.textAlign = 'center'; ctx.fillText(name, x, y + 5);
          const xAt = 1.3 + i * 0.12;
          if (i > 0 && age > xAt && i % 3 !== 0) { // red marker crosses them out
            const q = clamp01((age - xAt) / 0.15);
            ctx.strokeStyle = '#d21f3c'; ctx.lineWidth = 5;
            ctx.beginPath(); ctx.moveTo(x - 46, y - 14); ctx.lineTo(x - 46 + 92 * q, y - 14 + 28 * q); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(x + 46, y - 14); ctx.lineTo(x + 46 - 92 * q, y - 14 + 28 * q); ctx.stroke();
            ctx.strokeStyle = '#222'; ctx.lineWidth = 2;
          }
        }
        ctx.textAlign = 'left';
        if (age > 2.6) { ctx.fillStyle = `rgba(0,0,0,${(age - 2.6) / 0.6})`; ctx.fillRect(0, 0, l.Wc, l.Hc); }
      },
    });
    for (let i = 0; i < 8; i++) setTimeout(sfx.memo, (1300 + i * 120) / speed());
    await wait(3200);
  } else { // lights cut, a searchlight sweeps, the logo is spray-painted over
    addFx({
      kind: 'scene', life: 3.6, draw: (l, age) => {
        ctx.fillStyle = '#000'; ctx.fillRect(0, 0, l.Wc, l.Hc);
        const sx = l.Wc / 2 + Math.sin(age * 2.2) * l.Wc * 0.35, sy = l.gy + l.z * 2 + Math.cos(age * 1.7) * 60;
        const g = ctx.createRadialGradient(sx, sy, 10, sx, sy, 160);
        g.addColorStop(0, 'rgba(255,255,230,0.55)'); g.addColorStop(1, 'rgba(255,255,230,0)');
        ctx.fillStyle = g; ctx.fillRect(0, 0, l.Wc, l.Hc);
        ctx.textAlign = 'center'; ctx.font = `900 ${Math.min(70, l.Wc / 9)}px Impact, sans-serif`;
        const cy = l.gy + l.z * 2;
        ctx.fillStyle = 'rgba(200,200,200,0.35)'; ctx.fillText('SUBLEVEL INC.', l.Wc / 2, cy);
        if (age > 1.4) { // spray paint over it, with drips
          const q = clamp01((age - 1.4) / 0.8);
          ctx.save(); ctx.beginPath(); ctx.rect(0, 0, l.Wc * q, l.Hc); ctx.clip();
          ctx.fillStyle = '#ff2020'; ctx.fillText('HOSTILE TAKEOVER', l.Wc / 2, cy + 50);
          for (let i = 0; i < 14; i++) { const dx = l.Wc / 2 - 260 + i * 40; ctx.fillRect(dx, cy + 54, 4, 20 + ((i * 37) % 50) * clamp01((age - 1.8) / 1)); }
          ctx.restore();
        }
        ctx.textAlign = 'left';
      },
    });
    sfx.thump(); setTimeout(sfx.whoosh, 600 / speed()); setTimeout(sfx.noiseSpray || sfx.shredder, 1400 / speed());
    await wait(3600);
  }
  disp.night = tier === 0 ? 0.6 : 0;
  banner(TIERS[tier].toUpperCase(), `${spins} SPINS · STARTS AT B${[3, 6, 9][tier]}`, 1.8, ['#7fb3ff', '#ffb02e', '#ff3b3b'][tier]);
  await wait(1800);
}

async function playWinTier(total) {
  const x = total;
  if (x >= MAXWIN) return playMaxWin();
  const tier = WIN_TIERS.find((t) => x >= t.at);
  if (!tier) return;
  const l = L();
  sfx.unlock();
  const cx = l.Wc / 2, cy = l.gy + l.z * Math.min(disp.hAnim, 6) * 0.5;
  addFx({
    kind: 'scene', life: 3, draw: (l2, age) => {
      ctx.fillStyle = `rgba(0,0,0,${0.5 * Math.min(1, age * 4, (3 - age) * 3)})`; ctx.fillRect(0, 0, l2.Wc, l2.Hc);
      ctx.globalAlpha = Math.min(1, (3 - age) * 3);
      if (tier.kind === 'star') { // gold star sticker slapped on the glass
        const s = age < 0.2 ? 2 - age * 5 : 1;
        ctx.save(); ctx.translate(cx, cy - 30); ctx.scale(s, s); ctx.rotate(-0.2);
        ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 30 : 70; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath();
        ctx.fillStyle = '#ffd23f'; ctx.fill(); ctx.strokeStyle = '#a07800'; ctx.lineWidth = 4; ctx.stroke(); ctx.restore();
      } else if (tier.kind === 'stamp') { // the manager stamps the amount
        const s = age < 0.25 ? 3 - age * 8 : 1;
        ctx.save(); ctx.translate(cx, cy - 20); ctx.rotate(-0.2); ctx.scale(s, s);
        ctx.strokeStyle = '#d21f3c'; ctx.lineWidth = 8; rr(ctx, -170, -50, 340, 100, 10); ctx.stroke();
        ctx.fillStyle = '#d21f3c'; ctx.font = '900 44px Impact, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('APPROVED', 0, 0); ctx.restore();
      } else if (tier.kind === 'portrait') { // the player's spin button, framed, hung on the wall
        const drop = ease(age / 0.5);
        ctx.save(); ctx.translate(cx, cy - 160 + drop * 120); ctx.rotate(Math.sin(age * 3) * 0.05 * (1 - Math.min(1, age / 2)));
        ctx.fillStyle = '#7a5520'; ctx.fillRect(-90, -100, 180, 200); ctx.fillStyle = '#f4f1ea'; ctx.fillRect(-72, -82, 144, 164);
        ctx.beginPath(); ctx.arc(0, -10, 46, 0, 7); ctx.fillStyle = '#c62828'; ctx.fill();
        ctx.fillStyle = '#fff'; ctx.font = '900 18px Impact, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('PUNCH', 0, -4); ctx.fillText('IN', 0, 14);
        ctx.fillStyle = '#222'; ctx.font = 'bold 12px "Courier New", monospace'; ctx.fillText('EMPLOYEE OF THE MONTH', 0, 66);
        ctx.restore();
        // the intern weeps (tears fall up, of course)
        for (let i = 0; i < 6; i++) { ctx.fillStyle = '#8fd3ff'; ctx.beginPath(); ctx.arc(cx - 140 + i * 6, cy + 60 - ((age * 120 + i * 20) % 80), 4, 0, 7); ctx.fill(); }
        drawSym(ctx, 4, 1, cx - 190, cy + 20, 100, now, { win: 0, deep: false, seed: 1 });
      } else if (tier.kind === 'parachute') { // the executive floats down the shaft on a golden parachute
        const yy = -120 + age * (l2.Hc * 0.45);
        ctx.save(); ctx.translate(cx + Math.sin(age * 2) * 40, yy);
        ctx.beginPath(); ctx.arc(0, 0, 110, Math.PI, 0); ctx.fillStyle = '#e8b730'; ctx.fill();
        for (let i = -3; i <= 3; i++) { ctx.strokeStyle = '#8a6a14'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(i * 36, 0); ctx.lineTo(0, 120); ctx.stroke(); }
        ctx.restore();
        drawSym(ctx, 7, 1, cx + Math.sin(age * 2) * 40 - 55, yy + 90, 110, now, { win: 0.5, deep: false, seed: 2 });
      } else if (tier.kind === 'crane') { // the whole board is lifted out by a crane, then slammed down
        const lift = age < 1.4 ? Math.sin(age / 1.4 * Math.PI) * 140 : 0;
        if (age > 1.4 && age < 1.5) disp.shake = 30;
        ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(cx, 0); ctx.lineTo(cx, l2.gy - lift); ctx.stroke();
        ctx.fillStyle = '#ffd23f'; ctx.fillRect(cx - 30, l2.gy - lift - 10, 60, 14);
        ctx.translate(0, -lift);
      }
      ctx.globalAlpha = 1;
      ctx.textAlign = 'center'; ctx.font = `900 ${Math.min(56, l2.Wc / 13)}px Impact, sans-serif`;
      ctx.lineWidth = 8; ctx.strokeStyle = '#111'; ctx.strokeText(tier.name, cx, cy + 110);
      ctx.fillStyle = '#ffd23f'; ctx.fillText(tier.name, cx, cy + 110);
      ctx.font = 'bold 30px "Courier New", monospace'; ctx.fillStyle = '#f4f1ea';
      ctx.fillText(money(Math.min(disp.winShown, total) * ui.bet), cx, cy + 150);
      ctx.textAlign = 'left';
    },
  });
  if (tier.kind === 'stamp') sfx.stamp(); else sfx.thump();
  if (tier.at >= 200) particles(cx, cy, 40, 'paper');
  sfx.shredder();
  await wait(3000);
}

async function playMaxWin() {
  // The Earnings Call: the lift falls through every floor into the dark boardroom.
  sfx.applause();
  addFx({
    kind: 'scene', life: 6, draw: (l, age) => {
      ctx.fillStyle = '#050304'; ctx.fillRect(0, 0, l.Wc, l.Hc);
      const cx = l.Wc / 2, cy = l.Hc * 0.55;
      const g = ctx.createRadialGradient(cx, cy - 120, 20, cx, cy, 340);
      g.addColorStop(0, 'rgba(255,240,200,0.35)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, l.Wc, l.Hc);
      ctx.fillStyle = '#3a1d10'; ctx.beginPath(); ctx.ellipse(cx, cy + 40, Math.min(320, l.Wc * 0.4), 60, 0, 0, 7); ctx.fill();
      const cast = [4, 5, 6, 7, 3, 1];
      cast.forEach((s, i) => { const a = Math.PI + (i + 0.5) / cast.length * Math.PI; drawSym(ctx, s, 1, cx + Math.cos(a) * Math.min(300, l.Wc * 0.36) - 45, cy + 20 + Math.sin(a) * 70 - 70, 90, now, { win: age > 2.5 ? 0.6 : 0, deep: true, seed: i }); });
      drawSym(ctx, 8, 1, cx - 80, cy - 190, 160, now, { win: age > 1.5 ? clamp01((age - 1.5) / 1.5) : 0, deep: false, seed: 0, tickerText: '50,000.00  50,000.00  ' });
      if (age > 2.5) { // applause with far too many hands
        for (let i = 0; i < 28; i++) { // hands sprout along the table's edge
          const a = (i / 28) * Math.PI * 2, rx = Math.min(320, l.Wc * 0.4) + 10;
          const hx = cx + Math.cos(a) * rx, hy = cy + 40 + Math.sin(a) * 66 - 10;
          const clap = Math.abs(Math.sin(now * 14 + i * 1.3)) * 8;
          ctx.fillStyle = i % 2 ? '#e6b894' : '#d9a982';
          rr(ctx, hx - 10 - clap / 2, hy - 8, 9, 16, 4); ctx.fill();
          rr(ctx, hx + 1 + clap / 2, hy - 8, 9, 16, 4); ctx.fill();
        }
      }
      ctx.textAlign = 'center'; ctx.font = `900 ${Math.min(60, l.Wc / 12)}px Impact, sans-serif`; ctx.fillStyle = '#39ff7a';
      ctx.fillText('THE EARNINGS CALL', cx, 110);
      ctx.font = 'bold 34px "Courier New", monospace'; ctx.fillStyle = '#f4f1ea'; ctx.fillText(money(MAXWIN * ui.bet), cx, 155);
      if (age > 4.6) { // lights cut, a single memo flutters down
        ctx.fillStyle = `rgba(0,0,0,${clamp01((age - 4.6) * 3)})`; ctx.fillRect(0, 0, l.Wc, l.Hc);
        ctx.save(); ctx.translate(cx + Math.sin(age * 3) * 30, 140 + (age - 4.6) * 160); ctx.rotate(Math.sin(age * 2) * 0.2);
        ctx.fillStyle = '#ffef7a'; ctx.fillRect(-120, -40, 240, 80); ctx.fillStyle = '#222'; ctx.font = 'italic 17px Georgia, serif';
        ctx.fillText('Congratulations on', 0, -6); ctx.fillText('your promotion.', 0, 18); ctx.restore();
      }
      ctx.textAlign = 'left';
    },
  });
  await wait(6200);
}

async function play(evs) {
  disp.winShown = 0;
  for (const e of evs) {
    switch (e.t) {
      case 'cavein':
        banner('CAVE-IN', 'The floor gives way. Straight to B6.', 1.4, '#ffb02e'); sfx.thump(); disp.shake = 20; await wait(1300); break;
      case 'drop': await playDrop(e); break;
      case 'win': await playWin(e); break;
      case 'pinkslip': await playPinkSlip(e); break;
      case 'refill': await playRefill(e); break;
      case 'floor': await playFloor(e); break;
      case 'overflow': await playOverflow(e); break;
      case 'maxwin': await playMaxWin(); return 'max';
      case 'trigger': await playTrigger(e); break;
      case 'bonusStart':
        disp.mode = 'bonus'; disp.tier = e.tier; disp.spinsLeft = e.spins; disp.G = 1; disp.chart = [1];
        disp.desks = e.tier >= 1 ? Array.from({ length: REELS }, () => Array(MAXH).fill(1)) : null;
        await playBonusIntro(e.tier, e.spins); break;
      case 'bonusSpin': disp.spinsLeft = e.left; disp.tier = e.tier; await wait(250); break;
      case 'retrigger':
        disp.spinsLeft = e.left;
        if (e.upgraded) { disp.tier = e.tier; if (!disp.desks) disp.desks = Array.from({ length: REELS }, () => Array(MAXH).fill(1)); }
        banner(e.upgraded ? 'PROMOTED: ' + TIERS[e.tier].toUpperCase() : 'OVERTIME EXTENDED', `+${e.add} SPINS`, 1.6, '#ffd23f'); sfx.stamp();
        await wait(1500); break;
      case 'stripFired':
        banner('LAYOFFS', e.syms.map((s) => ['Mugs', 'Staplers', 'Lanyards', 'Shredders'][s]).join(', ') + ' fired for the rest of the round', 1.8, '#ff9ec7');
        await wait(1600); break;
      case 'bonusSpinEnd': disp.winShown = e.total; await wait(200); break;
      case 'bonusEnd':
        banner(TIERS[e.tier].toUpperCase() + ' COMPLETE', 'TOTAL ' + money(e.total * ui.bet), 2.2, '#ffd23f');
        await wait(2200); disp.mode = 'base'; disp.night = 0; disp.desks = null; disp.G = 1; disp.chart = [1]; break;
      case 'end':
        disp.winShown = e.total;
        if (e.total >= 10) await playWinTier(e.total);
        else if (e.total === 0 && Math.random() < 0.18) {
          const l = L(); sfx.memo();
          addFx({ kind: 'memo', x: l.Wc / 2 + rnd(-80, 80), y: l.gy + l.z * 1.4, rot: rnd(-0.15, 0.15), text: MEMOS[(Math.random() * MEMOS.length) | 0], life: 2.4 });
        }
        break;
    }
  }
}

// ---------- controls ----------
const $ = (id) => document.getElementById(id);
function refreshUI() {
  $('bal').textContent = money(ui.balance);
  $('bet').textContent = money(ui.bet);
  $('spin').disabled = ui.busy; $('buy').disabled = ui.busy;
  $('turbo').classList.toggle('on', ui.turbo);
  $('snd').textContent = sfx.isMuted() ? 'SOUND OFF' : 'SOUND ON';
  for (const b of BUYS) { const el = document.querySelector(`[data-tier="${b.tier}"] .cost`); if (el) el.textContent = money(b.cost * ui.bet); }
}
async function round(kind, tier) {
  if (ui.busy) return;
  sfx.unlock();
  const cost = kind === 'buy' ? BUYS[tier].cost * ui.bet : ui.bet;
  if (ui.balance < cost) { banner('INSUFFICIENT SALARY', 'Lower the bet or refresh to reset', 1.6, '#ff3b3b'); return; }
  ui.busy = true; ui.balance -= cost; refreshUI();
  disp.G = 1; disp.chart = [1]; fx.length = 0;
  const res = kind === 'buy' ? game.buy(tier) : game.baseSpin();
  try { await play(res.ev); } catch (err) { console.error(err); }
  ui.balance += res.total * ui.bet;
  ui.busy = false; refreshUI();
}
$('spin').onclick = () => round('spin');
$('minus').onclick = () => { const i = BETS.indexOf(ui.bet); if (!ui.busy && i > 0) ui.bet = BETS[i - 1]; refreshUI(); };
$('plus').onclick = () => { const i = BETS.indexOf(ui.bet); if (!ui.busy && i < BETS.length - 1) ui.bet = BETS[i + 1]; refreshUI(); };
$('turbo').onclick = () => { ui.turbo = !ui.turbo; refreshUI(); };
$('snd').onclick = () => { sfx.unlock(); sfx.setMuted(!sfx.isMuted()); refreshUI(); };
$('buy').onclick = () => { if (!ui.busy) $('buymenu').classList.add('open'); };
$('closebuy').onclick = () => $('buymenu').classList.remove('open');
document.querySelectorAll('[data-tier]').forEach((el) => {
  el.onclick = () => { $('buymenu').classList.remove('open'); round('buy', +el.dataset.tier); };
});
addEventListener('keydown', (e) => { if (e.code === 'Space') { e.preventDefault(); round('spin'); } });

// Debug: ?force=floor|bonus0|bonus1|bonus2|max plays a scripted showcase round.
const force = new URLSearchParams(location.search).get('force');
window.__sub = { disp, ui, game, round };

idleBoard();
refreshUI();
requestAnimationFrame(frame);
if (force) setTimeout(async () => {
  if (force.startsWith('bonus')) round('buy', +force.slice(5));
  else if (force === 'max') { ui.busy = true; await playMaxWin(); ui.busy = false; }
  else if (force === 'tier') { ui.busy = true; disp.winShown = 1500; await playWinTier(1500); ui.busy = false; }
  else round('spin');
}, 300);
