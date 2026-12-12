/* Kids workbook maker: tracing pages (letters, numbers, the customer's own words) and math practice pages
   (addition, subtraction, multiplication, division) with the answers at the back.
   build(options) returns a book for shared/render.js. */
(function (root) {
  'use strict';
  var need = function (name, file) { return root[name] || (typeof require !== 'undefined' ? require(file) : null); };
  var L = need('OceanLayout', '../shared/layout.js');
  var KDP = need('OceanKDP', '../shared/kdp.js');
  var E = need('OceanExtras', '../shared/extras.js');
  var G = need('OceanGlyphs', './glyphs.js');

  var TYPES = [
    { id: 'letters', name: 'Letter tracing (A to Z)', trace: true },
    { id: 'numbers', name: 'Number tracing', trace: true },
    { id: 'words', name: 'Word tracing (your own words)', trace: true },
    { id: 'add', name: 'Addition practice', label: 'Addition' },
    { id: 'subtract', name: 'Subtraction practice', label: 'Subtraction' },
    { id: 'multiply', name: 'Multiplication practice', label: 'Multiplication' },
    { id: 'divide', name: 'Division practice', label: 'Division' },
    { id: 'mixed', name: 'Mixed math practice', label: 'Mixed practice' }
  ];
  var SIZES = ['large', 'medium', 'small'];
  var UNIT = { large: 20, medium: 15, small: 11 }; // height of a small letter, in points
  var LEVELS = ['easy', 'medium', 'hard'];
  var LEVEL_NOTE = {
    add: { easy: 'sums to 10', medium: 'sums to 20', hard: 'sums to 100' },
    subtract: { easy: 'from 10 or less', medium: 'from 20 or less', hard: 'from 100 or less' },
    multiply: { easy: 'tables to 5', medium: 'tables to 10', hard: 'tables to 12' },
    divide: { easy: 'tables to 5', medium: 'tables to 10', hard: 'tables to 12' },
    mixed: { easy: 'plus and minus to 10', medium: 'plus and minus to 20', hard: 'all four, to 100' }
  };
  var SIGN = { add: '+', subtract: '−', multiply: '×', divide: '÷' };
  var NUMBER_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
  var MAX_PRACTICE = 300, MAX_WORDS = 400, MAX_EACH = 4;

  var SAMPLE_WORDS = ['the', 'and', 'you', 'can', 'see', 'like', 'play', 'look', 'come', 'here', 'big', 'little', 'red', 'blue', 'yellow', 'green', 'one', 'two', 'three', 'jump', 'run', 'help', 'find', 'make', 'said', 'where', 'my', 'we', 'go', 'up', 'down', 'in', 'it', 'is', 'me', 'not', 'for', 'away', 'funny', 'mom', 'dad', 'cat', 'dog', 'sun', 'home', 'book', 'tree', 'bird', 'fish', 'ball', 'milk', 'bed', 'hat', 'cup', 'box', 'car', 'bus', 'egg', 'pig', 'yes'];

  var PRESETS = [
    { id: 'letters', name: 'Letter tracing', title: 'Alphabet Tracing Workbook', subtitle: 'Trace and write the letters A to Z', type: 'letters', size: 'large', each: 2, letterCase: 'both' },
    { id: 'numbers', name: 'Number tracing', title: 'Number Tracing Workbook', subtitle: 'Count, trace and write the numbers 0 to 20', type: 'numbers', size: 'large', each: 2, upto: 20 },
    { id: 'words', name: 'Word tracing', title: 'My First Words Tracing Workbook', subtitle: 'Trace and write everyday words', type: 'words', size: 'medium', each: 2, words: SAMPLE_WORDS },
    { id: 'add', name: 'Addition', title: 'Addition Practice Workbook', subtitle: 'Practice pages with answers at the back', type: 'add', level: 'easy', count: 60 },
    { id: 'subtract', name: 'Subtraction', title: 'Subtraction Practice Workbook', subtitle: 'Practice pages with answers at the back', type: 'subtract', level: 'easy', count: 60 },
    { id: 'multiply', name: 'Multiplication', title: 'Multiplication Practice Workbook', subtitle: 'Practice pages with answers at the back', type: 'multiply', level: 'medium', count: 60 },
    { id: 'divide', name: 'Division', title: 'Division Practice Workbook', subtitle: 'Practice pages with answers at the back', type: 'divide', level: 'medium', count: 60 },
    { id: 'mixed', name: 'Mixed math', title: 'Math Practice Workbook', subtitle: 'Mixed practice pages with answers at the back', type: 'mixed', level: 'medium', count: 60 }
  ];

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

  // One problem: { a, b, op, ans }.
  function problem(r, type, level) {
    var n = function (lo, hi) { return lo + Math.floor(r() * (hi - lo + 1)); };
    var op = type, lv = level;
    if (type === 'mixed') {
      if (level === 'hard') { op = ['add', 'subtract', 'multiply', 'divide'][n(0, 3)]; lv = op === 'add' || op === 'subtract' ? 'hard' : 'medium'; }
      else op = n(0, 1) ? 'add' : 'subtract';
    }
    var a, b, table = lv === 'easy' ? 5 : lv === 'medium' ? 10 : 12;
    if (op === 'add') {
      if (lv === 'easy') { a = n(1, 9); b = n(1, 10 - a); }
      else if (lv === 'medium') { a = n(1, 19); b = n(1, 20 - a); }
      else { a = n(10, 90); b = n(5, 100 - a); }
      return { a: a, b: b, op: op, ans: a + b };
    }
    if (op === 'subtract') {
      if (lv === 'easy') { a = n(1, 10); b = n(1, a); }
      else if (lv === 'medium') { a = n(5, 20); b = n(1, a); }
      else { a = n(20, 100); b = n(5, a); }
      return { a: a, b: b, op: op, ans: a - b };
    }
    if (op === 'multiply') { a = n(lv === 'hard' ? 2 : 1, table); b = n(1, table); return { a: a, b: b, op: op, ans: a * b }; }
    b = n(1, table); var q = n(1, table);
    return { a: b * q, b: b, op: 'divide', ans: q };
  }

  // A page of problems with no problem twice (as far as the level allows).
  function problemPage(r, type, level, per) {
    var out = [], seen = {};
    for (var i = 0; i < per; i++) {
      var p, tries = 0;
      do { p = problem(r, type, level); tries++; } while (seen[p.op + p.a + '_' + p.b] && tries < 25);
      seen[p.op + p.a + '_' + p.b] = true;
      out.push(p);
    }
    return out;
  }

  // The problems of a book are made once and kept while only the title or layout changes.
  var kept = { key: '', items: null };
  function problems(type, level, count, per, seed) {
    var key = [type, level, count, per, seed].join('|');
    if (kept.key === key) return kept.items;
    var r = rng(seed), items = [];
    for (var i = 0; i < count; i++) items.push(problemPage(r, type, level, per));
    kept = { key: key, items: items };
    return items;
  }

  // "the, and; you" or lines -> clean words
  function parseWords(v) {
    var out = [];
    (Array.isArray(v) ? v : String(v == null ? '' : v).split(/[\n,;]+/)).forEach(function (w) {
      w = String(w).replace(/\s+/g, ' ').trim();
      if (w && out.indexOf(w) < 0) out.push(w);
    });
    return out;
  }

  function heading(steps, a, text, right) { return E.heading(steps, a, text, right); }

  function ring(cx, cy, r) {
    var k = 0.5523 * r, f = function (v) { return String(Math.round(v * 100) / 100); };
    var d = 'M' + f(cx + r) + ' ' + f(cy) +
      'C' + [cx + r, cy + k, cx + k, cy + r, cx, cy + r].map(f).join(' ') +
      'C' + [cx - k, cy + r, cx - r, cy + k, cx - r, cy].map(f).join(' ') +
      'C' + [cx - r, cy - k, cx - k, cy - r, cx, cy - r].map(f).join(' ') +
      'C' + [cx + k, cy - r, cx + r, cy - k, cx + r, cy].map(f).join(' ') + 'Z';
    return { t: 'path', d: d, w: 1.2, box: [cx - r - 1, cy - r - 1, cx + r + 1, cy + r + 1] };
  }

  // A tracing page. spec: { title, right, cycle: [{ text, mode }], circles }
  // mode: 'full' = model, then dashed copies to the end of the line; 'start' = model and two dashed copies; 'blank' = lines only.
  function tracePage(a, spec, u) {
    var steps = [], y = heading(steps, a, spec.title, spec.right);
    if (spec.circles) {
      var pitch = 22, perRow = Math.max(1, Math.floor(a.w / pitch));
      for (var c = 0; c < spec.circles; c++) steps.push(ring(a.x0 + 9 + (c % perRow) * pitch, y + 9 + Math.floor(c / perRow) * pitch, 8));
      y += Math.ceil(spec.circles / perRow) * pitch + 4;
    }
    var rowH = 3.8 * u, rows = Math.max(1, Math.floor((a.y1 - y - 0.3 * u + 0.8 * u) / rowH));
    var solid = { w: Math.max(1.5, u * 0.11) }, dashed = { w: Math.max(1.2, u * 0.09), gray: 0.45, dash: [u * 0.14, u * 0.26] };
    for (var i = 0; i < rows; i++) {
      var base = y + 0.3 * u + 2 * u + i * rowH, row = spec.cycle[i % spec.cycle.length];
      steps.push({ t: 'line', x1: a.x0, y1: base - 2 * u, x2: a.x1, y2: base - 2 * u, w: 0.75, gray: 0.5 });
      steps.push({ t: 'line', x1: a.x0, y1: base - u, x2: a.x1, y2: base - u, w: 0.75, gray: 0.5, dash: [3, 3] });
      steps.push({ t: 'line', x1: a.x0, y1: base, x2: a.x1, y2: base, w: 1, gray: 0.15 });
      if (!row || row.mode === 'blank' || !row.text) continue;
      var w = G.width(row.text, u), gap = (row.text.length > 1 ? 1.3 : 0.9) * u, x = a.x0 + 0.25 * u, end = a.x1 - 0.2 * u;
      if (x + w > end) continue;
      Array.prototype.push.apply(steps, G.draw(row.text, x, base, u, solid));
      x += w + gap;
      for (var k = 0; x + w <= end && (row.mode === 'full' || k < 2); k++) {
        Array.prototype.push.apply(steps, G.draw(row.text, x, base, u, dashed));
        x += w + gap;
      }
    }
    return steps;
  }

  // The shape of a math page for a trim: columns, rows, where the grid starts.
  function mathShape(trim, a) {
    var top = a.y0 + 26 + 22 + 12;
    var cols = trim.w >= 7 ? 4 : 3, rows = Math.max(2, Math.floor((a.y1 - top) / (trim.h >= 10 ? 112 : 100)));
    return { top: top, cols: cols, rows: rows, per: cols * rows };
  }

  function mathPage(a, n, label, list, shape) {
    var steps = [], y = heading(steps, a, 'Practice ' + n, label);
    L.fieldRow(steps, a.x0, a.w, y, ['Name', 'Date', 'Score']);
    var cw = a.w / shape.cols, ch = (a.y1 - shape.top) / shape.rows, z = Math.min(24, cw * 0.2, ch * 0.24);
    list.forEach(function (p, i) {
      var cx = a.x0 + (i % shape.cols) * cw, cy = shape.top + Math.floor(i / shape.cols) * ch;
      steps.push({ t: 'text', x: cx + 2, y: cy + 10, s: (i + 1) + '.', size: 8, gray: 0.35 });
      if (p.op === 'divide') { // across: 12 ÷ 3 = ____
        var by = cy + ch * 0.5;
        steps.push({ t: 'text', x: cx + cw * 0.62, y: by, s: p.a + ' ' + SIGN.divide + ' ' + p.b + ' =', size: z * 0.85, align: 'right', maxW: cw * 0.5 });
        steps.push({ t: 'line', x1: cx + cw * 0.67, y1: by + 2, x2: cx + cw * 0.93, y2: by + 2, w: 1 });
        return;
      }
      var rx = cx + cw * 0.7, y1 = cy + 14 + z, y2 = y1 + z * 1.25;
      steps.push({ t: 'text', x: rx, y: y1, s: String(p.a), size: z, align: 'right' });
      steps.push({ t: 'text', x: rx, y: y2, s: String(p.b), size: z, align: 'right' });
      steps.push({ t: 'text', x: rx - z * 2.5, y: y2, s: SIGN[p.op], size: z });
      steps.push({ t: 'line', x1: rx - z * 2.6, y1: y2 + z * 0.32, x2: rx + z * 0.15, y2: y2 + z * 0.32, w: 1.2 });
    });
    return steps;
  }

  function answerShape(trim, a, per) {
    var perLine = trim.w >= 7 ? 10 : 6, blockH = 13 + Math.ceil(per / perLine) * 12 + 9;
    return { perLine: perLine, blockH: blockH, blocks: Math.max(1, Math.floor((a.y1 - (a.y0 + 34)) / blockH)) };
  }

  function answerPage(a, items, from, shape) {
    var steps = [], y = heading(steps, a, 'Answers') + 8;
    items.forEach(function (list, k) {
      steps.push({ t: 'text', x: a.x0, y: y + 9, s: 'Practice ' + (from + k + 1), size: 9, bold: true });
      var cw = a.w / shape.perLine;
      list.forEach(function (p, i) {
        steps.push({ t: 'text', x: a.x0 + (i % shape.perLine) * cw, y: y + 13 + 9 + Math.floor(i / shape.perLine) * 12, s: (i + 1) + ') ' + p.ans, size: 9, maxW: cw - 4 });
      });
      y += shape.blockH;
    });
    return steps;
  }

  function scratchPage(a) {
    var steps = [], y = heading(steps, a, 'Scratch paper') + 6, s = 18;
    var cols = Math.floor(a.w / s), rows = Math.floor((a.y1 - y) / s);
    for (var c = 0; c <= cols; c++) steps.push({ t: 'line', x1: a.x0 + c * s, y1: y, x2: a.x0 + c * s, y2: y + rows * s, w: 0.75, gray: 0.6 });
    for (var r = 0; r <= rows; r++) steps.push({ t: 'line', x1: a.x0, y1: y + r * s, x2: a.x0 + cols * s, y2: y + r * s, w: 0.75, gray: 0.6 });
    return steps;
  }

  function build(o) {
    o = o || {};
    var type = TYPES.filter(function (t) { return t.id === o.type; })[0] || TYPES[0];
    var trim = KDP.trim(o.trim || '8.5x11');
    var size = SIZES.indexOf(o.size) >= 0 ? o.size : 'large', u = UNIT[size];
    var level = LEVELS.indexOf(o.level) >= 0 ? o.level : 'easy';
    var seed = (parseInt(o.seed, 10) >>> 0) || 1;
    var answers = !type.trace && o.answers !== false;
    var notes = [];

    var f0 = L.frame({ trim: trim.id, pages: 24, pageNumbers: o.pageNumbers });
    var a0 = f0.area(1), narrow = trim.w * 72 - (0.875 + 0.125 + 0.375) * 72; // the writing width of the thickest book

    var howTo = type.trace
      ? ['The solid letters and numbers show the shape. Trace the dashed ones with a pencil, then write your own on the empty lines.',
        'Everything stands on the bottom line. Small letters reach the dashed middle line. Tall letters and numbers reach the top line.',
        'A few minutes a day is plenty. Stop while it is still fun.']
      : ['Write the answer under the line. For division, write it on the line after the equals sign.',
        answers ? 'When a page is done, check it with the answers at the back of the book and write the score at the top.' : 'When a page is done, check it together and write the score at the top.',
        'One page a day is plenty.'];
    var x = E.read(o, howTo);
    var front = 1 + (x.copyright ? 1 : 0) + (x.contents ? 1 : 0) + (x.howTo.length ? 1 : 0), back = E.hasBack(x) ? 1 : 0;

    // ---- what goes on the main pages
    var plan = [], section, shape = null, aShape = null, items = null, count = 0;
    if (type.trace) {
      var each = Math.max(1, Math.min(MAX_EACH, Math.round(Number(o.each) || 2)));
      if (type.id === 'letters') {
        var cs = o.letterCase === 'upper' || o.letterCase === 'lower' ? o.letterCase : 'both';
        'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').forEach(function (U) {
          var lo = U.toLowerCase();
          for (var k = 0; k < each; k++) {
            var cyc = cs === 'both' ? (k === 0 ? [[U, 'full'], [U, 'start'], [lo, 'full'], [lo, 'start'], [U + lo, 'full']] : [[U, 'start'], [lo, 'start'], [U + lo, 'start']])
              : k === 0 ? [[cs === 'upper' ? U : lo, 'full'], [cs === 'upper' ? U : lo, 'start']] : [[cs === 'upper' ? U : lo, 'start']];
            plan.push({ title: 'Letter ' + U, right: k === 0 ? 'Trace and write' : 'Write on your own', cycle: cyc.map(function (c) { return { text: c[0], mode: c[1] }; }) });
          }
        });
        section = cs === 'upper' ? 'Capital letters A to Z' : cs === 'lower' ? 'Small letters a to z' : 'Letters A to Z';
      } else if (type.id === 'numbers') {
        var upto = Number(o.upto) === 10 ? 10 : 20;
        for (var n = 0; n <= upto; n++) for (var k2 = 0; k2 < each; k2++) {
          var d = String(n), w = NUMBER_WORDS[n];
          plan.push({ title: 'Number ' + n, right: k2 === 0 ? 'Count, trace and write' : 'Write on your own', circles: k2 === 0 ? n : 0,
            cycle: (k2 === 0 ? [[d, 'full'], [d, 'start'], [w, 'full'], [w, 'start']] : [[d, 'start'], [w, 'start']]).map(function (c) { return { text: c[0], mode: c[1] }; }) });
        }
        section = 'Numbers 0 to ' + upto;
      } else {
        var all = parseWords(o.words), good = [], odd = [], long = [];
        all.slice(0, MAX_WORDS).forEach(function (wd) {
          if (G.missing(wd).length) odd.push(wd);
          else if (G.width(wd, u) * 2 + 1.3 * u + 0.5 * u > narrow) long.push(wd);
          else good.push(wd);
        });
        if (all.length > MAX_WORDS) notes.push('Only the first ' + MAX_WORDS + ' words are used.');
        if (odd.length) notes.push('Left out (only English letters, numbers and - \' . , ! ? can be drawn): ' + odd.slice(0, 8).join(', ') + (odd.length > 8 ? ' ...' : ''));
        if (long.length) notes.push('Left out (too long for one line at this letter size): ' + long.slice(0, 8).join(', ') + (long.length > 8 ? ' ...' : '') + '. Use smaller letters or a bigger page.');
        if (!good.length) notes.push('No words yet. Type the words to trace, separated by commas or one per line.');
        var rows = Math.max(1, Math.floor((a0.y1 - (a0.y0 + 26) - 0.3 * u + 0.8 * u) / (3.8 * u))), perPage = Math.max(1, Math.floor(rows / (2 * each)));
        for (var s = 0; s < good.length; s += perPage) {
          var cyc2 = [];
          good.slice(s, s + perPage).forEach(function (wd) { // each word: a line to trace, a line to start, then more lines to write on
            cyc2.push({ text: wd, mode: 'full' }, { text: wd, mode: 'start' });
            for (var e = 1; e < each && cyc2.length + 2 <= rows; e++) cyc2.push({ text: wd, mode: 'start' }, { mode: 'blank' });
          });
          while (cyc2.length < rows) cyc2.push({ mode: 'blank' });
          plan.push({ title: 'Trace and write', right: 'Page ' + (plan.length + 1), cycle: cyc2 });
        }
        if (!plan.length) plan.push({ title: 'Trace and write', right: '', cycle: [{ mode: 'blank' }] });
        section = 'Words to trace';
        count = good.length;
      }
      var room = trim.maxPages - front - back;
      if (plan.length > room) { notes.push('Only ' + room + ' of ' + plan.length + ' practice pages fit in one book.'); plan = plan.slice(0, room); }
    } else {
      shape = mathShape(trim, a0);
      aShape = answerShape(trim, a0, shape.per);
      var asked = Math.round(Number(o.count) || 60);
      count = Math.max(1, Math.min(asked, MAX_PRACTICE));
      var total = function (c) { return front + c + (answers ? Math.ceil(c / aShape.blocks) : 0) + back; };
      while (count > 1 && total(count) > trim.maxPages) count--;
      if (count < asked) notes.push('Only ' + count + ' of ' + asked + ' practice pages fit in one book.');
      items = problems(type.id, level, count, shape.per, seed);
      section = 'Practice 1 to ' + count;
    }
    var mainPages = type.trace ? plan.length : count;
    var answerPages = answers ? Math.ceil(count / aShape.blocks) : 0;

    var f = L.frame({ trim: trim.id, pages: front + mainPages + answerPages + back, pageNumbers: o.pageNumbers });
    var filler = f.pages - (front + mainPages + answerPages + back);
    if (filler > 2) notes.push('The book is short: ' + filler + (type.trace ? ' free practice' : ' scratch paper') + ' pages were added to reach KDP\'s minimum of 24 pages. Add more ' + (type.id === 'words' ? 'words' : 'practice pages') + '.');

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
    if (type.trace) plan.forEach(function (spec, i) { if (i === 1) where.second = book.pages.length; add(tracePage(here(), spec, u)); });
    else items.forEach(function (list, i) {
      if (i === 1) where.second = book.pages.length;
      add(mathPage(here(), i + 1, (trim.w >= 8 ? type.label + ': ' : '') + LEVEL_NOTE[type.id][level], list, shape)); // narrow pages: the short form fits
    });
    if (answerPages) {
      where.answers = book.pages.length;
      for (var s2 = 0; s2 < count; s2 += aShape.blocks) add(answerPage(here(), items.slice(s2, s2 + aShape.blocks), s2, aShape));
    }
    var fillAt = -1;
    while (book.pages.length < f.pages - back) {
      if (fillAt < 0) fillAt = book.pages.length;
      add(type.trace ? tracePage(here(), { title: 'Free practice', right: '', cycle: [{ mode: 'blank' }] }, u) : scratchPage(here()));
    }
    if (back) { where.last = book.pages.length; book.pages.push(E.thanksPage(here(), x)); }
    if (contentsAt >= 0) {
      var entries = [];
      if (where.howto != null) entries.push({ label: 'A note for grown-ups', page: where.howto + 1 });
      entries.push({ label: section, page: where.first + 1 });
      if (where.answers != null) entries.push({ label: 'Answers', page: where.answers + 1 });
      if (fillAt >= 0) entries.push({ label: type.trace ? 'Free practice' : 'Scratch paper', page: fillAt + 1 });
      book.pages[contentsAt] = L.numberPage(f, E.contentsPage(f.area(contentsAt), entries), contentsAt);
    }

    book.index = where;
    L.finish(f, book, { title: o.title, kind: type.id + '-workbook', paper: o.paper });
    book.warnings = notes;
    book.kind = 'workbook'; book.type = type.id; book.trace = !!type.trace; book.size = size; book.level = level;
    book.count = count; book.seed = seed; book.mainPages = mainPages; book.problems = items; book.per = shape ? shape.per : 0; book.answers = answers;
    return book;
  }

  var api = { build: build, PRESETS: PRESETS, TYPES: TYPES, SIZES: SIZES, LEVELS: LEVELS, LEVEL_NOTE: LEVEL_NOTE, parseWords: parseWords, problem: problem, rng: rng, MAX_PRACTICE: MAX_PRACTICE, SAMPLE_WORDS: SAMPLE_WORDS };
  root.OceanWorkbook = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
