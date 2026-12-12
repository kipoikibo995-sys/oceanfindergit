/* Coloring pictures drawn by the computer: mandalas and geometric patterns.
   Each one is a single SVG path in page points. The same seed draws the same picture again.
   These are abstract designs only. Animals, people and scenes come from the customer's own pictures. */
(function (root) {
  'use strict';

  function rng(seed) { // mulberry32
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  var pick = function (r, list) { return list[Math.floor(r() * list.length)]; };
  var f = function (v) { return String(Math.round(v * 100) / 100); };

  // A path being written, with the box it covers.
  function Path() { this.s = []; this.box = [1e9, 1e9, -1e9, -1e9]; this.x = 0; this.y = 0; }
  Path.prototype.see = function (x, y) {
    var b = this.box;
    if (x < b[0]) b[0] = x; if (y < b[1]) b[1] = y; if (x > b[2]) b[2] = x; if (y > b[3]) b[3] = y;
  };
  Path.prototype.M = function (x, y) { this.s.push('M' + f(x) + ' ' + f(y)); this.see(x, y); this.x = x; this.y = y; return this; };
  Path.prototype.L = function (x, y) { this.s.push('L' + f(x) + ' ' + f(y)); this.see(x, y); this.x = x; this.y = y; return this; };
  Path.prototype.Q = function (cx, cy, x, y) {
    for (var t = 0.25; t < 1; t += 0.25) { var u = 1 - t; this.see(u * u * this.x + 2 * u * t * cx + t * t * x, u * u * this.y + 2 * u * t * cy + t * t * y); }
    this.s.push('Q' + f(cx) + ' ' + f(cy) + ' ' + f(x) + ' ' + f(y)); this.see(x, y); this.x = x; this.y = y; return this;
  };
  Path.prototype.C = function (ax, ay, bx, by, x, y) {
    for (var t = 0.125; t < 1; t += 0.125) {
      var u = 1 - t, k0 = u * u * u, k1 = 3 * u * u * t, k2 = 3 * u * t * t, k3 = t * t * t;
      this.see(k0 * this.x + k1 * ax + k2 * bx + k3 * x, k0 * this.y + k1 * ay + k2 * by + k3 * y);
    }
    this.s.push('C' + f(ax) + ' ' + f(ay) + ' ' + f(bx) + ' ' + f(by) + ' ' + f(x) + ' ' + f(y)); this.see(x, y); this.x = x; this.y = y; return this;
  };
  Path.prototype.Z = function () { this.s.push('Z'); return this; };
  // part of a circle from angle a0 to a1 (a quarter turn at most), starting where the pen is
  Path.prototype.arc = function (cx, cy, r, a0, a1) {
    var k = 4 / 3 * Math.tan((a1 - a0) / 4) * r;
    var sx = cx + r * Math.cos(a0), sy = cy + r * Math.sin(a0), ex = cx + r * Math.cos(a1), ey = cy + r * Math.sin(a1);
    return this.C(sx - k * Math.sin(a0), sy + k * Math.cos(a0), ex + k * Math.sin(a1), ey - k * Math.cos(a1), ex, ey);
  };
  Path.prototype.circle = function (cx, cy, r) {
    this.M(cx + r, cy);
    for (var q = 0; q < 4; q++) this.arc(cx, cy, r, q * Math.PI / 2, (q + 1) * Math.PI / 2);
    return this.Z();
  };
  Path.prototype.step = function (w) { return { t: 'path', d: this.s.join(''), w: w, box: this.box.slice() }; };

  var LEVELS = ['simple', 'medium', 'detailed'];
  var WEIGHT = { simple: 1.7, medium: 1.15, detailed: 0.85 };

  // ---- mandala: rings of the same shape repeated around the centre
  function mandala(r, level, cx, cy, R) {
    var p = new Path();
    var base = level === 'simple' ? pick(r, [8, 10]) : level === 'medium' ? pick(r, [10, 12]) : pick(r, [12, 16]);
    var bands = level === 'simple' ? 5 : level === 'medium' ? 6 : 8;
    var at = function (rad, a) { return [cx + rad * Math.sin(a), cy - rad * Math.cos(a)]; };

    var shares = [], sum = 0, i;
    for (i = 0; i < bands; i++) { var s = i === bands - 1 ? 1.25 : 0.75 + r() * 0.7; shares.push(s); sum += s; }
    var r0 = R * (level === 'simple' ? 0.13 : 0.09), ri = r0, prev = '';
    p.circle(cx, cy, r0);
    if (level !== 'simple') p.circle(cx, cy, r0 * 0.45);

    for (i = 0; i < bands; i++) {
      var ro = i === bands - 1 ? R : ri + (R - r0) * shares[i] / sum, last = i === bands - 1;
      var n = base * (level !== 'simple' && ri > R * 0.5 ? 2 : 1);
      var kinds = last ? ['petal', 'arch', 'point'] : i === 0 ? ['petal', 'arch'] : ['petal', 'arch', 'point', 'beads', 'diamond', 'spokes'];
      var kind = pick(r, kinds.filter(function (k) { return k !== prev; }));
      prev = kind;
      var half = Math.PI / n, shift = i % 2 ? half : 0, rm = (ri + ro) / 2, j, a, b1, b2, t, c1, c2;
      for (j = 0; j < n; j++) {
        a = shift + j * 2 * half;
        b1 = at(ri, a - half); b2 = at(ri, a + half); t = at(ro, a);
        if (kind === 'petal') {
          c1 = at(rm, a - half); c2 = at(rm, a + half);
          p.M(b1[0], b1[1]).Q(c1[0], c1[1], t[0], t[1]).Q(c2[0], c2[1], b2[0], b2[1]);
          if (level !== 'simple' && ro - ri > R * 0.1) { // a smaller petal inside
            var t2 = at(ri + (ro - ri) * 0.62, a), d1 = at(ri, a - half * 0.5), d2 = at(ri, a + half * 0.5), e1 = at(ri + (ro - ri) * 0.3, a - half * 0.5), e2 = at(ri + (ro - ri) * 0.3, a + half * 0.5);
            p.M(d1[0], d1[1]).Q(e1[0], e1[1], t2[0], t2[1]).Q(e2[0], e2[1], d2[0], d2[1]);
          }
        } else if (kind === 'arch') {
          var rc = ri + (ro - ri) / 0.75; c1 = at(rc, a - half * 0.62); c2 = at(rc, a + half * 0.62);
          p.M(b1[0], b1[1]).C(c1[0], c1[1], c2[0], c2[1], b2[0], b2[1]);
          if (level === 'detailed' && ro - ri > R * 0.09) p.circle(at(rm, a)[0], at(rm, a)[1], Math.min((ro - ri) * 0.22, rm * Math.sin(half) * 0.4));
        } else if (kind === 'point') {
          p.M(b1[0], b1[1]).L(t[0], t[1]).L(b2[0], b2[1]);
        } else if (kind === 'beads') {
          var c = at(rm, a);
          p.circle(c[0], c[1], Math.min((ro - ri) / 2, rm * Math.sin(half)) * 0.92);
        } else if (kind === 'diamond') {
          var q1 = at(ri, a), q2 = at(rm, a - half), q4 = at(rm, a + half);
          p.M(q1[0], q1[1]).L(q2[0], q2[1]).L(t[0], t[1]).L(q4[0], q4[1]).Z();
        } else { // spokes: the ring cut into boxes
          var s1 = at(ri, a + half), s2 = at(ro, a + half);
          p.M(s1[0], s1[1]).L(s2[0], s2[1]);
          if (level !== 'simple') { var m = at(rm, a); p.circle(m[0], m[1], Math.min((ro - ri) * 0.28, rm * Math.sin(half) * 0.5)); }
        }
      }
      if (!last) p.circle(cx, cy, ro);
      ri = ro;
    }
    return p.step(WEIGHT[level]);
  }

  // ---- pattern: one or two shapes repeated in a grid that fills the box
  var CELLS = {
    rings: function (p, x, y, s) { p.circle(x + s / 2, y + s / 2, s / 2); p.circle(x + s / 2, y + s / 2, s * 0.26); },
    quarters: function (p, x, y, s) {
      var h = s / 2, P2 = Math.PI / 2;
      p.M(x + h, y).arc(x, y, h, 0, P2);
      p.M(x + s, y + h).arc(x + s, y, h, P2, 2 * P2);
      p.M(x + h, y + s).arc(x + s, y + s, h, 2 * P2, 3 * P2);
      p.M(x, y + h).arc(x, y + s, h, 3 * P2, 4 * P2);
    },
    leaves: function (p, x, y, s) {
      var cx = x + s / 2, cy = y + s / 2;
      [[x, y], [x + s, y], [x + s, y + s], [x, y + s]].forEach(function (c) {
        p.M(cx, cy).Q(c[0], cy, c[0], c[1]).Q(cx, c[1], cx, cy);
      });
    },
    star: function (p, x, y, s) {
      var cx = x + s / 2, cy = y + s / 2;
      for (var i = 0; i < 16; i++) {
        var rad = i % 2 ? s * 0.24 : s / 2, a = i * Math.PI / 8, px = cx + rad * Math.sin(a), py = cy - rad * Math.cos(a);
        if (i) p.L(px, py); else p.M(px, py);
      }
      p.Z(); p.circle(cx, cy, s * 0.12);
    },
    squares: function (p, x, y, s) {
      var h = s / 2, q = s / 4;
      p.M(x + h, y).L(x + s, y + h).L(x + h, y + s).L(x, y + h).Z();
      p.M(x + q, y + q).L(x + s - q, y + q).L(x + s - q, y + s - q).L(x + q, y + s - q).Z();
    },
    flower: function (p, x, y, s) {
      var cx = x + s / 2, cy = y + s / 2, R = s / 2, at = function (rad, a) { return [cx + rad * Math.sin(a), cy - rad * Math.cos(a)]; };
      p.circle(cx, cy, R); p.circle(cx, cy, R * 0.22);
      for (var i = 0; i < 8; i++) {
        var a = i * Math.PI / 4, h = Math.PI / 8, b1 = at(R * 0.22, a - h), b2 = at(R * 0.22, a + h), t = at(R, a), c1 = at(R * 0.62, a - h), c2 = at(R * 0.62, a + h);
        p.M(b1[0], b1[1]).Q(c1[0], c1[1], t[0], t[1]).Q(c2[0], c2[1], b2[0], b2[1]);
      }
    }
  };
  function waves(p, r, x, y, s) { // two quarter circles joining the middles of the sides; they flow from box to box
    var P2 = Math.PI / 2;
    var flip = r() < 0.5;
    var h = s / 2;
    if (flip) { p.M(x + h, y).arc(x, y, h, 0, P2); p.M(x + s - h, y + s).arc(x + s, y + s, h, 2 * P2, 3 * P2); }
    else { p.M(x + s, y + h).arc(x + s, y, h, P2, 2 * P2); p.M(x, y + s - h).arc(x, y + s, h, 3 * P2, 4 * P2); }
  }

  function pattern(r, level, x, y, w, h) {
    var p = new Path();
    var cols = (level === 'simple' ? 3 : level === 'medium' ? 5 : 7) + (r() < 0.5 ? 1 : 0);
    var s = w / cols, rows = Math.max(1, Math.floor(h / s)), oy = y + (h - rows * s) / 2;
    var names = Object.keys(CELLS), flowing = r() < 0.22;
    var one = pick(r, names), two = r() < 0.6 ? pick(r, names) : one, c, row;
    for (row = 0; row < rows; row++) for (c = 0; c < cols; c++) {
      if (flowing) waves(p, r, x + c * s, oy + row * s, s);
      else CELLS[(row + c) % 2 ? two : one](p, x + c * s, oy + row * s, s);
    }
    if (!flowing) {
      for (c = 1; c < cols; c++) p.M(x + c * s, oy).L(x + c * s, oy + rows * s);
      for (row = 1; row < rows; row++) p.M(x, oy + row * s).L(x + w, oy + row * s);
    }
    p.M(x, oy).L(x + w, oy).L(x + w, oy + rows * s).L(x, oy + rows * s).Z();
    return p.step(WEIGHT[level]);
  }

  var api = { rng: rng, mandala: mandala, pattern: pattern, LEVELS: LEVELS, Path: Path };
  root.OceanColoringGen = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
