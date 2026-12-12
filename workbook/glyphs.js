/* Letters and numbers for tracing, drawn as plain strokes ("ball and stick" print letters) by this tool.
   No font is used: each letter is a few lines and arcs, so it can be printed solid (the model) or dashed (to trace).
   A letter is [width, stroke, stroke...]; a stroke is
     ['l', x1, y1, x2, y2]               a line
     ['e', cx, cy, rx, ry, from, to]     part of an oval, angles in degrees, counter-clockwise when to > from
     ['d', x, y]                         a dot
   in units of the small-letter height: 0 = the line you write on, 1 = top of a small letter,
   2 = top of a tall letter, -1 = bottom of a tail. */
(function (root) {
  'use strict';

  var O = function (cx, cy, rx, ry) { return ['e', cx, cy, rx, ry == null ? rx : ry, 0, 360]; };
  var ball = O(0.5, 0.5, 0.5);

  var G = {
    'A': [1.4, ['l', 0, 0, 0.7, 2], ['l', 0.7, 2, 1.4, 0], ['l', 0.28, 0.8, 1.12, 0.8]],
    'B': [1.2, ['l', 0, 2, 0, 0], ['l', 0, 2, 0.6, 2], ['e', 0.6, 1.5, 0.5, 0.5, 90, -90], ['l', 0.6, 1, 0, 1], ['l', 0.6, 1, 0.65, 1], ['e', 0.65, 0.5, 0.55, 0.5, 90, -90], ['l', 0.65, 0, 0, 0]],
    'C': [1.35, ['e', 0.8, 1, 0.8, 1, 50, 310]],
    'D': [1.3, ['l', 0, 2, 0, 0], ['l', 0, 2, 0.35, 2], ['e', 0.35, 1, 0.95, 1, 90, -90], ['l', 0.35, 0, 0, 0]],
    'E': [1.1, ['l', 0, 2, 0, 0], ['l', 0, 2, 1.1, 2], ['l', 0, 1, 0.9, 1], ['l', 0, 0, 1.1, 0]],
    'F': [1.1, ['l', 0, 2, 0, 0], ['l', 0, 2, 1.1, 2], ['l', 0, 1, 0.9, 1]],
    'G': [1.6, ['e', 0.8, 1, 0.8, 1, 50, 360], ['l', 1.6, 1, 0.9, 1]],
    'H': [1.3, ['l', 0, 2, 0, 0], ['l', 1.3, 2, 1.3, 0], ['l', 0, 1, 1.3, 1]],
    'I': [0.8, ['l', 0.4, 2, 0.4, 0], ['l', 0, 2, 0.8, 2], ['l', 0, 0, 0.8, 0]],
    'J': [1.0, ['l', 1, 2, 1, 0.5], ['e', 0.5, 0.5, 0.5, 0.5, 0, -180]],
    'K': [1.2, ['l', 0, 2, 0, 0], ['l', 1.2, 2, 0, 0.9], ['l', 0.37, 1.18, 1.2, 0]],
    'L': [1.0, ['l', 0, 2, 0, 0], ['l', 0, 0, 1, 0]],
    'M': [1.7, ['l', 0, 0, 0, 2], ['l', 0, 2, 0.85, 0.4], ['l', 0.85, 0.4, 1.7, 2], ['l', 1.7, 2, 1.7, 0]],
    'N': [1.3, ['l', 0, 0, 0, 2], ['l', 0, 2, 1.3, 0], ['l', 1.3, 0, 1.3, 2]],
    'O': [1.6, O(0.8, 1, 0.8, 1)],
    'P': [1.15, ['l', 0, 2, 0, 0], ['l', 0, 2, 0.6, 2], ['e', 0.6, 1.5, 0.55, 0.5, 90, -90], ['l', 0.6, 1, 0, 1]],
    'Q': [1.6, O(0.8, 1, 0.8, 1), ['l', 1.0, 0.55, 1.6, 0]],
    'R': [1.2, ['l', 0, 2, 0, 0], ['l', 0, 2, 0.6, 2], ['e', 0.6, 1.5, 0.55, 0.5, 90, -90], ['l', 0.6, 1, 0, 1], ['l', 0.5, 1, 1.2, 0]],
    'S': [1.1, ['e', 0.55, 1.5, 0.5, 0.5, 30, 270], ['e', 0.55, 0.5, 0.55, 0.5, 90, -150]],
    'T': [1.3, ['l', 0, 2, 1.3, 2], ['l', 0.65, 2, 0.65, 0]],
    'U': [1.3, ['l', 0, 2, 0, 0.65], ['e', 0.65, 0.65, 0.65, 0.65, 180, 360], ['l', 1.3, 0.65, 1.3, 2]],
    'V': [1.4, ['l', 0, 2, 0.7, 0], ['l', 0.7, 0, 1.4, 2]],
    'W': [2.0, ['l', 0, 2, 0.5, 0], ['l', 0.5, 0, 1, 1.6], ['l', 1, 1.6, 1.5, 0], ['l', 1.5, 0, 2, 2]],
    'X': [1.3, ['l', 0, 2, 1.3, 0], ['l', 1.3, 2, 0, 0]],
    'Y': [1.3, ['l', 0, 2, 0.65, 1], ['l', 1.3, 2, 0.65, 1], ['l', 0.65, 1, 0.65, 0]],
    'Z': [1.2, ['l', 0, 2, 1.2, 2], ['l', 1.2, 2, 0, 0], ['l', 0, 0, 1.2, 0]],

    'a': [1.0, ball, ['l', 1, 1, 1, 0]],
    'b': [1.0, ['l', 0, 2, 0, 0], ball],
    'c': [0.9, ['e', 0.5, 0.5, 0.5, 0.5, 45, 315]],
    'd': [1.0, ball, ['l', 1, 2, 1, 0]],
    'e': [1.0, ['l', 0, 0.5, 1, 0.5], ['e', 0.5, 0.5, 0.5, 0.5, 0, 315]],
    'f': [0.95, ['e', 0.65, 1.6, 0.35, 0.4, 20, 180], ['l', 0.3, 1.6, 0.3, 0], ['l', 0, 1, 0.7, 1]],
    'g': [1.0, ball, ['l', 1, 1, 1, -0.5], ['e', 0.5, -0.5, 0.5, 0.5, 0, -150]],
    'h': [1.0, ['l', 0, 2, 0, 0], ['e', 0.5, 0.5, 0.5, 0.5, 180, 0], ['l', 1, 0.5, 1, 0]],
    'i': [0.2, ['l', 0.1, 1, 0.1, 0], ['d', 0.1, 1.45]],
    'j': [0.8, ['l', 0.7, 1, 0.7, -0.5], ['e', 0.35, -0.5, 0.35, 0.5, 0, -150], ['d', 0.7, 1.45]],
    'k': [0.85, ['l', 0, 2, 0, 0], ['l', 0.8, 1, 0, 0.4], ['l', 0.27, 0.6, 0.85, 0]],
    'l': [0.2, ['l', 0.1, 2, 0.1, 0]],
    'm': [1.6, ['l', 0, 1, 0, 0], ['e', 0.4, 0.6, 0.4, 0.4, 180, 0], ['l', 0.8, 0.6, 0.8, 0], ['e', 1.2, 0.6, 0.4, 0.4, 180, 0], ['l', 1.6, 0.6, 1.6, 0]],
    'n': [1.0, ['l', 0, 1, 0, 0], ['e', 0.5, 0.5, 0.5, 0.5, 180, 0], ['l', 1, 0.5, 1, 0]],
    'o': [1.0, ball],
    'p': [1.0, ['l', 0, 1, 0, -1], ball],
    'q': [1.0, ball, ['l', 1, 1, 1, -1]],
    'r': [0.85, ['l', 0, 1, 0, 0], ['e', 0.5, 0.5, 0.5, 0.5, 180, 50]],
    's': [0.8, ['e', 0.4, 0.75, 0.36, 0.25, 30, 270], ['e', 0.4, 0.25, 0.4, 0.25, 90, -150]],
    't': [0.7, ['l', 0.35, 1.6, 0.35, 0], ['l', 0, 1, 0.7, 1]],
    'u': [1.0, ['l', 0, 1, 0, 0.5], ['e', 0.5, 0.5, 0.5, 0.5, 180, 360], ['l', 1, 1, 1, 0]],
    'v': [0.9, ['l', 0, 1, 0.45, 0], ['l', 0.45, 0, 0.9, 1]],
    'w': [1.4, ['l', 0, 1, 0.35, 0], ['l', 0.35, 0, 0.7, 0.8], ['l', 0.7, 0.8, 1.05, 0], ['l', 1.05, 0, 1.4, 1]],
    'x': [0.9, ['l', 0, 1, 0.9, 0], ['l', 0.9, 1, 0, 0]],
    'y': [0.9, ['l', 0, 1, 0.45, 0], ['l', 0.9, 1, 0.1, -0.78]],
    'z': [0.85, ['l', 0, 1, 0.85, 1], ['l', 0.85, 1, 0, 0], ['l', 0, 0, 0.85, 0]],

    '0': [1.2, O(0.6, 1, 0.6, 1)],
    '1': [0.6, ['l', 0.1, 1.5, 0.5, 2], ['l', 0.5, 2, 0.5, 0]],
    '2': [1.2, ['e', 0.6, 1.4, 0.6, 0.6, 160, -40], ['l', 1.06, 1.014, 0, 0], ['l', 0, 0, 1.2, 0]],
    '3': [1.1, ['e', 0.55, 1.5, 0.5, 0.5, 150, -90], ['e', 0.55, 0.5, 0.55, 0.5, 90, -150]],
    '4': [1.2, ['l', 0.85, 2, 0, 0.6], ['l', 0, 0.6, 1.2, 0.6], ['l', 0.85, 2, 0.85, 0]],
    '5': [1.15, ['l', 1.05, 2, 0.2, 2], ['l', 0.2, 2, 0.2, 1.13], ['e', 0.55, 0.62, 0.6, 0.62, 125, -150]],
    '6': [1.2, ['e', 1.1, 0.6, 1.1, 1.4, 90, 180], O(0.6, 0.6, 0.6, 0.6)],
    '7': [1.2, ['l', 0, 2, 1.2, 2], ['l', 1.2, 2, 0.35, 0]],
    '8': [1.1, O(0.55, 1.5, 0.48, 0.5), O(0.55, 0.5, 0.55, 0.5)],
    '9': [1.2, O(0.6, 1.4, 0.6, 0.6), ['l', 1.2, 1.4, 1.2, 0]],

    ' ': [0.7],
    '-': [0.6, ['l', 0, 0.75, 0.6, 0.75]],
    '\'': [0.2, ['l', 0.1, 2, 0.1, 1.6]],
    '.': [0.2, ['d', 0.1, 0.06]],
    ',': [0.25, ['l', 0.17, 0.1, 0.05, -0.28]],
    '!': [0.2, ['l', 0.1, 2, 0.1, 0.5], ['d', 0.1, 0.06]],
    '?': [1.0, ['e', 0.5, 1.5, 0.5, 0.5, 160, -90], ['l', 0.5, 1, 0.5, 0.5], ['d', 0.5, 0.06]]
  };

  var GAP = 0.32; // room between two letters of a word, in units
  var has = function (ch) { return Object.prototype.hasOwnProperty.call(G, ch); };
  var f = function (v) { return String(Math.round(v * 100) / 100); };

  // The characters of a text this tool cannot draw.
  function missing(text) {
    var out = [];
    String(text).split('').forEach(function (ch) { if (!has(ch) && out.indexOf(ch) < 0) out.push(ch); });
    return out;
  }

  // Width of a text in points, for a small-letter height of u points.
  function width(text, u) {
    var w = 0, s = String(text);
    for (var i = 0; i < s.length; i++) if (has(s[i])) w += G[s[i]][0] + (i < s.length - 1 ? GAP : 0);
    return w * u;
  }

  // Drawing steps for a text. x: left edge, base: the line it stands on (page points, y down).
  // opt: { w: line weight, gray, dash: [on, off] }. Returns the steps (one path, then the dots).
  function draw(text, x, base, u, opt) {
    opt = opt || {};
    var d = [], dots = [], s = String(text), pen = x, half = (opt.w || 1) / 2;
    var box = [1e9, 1e9, -1e9, -1e9];
    var see = function (px, py) {
      if (px - half < box[0]) box[0] = px - half; if (py - half < box[1]) box[1] = py - half;
      if (px + half > box[2]) box[2] = px + half; if (py + half > box[3]) box[3] = py + half;
    };
    var X = function (gx) { return pen + gx * u; }, Y = function (gy) { return base - gy * u; };
    for (var i = 0; i < s.length; i++) {
      if (!has(s[i])) continue;
      var g = G[s[i]];
      for (var k = 1; k < g.length; k++) {
        var st = g[k];
        if (st[0] === 'l') {
          d.push('M' + f(X(st[1])) + ' ' + f(Y(st[2])) + 'L' + f(X(st[3])) + ' ' + f(Y(st[4])));
          see(X(st[1]), Y(st[2])); see(X(st[3]), Y(st[4]));
        } else if (st[0] === 'd') {
          var r = Math.max(half * 1.5, u * 0.07);
          dots.push({ t: 'dot', x: X(st[1]), y: Y(st[2]), r: r, gray: opt.gray || 0 });
        } else {
          var cx = st[1], cy = st[2], rx = st[3], ry = st[4], a0 = st[5] * Math.PI / 180, a1 = st[6] * Math.PI / 180;
          var n = Math.max(1, Math.ceil(Math.abs(a1 - a0) / (Math.PI / 2) - 1e-9)), da = (a1 - a0) / n, kk = 4 / 3 * Math.tan(da / 4);
          d.push('M' + f(X(cx + rx * Math.cos(a0))) + ' ' + f(Y(cy + ry * Math.sin(a0))));
          see(X(cx + rx * Math.cos(a0)), Y(cy + ry * Math.sin(a0)));
          for (var j = 0; j < n; j++) {
            var t0 = a0 + j * da, t1 = t0 + da;
            var p0x = cx + rx * Math.cos(t0), p0y = cy + ry * Math.sin(t0), p1x = cx + rx * Math.cos(t1), p1y = cy + ry * Math.sin(t1);
            var c0x = p0x - kk * rx * Math.sin(t0), c0y = p0y + kk * ry * Math.cos(t0), c1x = p1x + kk * rx * Math.sin(t1), c1y = p1y - kk * ry * Math.cos(t1);
            d.push('C' + f(X(c0x)) + ' ' + f(Y(c0y)) + ' ' + f(X(c1x)) + ' ' + f(Y(c1y)) + ' ' + f(X(p1x)) + ' ' + f(Y(p1y)));
            for (var q = 1; q <= 4; q++) { var tt = t0 + da * q / 4; see(X(cx + rx * Math.cos(tt)), Y(cy + ry * Math.sin(tt))); }
          }
        }
      }
      pen += (g[0] + GAP) * u;
    }
    var steps = [];
    if (d.length) {
      var p = { t: 'path', d: d.join(''), w: opt.w || 1, gray: opt.gray || 0, box: box };
      if (opt.dash) p.dash = opt.dash;
      steps.push(p);
    }
    dots.forEach(function (o) { steps.push(o); });
    return steps;
  }

  var api = { draw: draw, width: width, missing: missing, has: has, CHARS: Object.keys(G) };
  root.OceanGlyphs = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
