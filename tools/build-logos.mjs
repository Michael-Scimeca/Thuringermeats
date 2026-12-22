// Draws the engraved logo versions as SVG + PNG in public/logos. Run: node tools/build-logos.mjs
import { readFileSync, writeFileSync } from "node:fs";
import opentype from "opentype.js";
import sharp from "sharp";

const buf = readFileSync("app/fonts/ThuringerSlab-Regular.otf");
const font = opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
const capUnits = font.charToGlyph("H").getBoundingBox().y2;
const f = (n) => n.toFixed(1);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const rad = (d) => (d * Math.PI) / 180;
let seed = 7;
const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

// A theme decides which tones get ink. Dark ink draws the shadows; gold on navy draws the lights.
const themes = {
  ink: { ink: "#111111", paper: "#FFFFFF", dark: "#111111", red: "#C1272D", tone: (light) => 1 - light },
  gold: { ink: "#C9962E", paper: "#1E2033", dark: "#1E2033", red: "#C8392F", tone: (light) => light },
};
let T;

const poly = (pts) => "M" + pts.map((p) => `${f(p[0])} ${f(p[1])}`).join("L") + "Z";
const fill = (d, c = T.ink) => `<path d="${d}" fill="${c}"/>`;
const line = (d, w, c = T.ink, extra = "") => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
const circle = (x, y, r, w, c = T.ink, bg = "none") => `<circle cx="${f(x)}" cy="${f(y)}" r="${r}" fill="${bg}" stroke="${c}" stroke-width="${w}"/>`;
const dot = (x, y, r, c = T.ink) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${c}"/>`;

/** A burin stroke: a line whose width swells and tapers. Splits where the width drops to nothing. */
function burin(pts, widths, min = 0.35) {
  let out = "", run = [];
  const flush = () => {
    if (run.length > 1) {
      const a = [], b = [];
      run.forEach(([p, w], i) => {
        const q = run[Math.max(0, i - 1)][0], r = run[Math.min(run.length - 1, i + 1)][0];
        const dx = r[0] - q[0], dy = r[1] - q[1], l = Math.hypot(dx, dy) || 1;
        a.push([p[0] - (dy / l) * w / 2, p[1] + (dx / l) * w / 2]);
        b.unshift([p[0] + (dy / l) * w / 2, p[1] - (dx / l) * w / 2]);
      });
      out += poly([...a, ...b]);
    }
    run = [];
  };
  pts.forEach((p, i) => { if (widths[i] > min) run.push([p, widths[i]]); else flush(); });
  flush();
  return out;
}

const L = [-0.46, -0.6, 0.655]; // light from the upper left

/** Engraved sausage along a centreline function c(u), u in 0..1, with radius R. */
function sausage(c, R, { step = 5.2, knots = [1, 1], halo = 9, char = 0, flecks = 1, phase = 0, N = 900 } = {}) {
  const P = [];
  let len = 0;
  for (let i = 0; i <= N; i++) {
    const p = c(i / N);
    if (i) len += Math.hypot(p[0] - P[i - 1].p[0], p[1] - P[i - 1].p[1]);
    P.push({ p, s: len });
  }
  P.forEach((o, i) => {
    const a = P[Math.max(0, i - 1)].p, b = P[Math.min(N, i + 1)].p;
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    o.t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
    o.n = [-o.t[1], o.t[0]];
    const e = Math.min(o.s, len - o.s), k = R * 1.25; // rounded ends
    o.r = R * (e < k ? Math.sqrt(Math.max(0, 1 - (1 - e / k) ** 2.3)) : 1);
    const sgn = o.s < len / 2 ? -1 : 1;
    o.tz = e < k ? sgn * (1 - e / k) : 0; // surface turns away at the ends
  });
  const at = (s) => {
    s = clamp(s, 0, len);
    let lo = 0, hi = N;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (P[m].s < s) lo = m; else hi = m; }
    return P[hi];
  };
  const pt = (o, v) => [o.p[0] + o.n[0] * v * o.r, o.p[1] + o.n[1] * v * o.r];
  const lit = (o, v) => {
    const z = Math.sqrt(Math.max(0, 1 - v * v));
    let n = [o.n[0] * v + o.t[0] * o.tz, o.n[1] * v + o.t[1] * o.tz, z];
    const l = Math.hypot(...n);
    const d = (n[0] * L[0] + n[1] * L[1] + n[2] * L[2]) / l;
    const bounce = 0.16 * clamp(Math.abs(v) * 4 - 3) * (d < 0.2 ? 1 : 0);
    return clamp(0.12 + 0.95 * d + bounce);
  };
  const edge = [...P.map((o) => pt(o, -1)), ...P.map((o) => pt(o, 1)).reverse()];
  let g = line(poly(edge), halo * 2, T.paper) + fill(poly(edge), T.paper);

  // knots: twisted casing at each end
  const knot = (o, dir) => {
    const [tx, ty] = [o.t[0] * dir, o.t[1] * dir], [nx, ny] = o.n, b = R * 0.2;
    const q = (a, v) => [o.p[0] + tx * a + nx * v, o.p[1] + ty * a + ny * v];
    const shape = [q(-4, -b), q(b * 1.4, -b * 0.75), q(b * 4, -b * 2), q(b * 3.6, -b * 0.7), q(b * 4.6, 0), q(b * 3.6, b * 0.7), q(b * 4, b * 2), q(b * 1.4, b * 0.75), q(-4, b)];
    let k = line(poly(shape), halo * 1.6, T.paper) + fill(poly(shape), T.paper) + line(poly(shape), 3);
    for (const v of [-0.9, 0, 0.9]) k += line(`M${q(b * 1.5, v * b * 0.4).map(f)}L${q(b * 3.1, v * b).map(f)}`, 1.6);
    return k + line(`M${q(b * 0.7, -b * 1.1).map(f)}L${q(b * 0.7, b * 1.1).map(f)}`, 4.5);
  };
  if (knots[0]) g += knot(P[0], -1);
  if (knots[1]) g += knot(P[N], 1);

  // cross-contour lines that wrap the form
  let d = "";
  for (let s = step - phase; s < len - 2; s += step) {
    const pts = [], ws = [];
    for (let i = 0; i <= 44; i++) {
      const v = -1 + i / 22, o = at(s + 0.42 * R * Math.sqrt(1 - v * v) - 0.2 * R);
      pts.push(pt(o, v * 0.985));
      ws.push(step * 0.86 * clamp((T.tone(lit(o, v)) - 0.16) * 1.12) ** 1.15);
    }
    d += burin(pts, ws);
  }
  // second set of lines along the form, only in the deep tone
  for (let v = -0.94; v < 0.95; v += 0.135) {
    const pts = [], ws = [];
    for (let i = 0; i <= N; i += 3) {
      pts.push(pt(P[i], v));
      ws.push(2.5 * clamp((T.tone(lit(P[i], v)) - 0.6) * 2.4));
    }
    d += burin(pts, ws);
  }
  g += fill(d);
  // herb flecks, stippled into the open tone
  for (let i = 0; i < len * R * 0.0075 * flecks; i++) {
    const o = P[Math.floor((0.06 + 0.88 * rand()) * N)], v = rand() * 1.5 - 0.75;
    if (T.tone(lit(o, v)) < 0.42) g += dot(...pt(o, v), 0.9 + rand() * 1.5);
  }
  for (let i = 0; i < char; i++) { // grill marks
    const s = len * (0.2 + (0.6 * i) / (char - 1)), pts = [], ws = [];
    for (let k = 0; k <= 20; k++) {
      const v = -0.8 + k * 0.08;
      pts.push(pt(at(s + v * R * 0.45), v)); ws.push(R * 0.26 * Math.sqrt(1 - (v / 0.86) ** 2));
    }
    g += fill(burin(pts, ws), T.dark);
  }
  return g + line(poly(edge), 4.6);
}

/** Riveted wooden handle, running down from y = -78 to 222. */
function handle() {
  let g = "";
  const side = (sg) => { const a = []; for (let i = 0; i <= 60; i++) { const u = i / 60, y = -78 + u * 300; let w = 25 - 5 * Math.sin(u * Math.PI) + 9 * clamp((u - 0.72) * 3.5); if (u > 0.93) w *= Math.sqrt(Math.max(0, 1 - ((u - 0.93) / 0.07) ** 2)); a.push([10 * Math.sin(u * 2.6) + sg * w, y]); } return a; };
  const l = side(-1), r = side(1), h = [...l, ...r.slice().reverse()];
  g += line(poly(h), 18, T.paper) + fill(poly(h), T.paper);
  let w = "";
  for (let k = 1; k < 11; k++) {
    const v = k / 11, pts = [], ws = [];
    for (let i = 1; i < 60; i++) {
      const x = l[i][0] + (r[i][0] - l[i][0]) * (v + 0.022 * Math.sin(i * 0.3 + k * 1.1));
      const light = clamp(0.95 - Math.abs(v - 0.34) * 1.5 + 0.1 * Math.sin(i * 0.45 + k * 2));
      pts.push([x, l[i][1]]); ws.push(4.4 * clamp(T.tone(light) * 1.05 - 0.04));
    }
    w += burin(pts, ws);
  }
  g += fill(w) + line(poly(h), 5);
  for (const [x, y] of [[4, -48], [10, 40], [5, 112], [-1, 176]]) g += circle(x, y, 8, 3.4, T.ink, T.paper) + dot(x, y, 2.4);
  return g;
}

function cleaver(mirror) {
  // local space: crossing point at 0,0, blade up, cutting edge to the left
  const blade = [[-118, -352], [34, -352], [50, -340], [50, -96], [22, -66], [-104, -66]];
  const edgeX = (y) => -118 - 16 * Math.sin(((y + 352) / 286) * Math.PI) + 14 * ((y + 352) / 286);
  const left = []; for (let y = -66; y >= -352; y -= 8) left.push([edgeX(y), y]);
  const outline = [...blade.slice(1, 5), ...left];
  let g = line(poly(outline), 20, T.paper) + fill(poly(outline), T.paper), d = "";
  for (let i = 0; i <= 25; i++) {
    const x0 = 45 - i * 5.2, pts = [], ws = [];
    const top = x0 > 34 ? -342 : -348, bot = x0 > 22 ? -66 - (x0 - 22) * 1.07 - 3 : -70;
    for (let y = top; y <= bot; y += 4) {
      const glint = Math.exp(-(((x0 * 0.9 + y + 190) / 34) ** 2)) + 0.75 * Math.exp(-(((x0 * 0.9 + y + 120) / 13) ** 2));
      const light = clamp(0.12 + 0.5 * (i / 25) + glint);
      pts.push([x0, y]); ws.push(4.5 * clamp(T.tone(light) * 1.05 - 0.08));
    }
    d += burin(pts, ws);
  }
  for (let y = -346; y < -70; y += 4.6) { // bevel
    const e = edgeX(y) + 3, pts = [[e, y], [e + 8, y + 2], [e + 18, y + 4.5]];
    d += burin(pts, [0.5, 1.2, 2.2]);
  }
  g += fill(d) + line("M" + left.map(([x, y]) => `${f(x + 22)} ${f(y)}`).join("L"), 2) + line(poly(outline), 5);
  g += circle(26, -326, 8.5, 3.6, T.ink, T.paper);

  g += handle();
  return `<g transform="translate(500 640) ${mirror ? "scale(-1 1) " : ""}rotate(-43)">${g}</g>`;
}

function leaf(x, y, a, len) {
  const c = Math.cos(a), s = Math.sin(a), q = (u, v) => [x + c * u * len - s * v * len, y + s * u * len + c * v * len];
  const half = (u) => 0.3 * Math.sin(Math.PI * u ** 0.8);
  const up = [], dn = [];
  for (let i = 0; i <= 20; i++) { const u = i / 20; up.push(q(u, -half(u))); dn.unshift(q(u, half(u))); }
  let d = "";
  for (let i = 1; i < 10; i++) {
    const u = i / 11;
    d += burin([q(u, 0), q(u + 0.06, half(u) * 0.5), q(u + 0.1, half(u + 0.08) * 0.95)], [2.1, 1.7, 1]);
    if (i % 2) d += burin([q(u, 0), q(u + 0.06, -half(u) * 0.45)], [1.6, 0.5]);
  }
  return line(poly([...up, ...dn]), 9, T.paper) + fill(poly([...up, ...dn]), T.paper) + fill(d) + line(poly([...up, ...dn]), 2.8) + line(`M${q(0, 0).map(f)}L${q(0.92, 0).map(f)}`, 2);
}

/** Marjoram sprig along a quadratic curve. */
function sprig(a, b, c, n, size) {
  const at = (t) => [0, 1].map((i) => (1 - t) ** 2 * a[i] + 2 * t * (1 - t) * b[i] + t * t * c[i]);
  let g = line(`M${a}Q${b} ${c}`, 4.5);
  for (let i = 0; i < n; i++) {
    const t = 0.14 + (0.78 * i) / (n - 1), p = at(t), q = at(t + 0.02), ang = Math.atan2(q[1] - p[1], q[0] - p[0]), z = size * (1 - 0.4 * t);
    g += leaf(...p, ang - 0.95, z) + leaf(...p, ang + 0.95, z);
  }
  const e = at(1), q = at(0.97);
  return g + leaf(...e, Math.atan2(e[1] - q[1], e[0] - q[0]), size * 0.65);
}

/** Arched lettering, outlined so the files need no font. Returns the half angle it covers. */
function arc(text, r, cap, { bottom = false, track = 0.07, color = T.ink, cx = 500, cy = 500 } = {}) {
  const k = cap / capUnits, gs = [...text].map((ch) => font.charToGlyph(ch));
  const adv = gs.map((g) => g.advanceWidth * k + cap * track), total = adv.reduce((x, y) => x + y) - cap * track;
  const mid = bottom ? r - cap / 2 : r + cap / 2;
  let x = -total / 2, d = "";
  gs.forEach((g, i) => {
    const a = (x + (adv[i] - cap * track) / 2) / mid, rot = bottom ? -a : a;
    const px = cx + r * Math.sin(a), py = bottom ? cy + r * Math.cos(a) : cy - r * Math.cos(a);
    const path = g.getPath(0, 0, k * font.unitsPerEm).toPathData(1);
    d += `<path transform="translate(${f(px)} ${f(py)}) rotate(${f((rot * 180) / Math.PI)}) translate(${f((-g.advanceWidth * k) / 2)} 0)" d="${path}" fill="${color}"/>`;
    x += adv[i];
  });
  return { svg: d, half: total / 2 / mid };
}
const straight = (text, x, y, cap, color = T.ink) => {
  const size = (cap / capUnits) * font.unitsPerEm, o = { letterSpacing: 0.05 };
  return fill(font.getPath(text, x - font.getAdvanceWidth(text, size, o) / 2, y, size, o).toPathData(1), color);
};
const spiral = (cx, cy, r0, r1, turns, a0) => (u) => {
  const r = r0 + (r1 - r0) * u, a = rad(a0) + u * turns * 2 * Math.PI;
  return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
};
/** Straight lettering sized to a width. Returns its cap height too. */
const fit = (text, x, y, width, color = T.ink) => {
  const cap = (width / font.getAdvanceWidth(text, 1000, { letterSpacing: 0.05 })) * 1000 * (capUnits / font.unitsPerEm);
  return { svg: straight(text, x, y, cap, color), cap };
};
const move = (g, x, y, a = 0, sx = 1, sy = sx) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${sx} ${sy})">${g}</g>`;

/** Carving knife and fork in the cleaver's local space: handle down, business end up. */
function knife() {
  const spine = [], edge = [];
  for (let i = 0; i <= 50; i++) {
    const u = i / 50, y = -66 - u * 350;
    spine.push([27 - 46 * clamp((u - 0.72) / 0.28) ** 2, y]);
    edge.push([-27 + 8 * u ** 2, y]);
  }
  const o = [...spine, ...edge.reverse()];
  let d = "";
  for (let k = 1; k < 9; k++) {
    const pts = [], ws = [];
    for (let i = 0; i <= 50; i++) {
      const u = i / 50, a = spine[i], b = edge[50 - i], v = k / 13, y = a[1];
      const light = clamp(0.1 + k * 0.07 + Math.exp(-(((y + 230 + k * 5) / 34) ** 2)));
      pts.push([a[0] + (b[0] - a[0]) * v, y]); ws.push(3.6 * clamp(T.tone(light) * 1.05 - 0.05) * (u > 0.97 ? 0.4 : 1));
    }
    d += burin(pts, ws);
  }
  return line(poly(o), 18, T.paper) + fill(poly(o), T.paper) + fill(d) + line("M" + spine.map((a, i) => { const b = edge[50 - i]; return `${f(a[0] + (b[0] - a[0]) * 0.72)} ${f(a[1])}`; }).join("L"), 1.8) + line(poly(o), 4.6) + handle();
}
function fork() {
  const o = "M-9 -66L-8 -200C-10 -232 -36 -236 -36 -270L-33 -400L-27 -424L-21 -400L-19 -280C-18 -258 18 -258 19 -280L21 -400L27 -424L33 -400L36 -270C36 -236 10 -232 8 -200L9 -66Z";
  let d = "";
  for (let y = -80; y > -205; y -= 5) d += burin([[-7, y], [0, y + 2], [7, y]], T.tone(0.2) > 0.5 ? [0.6, 1.6, 3.2] : [3.2, 1.8, 0.6]);
  for (const s of [-1, 1]) for (let y = -276; y > -396; y -= 5) d += burin([[s * 27 - 6, y], [s * 27, y + 2], [s * 27 + 6, y]], T.tone(0.2) > 0.5 ? [0.5, 1.3, 2.8] : [2.8, 1.4, 0.5]);
  return line(o, 18, T.paper) + fill(o, T.paper) + fill(d) + line(o, 4.2) + handle();
}
/** A twist of casing joining two links. */
const twist = (x, y, a) => move(fill("M-22 -13Q0 -2 22 -13L22 13Q0 2 -22 13Z", T.paper) + line("M-22 -13Q0 -2 22 -13M-22 13Q0 2 22 13M-12 -5L12 5M-12 5L12 -5", 3.4), f(x), f(y), f(a));

/** One tongue of flame, engraved along its length. */
function tongue(x, y, h, w, lean) {
  const mid = (u) => [x + lean * Math.sin(u * 4.2) * (0.25 + u), y - u * h], wd = (u) => w * Math.sin(Math.PI * (0.2 + 0.8 * u) ** 0.8) ** 0.9 * (1 - 0.25 * u);
  const q = (u, v) => [mid(u)[0] + v * wd(u), mid(u)[1]], us = Array.from({ length: 41 }, (_, i) => i / 40);
  const o = [...us.map((u) => q(u, -1)), ...us.map((u) => q(u, 1)).reverse()];
  let d = "";
  for (let v = -0.84; v < 0.9; v += 0.21) d += burin(us.slice(0, 38).map((u) => q(u, v)), us.slice(0, 38).map((u) => 4.6 * clamp(T.tone(clamp(1.05 - Math.abs(v) * 0.75 - u * 0.35)) * 1.1 - 0.06)));
  return line(poly(o), 14, T.paper) + fill(poly(o), T.paper) + fill(d) + line(poly(o), 4.4);
}
/** Smooth curve through points, as a function of u. */
const through = (P) => (u) => {
  const k = clamp(u) * (P.length - 1), i = Math.min(P.length - 2, Math.floor(k)), t = k - i;
  const g = (j) => P[clamp(j, 0, P.length - 1)], [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)];
  return [0, 1].map((n) => 0.5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t ** 3));
};
/** Spruce, solid with light cut into the left side. y is the foot. */
function fir(x, y, h, halo = 5) {
  const n = 7, w = h * 0.25, R = [], cut = [];
  for (let i = 0; i < n; i++) {
    const u = (i + 1) / n, ty = y - h + h * 0.93 * u ** 0.92, tx = w * u ** 0.85;
    R.push([tx * 0.5, ty - h * 0.045], [tx, ty], [tx * 0.72, ty - h * 0.008], [tx * 0.6, ty + h * 0.018], [tx * 0.4, ty - h * 0.004]);
    if (i) for (const k of [0.3, 0.58, 0.82]) cut.push(burin([[x - tx * k * 0.35, ty - h * 0.075], [x - tx * k * 0.75, ty - h * 0.04], [x - tx * k, ty - h * 0.016]], [0.4, h * 0.011, 0.5], 0.3));
  }
  const o = [[x, y - h], ...R.map(([a, b]) => [x + a, b]), [x + h * 0.022, y - h * 0.07], [x + h * 0.022, y], [x - h * 0.022, y], [x - h * 0.022, y - h * 0.07], ...R.slice().reverse().map(([a, b]) => [x - a, b])];
  return line(poly(o), halo * 2, T.paper) + fill(poly(o)) + fill(cut.join(""), T.paper);
}
const star = (x, y, r, c = T.ink) => fill(poly(Array.from({ length: 10 }, (_, i) => { const a = (i * Math.PI) / 5, q = i % 2 ? r * 0.42 : r; return [x + q * Math.sin(a), y - q * Math.cos(a)]; })), c);
/** Hilltop castle after the Wartburg: long hall, gatehouse and square keep. Foot of the walls is y = 0, about 320 wide. */
function castle() {
  const wall = (x, y, w, h) => {
    let g = fill(rect(x, y, w, h), T.paper), d = "";
    for (let k = 4; k < h; k += 5) d += burin([[x + w * 0.4, y + k], [x + w * 0.75, y + k], [x + w, y + k]], [0.4, 1.6, 3]);
    return g + fill(d) + line(rect(x, y, w, h), 4);
  };
  const win = (x, y, w = 7, h = 15) => fill(`M${x - w / 2} ${y + h}V${y + w / 2}A${w / 2} ${w / 2} 0 0 1 ${x + w / 2} ${y + w / 2}V${y + h}Z`);
  const roof = (d, cuts) => line(d, 10, T.paper) + fill(d) + line(cuts, 1.8, T.paper);
  const tiles = (x0, x1, y0, y1) => { let d = ""; for (let x = x0; x < x1; x += 9) d += `M${x} ${y0}L${x - 3} ${y1}`; return d; };
  let g = wall(34, -196, 52, 196); // keep
  g += fill("M28 -196V-222H40V-212H49V-222H61V-212H70V-222H92V-196Z") + fill("M28 -196V-222H40V-210H50V-222H70V-210H80V-222H92V-196Z") + win(60, -176, 8, 20) + win(60, -132, 8, 20);
  g += line("M60 -222V-262M51 -250H69", 4);
  g += wall(-150, -92, 178, 92) + roof("M-160 -90L-138 -142H20L38 -90Z", tiles(-130, 24, -138, -96));
  for (let i = 0; i < 8; i++) g += win(-134 + i * 21, -76) + win(-134 + i * 21, -42);
  g += wall(96, -70, 62, 70) + roof("M88 -68L127 -124L166 -68Z", "M127 -116L112 -74M127 -116L127 -74M127 -116L142 -74") + win(114, -54) + win(140, -54) + fill("M117 0V-18A10 10 0 0 1 137 -18V0Z");
  return g + wall(78, -38, 22, 38);
}
/** The same castle as a flat silhouette that survives small sizes. Foot at y = 0. */
function castleSolid() {
  const win = (x, y, w, h) => fill(`M${x - w / 2} ${y + h}V${y + w / 2}A${w / 2} ${w / 2} 0 0 1 ${x + w / 2} ${y + w / 2}V${y + h}Z`, T.paper);
  // hall, keep with a pennant, battlement wall and two round turrets
  let g = fill("M-112 0V-92H-120L-100 -150H20L32 -120V-208H22V-246H40V-230H54V-246H76V-230H90V-246H108V-208H98V0Z") + fill("M98 0V-72H108V-60H120V-72H132V0Z");
  for (const [x, w, h, p] of [[-136, 42, 112, 66], [152, 46, 98, 72]]) g += fill(`M${x - w / 2} 0V${-h}H${x - w / 2 - 8}L${x} ${-h - p}L${x + w / 2 + 8} ${-h}H${x + w / 2}V0Z`) + line(`M${x - w / 2} ${-h + 1}H${x + w / 2}`, 6, T.paper) + win(x, -h + 22, 12, 28);
  g += line("M-110 -91H30", 6, T.paper) + line("M32 -118V0M98 -70V0M-113 -88V0M129 -70V0", 5, T.paper);
  g += line("M65 -244V-296", 5) + fill("M65 -296L112 -281L65 -266Z");
  for (let i = 0; i < 4; i++) g += win(-90 + i * 33, -68, 14, 36);
  return g + win(65, -184, 14, 34) + win(65, -124, 14, 34) + fill("M46 0V-38A19 19 0 0 1 84 -38V0Z", T.paper);
}
/** Rocky hill under the castle: crest from x0 to x1, falling to y = h. */
function crag(x0, x1, h) {
  const o = [[x0, 0]], N = 14;
  for (let i = 1; i <= N; i++) o.push([x0 - (i / N) * h * 0.3 + (i % 2 ? 7 : -4), (i / N) * h]);
  for (let i = N; i >= 0; i--) o.push([x1 + (i / N) * h * 0.3 + (i % 2 ? -7 : 4), (i / N) * h]);
  let d = "";
  for (let i = 0; i < 46; i++) {
    const u = (i + 0.5) / 46, x = x0 + (x1 - x0) * u, lean = (u - 0.5) * 2, top = 5 + 12 * rand(), len = h * (0.35 + 0.6 * rand());
    d += burin([0, 0.3, 0.6, 1].map((k) => [x + lean * k * len * 0.55 + (k === 0.3 ? 4 : 0), top + k * len * 0.92]), [0.5, 2 + 3.6 * T.tone(1 - u * 0.9), 1.4 + 2.4 * T.tone(1 - u), 0.4]);
  }
  return line(poly(o), 12, T.paper) + fill(poly(o), T.paper) + fill(d) + line("M" + o.map((p) => p.map(f).join(" ")).join("L"), 4.5);
}
/** Name, rules and tagline to the right of the mark, as in "wide". */
const nameplate = (tag = "BUTCHERS SINCE 1973", dy = 0, c = T.ink, c2 = c) => fit("THURINGER", 1270, 340 + dy, 1180, c).svg + fit("MEATS", 1270, 520 + dy, 480, c).svg + line(`M690 ${466 + dy}H985M1555 ${466 + dy}H1850`, 5, c) + line(`M690 ${482 + dy}H985M1555 ${482 + dy}H1850`, 5, c2) + straight(tag, 1270, 605 + dy, 36, c);
const pairRules = (x0, x1, y, c = T.ink) => line(`M${x0} ${y - 8}H${x1}M${x0} ${y + 8}H${x1}`, 5, c);
const rect = (x, y, w, h) => `M${x} ${y}H${x + w}V${y + h}H${x}Z`;

/** Evenly spaced dots or rays. */
const around = (n, fn) => Array.from({ length: n }, (_, i) => fn((i * 2 * Math.PI) / n, i)).join("");

const CASOPEN_DY = 87;

const designs = {
  // Today's logo, with the skull swapped for a coil
  cleavers() {
    const top = arc("THURINGER", 372, 104), bot = arc("MEATS", 474, 96, { bottom: true });
    let g = top.svg + bot.svg;
    for (const s of [-1, 1]) {
      const a = top.half + 0.12, b = bot.half + 0.13;
      g += dot(500 + s * 424 * Math.sin(a), 500 - 424 * Math.cos(a), 17) + dot(500 + s * 426 * Math.sin(b), 500 + 426 * Math.cos(b), 17);
    }
    g += cleaver(true) + cleaver(false);
    return g + sausage(spiral(500, 350, 24, 126, 1.86, 110), 27, { step: 4.6 });
  },
  // Scalloped seal with two crossed links
  seal() {
    const ring = around(60, (a) => dot(500 + 462 * Math.cos(a), 500 + 462 * Math.sin(a), 25));
    let g = ring + dot(500, 500, 462) + dot(500, 500, 432, T.paper) + circle(500, 500, 418, 5) + circle(500, 500, 274, 3);
    const top = arc("THURINGER", 304, 82), bot = arc("MEATS", 388, 82, { bottom: true });
    g += top.svg + bot.svg;
    for (const s of [-1, 1]) {
      const a = (top.half + Math.PI - bot.half) / 2, p = [500 + s * 346 * Math.sin(a), 500 - 346 * Math.cos(a)];
      g += dot(...p, 12) + circle(...p, 21, 3);
    }
    g += sprig([500, 420], [496, 350], [500, 296], 4, 50) + sprig([500, 580], [504, 650], [500, 704], 4, 50);
    const link = (s) => (u) => { const t = u * 2 - 1; return [500 + s * t * 158, 500 + t * 128 - s * 0 - 34 * (1 - t * t) + 17]; };
    g += sausage(link(-1), 43, { step: 5.4 }) + sausage(link(1), 43, { step: 5.4 });
    return g;
  },
  // Sunburst badge with one large coil over a ribbon
  coil() {
    let g = circle(500, 500, 476, 8) + circle(500, 500, 460, 2.5);
    g += around(96, (a, i) => { const r = i % 2 ? 438 : 447; return line(`M${f(500 + 422 * Math.cos(a))} ${f(500 + 422 * Math.sin(a))}L${f(500 + r * Math.cos(a))} ${f(500 + r * Math.sin(a))}`, i % 2 ? 4 : 7); });
    g += circle(500, 500, 408, 5);
    const top = arc("THURINGER", 306, 80), bot = arc("MEATS", 386, 80, { bottom: true });
    g += top.svg + bot.svg;
    for (const s of [-1, 1]) {
      const a = (top.half + Math.PI - bot.half) / 2;
      g += dot(500 + s * 346 * Math.sin(a), 500 - 346 * Math.cos(a), 13);
    }
    g += `<g transform="translate(0 34)">`;
    g += sprig([440, 610], [300, 600], [268, 455], 6, 50) + sprig([560, 610], [700, 600], [732, 455], 6, 50);
    g += sausage(spiral(500, 440, 28, 152, 1.88, 100), 32.5, { step: 5 });
    const tail = (s) => poly([[500 + s * 150, 622], [500 + s * 222, 612], [500 + s * 200, 644], [500 + s * 222, 678], [500 + s * 150, 680]]);
    const band = poly([[328, 598], [672, 598], [672, 664], [328, 664]]);
    for (const s of [-1, 1]) g += line(tail(s), 16, T.paper) + fill(tail(s)) ;
    return g + line(band, 16, T.paper) + fill(band, T.paper) + line(band, 5) + line(poly([[337, 607], [663, 607], [663, 655], [337, 655]]), 1.6) + straight("EST. 1973", 500, 648, 34) + "</g>";
  },
  // Crest with a solid name band
  crest() {
    const sh = (k) => { const X = (x) => f(500 + (x - 500) * k), Y = (y) => f(490 + (y - 490) * k); return `M${X(120)} ${Y(70)}Q${X(310)} ${Y(100)} ${X(500)} ${Y(50)}Q${X(690)} ${Y(100)} ${X(880)} ${Y(70)}L${X(880)} ${Y(520)}C${X(880)} ${Y(740)} ${X(700)} ${Y(860)} ${X(500)} ${Y(950)}C${X(300)} ${Y(860)} ${X(120)} ${Y(740)} ${X(120)} ${Y(520)}Z`; };
    let g = line(sh(1), 11) + line(sh(0.955), 3);
    g += fill("M84 158L916 158L888 227L916 296L84 296L112 227Z", T.paper) + line("M84 158L916 158L888 227L916 296L84 296L112 227Z", 20, T.paper) + fill("M84 158L916 158L888 227L916 296L84 296L112 227Z");
    const n = fit("THURINGER", 500, 0, 690, T.paper);
    g += straight("THURINGER", 500, 227 + n.cap / 2, n.cap, T.paper);
    g += straight("EST.", 222, 500, 34) + straight("1973", 778, 500, 34);
    g += sausage(spiral(500, 478, 28, 134, 1.88, 100), 29, { step: 4.8 });
    g += fit("MEATS", 500, 752, 330).svg;
    return g + move(sprig([0, 0], [-40, 12], [-104, -22], 4, 40), 494, 818) + move(sprig([0, 0], [40, 12], [104, -22], 4, 40), 506, 818);
  },
  // Ring sausage framing the date
  ring() {
    let g = circle(500, 500, 470, 4) + circle(500, 500, 452, 12);
    const top = arc("THURINGER", 318, 92), bot = arc("MEATS", 410, 92, { bottom: true });
    g += top.svg + bot.svg;
    const a = (top.half + Math.PI - bot.half) / 2;
    for (const s of [-1, 1]) g += move(leaf(0, 0, -Math.PI / 2, 46) + leaf(0, 0, -Math.PI / 2 - 1, 38) + leaf(0, 0, -Math.PI / 2 + 1, 38), 500 + s * 364 * Math.sin(a), 520 - 364 * Math.cos(a));
    const c = (u) => { const t = rad(-62 + u * 304); return [500 + 190 * Math.cos(t), 512 + 190 * Math.sin(t)]; };
    g += sausage(c, 52, { step: 5.4 });
    return g + straight("EST.", 500, 496, 38) + straight("1973", 500, 566, 52);
  },
  // Chain of links around the stacked name
  wreath() {
    let g = "";
    const n = 10, at = (a) => [500 + 408 * Math.cos(a), 500 + 408 * Math.sin(a)], w = (2 * Math.PI) / n;
    for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + i * w; g += twist(...at(a), (a * 180) / Math.PI + 90); }
    for (let i = 0; i < n; i++) g += sausage((u) => at(-Math.PI / 2 + (i + 0.065 + 0.87 * u) * w), 43, { step: 5.4, knots: [0, 0], halo: 0 });
    const t = fit("THURINGER", 500, 0, 640), m = fit("MEATS", 500, 0, 360);
    g += straight("THURINGER", 500, 505, t.cap) + straight("MEATS", 500, 636, m.cap);
    g += line("M205 594L295 594M705 594L795 594", 5) + straight("EST. 1973", 500, 718, 30);
    return g + move(sprig([0, 0], [-50, 10], [-112, -18], 4, 44), 496, 352) + move(sprig([0, 0], [50, 10], [112, -18], 4, 44), 504, 352);
  },
  // Crossed carving knife and fork behind one link
  carving() {
    const top = arc("THURINGER", 376, 98), bot = arc("MEATS", 474, 92, { bottom: true });
    let g = top.svg + bot.svg;
    g += move(knife(), 500, 596, -44, 0.86) + move(fork(), 500, 596, 44, 0.86);
    g += sausage((u) => { const t = u * 2 - 1; return [500 + t * 205, 468 + 42 * (1 - t * t)]; }, 50, { step: 5.4 });
    return g + straight("EST.", 215, 650, 40) + straight("1973", 785, 650, 40);
  },
  // Wide oval tin label
  oval() {
    const el = (rx, ry, w) => `<ellipse cx="500" cy="360" rx="${rx}" ry="${ry}" fill="none" stroke="${T.ink}" stroke-width="${w}"/>`;
    let g = el(490, 346, 12) + el(470, 326, 3);
    for (let i = 0; i < 120; i++) { const a = (i / 120) * 2 * Math.PI; g += dot(500 + 453 * Math.cos(a), 360 + 309 * Math.sin(a), 3.6); }
    g += el(436, 292, 3) + fit("THURINGER", 500, 250, 570).svg + fit("MEATS", 500, 560, 310).svg;
    g += sausage((u) => { const t = u * 2 - 1; return [500 + t * 200, 352 + 34 * (1 - t * t)]; }, 54, { step: 5.4 });
    g += move(sprig([0, 0], [-34, -6], [-72, 20], 3, 38), 236, 360) + move(sprig([0, 0], [34, -6], [72, 20], 3, 38), 764, 360);
    return g + straight("EST. 1973", 500, 612, 24);
  },
  // Solid ring, three links on the grill
  grill() {
    let g = dot(500, 500, 484) + circle(500, 500, 462, 3, T.paper) + dot(500, 500, 300, T.paper) + circle(500, 500, 286, 5);
    const top = arc("THURINGER", 330, 98, { color: T.paper }), bot = arc("MEATS", 428, 98, { bottom: true, color: T.paper });
    g += top.svg + bot.svg;
    const a = (top.half + Math.PI - bot.half) / 2;
    for (const s of [-1, 1]) g += dot(500 + s * 379 * Math.sin(a), 500 - 379 * Math.cos(a), 15, T.paper);
    for (let x = -252; x <= 252; x += 28) { const h = Math.sqrt(272 ** 2 - x * x); g += line(`M${500 + x - 4} ${f(500 - h)}L${500 + x - 4} ${f(500 + h)}`, 2.4) + line(`M${500 + x + 4} ${f(500 - h)}L${500 + x + 4} ${f(500 + h)}`, 4.4); }
    for (const [k, l] of [[-1, 150], [0, 185], [1, 150]]) g += move(sausage((u) => { const t = u * 2 - 1; return [t * l, k * 112 - 14 * (1 - t * t)]; }, 43, { step: 5.4, char: 4 }), 500, 506, -24);
    return g;
  },
  // Diamond with the name across the middle
  diamond() {
    const dm = (r) => `M500 ${500 - r}L${500 + r} 500L500 ${500 + r}L${500 - r} 500Z`;
    let g = line(dm(486), 11) + line(dm(460), 3);
    g += sausage(spiral(500, 292, 23, 108, 1.88, 100), 23.5, { step: 4.4 });
    const b = "M20 430L980 430L950 503L980 576L20 576L50 503Z";
    g += fill("M0 412L1000 412L1000 594L0 594Z", T.paper) + fill(b);
    const n = fit("THURINGER", 500, 0, 780, T.paper);
    g += straight("THURINGER", 500, 503 + n.cap / 2, n.cap, T.paper);
    g += fit("MEATS", 500, 692, 340).svg + straight("EST. 1973", 500, 752, 28);
    return g + move(sprig([0, 0], [4, 40], [0, 84], 3, 38), 500, 782);
  },
  // Big T with a link wound round it
  monogram() {
    let g = circle(500, 500, 476, 11) + circle(500, 500, 456, 3) + circle(500, 500, 296, 3);
    const top = arc("THURINGER", 324, 96), bot = arc("MEATS", 420, 96, { bottom: true });
    g += top.svg + bot.svg;
    const a = (top.half + Math.PI - bot.half) / 2;
    for (const s of [-1, 1]) g += dot(500 + s * 372 * Math.sin(a), 500 - 372 * Math.cos(a), 14);
    const big = straight("T", 500, 690, 372), path = big.match(/d="([^"]+)"/)[1];
    // three passes joined by round bends, so the link never kinks
    const R = 45, W = 78, bend = Math.PI * R, pass = 2 * W, total = 3 * pass + 2 * bend;
    const raw = (s) => {
      if (s < pass) return [W - s, -2 * R];
      if ((s -= pass) < bend) return [-W - R * Math.sin(s / R), -R - R * Math.cos(s / R)];
      if ((s -= bend) < pass) return [-W + s, 0];
      if ((s -= pass) < bend) return [W + R * Math.sin(s / R), R - R * Math.cos(s / R)];
      return [W - (s - bend), 2 * R];
    };
    const tilt = rad(-7), c = (u) => { const [x, y] = raw(u * total); return [500 + x * Math.cos(tilt) - y * Math.sin(tilt), 548 + x * Math.sin(tilt) + y * Math.cos(tilt)]; };
    g += big + sausage(c, 32, { step: 4.8 });
    g += `<clipPath id="over"><rect x="400" y="498" width="200" height="100"/></clipPath><g clip-path="url(#over)">${line(path, 16, T.paper)}${big}</g>`;
    return g;
  },
  // Links hanging from the butcher's rail
  rail() {
    let g = "";
    [[215, 250], [358, 310], [500, 350], [642, 310], [785, 250]].forEach(([x, h], i) => {
      g += line(`M${x} 112L${x} 190`, 4) + line(`M${x - 13} 118Q${x} 176 ${x + 13} 118`, 3.4);
      const bow = (i - 2) * 7 || 8;
      g += sausage((u) => [x + bow * Math.sin(u * Math.PI), 206 + u * h], 45, { step: 5.4 });
    });
    g += fill("M92 84L908 84L908 118L92 118Z", T.paper) + line("M92 84L908 84L908 118L92 118Z", 5);
    let d = ""; for (let k = 0; k < 4; k++) { const p = [], w = []; for (let x = 98; x <= 902; x += 8) { p.push([x, 91 + k * 6.6 + 1.4 * Math.sin(x / 38 + k)]); w.push(3.8 * clamp(T.tone(0.85 - k * 0.22) + 0.16 * Math.sin(x / 27 + k * 2))); } d += burin(p, w); }
    g += fill(d) + dot(84, 101, 25) + dot(916, 101, 25) + dot(84, 101, 10, T.paper) + dot(916, 101, 10, T.paper);
    g += fit("THURINGER", 500, 786, 850).svg + fit("MEATS", 500, 922, 400).svg;
    return g + straight("EST.", 180, 900, 44) + straight("1973", 820, 900, 44);
  },
  // Wide version for the website header and signs
  wide() {
    let g = sausage(spiral(330, 330, 47, 238, 1.88, 100), 51.5, { step: 6.4 });
    g += fit("THURINGER", 1270, 340, 1180).svg;
    const m = fit("MEATS", 1270, 520, 480);
    g += m.svg + line(`M690 ${f(520 - m.cap / 2 - 8)}L985 ${f(520 - m.cap / 2 - 8)}M690 ${f(520 - m.cap / 2 + 8)}L985 ${f(520 - m.cap / 2 + 8)}M1555 ${f(520 - m.cap / 2 - 8)}L1850 ${f(520 - m.cap / 2 - 8)}M1555 ${f(520 - m.cap / 2 + 8)}L1850 ${f(520 - m.cap / 2 + 8)}`, 5);
    return g + straight("BUTCHERS SINCE 1973", 1270, 605, 36);
  },
  // Two links curled into a heart
  heart() {
    const half = (s) => (u) => { const t = 0.64 + u * (Math.PI - 0.64 - 0.46), k = 18.5; return [500 + s * k * 16 * Math.sin(t) ** 3, 318 - k * 0.95 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))]; };
    let g = sausage(half(-1), 47, { step: 5.4, knots: [1, 0] }) + sausage(half(1), 47, { step: 5.4, knots: [1, 0] });
    g += straight("EST.", 500, 290, 42) + straight("1973", 500, 372, 58);
    return g + fit("THURINGER", 500, 822, 800).svg + fit("MEATS", 500, 946, 360).svg + line("M100 902L290 902M710 902L900 902", 5);
  },
  // Bratwurst in a roll with mustard
  roll() {
    const top = arc("THURINGER", 372, 100), bot = arc("MEATS", 474, 94, { bottom: true });
    let g = top.svg + bot.svg;
    const bar = (l, y, b) => (u) => { const t = u * 2 - 1; return [t * l, y + b * (1 - t * t)]; };
    let m = sausage(bar(236, -58, -22), 80, { step: 5.6, knots: [0, 0], flecks: 0.12 });
    m += sausage(bar(292, -14, 6), 50, { step: 5.4 });
    m += sausage(bar(240, 68, 14), 74, { step: 5.6, knots: [0, 0], flecks: 0.12 });
    let z = "M-236 -28"; for (let x = -232; x <= 236; x += 4) z += `L${x} ${f(-26 + 6 * (1 - (x / 292) ** 2) + 17 * Math.sin((x + 232) / 15.5))}`;
    m += line(z, 21) + line(z, 12, T.paper);
    return g + move(m, 500, 506, -9) + straight("EST. 1973", 500, 738, 34);
  },
  // Link speared on an upright fork
  speared() {
    let g = move(fork(), 500, 488, 0, 1.02);
    g += sausage((u) => { const t = u * 2 - 1; return [500 + t * 220, 196 - 34 * (1 - t * t) + 16]; }, 56, { step: 5.4 });
    g += straight("EST.", 330, 480, 56) + straight("1973", 676, 480, 56);
    g += line("M190 520H430M190 534H430M570 520H810M570 534H810", 4.5);
    return g + fit("THURINGER", 500, 850, 860).svg + fit("MEATS", 500, 966, 360).svg;
  },
  // Solid butcher's hang tag
  tag() {
    const o = "M330 120H670L800 250V930Q800 960 770 960H230Q200 960 200 930V250Z";
    let g = fill(o) + line("M338 142H662L779 259V920Q779 939 760 939H240Q221 939 221 920V259Z", 3, T.paper);
    g += dot(500, 208, 36, T.paper) + circle(500, 208, 47, 4, T.paper);
    g += line("M500 208C470 120 420 70 452 40S540 60 500 208", 18, T.paper) + line("M500 208C470 120 420 70 452 40S540 60 500 208", 7);
    g += fit("THURINGER", 500, 392, 490, T.paper).svg + line("M258 428H742M258 440H742", 3, T.paper);
    const link = (s) => move(sausage((u) => { const t = u * 2 - 1; return [t * 146, 22 * (1 - t * t)]; }, 42, { step: 5.4 }), 500, 578 + s * 57, -12);
    g += link(-1) + link(1);
    g += line("M258 738H742M258 750H742", 3, T.paper) + fit("MEATS", 500, 850, 330, T.paper).svg;
    return g + straight("EST. 1973", 500, 908, 28, T.paper);
  },
  // Link over an open fire
  fire() {
    let g = circle(500, 500, 474, 14) + circle(500, 500, 454, 3);
    const top = arc("THURINGER", 326, 94), bot = arc("MEATS", 420, 94, { bottom: true });
    g += top.svg + bot.svg;
    const a = (top.half + Math.PI - bot.half) / 2;
    for (const s of [-1, 1]) g += dot(500 + s * 373 * Math.sin(a), 500 - 373 * Math.cos(a), 14);
    for (const [x, h] of [[420, 92], [500, 122], [580, 92]]) {
      const p = [], w = [];
      for (let i = 0; i <= 50; i++) { const u = i / 50; p.push([x + 15 * Math.sin(u * 7.5), 372 - h * u]); w.push(8 * Math.sin(Math.PI * (0.06 + 0.94 * u)) ** 0.7); }
      g += fill(burin(p, w));
    }
    g += sausage((u) => { const t = u * 2 - 1; return [500 + t * 208, 420 + 26 * (1 - t * t)]; }, 50, { step: 5.4, char: 5 });
    for (const [x, h, w, l] of [[330, 150, 40, -16], [670, 150, 40, 16], [412, 188, 50, 18], [588, 188, 50, -18], [500, 168, 48, 14]]) g += tongue(x, 704, h, w, l);
    return g + line("M296 706H704", 9);
  },
  // Half-timbered smokehouse
  smokehouse() {
    let g = "";
    for (let k = 0; k < 4; k++) { const p = [], w = []; for (let i = 0; i <= 60; i++) { const u = i / 60; p.push([666 + k * 9 + 60 * u + (16 + 44 * u) * Math.sin(u * 7 + k * 0.28), 208 - 168 * u]); w.push(6.5 * Math.sin(Math.PI * (0.08 + 0.92 * u)) ** 0.7); } g += fill(burin(p, w)); }
    g += fill(rect(640, 214, 64, 150), T.paper) + line(rect(640, 214, 64, 150), 5) + fill(rect(630, 206, 84, 18));
    for (let y = 238; y < 350; y += 16) g += line(`M642 ${y}H702M${((y - 238) / 16) % 2 ? 662 : 684} ${y}v16`, 2.4);
    g += fill("M500 130L760 420V690H240V420Z", T.paper);
    const beam = (d) => line(d, 15);
    g += beam("M252 430V682H748V430M252 430H748M252 552H748M372 430V682M628 430V682") + beam("M262 540L362 442M738 540L638 442M262 672L362 562M738 672L638 562");
    g += beam("M330 340L372 430M670 340L628 430");
    g += fill(rect(436, 486, 128, 200), T.paper) + line(rect(436, 486, 128, 200), 10) + line("M468 490V684M500 490V684M532 490V684", 3) + dot(548, 596, 7);
    const roof = "M500 104L790 428L752 452L500 170L248 452L210 428Z";
    g += line(roof, 12, T.paper) + fill(roof);
    for (const s of [-1, 1]) for (let i = 1; i < 12; i++) { const u = i / 12; g += line(`M${f(500 + s * 290 * u)} ${f(106 + 324 * u)}L${f(500 + s * 252 * u)} ${f(170 + 282 * u)}`, 2.6, T.paper); }
    g += sausage(spiral(500, 330, 16, 76, 1.88, 100), 16.4, { step: 4 });
    g += line("M170 690H830", 9);
    return g + fit("THURINGER", 500, 828, 850).svg + fit("MEATS", 500, 946, 370).svg + straight("EST.", 200, 932, 42) + straight("1973", 800, 932, 42);
  },
  // Sausage tied like a pretzel
  pretzel() {
    const top = arc("THURINGER", 372, 100), bot = arc("MEATS", 474, 94, { bottom: true });
    let g = top.svg + bot.svg;
    for (const s of [-1, 1]) { const a = top.half + 0.12, b = bot.half + 0.13; g += dot(500 + s * 422 * Math.sin(a), 500 - 422 * Math.cos(a), 16) + dot(500 + s * 427 * Math.sin(b), 500 + 427 * Math.cos(b), 16); }
    const H = [[-136, 200], [-82, 102], [-10, 8], [52, -92], [140, -158], [234, -98], [246, 40], [158, 156]];
    const c = through([...H, [0, 196], ...H.map(([x, y]) => [-x, y]).reverse()]);
    const place = (u) => { const [x, y] = c(u); return [500 + x * 0.98, 486 + y * 0.98]; };
    const len = (b) => { let s = 0, p = place(0); for (let i = 1; i <= 2000; i++) { const q = place((b * i) / 2000); s += Math.hypot(q[0] - p[0], q[1] - p[1]); p = q; } return s; };
    const R = 38, step = 5, o = { step };
    g += sausage(place, R, o);
    const clip = (id, d, body) => `<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})">${body}</g>`;
    g += clip("p2", rect(540, 560, 240, 260), sausage((u) => place(0.74 + 0.26 * u), R, { ...o, knots: [0, 1], phase: len(0.74) % step }));
    g += clip("p1", "M300 820H500L660 470L660 345L520 345L440 430L300 560Z", sausage((u) => place(0.42 * u), R, { ...o, knots: [1, 0] }));
    return g;
  },
  // The name cut into a cleaver blade
  blade() {
    const b = "M60 70Q60 40 90 40H1150Q1180 40 1180 70V560Q620 640 60 560Z";
    let g = fill(b), d = "";
    const ey = (x) => 560 + 40 * (1 - ((x - 620) / 560) ** 2);
    const bevel = []; for (let x = 66; x <= 1174; x += 12) bevel.push([x, ey(x) - 58]);
    const strip = poly([...bevel, ...bevel.map(([x]) => [x, ey(x) - 7]).reverse()]);
    g += fill(strip, T.paper);
    for (let x = 72; x < 1170; x += 7) { const e = ey(x); d += burin([[x, e - 56], [x - 5, e - 30], [x - 8, e - 8]], T.tone(0.2) > 0.5 ? [4.4, 2.2, 0.6] : [0.8, 2.4, 4.6]); }
    g += fill(d) + dot(116, 98, 24, T.paper);
    g += fit("THURINGER", 620, 268, 920, T.paper).svg;
    const m = fit("MEATS", 620, 434, 400, T.paper);
    g += m.svg + straight("EST.", 260, 424, 52, T.paper) + straight("1973", 982, 424, 52, T.paper);
    return g + move(handle(), 1330, 232, -90, 2.05);
  },
  // Perforated stamp with a tied bundle
  stamp() {
    let g = fill(rect(130, 30, 740, 940));
    for (let i = 0; i <= 18; i++) g += dot(130 + (i * 740) / 18, 30, 12, T.paper) + dot(130 + (i * 740) / 18, 970, 12, T.paper);
    for (let i = 1; i < 23; i++) g += dot(130, 30 + (i * 940) / 23, 12, T.paper) + dot(870, 30 + (i * 940) / 23, 12, T.paper);
    g += fill(rect(176, 76, 648, 848), T.paper) + line(rect(190, 90, 620, 820), 4);
    g += fit("THURINGER", 500, 184, 560).svg + line("M214 212H786", 4);
    for (const [a, x] of [[-17, -74], [17, 74], [0, 0]]) g += move(sausage((u) => [0, -196 + u * 392], 52, { step: 5.4 }), 500 + x, 502, a);
    const cord = (y) => `M371 ${y}Q500 ${y + 30} 629 ${y}`;
    for (const y of [482, 496, 510]) g += line(cord(y), 13, T.paper) + line(cord(y), 7);
    const bow = "M500 524C462 478 404 484 408 522S464 566 500 524C538 478 596 484 592 522S536 566 500 524M500 524C492 562 474 590 450 606M500 524C508 562 526 590 550 606";
    g += line(bow, 14, T.paper) + line(bow, 6.5) + dot(500, 524, 17, T.paper) + dot(500, 524, 12);
    g += line("M214 788H786", 4) + fit("MEATS", 500, 880, 300).svg;
    return g + straight("19", 254, 868, 46) + straight("73", 746, 868, 46);
  },
  // Wide wordmark sitting on a string of links
  string() {
    let g = fit("THURINGER", 800, 212, 1440).svg;
    const n = 6, y = (x) => 330 + 46 * (1 - ((x - 800) / 720) ** 2), w = 1440 / n;
    for (let i = 1; i < n; i++) { const x = 80 + i * w; g += twist(x, y(x), (Math.atan2(y(x + 1) - y(x - 1), 2) * 180) / Math.PI); }
    for (let i = 0; i < n; i++) g += sausage((u) => { const x = 80 + (i + 0.06 + 0.88 * u) * w; return [x, y(x)]; }, 43, { step: 5.4, knots: [i === 0, i === n - 1], halo: 0 });
    g += fit("MEATS", 800, 590, 520).svg;
    return g + straight("EST.", 340, 574, 62) + straight("1973", 1260, 574, 62);
  },
  // ---- Variations on "wide" ----
  // The coil's tail runs out to underline the name
  widetail() {
    const cx = 330, cy = 286, r1 = 226, share = 0.66;
    let g = sausage((u) => {
      if (u < share) { const k = u / share, r = 50 + (r1 - 50) * k, a = rad(90 + (1 - k) * 1.85 * 360); return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; }
      const x = ((u - share) / (1 - share)) * 1480;
      return [cx + x, cy + r1 + 9 * (1 - Math.exp(-x / 120))];
    }, 46, { step: 6, N: 5400 });
    g += fit("THURINGER", 1270, 226, 1180).svg + fit("MEATS", 1270, 392, 480).svg;
    return g + straight("EST.", 830, 383, 66) + straight("1973", 1710, 383, 66);
  },
  // Open coil with the date in the middle
  widedate() {
    let g = sausage(spiral(330, 330, 152, 250, 1.22, 72), 39, { step: 5.8 });
    g += straight("EST.", 330, 300, 34) + straight("1973", 330, 366, 50);
    g += fit("THURINGER", 1270, 356, 1180).svg + fit("MEATS", 1270, 530, 480).svg;
    return g + pairRules(690, 985, 484) + pairRules(1555, 1850, 484);
  },
  // A coil at each end
  widetwin() {
    const c = spiral(232, 280, 38, 178, 1.88, 100);
    let g = sausage(c, 38, { step: 5.4 }) + sausage((u) => { const [x, y] = c(u); return [1940 - x, y]; }, 38, { step: 5.4 });
    g += fit("THURINGER", 970, 270, 960).svg + fit("MEATS", 970, 410, 390).svg;
    return g + pairRules(490, 735, 373) + pairRules(1205, 1450, 373) + straight("BUTCHERS SINCE 1973", 970, 480, 30);
  },
  // Solid shop sign
  widesign() {
    const plate = (i, r) => `M${20 + i + r} ${20 + i}H${1920 - i - r}A${r} ${r} 0 0 0 ${1920 - i} ${20 + i + r}V${640 - i - r}A${r} ${r} 0 0 0 ${1920 - i - r} ${640 - i}H${20 + i + r}A${r} ${r} 0 0 0 ${20 + i} ${640 - i - r}V${20 + i + r}A${r} ${r} 0 0 0 ${20 + i + r} ${20 + i}Z`;
    let g = fill(plate(0, 56)) + line(plate(20, 50), 4, T.paper);
    g += sausage(spiral(350, 322, 42, 202, 1.88, 100), 43.5, { step: 5.8 });
    g += fit("THURINGER", 1250, 324, 1090, T.paper).svg + fit("MEATS", 1250, 480, 440, T.paper).svg;
    g += pairRules(705, 985, 438, T.paper) + pairRules(1515, 1795, 438, T.paper);
    return g + straight("BUTCHERS SINCE 1973", 1250, 560, 34, T.paper);
  },
  // Tight coil, with marjoram in place of the rules
  wideherb() {
    let g = sausage(spiral(330, 330, 40, 250, 2.85, 60), 36, { step: 5.4, N: 3600 });
    g += fit("THURINGER", 1270, 330, 1180).svg + fit("MEATS", 1270, 510, 480).svg;
    for (const s of [-1, 1]) g += sprig([1270 + s * 300, 476], [1270 + s * 430, 430], [1270 + s * 545, 466], 6, 56);
    return g + straight("BUTCHERS SINCE 1973", 1270, 600, 36);
  },
  // MEATS on a solid ribbon
  wideribbon() {
    let g = sausage(spiral(330, 330, 47, 238, 1.88, 100), 51.5, { step: 6.4 });
    g += fit("THURINGER", 1270, 296, 1180).svg;
    for (const s of [-1, 1]) {
      const x = (n) => f(1270 + s * n);
      g += fill(`M${x(350)} 386H${x(580)}L${x(536)} 446L${x(580)} 506H${x(395)}L${x(350)} 480Z`) + line(`M${x(395)} 400H${x(548)}M${x(395)} 492H${x(548)}`, 3, T.paper);
    }
    const r = "M875 360H1665V480H875Z";
    g += line(r, 14, T.paper) + fill(r) + line("M890 374H1650M890 466H1650", 3, T.paper) + fit("MEATS", 1270, 459, 400, T.paper).svg;
    return g + straight("BUTCHERS SINCE 1973", 1270, 592, 40);
  },
  // Coil on a solid disc, lettering locked into a block
  widedisc() {
    let g = dot(320, 330, 300) + circle(320, 330, 281, 4, T.paper);
    g += sausage(spiral(320, 324, 40, 190, 1.88, 100), 41, { step: 5.6 });
    g += fit("THURINGER", 1280, 306, 1160).svg + line("M700 342H1860", 8);
    const m = fit("MEATS", 1040, 0, 680).cap, y = 372 + m;
    g += fit("MEATS", 1040, y, 680).svg;
    return g + fit("BUTCHERS", 1640, y - m + fit("BUTCHERS", 0, 0, 440).cap, 440).svg + fit("SINCE 1973", 1640, y, 440).svg;
  },
  // Big stacked block on the left, coil on the right
  wideblock() {
    let g = sausage((u) => { const [x, y] = spiral(330, 330, 47, 238, 1.88, 100)(u); return [1940 - x, y]; }, 51.5, { step: 6.4 });
    g += fit("THURINGER", 670, 186, 1180).svg + fit("MEATS", 670, 452, 1180).svg;
    return g + fit("BUTCHERS SINCE 1973", 670, 566, 1180).svg;
  },
  // One slim line for a website header
  wideslim() {
    let g = sausage(spiral(180, 180, 29, 139, 1.88, 100), 30, { step: 4.6 });
    g += fit("THURINGER MEATS", 1130, 196, 1480).svg;
    return g + straight("BUTCHERS SINCE 1973", 1130, 282, 34) + pairRules(390, 800, 265) + pairRules(1460, 1870, 265);
  },
  // Coil over a crossed carving knife and fork
  wideknife() {
    let g = move(knife(), 330, 384, 45, 0.94) + move(fork(), 330, 384, -45, 0.94) + dot(330, 310, 70, T.paper);
    g += sausage(spiral(330, 310, 36, 166, 1.88, 145), 35.5, { step: 5.2 });
    g += fit("THURINGER", 1270, 310, 1180).svg + fit("MEATS", 1270, 490, 480).svg;
    return g + pairRules(690, 985, 444) + pairRules(1555, 1850, 444) + straight("BUTCHERS SINCE 1973", 1270, 575, 36);
  },
  // ---- Thuringia ----
  // Coil setting behind a ridge of spruces
  thforest() {
    let g = sausage(spiral(330, 300, 47, 238, 1.88, 100), 51.5, { step: 6.4, knots: [1, 0] });
    g += fill("M20 660Q180 560 330 590T650 640V680H20Z", T.paper);
    for (const [x, h, y] of [[150, 170, 618], [520, 180, 622], [215, 210, 622], [450, 220, 624], [85, 130, 626], [585, 130, 628], [290, 170, 630], [375, 180, 632], [120, 105, 634], [330, 120, 636], [490, 120, 636], [250, 120, 636], [415, 120, 636], [555, 95, 636], [180, 110, 636]]) g += fir(x, y, h);
    return g + line("M40 636H625", 7) + nameplate();
  },
  // Castle on its crag, sausage coiled at the foot
  thcastle() {
    let g = move(crag(-160, 168, 104), 330, 338, 0, 1.15) + move(castle(), 330, 338, 0, 1.15);
    for (const [x, h] of [[78, 130], [582, 130], [112, 170], [548, 170], [148, 120], [512, 120]]) g += fir(x, 482, h);
    g += sausage((u) => { const a = u * 2 - 1; return [330 + a * 270, 528 + 22 * (1 - a * a)]; }, 48, { step: 5.6 });
    return g + nameplate("THURINGIAN STYLE SINCE 1973");
  },
  // Ring lettering with 1404, the first record of the bratwurst in Thuringia
  thdate() {
    let g = circle(330, 330, 296, 11) + circle(330, 330, 278, 3) + circle(330, 330, 190, 3);
    const top = arc("THURINGIAN TRADITION", 212, 44, { cx: 330, cy: 330 }), bot = arc("1404", 256, 44, { cx: 330, cy: 330, bottom: true });
    g += top.svg + bot.svg;
    const a = (top.half + Math.PI - bot.half) / 2;
    for (const s of [-1, 1]) g += star(330 + s * 234 * Math.sin(a), 330 - 234 * Math.cos(a), 17);
    g += sausage(spiral(330, 326, 30, 142, 1.88, 100), 31, { step: 4.8 });
    return g + nameplate();
  },
  // Eight stars for the eight old states
  thstars() {
    let g = circle(330, 330, 296, 10) + circle(330, 330, 280, 3) + circle(330, 330, 206, 3);
    for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; g += star(330 + 243 * Math.sin(a), 330 - 243 * Math.cos(a), 27); }
    g += sausage(spiral(330, 326, 33, 158, 1.88, 100), 34, { step: 5 });
    return g + nameplate("THURINGIAN STYLE SINCE 1973");
  },
  // The green heart of Germany
  thheart() {
    const h = "M330 636C250 560 40 440 40 240C40 110 130 40 220 40C275 40 312 70 330 110C348 70 385 40 440 40C530 40 620 110 620 240C620 440 410 560 330 636Z";
    const id = `hrt${T.ink.slice(1)}`;
    let g = fill(h) + `<clipPath id="${id}"><path d="${h}"/></clipPath>`, w = "";
    const keep = T; T = { ...T, ink: keep.paper, paper: keep.ink };
    for (const [x, y, s] of [[130, 470, 150], [530, 470, 150], [185, 520, 170], [475, 520, 170], [245, 575, 180], [415, 575, 180], [330, 625, 200]]) w += fir(x, y, s);
    T = keep;
    g += `<g clip-path="url(#${id})">${w}</g>` + line(h, 13);
    g += sausage(spiral(330, 262, 31, 150, 1.88, 100), 32.5, { step: 5 });
    return g + nameplate("THURINGIAN STYLE SINCE 1973");
  },
  // State colors, white over red
  thflag() {
    const red = T.red, light = "#FFFFFF";
    let g = fill("M30 374H1910V626H30Z", red) + line("M30 34H1910V626H30Z", 12) + line("M30 374H1910", 6);
    g += sausage(spiral(345, 330, 43, 216, 1.88, 100), 46.5, { step: 5.8 });
    g += fit("THURINGER", 1250, 278, 1140).svg + fit("MEATS", 1250, 530, 520, light).svg;
    return g + pairRules(690, 955, 480, light) + pairRules(1545, 1810, 480, light);
  },
  // Marjoram wreath
  thherb() {
    let g = sausage(spiral(330, 322, 35, 172, 1.88, 100), 37, { step: 5.2 });
    for (const s of [-1, 1]) {
      const P = (a) => [330 + s * 262 * Math.sin(a), 330 + 262 * Math.cos(a)];
      let d = "M"; for (let i = 0; i <= 40; i++) d += (i ? "L" : "") + P(-0.1 + (i / 40) * 2.88).map(f).join(" ");
      g += line(d, 5);
      for (let i = 0; i < 13; i++) { const a = 0.2 + i * 0.2, p = P(a), q = P(a + 0.02), an = Math.atan2(q[1] - p[1], q[0] - p[0]), z = 66 * (1 - 0.35 * (i / 13)); g += leaf(...p, an - 0.8, z) + leaf(...p, an + 0.8, z * 0.9); }
      const e = P(2.78), q = P(2.74); g += leaf(...e, Math.atan2(e[1] - q[1], e[0] - q[0]), 46);
    }
    return g + nameplate();
  },
  // The ridge trail: forest and castle standing on the sausage
  thtrail() {
    const cx = 330, cy = 486, r1 = 226, share = 0.66;
    let g = move(crag(-158, 166, 64), 1590, 606) + move(castle(), 1590, 606);
    const trees = []; for (let i = 0; i < 23; i++) trees.push([675 + i * 33, 120 + 75 * rand() + 30 * Math.sin(i * 0.55)]);
    for (const [x, h] of trees.filter((_, i) => i % 2)) g += fir(x, 670, h * 1.15);
    for (const [x, h] of trees.filter((_, i) => !(i % 2))) g += fir(x, 676, h * 0.85);
    g += sausage((u) => {
      if (u < share) { const k = u / share, r = 50 + (r1 - 50) * k, a = rad(90 + (1 - k) * 1.85 * 360); return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; }
      const x = ((u - share) / (1 - share)) * 1500;
      return [cx + x, cy + r1 + 9 * (1 - Math.exp(-x / 120))];
    }, 46, { step: 6, N: 5400 });
    g += fit("THURINGER MEATS", 970, 150, 1780).svg;
    return g + straight("BUTCHERS SINCE 1973", 1090, 262, 46);
  },
  // Night sign: coil as the moon over the forest
  thnight() {
    const plate = "M76 20H1864A56 56 0 0 0 1920 76V584A56 56 0 0 0 1864 640H76A56 56 0 0 0 20 584V76A56 56 0 0 0 76 20Z", id = `ngt${T.ink.slice(1)}`;
    let g = fill(plate) + `<clipPath id="${id}"><path d="${plate}"/></clipPath>`, w = "";
    for (const [x, y, r] of [[120, 110, 13], [585, 90, 15], [640, 210, 10], [90, 300, 10], [1800, 100, 13], [760, 90, 9]]) g += star(x, y, r, T.paper);
    g += sausage(spiral(350, 270, 39, 190, 1.88, 100), 41, { step: 5.6 });
    const keep = T; T = { ...T, ink: keep.paper, paper: keep.ink };
    for (let i = 0; i < 48; i++) w += fir(40 + i * 40 + 12 * rand(), 655, 95 + 60 * rand() + (i < 5 || (i > 11 && i < 15) ? 60 : 0));
    T = keep;
    g += `<g clip-path="url(#${id})">${w}</g>` + line(plate, 12);
    return g + fit("THURINGER", 1250, 270, 1090, T.paper).svg + fit("MEATS", 1250, 420, 440, T.paper).svg + pairRules(705, 985, 378, T.paper) + pairRules(1515, 1795, 378, T.paper);
  },
  // German spelling, with stars for the umlaut
  thumlaut() {
    const size = (1180 / font.getAdvanceWidth("THURINGER", 1000, { letterSpacing: 0.05 })) * 1000, o = { letterSpacing: 0.05 };
    const x = 680 + font.getAdvanceWidth("TH", size, o) + (font.getAdvanceWidth("U", size, o) - size * 0.05) / 2 + size * 0.02;
    let g = sausage(spiral(330, 330, 47, 238, 1.88, 100), 51.5, { step: 6.4 });
    return g + star(x - 34, 166, 25) + star(x + 34, 166, 25) + nameplate();
  },
  // ---- Variations on the castle ----
  // Castle inside a ring sausage
  casring() {
    let g = move(crag(-156, 166, 60), 326, 368, 0, 0.94) + move(castle(), 326, 368, 0, 0.94);
    for (const [x, h] of [[172, 104], [482, 104], [200, 76], [456, 76]]) g += fir(x, 428, h);
    g += sausage((u) => { const a = rad(99 + u * 342), q = 254; return [330 + q * Math.cos(a), 330 + q * Math.sin(a)]; }, 37, { step: 5.4, N: 1800 });
    return g + nameplate();
  },
  // Castle standing on top of the coil
  cascoil() {
    let g = move(crag(-160, 168, 70), 336, 238, 0, 0.8) + move(castle(), 336, 238, 0, 0.8);
    for (const [x, y, h] of [[152, 340, 110], [524, 340, 110], [182, 304, 92], [494, 304, 92], [212, 276, 66], [464, 276, 66]]) g += fir(x, y, h);
    g += sausage(spiral(330, 452, 36, 182, 1.88, 100), 39, { step: 5.4 });
    return g + nameplate();
  },
  // Solid disc, castle in reverse under a moon
  casnight() {
    let g = dot(330, 330, 306) + circle(330, 330, 287, 4, T.paper) + dot(212, 168, 34, T.paper) + dot(226, 158, 30);
    for (const [x, y, q] of [[150, 250, 9], [290, 112, 10], [470, 150, 11], [520, 240, 8]]) g += star(x, y, q, T.paper);
    const keep = T; T = { ...T, ink: keep.paper, paper: keep.ink };
    g += move(castleSolid(), 330, 420, 0, 0.98);
    for (const [x, h] of [[128, 130], [532, 130], [158, 96], [502, 96]]) g += fir(x, 424, h);
    T = keep;
    g += sausage((u) => { const a = u * 2 - 1; return [330 + a * 196, 474 + 18 * (1 - a * a)]; }, 42, { step: 5.4 });
    return g + nameplate();
  },
  // 46 without the disc: moon, stars, castle, trees and link drawn straight on the background.
  // DY moves the mark so its middle lines up with the middle of the lettering.
  casopen() {
    const DY = CASOPEN_DY;
    let g = fill("M210.1 134.1A34 34 0 1 0 241.1 185.6A31 31 0 0 1 210.1 134.1Z");
    for (const [x, y, q] of [[150, 250, 9], [290, 112, 10], [470, 150, 11], [520, 240, 8]]) g += star(x, y, q);
    g += move(castleSolid(), 330, 420, 0, 0.98);
    for (const [x, h] of [[128, 130], [532, 130], [158, 96], [502, 96]]) g += fir(x, 424, h);
    g += sausage((u) => { const a = u * 2 - 1; return [330 + a * 196, 474 + 18 * (1 - a * a)]; }, 42, { step: 5.4 });
    return `<g transform="translate(0 ${DY})">${g}</g>` + nameplate();
  },
  // Castle on the solid sign
  cassign() {
    const plate = "M76 20H1864A56 56 0 0 0 1920 76V584A56 56 0 0 0 1864 640H76A56 56 0 0 0 20 584V76A56 56 0 0 0 76 20Z";
    let g = fill(plate) + line("M92 40H1848A52 52 0 0 0 1900 92V568A52 52 0 0 0 1848 620H92A52 52 0 0 0 40 568V92A52 52 0 0 0 92 40Z", 4, T.paper);
    const keep = T; T = { ...T, ink: keep.paper, paper: keep.ink };
    g += move(castleSolid(), 382, 420, 0, 1.12);
    for (const [x, h] of [[160, 150], [612, 150], [132, 104], [640, 104]]) g += fir(x, 424, h);
    T = keep;
    g += sausage((u) => { const a = u * 2 - 1; return [386 + a * 232, 484 + 20 * (1 - a * a)]; }, 46, { step: 5.6 });
    g += fit("THURINGER", 1285, 316, 1060, T.paper).svg + fit("MEATS", 1285, 474, 430, T.paper).svg;
    return g + pairRules(755, 1030, 432, T.paper) + pairRules(1540, 1815, 432, T.paper) + straight("BUTCHERS SINCE 1973", 1285, 556, 34, T.paper);
  },
  // Simple and bold, for small sizes
  casbold() {
    let g = move(castleSolid(), 330, 420, 0, 1.42);
    g += sausage((u) => { const a = u * 2 - 1; return [330 + a * 248, 496 + 26 * (1 - a * a)]; }, 58, { step: 6.6 });
    return g + nameplate();
  },
  // Stacked, for stickers and stamps
  casstack() {
    let g = move(crag(-160, 168, 84), 500, 408, 0, 1.28) + move(castle(), 500, 408, 0, 1.28);
    for (const [x, h] of [[212, 150], [788, 150], [250, 200], [750, 200], [292, 140], [708, 140]]) g += fir(x, 520, h);
    g += sausage((u) => { const a = u * 2 - 1; return [500 + a * 320, 576 + 26 * (1 - a * a)]; }, 54, { step: 6 });
    g += fit("THURINGER", 500, 790, 860).svg + fit("MEATS", 500, 914, 360).svg;
    return g + pairRules(70, 285, 876) + pairRules(715, 930, 876) + straight("BUTCHERS SINCE 1973", 500, 976, 30);
  },
};
const sizes = { thtrail: [1940, 800], widetwin: [1940, 560], wideslim: [1940, 360], blade: [1800, 660], string: [1600, 640], oval: [1000, 720], wide: [1940, 660] };

for (const [name, draw] of Object.entries(designs))
  for (const [theme, t] of Object.entries(themes)) {
    T = t; seed = 7;
    const [w, h] = sizes[name] ?? (/^(wide|th|cas(?!stack))/.test(name) ? [1940, 660] : [1000, 1000]);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" role="img"><title>Thuringer Meats</title><rect width="${w}" height="${h}" fill="${t.paper}"/><g transform="translate(${w / 2} ${h / 2}) scale(.93) translate(${-w / 2} ${-h / 2})">${draw()}</g></svg>`;
    writeFileSync(`public/logos/${name}-${theme}.svg`, svg);
    if (["wide", "widetail", "thforest", "thcastle", "casnight", "casopen"].includes(name)) {
      const crop = name === "casopen" ? "30 112 600 600" : "76 32 598 598";
      const mark = svg.replace(`viewBox="0 0 ${w} ${h}"`, `viewBox="${crop}"`).replace(/ width="\d+" height="\d+"/, "");
      writeFileSync(`public/logos/${name}-mark-${theme}.svg`, mark);
      await sharp(Buffer.from(mark)).resize(192, 192).png().toFile(`public/logos/${name}-mark-${theme}.png`);
    }
    await sharp(Buffer.from(svg), { density: 148 }).resize(2048).png().toFile(`public/logos/${name}-${theme}.png`);
  }
