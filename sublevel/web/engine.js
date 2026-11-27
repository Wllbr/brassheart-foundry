// SUBLEVEL game engine: a direct port of sublevel/math/sim.py that also records
// the events the front end plays. Board is board[reel][row], row 0 = B1 (top).
import { CFG } from './config.js';

export const REELS = 6, MAXH = 12, NPAY = 9;
export const W = 9, S = 10, P = 11, D = 12;
export const MAXWIN = CFG.maxwin;
export const TIERS = ['Overtime', 'Restructuring', 'Hostile Takeover'];
export const SYMNAMES = ['Mug', 'Stapler', 'Lanyard', 'Shredder', 'Intern', 'Manager', 'Director', 'Executive', 'Shareholder', 'Synergy Wild', 'Keycard', 'Pink Slip', 'Dark'];

const band = (row) => Math.min((row / 3) | 0, 3);

function choice(items, weights, rng) {
  let tot = 0;
  for (const w of weights) tot += w;
  let x = rng() * tot;
  for (let i = 0; i < items.length; i++) { x -= weights[i]; if (x < 0) return items[i]; }
  return items[items.length - 1];
}

export class Game {
  constructor(rng = Math.random, cfg = CFG) {
    this.c = cfg; this.rng = rng;
    this.removed = new Set(); this.scatterMult = 1; this.inBonus = false; this.desk = null; this.G = 1;
    this.prep();
  }
  prep() {
    const c = this.c;
    this.wts = c.bands.map((b) => {
      const w = b.slice();
      for (const s of this.removed) w[s] = 0;
      w[S] *= this.scatterMult;
      if (this.inBonus) { w[W] *= c.bonus_w_factor ?? 1; w[D] *= c.bonus_d_factor ?? 1; }
      return w;
    });
    this.syms = [...Array(13).keys()];
  }
  draw(row, reel) {
    for (;;) {
      const s = choice(this.syms, this.wts[band(row)], this.rng);
      if (s === W && reel === 0) continue;
      return s;
    }
  }
  wmult(row) {
    const d = this.c.wmult[band(row)];
    return choice(d.map((x) => x[0]), d.map((x) => x[1]), this.rng);
  }
  newCell(row, reel) {
    const s = this.draw(row, reel);
    let m = s === W ? this.wmult(row) : 1;
    if (this.desk && s < NPAY) m = this.desk[reel][row];
    return { s, m };
  }
  evalWins(board, h) {
    let total = 0; const cells = new Set(); const wins = [];
    const pay = this.c.pay;
    for (let s = 0; s < NPAY; s++) {
      if (this.removed.has(s)) continue;
      const cnt = [], extra = [];
      for (let r = 0; r < REELS; r++) {
        let cs = 0, ex = 0;
        for (let y = 0; y < h; y++) {
          const c = board[r][y];
          if (c.s === s || c.s === W) { cs++; ex += c.m - 1; }
        }
        if (!cs) break;
        cnt.push(cs); extra.push(ex);
      }
      const n = cnt.length;
      if (n >= 3) {
        let ways = 1; for (const v of cnt) ways *= v;
        let multSum = ways;
        for (let r = 0; r < n; r++) if (extra[r]) multSum += (extra[r] * ways) / cnt[r];
        const amt = pay[s][n - 3] * multSum;
        total += amt;
        const wc = [];
        for (let r = 0; r < n; r++) for (let y = 0; y < h; y++) {
          const c = board[r][y];
          if (c.s === s || c.s === W) { cells.add(r * 100 + y); wc.push([r, y]); }
        }
        wins.push({ sym: s, n, ways, mult: multSum / ways, amount: amt, cells: wc });
      }
    }
    return { total, cells, wins };
  }
  countS(board, h) {
    let n = 0;
    for (let r = 0; r < REELS; r++) for (let y = 0; y < h; y++) if (board[r][y].s === S) n++;
    return n;
  }
  freshBoard(h, ev) {
    const board = [];
    for (let r = 0; r < REELS; r++) {
      board.push([]);
      for (let y = 0; y < h; y++) board[r].push(this.newCell(y, r));
    }
    const elev = [];
    for (let r = 0; r < REELS; r++) {
      if (this.rng() < this.c.elev_p) {
        const k = Math.min([2, 3, 4][(this.rng() * 3) | 0], h);
        const a = (this.rng() * (h - k + 1)) | 0;
        for (let y = a; y < a + k; y++) elev.push([r, y]);
      }
    }
    let elevSym = null;
    if (elev.length) {
      const wts = this.c.elev_reveal.slice();
      for (const s of this.removed) wts[s] = 0;
      elevSym = choice([...Array(10).keys()], wts, this.rng);
      for (const [r, y] of elev) {
        const ss = elevSym === W && r === 0 ? 8 : elevSym;
        board[r][y] = { s: ss, m: ss === W ? this.wmult(y) : 1 };
      }
    }
    ev.push({ t: 'drop', board: clone(board), h, elev, elevSym });
    return board;
  }
  runChain(board, h, sticky, ev, winSoFar = 0) {
    let win = 0;
    for (;;) {
      const { total, cells: wc, wins } = this.evalWins(board, h);
      let cells;
      if (total > 0) {
        win += total * this.G;
        cells = wc;
        ev.push({ t: 'win', wins, amount: total * this.G, G: this.G, running: win + winSoFar });
      } else {
        const ps = [];
        const present = new Set();
        for (let r = 0; r < REELS; r++) for (let y = 0; y < h; y++) {
          if (board[r][y].s === P) ps.push([r, y]);
          present.add(board[r][y].s);
        }
        if (!ps.length) break;
        let low = null;
        for (let s = 0; s < 4; s++) if (present.has(s)) { low = s; break; }
        cells = new Set(ps.map(([r, y]) => r * 100 + y));
        const fired = [];
        if (low !== null) for (let r = 0; r < REELS; r++) for (let y = 0; y < h; y++)
          if (board[r][y].s === low) { cells.add(r * 100 + y); fired.push([r, y]); }
        ev.push({ t: 'pinkslip', slips: ps, low, fired });
      }
      if (win + winSoFar >= MAXWIN) { ev.push({ t: 'maxwin' }); return { win: MAXWIN - winSoFar, h }; }
      const refill = [], desks = [];
      for (const k of cells) {
        const r = (k / 100) | 0, y = k % 100;
        const c = board[r][y];
        if (sticky && c.s === W && c.m > 1) {
          this.desk[r][y] = Math.max(this.desk[r][y], c.m);
          desks.push([r, y, this.desk[r][y]]);
        }
        board[r][y] = this.newCell(y, r);
        refill.push([r, y, { ...board[r][y] }]);
      }
      ev.push({ t: 'refill', cells: refill, desks });
      if (h < MAXH) {
        const row = [];
        for (let r = 0; r < REELS; r++) { board[r][h] = this.newCell(h, r); row.push({ ...board[r][h] }); }
        h++;
        ev.push({ t: 'floor', h, row });
      } else if (this.c.overflow) {
        this.G = Math.round((this.G + this.c.overflow) * 100) / 100;
        ev.push({ t: 'overflow', G: this.G });
      }
    }
    return { win, h };
  }
  baseSpin() {
    const ev = [];
    let h = 3;
    if (this.rng() < this.c.cavein_p) { h = 6; ev.push({ t: 'cavein' }); }
    this.G = 1;
    const board = this.freshBoard(h, ev);
    const sc = this.countS(board, h);
    const res = this.runChain(board, h, false, ev);
    let total = res.win;
    if (sc >= 3 && total < MAXWIN) {
      const tier = Math.min(sc, 5) - 3;
      ev.push({ t: 'trigger', tier, keycards: sc, baseWin: total });
      total += this.bonus(tier, ev, total);
    }
    total = Math.min(total, MAXWIN);
    ev.push({ t: 'end', total });
    return { total, ev };
  }
  bonus(tier, ev, winSoFar = 0) {
    const c = this.c;
    this.removed = new Set(); this.scatterMult = c.bonus_scatter_mult; this.inBonus = true; this.prep();
    let spins = c.bonus_spins[tier];
    let h = c.bonus_start_h[tier];
    let total = 0;
    this.G = 1;
    this.desk = tier >= 1 ? fill2(1) : null;
    ev.push({ t: 'bonusStart', tier, spins, h });
    let i = 0;
    while (spins > 0 && total + winSoFar < MAXWIN) {
      spins--; i++;
      ev.push({ t: 'bonusSpin', i, left: spins, tier, h, G: this.G });
      const board = this.freshBoard(h, ev);
      const sc = this.countS(board, h);
      const res = this.runChain(board, h, tier >= 1, ev, total + winSoFar);
      total += res.win; h = res.h;
      if (sc >= 2) {
        spins += c.retrig_spins;
        let up = false;
        if (tier < 2) { tier++; up = true; if (!this.desk) this.desk = fill2(1); }
        ev.push({ t: 'retrigger', add: c.retrig_spins, tier, upgraded: up, left: spins });
      }
      if (tier === 2 && sc >= 1) {
        const fired = [];
        for (let k = 0; k < sc; k++) {
          let nxt = null;
          for (let s = 0; s < 4; s++) if (!this.removed.has(s)) { nxt = s; break; }
          if (nxt !== null) { this.removed.add(nxt); fired.push(nxt); }
        }
        if (fired.length) { this.prep(); ev.push({ t: 'stripFired', syms: fired }); }
      }
      ev.push({ t: 'bonusSpinEnd', total: Math.min(total + winSoFar, MAXWIN) });
    }
    this.removed = new Set(); this.scatterMult = 1; this.inBonus = false; this.desk = null; this.prep();
    total = Math.min(total, MAXWIN - winSoFar);
    ev.push({ t: 'bonusEnd', total, tier });
    return total;
  }
  buy(tier) {
    const ev = [];
    ev.push({ t: 'trigger', tier, keycards: tier + 3, baseWin: 0, bought: true });
    const total = this.bonus(tier, ev, 0);
    ev.push({ t: 'end', total });
    return { total, ev };
  }
}

const fill2 = (v) => Array.from({ length: REELS }, () => Array(MAXH).fill(v));
const clone = (b) => b.map((col) => col.map((c) => ({ ...c })));

// Draft buy prices (tier average / 96.3%), from the simulation runs in the game bible.
export const BUYS = [
  { tier: 0, name: 'Overtime', cost: 70 },
  { tier: 1, name: 'Restructuring', cost: 600 },
  { tier: 2, name: 'Hostile Takeover', cost: 1600 },
];
