// SUBLEVEL cast, drawn in code. Every symbol has an idle loop, a win reaction (st.win 0..1)
// and a deep-floor variant (st.deep). Coordinates: (x, y) is the cell's top-left, z its size.

const TAU = Math.PI * 2;

export function rr(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function circ(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); }
function fillC(ctx, x, y, r, c) { circ(ctx, x, y, r); ctx.fillStyle = c; ctx.fill(); }
function line(ctx, pts, c, w) {
  ctx.beginPath(); ctx.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
  ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke();
}
const ease = (p) => 1 - Math.pow(1 - Math.min(Math.max(p, 0), 1), 3);
const bump = (p) => Math.sin(Math.min(Math.max(p, 0), 1) * Math.PI);

// A suited torso every character shares: shoulders + collar + tie.
function torso(ctx, cx, top, z, suit, shirt, tie, tieWiggle = 0) {
  ctx.fillStyle = suit;
  ctx.beginPath();
  ctx.moveTo(cx - z * 0.36, top + z * 0.42);
  ctx.quadraticCurveTo(cx - z * 0.34, top, cx - z * 0.12, top);
  ctx.lineTo(cx + z * 0.12, top);
  ctx.quadraticCurveTo(cx + z * 0.34, top, cx + z * 0.36, top + z * 0.42);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = shirt;
  ctx.beginPath();
  ctx.moveTo(cx - z * 0.1, top); ctx.lineTo(cx + z * 0.1, top); ctx.lineTo(cx, top + z * 0.2); ctx.closePath(); ctx.fill();
  if (tie) {
    ctx.fillStyle = tie;
    ctx.beginPath();
    ctx.moveTo(cx - z * 0.03, top + z * 0.02); ctx.lineTo(cx + z * 0.03, top + z * 0.02);
    ctx.lineTo(cx + z * 0.045 + tieWiggle, top + z * 0.22); ctx.lineTo(cx + tieWiggle, top + z * 0.28);
    ctx.lineTo(cx - z * 0.045 + tieWiggle, top + z * 0.22); ctx.closePath(); ctx.fill();
  }
}

// ---------- characters ----------

function shareholder(ctx, x, y, z, t, st) {
  const cx = x + z / 2, w = st.win;
  const wig = Math.sin(t * 9 + st.seed) * z * 0.012 * (1 + 3 * Math.max(w, 0));
  if (!st.deep) torso(ctx, cx, y + z * 0.58, z, '#1d2128', '#e8e8e2', '#9b1c1c', wig);
  else { // the suit is empty: just a collar floating
    ctx.strokeStyle = '#1d2128'; ctx.lineWidth = z * 0.05;
    ctx.beginPath(); ctx.moveTo(cx - z * 0.2, y + z * 0.62); ctx.lineTo(cx, y + z * 0.74); ctx.lineTo(cx + z * 0.2, y + z * 0.62); ctx.stroke();
  }
  // ticker head
  const hx = x + z * 0.2, hy = y + z * 0.2 + Math.sin(t * 1.3 + st.seed) * z * 0.01, hw = z * 0.6, hh = z * 0.34;
  rr(ctx, hx, hy, hw, hh, z * 0.06); ctx.fillStyle = '#050807'; ctx.fill();
  ctx.save(); rr(ctx, hx + 2, hy + 2, hw - 4, hh - 4, z * 0.05); ctx.clip();
  ctx.font = `bold ${z * 0.16}px "Courier New", monospace`; ctx.textBaseline = 'middle';
  const up = w > 0 || ((t * 0.5 + st.seed) % 3) < 2;
  ctx.fillStyle = up ? '#39ff7a' : '#ff3b3b';
  const txt = st.tickerText || 'SBLV ▲ 4.20  CEO ▲ 9.99  HR ▼ 0.01  ';
  const off = ((t * z * 0.6) % (txt.length * z * 0.1));
  ctx.fillText(txt + txt, hx + 4 - off, hy + hh / 2);
  ctx.restore();
  // LED pixel grid overlay
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  for (let i = 0; i < hw; i += 3) ctx.fillRect(hx + i, hy, 1, hh);
  // win: the tie unrolls into a rising line chart that leaves the cell
  if (w > 0) {
    const p = ease(w * 1.6);
    const pts = [cx, y + z * 0.85];
    const n = 9;
    for (let i = 1; i <= n * p; i++) {
      pts.push(cx + (i / n) * z * 0.7, y + z * 0.85 - (i / n) * z * 0.9 - (i % 2 ? z * 0.08 : -z * 0.04));
    }
    if (pts.length > 2) { line(ctx, pts, '#39ff7a', z * 0.04); line(ctx, pts, 'rgba(57,255,122,0.25)', z * 0.12); }
  }
}

function executive(ctx, x, y, z, t, st) {
  const cx = x + z / 2, w = st.win;
  // shoulder pads
  ctx.fillStyle = '#5a1f4d';
  rr(ctx, cx - z * 0.42, y + z * 0.62, z * 0.84, z * 0.4, z * 0.12); ctx.fill();
  ctx.fillStyle = '#efe6dc'; ctx.beginPath(); ctx.moveTo(cx - z * 0.08, y + z * 0.62); ctx.lineTo(cx + z * 0.08, y + z * 0.62); ctx.lineTo(cx, y + z * 0.78); ctx.fill();
  // head
  const hy = y + z * 0.4;
  ctx.fillStyle = '#2b1a12'; circ(ctx, cx, hy - z * 0.02, z * 0.22); ctx.fill(); // hair bob
  ctx.fillRect(cx - z * 0.22, hy - z * 0.02, z * 0.44, z * 0.2);
  ctx.fillStyle = '#e9c4a6'; circ(ctx, cx, hy + z * 0.02, z * 0.17); ctx.fill();
  // eyes: fixed, unblinking
  fillC(ctx, cx - z * 0.06, hy - z * 0.01, z * 0.018, '#111');
  fillC(ctx, cx + z * 0.06, hy - z * 0.01, z * 0.018, '#111');
  // smile: widens on win far past the face, folding like a fan
  const sw = z * (0.09 + (w > 0 ? 0.5 * bump(w) : 0.01 * Math.sin(t * 2 + st.seed)));
  ctx.fillStyle = '#7a0d1e';
  ctx.beginPath(); ctx.ellipse(cx, hy + z * 0.08, sw, z * (0.035 + 0.04 * Math.max(w, 0)), 0, 0, Math.PI); ctx.fill();
  ctx.fillStyle = '#fffdf3';
  const teeth = Math.max(4, Math.round(sw / (z * 0.018)));
  for (let i = 0; i < teeth; i++) {
    const tx = cx - sw + (i + 0.5) * (2 * sw / teeth);
    ctx.fillRect(tx - z * 0.006, hy + z * 0.08, z * 0.012, z * (0.018 + 0.02 * Math.max(w, 0)));
  }
  // watch with no hands (idle): she checks it
  const lift = Math.max(0, Math.sin(t * 0.8 + st.seed)) * z * 0.06;
  fillC(ctx, cx + z * 0.3, y + z * 0.82 - lift, z * 0.05, '#d8b65a');
  fillC(ctx, cx + z * 0.3, y + z * 0.82 - lift, z * 0.035, '#fff');
  // pearls: orbit her head on deep floors
  for (let i = 0; i < 9; i++) {
    let px, py;
    if (st.deep) { const a = t * 1.5 + i * TAU / 9; px = cx + Math.cos(a) * z * 0.3; py = hy + Math.sin(a) * z * 0.12 - z * 0.05; }
    else { const a = Math.PI * 0.15 + (i / 8) * Math.PI * 0.7; px = cx + Math.cos(a) * z * 0.13; py = y + z * 0.6 + Math.sin(a) * z * 0.06; }
    fillC(ctx, px, py, z * 0.022, '#f4f1ea');
  }
}

function director(ctx, x, y, z, t, st) {
  const cx = x + z / 2, w = st.win;
  torso(ctx, cx, y + z * 0.66, z, '#3a3f4a', '#dfe3e6', '#2f5e8a');
  // CRT head
  const hx = cx - z * 0.25, hy = y + z * 0.16, hw = z * 0.5, hh = z * 0.46;
  rr(ctx, hx, hy, hw, hh, z * 0.05); ctx.fillStyle = '#cfc4a8'; ctx.fill();
  ctx.fillStyle = '#a99d82'; ctx.fillRect(cx - z * 0.08, hy + hh, z * 0.16, z * 0.05);
  const sx = hx + z * 0.05, sy = hy + z * 0.05, sw = hw - z * 0.1, sh = hh - z * 0.12;
  rr(ctx, sx, sy, sw, sh, z * 0.06); ctx.fillStyle = '#0c1d17'; ctx.fill();
  ctx.save(); rr(ctx, sx, sy, sw, sh, z * 0.06); ctx.clip();
  if (w > 0 && w < 0.35) { // static
    for (let i = 0; i < 140; i++) { ctx.fillStyle = Math.random() < 0.5 ? '#ddd' : '#333'; ctx.fillRect(sx + Math.random() * sw, sy + Math.random() * sh, z * 0.02, z * 0.02); }
  } else if (w >= 0.35) { // the screen shows the win instead of his face
    ctx.fillStyle = '#6dffb0'; ctx.font = `bold ${z * 0.17}px "Courier New", monospace`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(st.winText || '$$$', sx + sw / 2, sy + sh / 2);
    ctx.textAlign = 'left';
  } else {
    // his face, lagging half a second behind his body's sway
    const lag = Math.sin((t - 0.5) * 1.6 + st.seed) * z * 0.04;
    const fx = sx + sw / 2 + lag, fy = sy + sh / 2;
    ctx.strokeStyle = '#6dffb0'; ctx.lineWidth = z * 0.018;
    if (st.deep) { // only eyes, scrolling like a screensaver
      const ex = sx + ((t * z * 0.3) % sw), ey = sy + sh * (0.3 + 0.3 * Math.abs(Math.sin(t)));
      circ(ctx, ex, ey, z * 0.03); ctx.stroke(); circ(ctx, ex + z * 0.09, ey, z * 0.03); ctx.stroke();
    } else {
      circ(ctx, fx - z * 0.06, fy - z * 0.03, z * 0.02); ctx.stroke();
      circ(ctx, fx + z * 0.06, fy - z * 0.03, z * 0.02); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(fx - z * 0.06, fy + z * 0.06); ctx.lineTo(fx + z * 0.06, fy + z * 0.06); ctx.stroke();
    }
  }
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; for (let i = 0; i < sh; i += 3) ctx.fillRect(sx, sy + i, sw, 1); // scanlines
  ctx.restore();
  const sway = Math.sin(t * 1.6 + st.seed) * 0.03;
  ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(sx + sw * (0.1 + sway), sy + 3, sw * 0.2, sh - 6);
}

function manager(ctx, x, y, z, t, st) {
  const cx = x + z / 2, w = st.win;
  torso(ctx, cx, y + z * 0.62, z, '#9fc2d8', '#9fc2d8', '#6b4a2b');
  fillC(ctx, cx + z * 0.02, y + z * 0.8, z * 0.025, '#4a2f17'); // coffee stain on tie
  const hy = y + z * 0.42;
  ctx.fillStyle = '#e2b99a'; circ(ctx, cx, hy, z * 0.17); ctx.fill();
  ctx.fillStyle = '#5b4636'; ctx.fillRect(cx - z * 0.17, hy - z * 0.03, z * 0.04, z * 0.08); ctx.fillRect(cx + z * 0.13, hy - z * 0.03, z * 0.04, z * 0.08); // side hair
  ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.beginPath(); ctx.ellipse(cx - z * 0.04, hy - z * 0.11, z * 0.05, z * 0.02, -0.4, 0, TAU); ctx.fill(); // shine
  fillC(ctx, cx - z * 0.06, hy, z * 0.016, '#111'); fillC(ctx, cx + z * 0.06, hy, z * 0.016, '#111');
  line(ctx, [cx - z * 0.05, hy + z * 0.08, cx + z * 0.05, hy + z * 0.08], '#6a3a2a', z * 0.015);
  // clipboard (on his forehead when deep)
  const cbx = st.deep ? cx - z * 0.1 : cx - z * 0.4, cby = st.deep ? hy - z * 0.2 : y + z * 0.56;
  ctx.fillStyle = '#b07a3d'; ctx.fillRect(cbx, cby, z * 0.2, z * 0.26);
  ctx.fillStyle = '#f5f2e8'; ctx.fillRect(cbx + z * 0.02, cby + z * 0.04, z * 0.16, z * 0.2);
  ctx.fillStyle = '#888'; ctx.fillRect(cbx + z * 0.06, cby - z * 0.01, z * 0.08, z * 0.04);
  for (let i = 0; i < 4; i++) ctx.fillRect(cbx + z * 0.04, cby + z * (0.08 + i * 0.04), z * 0.12, z * 0.008);
  // pen clicking faster and faster
  const click = Math.floor(t * (3 + (t % 4) * 2) + st.seed) % 2;
  ctx.fillStyle = '#1a3d8f'; ctx.fillRect(cx + z * 0.3, y + z * (0.6 - click * 0.03), z * 0.03, z * 0.18);
  if (w > 0) { // stamps APPROVED; ink bleeds over the border
    const p = ease(w * 2);
    ctx.save(); ctx.translate(cx, y + z * 0.5); ctx.rotate(-0.25); ctx.scale(1.6 - 0.6 * p, 1.6 - 0.6 * p);
    ctx.globalAlpha = Math.min(1, w * 3);
    ctx.strokeStyle = '#d21f3c'; ctx.lineWidth = z * 0.03; rr(ctx, -z * 0.42, -z * 0.1, z * 0.84, z * 0.2, z * 0.03); ctx.stroke();
    ctx.fillStyle = '#d21f3c'; ctx.font = `900 ${z * 0.14}px Impact, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('APPROVED', 0, z * 0.01);
    ctx.restore(); ctx.textAlign = 'left';
  }
}

function intern(ctx, x, y, z, t, st) {
  const cx = x + z / 2, w = st.win;
  const jitter = Math.sin(t * 23 + st.seed) * z * 0.004;
  torso(ctx, cx + jitter, y + z * 0.66, z * 0.85, '#d8d2c4', '#ffffff', null);
  // lanyard + badge (badge photo is someone else when deep)
  line(ctx, [cx - z * 0.08, y + z * 0.62, cx, y + z * 0.8, cx + z * 0.08, y + z * 0.62], '#d6332b', z * 0.025);
  ctx.fillStyle = '#fff'; ctx.fillRect(cx - z * 0.05, y + z * 0.8, z * 0.1, z * 0.12);
  ctx.fillStyle = st.deep ? '#5a1f4d' : '#e8bb95'; ctx.fillRect(cx - z * 0.035, y + z * 0.82, z * 0.07, z * 0.05);
  const hy = y + z * 0.45;
  ctx.fillStyle = '#f0c8a6'; circ(ctx, cx + jitter, hy, z * 0.15); ctx.fill();
  ctx.fillStyle = '#e0a32f'; ctx.beginPath(); ctx.arc(cx + jitter, hy - z * 0.03, z * 0.155, Math.PI, 0); ctx.fill(); // hair
  // wide nervous eyes
  fillC(ctx, cx - z * 0.055, hy + z * 0.01, z * 0.03, '#fff'); fillC(ctx, cx + z * 0.055, hy + z * 0.01, z * 0.03, '#fff');
  fillC(ctx, cx - z * 0.055 + jitter * 2, hy + z * 0.01, z * 0.012, '#111'); fillC(ctx, cx + z * 0.055 + jitter * 2, hy + z * 0.01, z * 0.012, '#111');
  // sweat drips UP
  for (let i = 0; i < 3; i++) {
    const ph = ((t * 0.6 + i / 3 + st.seed) % 1);
    const dy = hy + z * 0.05 - ph * z * 0.45;
    ctx.globalAlpha = 1 - ph;
    ctx.fillStyle = '#8fd3ff'; ctx.beginPath(); ctx.ellipse(cx + z * (0.12 + i * 0.03), dy, z * 0.012, z * 0.02, 0, 0, TAU); ctx.fill();
    ctx.globalAlpha = 1;
  }
  // three coffees
  for (let i = 0; i < 3; i++) { ctx.fillStyle = '#f2efe6'; ctx.fillRect(x + z * (0.08 + i * 0.06), y + z * 0.84, z * 0.045, z * 0.08); }
  if (w > 0) { // promoted: pulls an endless tie out of his mouth like a magician's scarf
    const p = ease(w * 1.5);
    const pts = [cx, hy + z * 0.08];
    for (let i = 1; i <= 10 * p; i++) pts.push(cx + Math.sin(i * 1.3) * z * 0.12, hy + z * 0.08 + i * z * 0.045 - i * i * z * 0.012);
    if (pts.length > 2) {
      const cols = ['#c0392b', '#2e86c1', '#f1c40f', '#27ae60'];
      for (let i = 0; i + 3 < pts.length; i += 2) line(ctx, pts.slice(i, i + 4), cols[(i / 2) % 4], z * 0.05);
    }
  }
}

// ---------- items ----------

function mug(ctx, x, y, z, t, st) {
  const cx = x + z / 2, w = st.win;
  const mx = cx - z * 0.2, my = y + z * 0.4, mw = z * 0.4, mh = z * 0.42;
  ctx.strokeStyle = '#f4f1ea'; ctx.lineWidth = z * 0.05; ctx.beginPath(); ctx.arc(mx + mw, my + mh * 0.45, z * 0.09, -Math.PI / 2, Math.PI / 2); ctx.stroke();
  rr(ctx, mx, my, mw, mh, z * 0.04); ctx.fillStyle = '#f4f1ea'; ctx.fill();
  ctx.fillStyle = '#c0392b'; ctx.font = `900 ${z * 0.065}px Impact, sans-serif`; ctx.textAlign = 'center';
  ctx.fillText("WORLD'S", cx, my + mh * 0.38); ctx.fillText('BEST', cx, my + mh * 0.58); ctx.fillText('EMPLOYEE', cx, my + mh * 0.78);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#3b2314'; ctx.beginPath(); ctx.ellipse(cx, my + 2, mw / 2 - 2, z * 0.03, 0, 0, TAU); ctx.fill();
  // steam that forms dollar signs
  ctx.font = `bold ${z * 0.1}px Georgia, serif`; ctx.textAlign = 'center';
  for (let i = 0; i < 3; i++) {
    const ph = (t * 0.4 + i / 3 + st.seed) % 1;
    ctx.globalAlpha = 0.6 * (1 - ph);
    ctx.fillStyle = '#fff';
    ctx.fillText('$', cx + Math.sin(ph * 6 + i) * z * 0.06, my - ph * z * 0.3);
  }
  ctx.globalAlpha = 1; ctx.textAlign = 'left';
  if (w > 0) { // coffee boils over and drips UPWARD out of the cell
    for (let i = 0; i < 7; i++) {
      const ph = (w * 1.4 + i * 0.13) % 1.2;
      fillC(ctx, mx + (i / 6) * mw, my - ph * z * 0.55, z * 0.025 * (1 - ph * 0.5), '#5a3520');
    }
  }
}

function stapler(ctx, x, y, z, t, st) {
  const cx = x + z / 2, w = st.win;
  const base = y + z * 0.68;
  ctx.fillStyle = '#222'; rr(ctx, cx - z * 0.36, base, z * 0.72, z * 0.1, z * 0.03); ctx.fill();
  // the top arm breathes while asleep; chomps on a win
  const open = w > 0 ? Math.abs(Math.sin(w * Math.PI * 4)) * 0.5 : 0.04 + 0.03 * Math.sin(t * 1.2 + st.seed);
  ctx.save(); ctx.translate(cx + z * 0.3, base); ctx.rotate(-open);
  ctx.fillStyle = '#c0392b'; rr(ctx, -z * 0.66, -z * 0.16, z * 0.7, z * 0.14, z * 0.05); ctx.fill();
  ctx.fillStyle = '#7f1d1d'; ctx.fillRect(-z * 0.62, -z * 0.03, z * 0.6, z * 0.02);
  if (open > 0.15) { // teeth under the jaw
    ctx.fillStyle = '#ddd';
    for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(-z * (0.6 - i * 0.09), -z * 0.02); ctx.lineTo(-z * (0.56 - i * 0.09), z * 0.04); ctx.lineTo(-z * (0.52 - i * 0.09), -z * 0.02); ctx.fill(); }
  }
  ctx.restore();
  // closed eyes (asleep) or angry eyes when chomping
  const ey = base - z * 0.13 - open * z * 0.2;
  if (w > 0) { line(ctx, [cx - z * 0.2, ey - 4, cx - z * 0.12, ey], '#fff', 2); line(ctx, [cx - z * 0.02, ey - 4, cx - z * 0.1, ey], '#fff', 2); }
  else { line(ctx, [cx - z * 0.2, ey, cx - z * 0.13, ey], '#fff', 2); line(ctx, [cx - z * 0.08, ey, cx - z * 0.01, ey], '#fff', 2); }
}

function lanyard(ctx, x, y, z, t, st) {
  const cx = x + z / 2, cy = y + z * 0.45, w = st.win;
  const pts = [];
  const N = 40;
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * TAU + t * 0.8 + st.seed;
    pts.push(cx + Math.sin(a) * z * 0.28, cy + Math.sin(a * 2) * z * 0.12);
  }
  line(ctx, pts, '#2155a6', z * 0.05);
  // badge
  const bx = cx - z * 0.1, by = y + z * 0.62;
  ctx.fillStyle = '#fff'; rr(ctx, bx, by, z * 0.2, z * 0.26, z * 0.02); ctx.fill();
  ctx.fillStyle = '#2155a6'; ctx.fillRect(bx, by, z * 0.2, z * 0.05);
  ctx.fillStyle = '#bbb'; ctx.fillRect(bx + z * 0.05, by + z * 0.08, z * 0.1, z * 0.08);
  if (w > 0) { // it becomes a snake and bites its own badge
    const p = bump(w);
    const hx = cx + z * 0.1, hy = by - z * 0.05 + p * z * 0.06;
    ctx.fillStyle = '#2155a6'; ctx.beginPath(); ctx.ellipse(hx, hy, z * 0.08, z * 0.05, 0.4, 0, TAU); ctx.fill();
    fillC(ctx, hx + z * 0.02, hy - z * 0.015, z * 0.012, '#ffeb3b');
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.moveTo(hx - z * 0.03, hy + z * 0.03); ctx.lineTo(hx - z * 0.02, hy + z * 0.08 * p); ctx.lineTo(hx - z * 0.01, hy + z * 0.03); ctx.fill();
    ctx.beginPath(); ctx.moveTo(hx + z * 0.01, hy + z * 0.03); ctx.lineTo(hx + z * 0.02, hy + z * 0.08 * p); ctx.lineTo(hx + z * 0.03, hy + z * 0.03); ctx.fill();
  }
}

function shredder(ctx, x, y, z, t, st) {
  const cx = x + z / 2, w = st.win;
  const bx = cx - z * 0.3, by = y + z * 0.4;
  ctx.fillStyle = '#5c6670'; rr(ctx, bx, by, z * 0.6, z * 0.45, z * 0.05); ctx.fill();
  ctx.fillStyle = '#3b434b'; ctx.fillRect(bx, by, z * 0.6, z * 0.08);
  ctx.fillStyle = '#111'; ctx.fillRect(bx + z * 0.06, by + z * 0.02, z * 0.48, z * 0.03);
  // paper strip hangs out of its mouth, getting eaten
  const eat = (t * 0.25 + st.seed) % 1;
  ctx.fillStyle = '#f4f1ea'; ctx.fillRect(cx - z * 0.12, by - z * 0.28 * (1 - eat), z * 0.24, z * 0.28 * (1 - eat) + 2);
  ctx.fillStyle = '#aaa'; for (let i = 0; i < 3; i++) ctx.fillRect(cx - z * 0.1, by - z * 0.24 * (1 - eat) + i * z * 0.06, z * 0.2, 1);
  // the shreds that come out the front
  for (let i = 0; i < 6; i++) { ctx.fillStyle = '#f4f1ea'; ctx.fillRect(bx + z * (0.08 + i * 0.08), by + z * 0.45, z * 0.025, z * (0.04 + 0.03 * Math.sin(t * 6 + i))); }
  ctx.fillStyle = '#2ecc71'; fillC(ctx, bx + z * 0.52, by + z * 0.15, z * 0.02, Math.sin(t * 4) > 0 ? '#2ecc71' : '#145a32');
  if (w > 0) { // spits a cloud of tiny contracts
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI - Math.PI, d = ease(w * 1.3) * z * (0.3 + (i % 3) * 0.12);
      ctx.save(); ctx.translate(cx + Math.cos(a) * d, by + Math.sin(a) * d); ctx.rotate(i + w * 8);
      ctx.fillStyle = '#fffbea'; ctx.fillRect(-z * 0.03, -z * 0.04, z * 0.06, z * 0.08);
      ctx.fillStyle = '#999'; ctx.fillRect(-z * 0.02, -z * 0.02, z * 0.04, 1); ctx.fillRect(-z * 0.02, 0, z * 0.04, 1);
      ctx.restore();
    }
  }
}

// ---------- specials ----------

function wild(ctx, x, y, z, t, st, m) {
  const cx = x + z / 2, cy = y + z * 0.48, w = st.win;
  const grip = w > 0 ? bump(w) : 0;
  // left sleeve (navy) and right sleeve (charcoal)
  ctx.fillStyle = '#1f2a44'; rr(ctx, x + z * 0.02, cy - z * 0.1, z * 0.34, z * 0.2, z * 0.04); ctx.fill();
  ctx.fillStyle = '#2d2d2d'; rr(ctx, x + z * 0.64, cy - z * 0.1, z * 0.34, z * 0.2, z * 0.04); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.fillRect(x + z * 0.32, cy - z * 0.1, z * 0.04, z * 0.2); ctx.fillRect(x + z * 0.64, cy - z * 0.1, z * 0.04, z * 0.2);
  // the clasp
  ctx.fillStyle = '#e6b894'; rr(ctx, cx - z * 0.16, cy - z * 0.12 - grip * z * 0.01, z * 0.32, z * 0.24 + grip * z * 0.02, z * 0.08); ctx.fill();
  // fingers keep growing and interlocking while it waits
  const nf = 4 + Math.floor((t * 0.5 + st.seed) % 4);
  const digits = m > 1 ? String(m) : '';
  for (let i = 0; i < nf; i++) {
    const fx = cx - z * 0.14 + (i / (nf - 1)) * z * 0.28;
    const top = i % 2 === 0;
    ctx.fillStyle = top ? '#f0c6a2' : '#d9a982';
    rr(ctx, fx - z * 0.025, cy + (top ? -z * 0.16 : z * 0.06) - grip * z * 0.02 * (top ? 1 : -1), z * 0.05, z * 0.1, z * 0.025); ctx.fill();
    if (digits && i < digits.length + 1 && i > 0) { // knuckle tattoos, one digit per finger
      ctx.fillStyle = '#1b1b1b'; ctx.font = `900 ${z * 0.06}px Impact, sans-serif`; ctx.textAlign = 'center';
      const ch = i === 1 ? 'x' : digits[i - 2] ?? '';
      ctx.fillText(ch, fx, cy - z * 0.08);
    }
  }
  ctx.textAlign = 'center';
  ctx.font = `900 ${z * 0.12}px Impact, sans-serif`;
  ctx.fillStyle = '#111'; ctx.fillText('SYNERGY', cx + 1, y + z * 0.86 + 1);
  ctx.fillStyle = m > 1 ? '#ffd23f' : '#f4f1ea'; ctx.fillText('SYNERGY', cx, y + z * 0.86);
  if (m > 1) {
    ctx.font = `900 ${z * 0.2}px Impact, sans-serif`;
    ctx.fillStyle = '#111'; ctx.fillText('x' + m, cx + 2, y + z * 0.24 + 2);
    ctx.fillStyle = '#ff3b3b'; ctx.fillText('x' + m, cx, y + z * 0.24);
    if (w > 0) { // the number drips ink down the reel
      for (let i = 0; i < 4; i++) fillC(ctx, cx - z * 0.1 + i * z * 0.07, y + z * 0.26 + ease(w) * z * (0.3 + i * 0.1), z * 0.015, '#ff3b3b');
    }
  }
  ctx.textAlign = 'left';
}

function keycard(ctx, x, y, z, t, st) {
  const cx = x + z / 2;
  ctx.save(); ctx.translate(cx, y + z * 0.5); ctx.rotate(Math.sin(t * 1.4 + st.seed) * 0.08);
  ctx.fillStyle = '#f7f7f2'; rr(ctx, -z * 0.3, -z * 0.38, z * 0.6, z * 0.76, z * 0.05); ctx.fill();
  ctx.fillStyle = '#0d0d0d'; ctx.fillRect(-z * 0.3, -z * 0.38, z * 0.6, z * 0.14);
  ctx.fillStyle = '#f4f1ea'; ctx.font = `900 ${z * 0.09}px Impact, sans-serif`; ctx.textAlign = 'center'; ctx.fillText('SUBLEVEL', 0, -z * 0.28);
  ctx.fillStyle = '#c9c2b0'; ctx.fillRect(-z * 0.12, -z * 0.18, z * 0.24, z * 0.26);
  ctx.fillStyle = '#7d756a'; circ(ctx, 0, -z * 0.1, z * 0.06); ctx.fill(); ctx.fillRect(-z * 0.09, -z * 0.02, z * 0.18, z * 0.1);
  ctx.fillStyle = '#d4af37'; rr(ctx, -z * 0.2, z * 0.14, z * 0.12, z * 0.1, z * 0.02); ctx.fill();
  const green = Math.floor(t * 2 + st.seed) % 3 === 0 || st.win > 0;
  fillC(ctx, z * 0.17, z * 0.2, z * 0.035, green ? '#27ff6a' : '#ff2b2b');
  ctx.fillStyle = '#333'; ctx.font = `bold ${z * 0.06}px "Courier New", monospace`; ctx.fillText('ACCESS', 0, z * 0.34);
  ctx.restore(); ctx.textAlign = 'left';
}

function pinkslip(ctx, x, y, z, t, st) {
  const cx = x + z / 2;
  ctx.save(); ctx.translate(cx, y + z * 0.5); ctx.rotate(-0.06 + Math.sin(t * 2 + st.seed) * 0.04);
  ctx.fillStyle = '#ff9ec7'; ctx.fillRect(-z * 0.32, -z * 0.36, z * 0.64, z * 0.72);
  ctx.fillStyle = '#ffc4dd'; ctx.beginPath(); ctx.moveTo(z * 0.32, z * 0.2); ctx.lineTo(z * 0.32, z * 0.36); ctx.lineTo(z * 0.16, z * 0.36); ctx.fill();
  ctx.fillStyle = '#7a1040'; ctx.font = `900 ${z * 0.11}px Impact, sans-serif`; ctx.textAlign = 'center'; ctx.fillText('NOTICE', 0, -z * 0.2);
  ctx.fillStyle = 'rgba(122,16,64,0.5)';
  for (let i = 0; i < 5; i++) ctx.fillRect(-z * 0.24, -z * 0.1 + i * z * 0.08, z * (0.48 - (i === 4 ? 0.2 : 0)), 2);
  ctx.restore(); ctx.textAlign = 'left';
}

function dark(ctx, x, y, z, t, st) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(x + 1, y + 1, z - 2, z - 2);
  // eyes in the dark: blink in for a moment, then gone
  const ph = (t * 0.13 + st.seed * 7.31) % 1;
  if (ph < 0.06) {
    const open = Math.sin((ph / 0.06) * Math.PI);
    ctx.fillStyle = st.deep ? '#ff4d3a' : '#f2f2c8';
    const ex = x + z * (0.3 + (st.seed % 0.3)), ey = y + z * (0.35 + ((st.seed * 3) % 0.3));
    ctx.beginPath(); ctx.ellipse(ex, ey, z * 0.04, z * 0.03 * open, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(ex + z * 0.14, ey, z * 0.04, z * 0.03 * open, 0, 0, TAU); ctx.fill();
  }
}

const DRAW = [mug, stapler, lanyard, shredder, intern, manager, director, executive, shareholder];

export function drawSym(ctx, s, m, x, y, z, t, st) {
  if (s < 9) DRAW[s](ctx, x, y, z, t, st);
  else if (s === 9) wild(ctx, x, y, z, t, st, m);
  else if (s === 10) keycard(ctx, x, y, z, t, st);
  else if (s === 11) pinkslip(ctx, x, y, z, t, st);
  else dark(ctx, x, y, z, t, st);
}

// Background tile behind lit cells, tinted by the floor band.
export const BAND_TINT = ['#cfe6d6', '#e9d6a6', '#c7766a', '#3b1d24'];
export const BAND_CELL = ['#e4efe6', '#efe3c2', '#d99a8c', '#5a2b33'];

// Elevator doors drawn over a stack. open 0..1.
export function drawElevator(ctx, x, y, w, h, open, t, deep) {
  ctx.save();
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  if (open > 0) { // receding hallway behind the doors
    ctx.fillStyle = deep ? '#3a0508' : '#1a2420'; ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = deep ? '#a3121b' : '#6ea58e'; ctx.lineWidth = 1;
    const vx = x + w / 2, vy = y + h * 0.4;
    for (let i = 0; i < 6; i++) {
      const k = ((i / 6 + t * 0.5) % 1);
      const iw = w * k, ih = h * k;
      ctx.strokeRect(vx - iw / 2, vy - ih * 0.4, iw, ih);
    }
  }
  const half = (w / 2) * (1 - open);
  for (const side of [0, 1]) {
    const dx = side ? x + w - half : x;
    const g = ctx.createLinearGradient(dx, 0, dx + half, 0);
    g.addColorStop(0, '#8d9399'); g.addColorStop(0.5, '#d7dbde'); g.addColorStop(1, '#7c8288');
    ctx.fillStyle = g; ctx.fillRect(dx, y, half, h);
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(side ? dx : dx + half - 2, y, 2, h);
  }
  ctx.restore();
  // brass floor dial on top
  const cx = x + w / 2, cy = y + 10;
  ctx.fillStyle = '#b8862b'; ctx.beginPath(); ctx.arc(cx, cy, 12, Math.PI, 0); ctx.fill();
  const a = Math.PI + 0.3 + (Math.sin(t * 7) * 0.5 + 0.5) * (Math.PI - 0.6);
  line(ctx, [cx, cy, cx + Math.cos(a) * 10, cy + Math.sin(a) * 10], '#1b1b1b', 2);
}

// Sticky desk (a bonus multiplier stamped into a cell). The cubicle grows with its value.
export function drawDesk(ctx, x, y, z, v) {
  ctx.save();
  ctx.globalAlpha = 0.9;
  const walls = v >= 25 ? 3 : v >= 5 ? 2 : 1;
  ctx.fillStyle = '#8a8f93';
  if (walls >= 1) ctx.fillRect(x + 3, y + z * 0.55, 4, z * 0.42);
  if (walls >= 2) ctx.fillRect(x + z - 7, y + z * 0.55, 4, z * 0.42);
  if (walls >= 3) ctx.fillRect(x + 3, y + z * 0.55, z - 6, 4);
  ctx.fillStyle = '#6b4a2b'; ctx.fillRect(x + z * 0.12, y + z * 0.84, z * 0.76, z * 0.06);
  ctx.fillStyle = '#1b1b1b'; rr(ctx, x + z * 0.58, y + z * 0.72, z * 0.32, z * 0.12, 3); ctx.fill();
  ctx.fillStyle = '#ffd23f'; ctx.font = `900 ${z * 0.1}px Impact, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('x' + v, x + z * 0.74, y + z * 0.785);
  ctx.restore(); ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
}

// The cardboard box a fired symbol packs itself into.
export function drawBox(ctx, x, y, z) {
  ctx.fillStyle = '#b5833f'; ctx.fillRect(x + z * 0.18, y + z * 0.5, z * 0.64, z * 0.42);
  ctx.fillStyle = '#9a6c2f'; ctx.fillRect(x + z * 0.18, y + z * 0.5, z * 0.64, z * 0.08);
  ctx.fillStyle = '#6e4b1c'; ctx.fillRect(x + z * 0.4, y + z * 0.62, z * 0.2, z * 0.05);
}

// Paper crane for the Pink Slip.
export function drawCrane(ctx, x, y, z, a, flap) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(a);
  ctx.fillStyle = '#ff9ec7';
  ctx.beginPath(); ctx.moveTo(-z * 0.3, 0); ctx.lineTo(z * 0.3, -z * 0.04); ctx.lineTo(z * 0.1, z * 0.06); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ff7fb5';
  ctx.beginPath(); ctx.moveTo(-z * 0.05, 0); ctx.lineTo(z * 0.08, -z * 0.3 * flap); ctx.lineTo(z * 0.12, 0); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-z * 0.05, 0); ctx.lineTo(z * 0.02, z * 0.25 * flap); ctx.lineTo(z * 0.12, 0); ctx.closePath(); ctx.fill();
  ctx.restore();
}
