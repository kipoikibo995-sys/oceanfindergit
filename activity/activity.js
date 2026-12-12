/* Kids activity book maker: a mix of mazes, dot-to-dots, pictures to color, counting, word searches,
   "what comes next" patterns, lines to trace and small sudoku, with the answers at the back.
   Everything is drawn here from a seed. build(options) returns a book for shared/render.js. */
(function (root) {
  'use strict';
  var need = function (name, file) { return root[name] || (typeof require !== 'undefined' ? require(file) : null); };
  var L = need('OceanLayout', '../shared/layout.js');
  var KDP = need('OceanKDP', '../shared/kdp.js');
  var E = need('OceanExtras', '../shared/extras.js');
  var PG = need('OceanPuzzleGen', '../puzzle/generate.js');
  var P = need('OceanPuzzle', '../puzzle/puzzle.js');
  var CG = need('OceanColoringGen', '../coloring/generate.js');

  var KINDS = [
    { id: 'maze', name: 'Mazes', one: 'Maze', answer: true },
    { id: 'dots', name: 'Dot to dot', one: 'Dot to dot', answer: true },
    { id: 'color', name: 'Pictures to color', one: 'Picture' },
    { id: 'count', name: 'Count the shapes', one: 'Counting', answer: true },
    { id: 'wordsearch', name: 'Word search', one: 'Word search', answer: true },
    { id: 'pattern', name: 'What comes next', one: 'Pattern', answer: true },
    { id: 'lines', name: 'Trace the lines', one: 'Lines' },
    { id: 'sudoku', name: 'Small sudoku (1 to 4)', one: 'Sudoku', answer: true }
  ];
  var LEVELS = ['easy', 'medium', 'hard'];
  var MAX_PAGES = 200;
  var PRESETS = [
    { id: 'mix', name: 'Mixed activities', title: 'Kids Activity Book', subtitle: 'Mazes, dot to dots, coloring, counting, word searches and more', level: 'easy', count: 60, lists: P.SAMPLE_LISTS }
  ];

  var pick = function (r, list) { return list[Math.floor(r() * list.length)]; };
  var int = function (r, lo, hi) { return lo + Math.floor(r() * (hi - lo + 1)); };

  // ---- small shapes, used for counting and patterns
  var SHAPES = ['circle', 'square', 'triangle', 'star', 'diamond', 'heart'];
  var PLURAL = { circle: 'circles', square: 'squares', triangle: 'triangles', star: 'stars', diamond: 'diamonds', heart: 'hearts' };
  function shape(p, kind, cx, cy, r) {
    if (kind === 'circle') p.circle(cx, cy, r * 0.92);
    else if (kind === 'square') p.M(cx - r * 0.82, cy - r * 0.82).L(cx + r * 0.82, cy - r * 0.82).L(cx + r * 0.82, cy + r * 0.82).L(cx - r * 0.82, cy + r * 0.82).Z();
    else if (kind === 'triangle') p.M(cx, cy - r * 0.9).L(cx + r, cy + r * 0.8).L(cx - r, cy + r * 0.8).Z();
    else if (kind === 'diamond') p.M(cx, cy - r).L(cx + r * 0.75, cy).L(cx, cy + r).L(cx - r * 0.75, cy).Z();
    else if (kind === 'star') {
      for (var i = 0; i < 10; i++) {
        var a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.45 : r * 1.05;
        p[i ? 'L' : 'M'](cx + q * Math.cos(a), cy + q * Math.sin(a) + r * 0.05);
      }
      p.Z();
    } else {
      p.M(cx, cy + r * 0.9).C(cx - r * 1.5, cy - r * 0.1, cx - r * 0.75, cy - r * 1.2, cx, cy - r * 0.4)
        .C(cx + r * 0.75, cy - r * 1.2, cx + r * 1.5, cy - r * 0.1, cx, cy + r * 0.9).Z();
    }
    return p;
  }

  // ---- outlines for dot to dot: corner points in a 1 x 1 box, drawn by this tool
  var around = function (n, fn) { var out = []; for (var i = 0; i < n; i++) out.push(fn(i / n * Math.PI * 2, i)); return out; };
  var OUTLINES = [
    { name: 'a star', pts: around(10, function (a, i) { var q = i % 2 ? 0.2 : 0.5; return [0.5 + q * Math.sin(a), 0.52 - q * Math.cos(a)]; }) },
    { name: 'a heart', pts: [[0.5, 0.25], [0.62, 0.08], [0.8, 0.03], [0.95, 0.12], [1, 0.32], [0.92, 0.55], [0.72, 0.78], [0.5, 1], [0.28, 0.78], [0.08, 0.55], [0, 0.32], [0.05, 0.12], [0.2, 0.03], [0.38, 0.08]] },
    { name: 'a house', pts: [[0.1, 1], [0.1, 0.45], [0, 0.45], [0.5, 0], [1, 0.45], [0.9, 0.45], [0.9, 1], [0.6, 1], [0.6, 0.65], [0.4, 0.65], [0.4, 1]] },
    { name: 'a sailing boat', pts: [[0, 0.6], [0.42, 0.6], [0.42, 0.05], [0.85, 0.5], [0.5, 0.5], [0.5, 0.6], [1, 0.6], [0.82, 0.9], [0.18, 0.9]] },
    { name: 'a fish', pts: [[0, 0.5], [0.2, 0.28], [0.45, 0.18], [0.68, 0.32], [0.8, 0.45], [1, 0.22], [1, 0.78], [0.8, 0.55], [0.68, 0.68], [0.45, 0.82], [0.2, 0.72]] },
    { name: 'a tree', pts: [[0.5, 0], [0.75, 0.3], [0.62, 0.3], [0.85, 0.58], [0.7, 0.58], [0.95, 0.85], [0.58, 0.85], [0.58, 1], [0.42, 1], [0.42, 0.85], [0.05, 0.85], [0.3, 0.58], [0.15, 0.58], [0.38, 0.3], [0.25, 0.3]] },
    { name: 'a rocket', pts: [[0.5, 0], [0.68, 0.25], [0.68, 0.65], [0.9, 0.9], [0.68, 0.85], [0.6, 1], [0.4, 1], [0.32, 0.85], [0.1, 0.9], [0.32, 0.65], [0.32, 0.25]] },
    { name: 'a crown', pts: [[0, 0.2], [0.25, 0.55], [0.5, 0.1], [0.75, 0.55], [1, 0.2], [0.9, 0.9], [0.1, 0.9]] },
    { name: 'a sun', pts: around(16, function (a, i) { var q = i % 2 ? 0.3 : 0.5; return [0.5 + q * Math.sin(a), 0.5 - q * Math.cos(a)]; }) },
    { name: 'a cat', pts: [[0.1, 0], [0.3, 0.25], [0.7, 0.25], [0.9, 0], [0.95, 0.55], [0.75, 0.9], [0.5, 1], [0.25, 0.9], [0.05, 0.55]] },
    { name: 'a mushroom', pts: around(9, function (a, i) { var t = Math.PI - i / 8 * Math.PI; return [0.5 + 0.5 * Math.cos(t), 0.55 - 0.5 * Math.sin(t)]; }).concat([[0.62, 0.55], [0.66, 1], [0.34, 1], [0.38, 0.55]]) },
    { name: 'an arrow', pts: [[0, 0.35], [0.55, 0.35], [0.55, 0.1], [1, 0.5], [0.55, 0.9], [0.55, 0.65], [0, 0.65]] }
  ];
  // more dots for the harder levels: long sides get a dot in the middle
  function moreDots(pts, longest) {
    var out = [];
    pts.forEach(function (p, i) {
      var q = pts[(i + 1) % pts.length], d = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.ceil(d / longest));
      for (var k = 0; k < n; k++) out.push([p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n]);
    });
    return out;
  }

  // ---- 4 x 4 sudoku
  function solve4(g, limit) {
    var count = 0;
    (function go() {
      var i = g.indexOf(0);
      if (i < 0) { count++; return; }
      var r = (i / 4) | 0, c = i % 4;
      for (var v = 1; v <= 4 && count < limit; v++) {
        var ok = true;
        for (var k = 0; k < 4 && ok; k++) {
          if (g[r * 4 + k] === v || g[k * 4 + c] === v) ok = false;
          if (g[((r >> 1) * 2 + (k >> 1)) * 4 + (c >> 1) * 2 + (k & 1)] === v) ok = false;
        }
        if (ok) { g[i] = v; go(); g[i] = 0; }
      }
    })();
    return count;
  }
  function sudoku4(r, level) {
    var rows = PG.shuffle([0, 1], r).concat(PG.shuffle([2, 3], r)), cols = PG.shuffle([0, 1], r).concat(PG.shuffle([2, 3], r));
    if (r() < 0.5) rows = rows.slice(2).concat(rows.slice(0, 2));
    if (r() < 0.5) cols = cols.slice(2).concat(cols.slice(0, 2));
    var base = [1, 2, 3, 4, 3, 4, 1, 2, 2, 1, 4, 3, 4, 3, 2, 1], digit = PG.shuffle([1, 2, 3, 4], r), full = [];
    for (var y = 0; y < 4; y++) for (var x = 0; x < 4; x++) full.push(digit[base[rows[y] * 4 + cols[x]] - 1]);
    var puzzle = full.slice(), keep = level === 'easy' ? 9 : level === 'medium' ? 7 : 5, left = 16;
    PG.shuffle(Array.from({ length: 16 }, function (_, i) { return i; }), r).forEach(function (i) {
      if (left <= keep) return;
      var was = puzzle[i]; puzzle[i] = 0;
      if (solve4(puzzle.slice(), 2) === 1) left--; else puzzle[i] = was;
    });
    return { puzzle: puzzle, solution: full };
  }
  function grid4(steps, x, y, size, cells, given) {
    var c = size / 4, fs = Math.max(KDP.MIN_FONT_PT, c * 0.55);
    for (var i = 0; i <= 4; i++) {
      var w = i % 2 === 0 ? Math.max(1.4, size / 90) : 0.75, g = i % 2 === 0 ? 0 : 0.35;
      steps.push({ t: 'line', x1: x - w / 2, y1: y + i * c, x2: x + size + w / 2, y2: y + i * c, w: w, gray: g });
      steps.push({ t: 'line', x1: x + i * c, y1: y - w / 2, x2: x + i * c, y2: y + size + w / 2, w: w, gray: g });
    }
    for (var k = 0; k < 16; k++) {
      if (!cells[k]) continue;
      var isGiven = !given || given[k];
      steps.push({ t: 'text', x: x + (k % 4 + 0.5) * c, y: y + (((k / 4) | 0) + 0.5) * c + fs * 0.36, s: String(cells[k]), size: fs, bold: isGiven, gray: isGiven ? 0 : 0.35, align: 'center' });
    }
  }

  // ---- one activity page each. Every maker returns { steps, answer } (answer: what the answer page needs).
  function top(steps, a, title, right, text) {
    var y = E.heading(steps, a, title, right) + 8;
    return E.paragraph(steps, a, y, text, 10.5);
  }

  var MAKE = {
    maze: function (a, r, lv, trim, right) {
      var steps = [], y = top(steps, a, 'Find the way', right, 'Start at the top. Find the way to the bottom without crossing a line.');
      var cols = { easy: 7, medium: 10, hard: 14 }[lv] + (trim.w >= 8 ? 2 : 0), h = a.y1 - y - 24;
      var m = PG.maze(r, cols, Math.max(4, Math.floor(h / (a.w / cols))));
      var box = P.mazeDraw(steps, a.x0, y + 10, a.w, h, m, 1.6, false);
      steps.push({ t: 'text', x: box.x0 + box.cell / 2, y: box.y0 - 4, s: 'START', size: 7, bold: true, align: 'center' });
      steps.push({ t: 'text', x: box.x1 - box.cell / 2, y: box.y1 + 9, s: 'FINISH', size: 7, bold: true, align: 'center' });
      return { steps: steps, answer: m };
    },
    dots: function (a, r, lv, trim, right, n, list, turn) {
      var o = OUTLINES[turn[n % turn.length]]; // every outline once before one comes back
      var pts = lv === 'easy' ? o.pts : moreDots(o.pts, lv === 'medium' ? 0.34 : 0.2);
      var steps = [], y = top(steps, a, 'Connect the dots', right, 'Draw a line from 1 to ' + pts.length + ', then back to 1. What is it?');
      var size = Math.min(a.w, a.y1 - y) * 0.8, ox = a.x0 + (a.w - size) / 2, oy = y + (a.y1 - y - size) / 2;
      var cx = 0, cy = 0;
      pts.forEach(function (p) { cx += p[0] / pts.length; cy += p[1] / pts.length; });
      pts.forEach(function (p, i) {
        var px = ox + p[0] * size, py = oy + p[1] * size, A = pts[(i + pts.length - 1) % pts.length], B = pts[(i + 1) % pts.length];
        // the number sits away from both lines that meet at the dot
        var la = Math.hypot(p[0] - A[0], p[1] - A[1]) || 1, lb = Math.hypot(p[0] - B[0], p[1] - B[1]) || 1;
        var nx = (p[0] - A[0]) / la + (p[0] - B[0]) / lb, ny = (p[1] - A[1]) / la + (p[1] - B[1]) / lb, d = Math.hypot(nx, ny);
        if (d < 0.2) { nx = -(B[1] - A[1]); ny = B[0] - A[0]; if (nx * (p[0] - cx) + ny * (p[1] - cy) < 0) { nx = -nx; ny = -ny; } d = Math.hypot(nx, ny) || 1; }
        steps.push({ t: 'dot', x: px, y: py, r: 2.4 });
        steps.push({ t: 'text', x: px + nx / d * 11, y: py + ny / d * 11 + 3.5, s: String(i + 1), size: 9, align: 'center' });
      });
      return { steps: steps, answer: { name: o.name, pts: pts } };
    },
    color: function (a, r, lv, trim, right, n) {
      var steps = [], y = top(steps, a, 'Color the picture', right, 'Use pencils or crayons.');
      var h = a.y1 - y, level = lv === 'hard' ? 'medium' : 'simple';
      steps.push(n % 2 ? CG.pattern(r, level, a.x0 + 1, y + 1, a.w - 2, h - 2) : CG.mandala(r, level, a.cx, y + h / 2, Math.min(a.w, h) / 2 - 1));
      return { steps: steps };
    },
    count: function (a, r, lv, trim, right) {
      var steps = [], y = top(steps, a, 'How many?', right, 'Count the shapes in each row and write the number in the box.');
      var rows = lv === 'easy' ? 4 : lv === 'medium' ? 5 : 6, max = lv === 'easy' ? 5 : lv === 'medium' ? 9 : 12, min = lv === 'easy' ? 1 : lv === 'medium' ? 3 : 5;
      var bh = (a.y1 - y) / rows, box = Math.min(46, bh * 0.5), kinds = PG.shuffle(SHAPES.slice(), r), answer = [];
      for (var i = 0; i < rows; i++) {
        var kind = kinds[i % kinds.length], k = int(r, min, max), cy = y + i * bh + bh * 0.58;
        var rad = Math.min(bh * 0.26, (a.w - box - 16) / (max * 2.5)), pitch = rad * 2.5, p = new CG.Path();
        steps.push({ t: 'text', x: a.x0, y: y + i * bh + 11, s: (i + 1) + '. How many ' + PLURAL[kind] + '?', size: 10 });
        for (var j = 0; j < k; j++) shape(p, kind, a.x0 + rad + 2 + j * pitch, cy + (j % 2 ? rad * 0.25 : -rad * 0.25), rad);
        steps.push(p.step(1.4));
        steps.push({ t: 'rect', x: a.x1 - box, y: cy - box / 2, w: box, h: box, line: 1.2 });
        answer.push((i + 1) + ') ' + k);
      }
      return { steps: steps, answer: answer };
    },
    wordsearch: function (a, r, lv, trim, right, n, list) {
      var ws = PG.wordSearch(r, list.words.slice(0, lv === 'easy' ? 6 : lv === 'medium' ? 8 : 10), lv === 'hard' ? 'medium' : 'easy');
      var steps = [], y = top(steps, a, list.title || 'Word search', right, 'Find the words and circle them.');
      var cols = a.w > 400 ? 4 : 3, rowsN = Math.ceil(ws.placed.length / cols), size = Math.min(a.w, a.y1 - y - rowsN * 16 - 14);
      P.wsGrid(steps, a.x0 + (a.w - size) / 2, y, size, ws, false);
      ws.placed.forEach(function (p, i) {
        var cw = a.w / cols;
        steps.push({ t: 'text', x: a.x0 + (i % cols) * cw, y: y + size + 24 + ((i / cols) | 0) * 16, s: p.show, size: 10.5, maxW: cw - 6 });
      });
      return { steps: steps, answer: ws };
    },
    pattern: function (a, r, lv, trim, right) {
      var steps = [], y = top(steps, a, 'What comes next?', right, 'Look at each row. Draw the two shapes that come next.');
      var rows = lv === 'easy' ? 4 : lv === 'medium' ? 5 : 6, bh = (a.y1 - y) / rows, slot = a.w / 8, rad = Math.min(slot * 0.36, bh * 0.3), answer = [];
      var units = lv === 'easy' ? ['AB'] : lv === 'medium' ? ['AB', 'AAB', 'ABB'] : ['ABC', 'AABB', 'ABB', 'AAB', 'ABCB'];
      for (var i = 0; i < rows; i++) {
        var unit = pick(r, units), kinds = PG.shuffle(SHAPES.slice(), r), cy = y + i * bh + bh * 0.5, p = new CG.Path();
        var at = function (j) { return kinds['ABC'.indexOf(unit[j % unit.length])]; };
        for (var j = 0; j < 6; j++) shape(p, at(j), a.x0 + (j + 0.5) * slot, cy, rad);
        steps.push(p.step(1.4));
        steps.push({ t: 'text', x: a.x0, y: cy - rad - 6, s: (i + 1) + '.', size: 9, gray: 0.3 });
        for (var b = 6; b < 8; b++) steps.push({ t: 'rect', x: a.x0 + (b + 0.5) * slot - rad * 1.15, y: cy - rad * 1.15, w: rad * 2.3, h: rad * 2.3, line: 1, gray: 0.4 });
        answer.push((i + 1) + ') ' + at(6) + ', ' + at(7));
      }
      return { steps: steps, answer: answer };
    },
    lines: function (a, r, lv, trim, right) {
      var steps = [], y = top(steps, a, 'Trace the lines', right, 'Start at the dot. Follow the dashed line to the circle.');
      var rows = lv === 'easy' ? 5 : 6, bh = (a.y1 - y) / rows, waves = lv === 'easy' ? 4 : lv === 'medium' ? 6 : 9;
      var kinds = ['straight'].concat(PG.shuffle(['zigzag', 'wave', 'castle', 'bumps', 'zigzag', 'wave'], r));
      for (var i = 0; i < rows; i++) {
        var kind = kinds[i % kinds.length], cy = y + i * bh + bh / 2, amp = bh * 0.28, x0 = a.x0 + 14, x1 = a.x1 - 14, w = (x1 - x0) / waves, p = new CG.Path();
        var endY = cy;
        if (kind === 'straight') p.M(x0, cy).L(x1, cy);
        else if (kind === 'zigzag') { p.M(x0, cy + amp); for (var z = 0; z < waves; z++) p.L(x0 + (z + 0.5) * w, cy - amp).L(x0 + (z + 1) * w, cy + amp); endY = cy + amp; }
        else if (kind === 'wave') { p.M(x0, cy); for (var q = 0; q < waves * 2; q++) p.Q(x0 + (q + 0.5) * w / 2, cy + (q % 2 ? 2 : -2) * amp, x0 + (q + 1) * w / 2, cy); }
        else if (kind === 'castle') { p.M(x0, cy + amp); for (var c = 0; c < waves; c++) p.L(x0 + c * w, cy - amp).L(x0 + (c + 0.5) * w, cy - amp).L(x0 + (c + 0.5) * w, cy + amp).L(x0 + (c + 1) * w, cy + amp); endY = cy + amp; }
        else { var rr = w / 2; p.M(x0, cy + rr / 2); for (var b = 0; b < waves; b++) p.arc(x0 + (b + 0.5) * w, cy + rr / 2, rr, Math.PI, 1.5 * Math.PI).arc(x0 + (b + 0.5) * w, cy + rr / 2, rr, 1.5 * Math.PI, 2 * Math.PI); endY = cy + rr / 2; }
        var st = p.step(2); st.gray = 0.45; st.dash = [6, 6];
        steps.push(st);
        steps.push({ t: 'dot', x: x0, y: kind === 'straight' || kind === 'wave' ? cy : endY, r: 4.5 });
        steps.push(new CG.Path().circle(x1, endY, 5.5).step(1.4));
      }
      return { steps: steps };
    },
    sudoku: function (a, r, lv, trim, right) {
      var steps = [], y = top(steps, a, 'Small sudoku', right, 'Write 1, 2, 3 or 4 in every empty square. Each row, each column and each thick box has every number once.');
      var gap = 26, cell = Math.min((a.w - gap) / 2, (a.y1 - y - gap) / 2), ox = a.x0 + (a.w - cell * 2 - gap) / 2, list = [];
      for (var i = 0; i < 4; i++) {
        var s = sudoku4(r, lv);
        grid4(steps, ox + (i % 2) * (cell + gap), y + 4 + ((i / 2) | 0) * (cell + gap), cell, s.puzzle);
        list.push(s);
      }
      return { steps: steps, answer: list };
    }
  };

  // ---- one answer in a box of the answer pages
  function drawAnswer(steps, b, it) {
    steps.push({ t: 'text', x: b.x, y: b.y + 9, s: it.label, size: 8, bold: true, maxW: b.w });
    var y = b.y + 15, h = b.h - 15, g = Math.min(b.w, h), gx = b.x + (b.w - g) / 2;
    if (it.kind === 'maze') P.mazeDraw(steps, b.x, y, b.w, h, it.answer, 0.75, true);
    else if (it.kind === 'wordsearch') P.wsGrid(steps, gx, y, g, it.answer, true);
    else if (it.kind === 'dots') {
      var p = new CG.Path(), s = Math.min(b.w, h - 14) * 0.9, ox = b.x + (b.w - s) / 2;
      it.answer.pts.forEach(function (q, i) { p[i ? 'L' : 'M'](ox + q[0] * s, y + q[1] * s); });
      steps.push(p.Z().step(1.2));
      steps.push({ t: 'text', x: b.x + b.w / 2, y: y + s + 12, s: 'It is ' + it.answer.name + '.', size: 8, align: 'center', maxW: b.w });
    } else if (it.kind === 'sudoku') {
      var gap = 8, c = Math.min((b.w - gap) / 2, (h - gap) / 2), sx = b.x + (b.w - 2 * c - gap) / 2;
      it.answer.forEach(function (sd, i) { grid4(steps, sx + (i % 2) * (c + gap), y + ((i / 2) | 0) * (c + gap), c, sd.solution, sd.puzzle); });
    } else it.answer.forEach(function (line, i) { steps.push({ t: 'text', x: b.x, y: y + 12 + i * 13, s: line, size: 9, maxW: b.w }); });
  }

  // "maze, dots" or ['maze', 'dots'] -> the kinds the customer wants, in book order
  function parseKinds(v) {
    var want = Array.isArray(v) ? v : String(v == null ? '' : v).split(/[\s,;]+/);
    want = want.map(function (s) { return String(s).trim().toLowerCase(); }).filter(Boolean);
    var out = KINDS.filter(function (k) { return want.indexOf(k.id) >= 0; });
    return out.length ? out : KINDS.slice();
  }

  function build(o) {
    o = o || {};
    var trim = KDP.trim(o.trim || '8.5x11');
    var level = LEVELS.indexOf(o.level) >= 0 ? o.level : 'easy';
    var seed = (parseInt(o.seed, 10) >>> 0) || 1;
    var kinds = parseKinds(o.activities), notes = [];
    var lists = P.parseLists(Array.isArray(o.lists) ? o.lists : String(o.lists == null ? '' : o.lists).split(/\r?\n/)).filter(function (l) { return l.words.length >= 3; });
    if (kinds.some(function (k) { return k.id === 'wordsearch'; }) && !lists.length) {
      notes.push('Word search is left out: it needs word lists, one per line, like "Animals: lion, tiger, zebra".');
      kinds = kinds.filter(function (k) { return k.id !== 'wordsearch'; });
      if (!kinds.length) kinds = KINDS.filter(function (k) { return k.id !== 'wordsearch'; });
    }
    var answersOn = o.answers !== false;
    var x = E.read(o, ['This book mixes ' + kinds.map(function (k) { return k.name.toLowerCase(); }).join(', ') + '.',
      'Pages are printed on both sides, so pencils and crayons work best. Markers can show through.',
      answersOn ? 'The answers are at the back of the book.' : 'There is no single right way to finish a page: have fun with it.',
      'One or two pages a day is plenty.']);
    var front = 1 + (x.copyright ? 1 : 0) + (x.contents ? 1 : 0) + (x.howTo.length ? 1 : 0), back = E.hasBack(x) ? 1 : 0;

    // the order of the pages: the kinds take turns; word search stops when the lists run out
    var asked = Math.round(Number(o.count) || 60), count = Math.max(1, Math.min(asked, MAX_PAGES)), per = 6;
    function order(n) {
      var out = [], used = {}, i = 0, guard = 0;
      while (out.length < n && guard++ < n * 20) {
        var k = kinds[i++ % kinds.length];
        if (k.id === 'wordsearch' && (used.wordsearch || 0) >= lists.length) { if (kinds.length === 1) break; continue; }
        used[k.id] = (used[k.id] || 0) + 1;
        out.push({ kind: k, n: used[k.id] });
      }
      return out;
    }
    var total = function (pl) { return front + pl.length + (answersOn ? Math.ceil(pl.filter(function (p) { return p.kind.answer; }).length / per) : 0) + back; };
    var plan = order(count);
    while (plan.length > 1 && total(plan) > trim.maxPages) plan = order(plan.length - 1);
    if (plan.length < asked) notes.push('Only ' + plan.length + ' of ' + asked + ' activity pages ' + (plan.length < count && kinds.length === 1 ? 'can be made: add more word lists.' : 'fit in one book.'));
    count = plan.length;

    var f = L.frame({ trim: trim.id, pages: total(plan), pageNumbers: o.pageNumbers });
    var book = { wPt: f.W, hPt: f.H, pages: [], templates: {} };
    var where = { title: 0 };
    var add = function (steps) { book.pages.push(L.numberPage(f, steps, book.pages.length)); };
    var here = function () { return f.area(book.pages.length); };

    book.pages.push(L.titlePage(f, { title: o.title, subtitle: o.subtitle, author: x.author, owner: o.ownerLines, ownerFields: ['Name'] }));
    if (x.copyright) { where.copyright = book.pages.length; book.pages.push(E.copyrightPage(here(), x, String(o.title || ''))); }
    var contentsAt = -1;
    if (x.contents) { contentsAt = where.contents = book.pages.length; book.pages.push([]); }
    if (x.howTo.length) { where.howto = book.pages.length; add(E.textPage(here(), 'A note for grown-ups', x.howTo)); }

    where.first = book.pages.length;
    var items = [], turn = PG.shuffle(OUTLINES.map(function (_, i) { return i; }), PG.rng(seed + 17));
    plan.forEach(function (pl, i) {
      if (i === 1) where.second = book.pages.length;
      if (i === 2) where.third = book.pages.length;
      var r = PG.rng(seed * 7919 + i * 104729 + 13), id = pl.kind.id;
      var made = MAKE[id](here(), r, level, trim, pl.kind.one + ' ' + pl.n, pl.n - 1, id === 'wordsearch' ? lists[pl.n - 1] : null, turn);
      items.push({ kind: id, n: pl.n, label: pl.kind.one + ' ' + pl.n, page: book.pages.length + 1, answer: made.answer });
      add(made.steps);
    });

    var withAnswer = items.filter(function (it) { return it.answer; });
    if (answersOn && withAnswer.length) {
      where.answers = book.pages.length;
      for (var s = 0; s < withAnswer.length; s += per) {
        var a = here(), steps = [], y = E.heading(steps, a, 'Answers') + 6, gap = 14, w = (a.w - gap) / 2, h = (a.y1 - y - gap * 2) / 3;
        withAnswer.slice(s, s + per).forEach(function (it, k) { drawAnswer(steps, { x: a.x0 + (k % 2) * (w + gap), y: y + ((k / 2) | 0) * (h + gap), w: w, h: h }, it); });
        add(steps);
      }
    }
    var filler = 0;
    while (book.pages.length < f.pages - back) { // short or odd book: pages to draw on
      var fa = here(), st = [], fy = top(st, fa, 'Draw your own picture', '', 'This page is yours.');
      st.push({ t: 'rect', x: fa.x0, y: fy, w: fa.w, h: fa.y1 - fy, line: 1.2 });
      add(st); filler++;
    }
    if (filler > 2) notes.push('The book is short: ' + filler + ' drawing pages were added to reach KDP\'s minimum of 24 pages. Add more activity pages.');
    if (back) { where.last = book.pages.length; book.pages.push(E.thanksPage(here(), x)); }
    if (contentsAt >= 0) {
      var entries = [];
      if (where.howto != null) entries.push({ label: 'A note for grown-ups', page: where.howto + 1 });
      entries.push({ label: 'Activities 1 to ' + count, page: where.first + 1 });
      if (where.answers != null) entries.push({ label: 'Answers', page: where.answers + 1 });
      book.pages[contentsAt] = L.numberPage(f, E.contentsPage(f.area(contentsAt), entries), contentsAt);
    }

    book.index = where;
    L.finish(f, book, { title: o.title, kind: 'activity-book', paper: o.paper });
    book.warnings = notes;
    book.kind = 'activity'; book.level = level; book.seed = seed; book.count = count; book.acts = items; book.activities = kinds.map(function (k) { return k.id; }); book.answers = answersOn;
    return book;
  }

  var api = { build: build, PRESETS: PRESETS, KINDS: KINDS, LEVELS: LEVELS, MAX_PAGES: MAX_PAGES, parseKinds: parseKinds, solve4: solve4, OUTLINES: OUTLINES };
  root.OceanActivity = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
