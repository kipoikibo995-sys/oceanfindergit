/* Puzzle book maker: title page, how-to page, one puzzle per page, solutions at the back.
   Types: sudoku, wordsearch, maze. build(options) returns a book for shared/render.js. */
(function (root) {
  'use strict';
  var need = function (name, file) { return root[name] || (typeof require !== 'undefined' ? require(file) : null); };
  var L = need('OceanLayout', '../shared/layout.js');
  var KDP = need('OceanKDP', '../shared/kdp.js');
  var G = need('OceanPuzzleGen', './generate.js');
  var E = need('OceanExtras', '../shared/extras.js');

  var TYPES = [
    { id: 'sudoku', name: 'Sudoku', one: 'Puzzle', perSolutionPage: 6 },
    { id: 'wordsearch', name: 'Word search', one: 'Puzzle', perSolutionPage: 6 },
    { id: 'maze', name: 'Mazes', one: 'Maze', perSolutionPage: 4 }
  ];
  var LEVELS = ['easy', 'medium', 'hard'];
  var MAX_PUZZLES = 300;

  // A sample to start from. The customer (or the team) replaces these lists with words for their own niche.
  var SAMPLE_LISTS = [
    'Animals: lion, tiger, zebra, giraffe, monkey, panda, koala, otter, rabbit, camel, moose, walrus',
    'Fruits: apple, banana, cherry, grape, lemon, mango, orange, peach, pear, plum, melon, papaya',
    'Colors: red, blue, green, yellow, purple, orange, pink, brown, black, white, silver, violet',
    'Weather: sunny, cloudy, rainy, windy, stormy, foggy, snowy, thunder, breeze, drizzle, frost, rainbow',
    'Kitchen: spoon, fork, knife, plate, kettle, oven, whisk, ladle, grater, blender, toaster, skillet',
    'Garden: flower, shovel, seeds, hedge, lawn, compost, trowel, daisy, tulip, ivy, mulch, sprout',
    'Ocean: wave, coral, shark, whale, dolphin, anchor, harbor, tide, seaweed, lobster, pearl, lagoon',
    'Space: planet, comet, galaxy, rocket, orbit, meteor, nebula, saturn, eclipse, crater, lunar, cosmos',
    'Sports: soccer, tennis, hockey, rugby, golf, boxing, rowing, cycling, karate, fencing, archery, surfing',
    'Music: guitar, piano, violin, drums, flute, trumpet, cello, harp, banjo, melody, rhythm, chorus',
    'Tools: hammer, wrench, pliers, chisel, ladder, sander, clamp, drill, level, ruler, mallet, toolbox',
    'Birds: eagle, robin, sparrow, falcon, parrot, pigeon, heron, owl, swan, finch, crane, magpie',
    'Trees: maple, cedar, birch, willow, spruce, walnut, cherry, aspen, elm, oak, pine, hazel',
    'Clothing: jacket, sweater, scarf, gloves, socks, jeans, skirt, shirt, boots, belt, hoodie, sandals',
    'Travel: airport, ticket, luggage, passport, hotel, train, ferry, map, tour, cabin, voyage, compass',
    'School: pencil, eraser, notebook, teacher, lesson, recess, library, desk, chalk, ruler, binder, quiz',
    'Farm: tractor, barn, stable, harvest, orchard, pasture, rooster, goat, sheep, plow, silo, meadow',
    'Camping: tent, campfire, lantern, backpack, trail, canoe, compass, hammock, firewood, stream, summit, matches',
    'Desserts: cookie, brownie, pudding, custard, sundae, waffle, donut, muffin, tart, fudge, sorbet, eclair',
    'Home: sofa, pillow, blanket, curtain, carpet, mirror, candle, shelf, lamp, closet, doorbell, window'
  ];

  var PRESETS = [
    { id: 'sudoku', name: 'Sudoku', title: 'Sudoku Puzzle Book', subtitle: 'One puzzle per page, solutions at the back', type: 'sudoku', difficulty: 'medium', count: 100 },
    { id: 'wordsearch', name: 'Word search', title: 'Word Search Puzzle Book', subtitle: 'Themed puzzles, solutions at the back', type: 'wordsearch', difficulty: 'medium', lists: SAMPLE_LISTS },
    { id: 'maze', name: 'Mazes', title: 'Maze Puzzle Book', subtitle: 'One maze per page, solutions at the back', type: 'maze', difficulty: 'medium', count: 60 }
  ];

  var HOWTO = {
    sudoku: ['Fill every empty square with a number from 1 to 9.', 'Each row, each column and each 3 x 3 box must hold every number from 1 to 9 exactly once.', 'Every puzzle has one solution. No guessing is needed: look for the square where only one number fits.', 'Solutions are at the back of the book.'],
    wordsearch: ['Find every word of the list in the grid of letters and circle it.', 'Words run in a straight line. Depending on the level they go across, down, diagonally, and in the hardest level also backwards.', 'Spaces and hyphens are left out in the grid: ICE CREAM is hidden as ICECREAM.', 'Solutions are at the back of the book.'],
    maze: ['Enter at START at the top and find the way to FINISH at the bottom.', 'You may not cross a wall. There is exactly one way through.', 'Use a pencil, so a wrong turn is easy to rub out.', 'Solutions are at the back of the book.']
  };

  // "Animals: lion, tiger" -> { title: 'Animals', words: ['lion', 'tiger'] }
  function parseLists(lines) {
    var out = [];
    (lines || []).forEach(function (raw) {
      var s = String(raw).trim();
      if (!s) return;
      var i = s.indexOf(':'), title = i >= 0 ? s.slice(0, i).trim() : '', body = i >= 0 ? s.slice(i + 1) : s;
      var words = body.split(',').map(function (w) { return w.trim(); }).filter(Boolean);
      if (words.length) out.push({ title: title, words: words });
    });
    return out;
  }

  // ---- drawing helpers. A segment grows by half its weight at both ends so corners close.
  function seg(steps, x1, y1, x2, y2, w, gray) {
    var h = w / 2;
    if (y1 === y2) steps.push({ t: 'line', x1: Math.min(x1, x2) - h, y1: y1, x2: Math.max(x1, x2) + h, y2: y2, w: w, gray: gray || 0 });
    else steps.push({ t: 'line', x1: x1, y1: Math.min(y1, y2) - h, x2: x2, y2: Math.max(y1, y2) + h, w: w, gray: gray || 0 });
  }
  var heading = function (steps, a, left, right) { return E.heading(steps, a, left, right); };
  // slots for small solutions under y: cols x rows boxes
  function slots(a, y, cols, rows) {
    var gap = 14, w = (a.w - gap * (cols - 1)) / cols, h = (a.y1 - y - gap * (rows - 1)) / rows, out = [];
    for (var r = 0; r < rows; r++) for (var c = 0; c < cols; c++) out.push({ x: a.x0 + c * (w + gap), y: y + r * (h + gap), w: w, h: h });
    return out;
  }

  // ---- sudoku
  function sudokuLines(steps, x, y, size, thin, thick) {
    var c = size / 9;
    for (var i = 0; i <= 9; i++) {
      var w = i % 3 === 0 ? thick : thin, g = i % 3 === 0 ? 0 : 0.35;
      seg(steps, x, y + i * c, x + size, y + i * c, w, g);
      seg(steps, x + i * c, y, x + i * c, y + size, w, g);
    }
  }
  function sudokuDigits(steps, x, y, size, cells, given) {
    var c = size / 9, fs = Math.max(KDP.MIN_FONT_PT, c * 0.56);
    for (var i = 0; i < 81; i++) {
      if (!cells[i]) continue;
      var isGiven = !given || given[i];
      steps.push({ t: 'text', x: x + (i % 9 + 0.5) * c, y: y + (((i / 9) | 0) + 0.5) * c + fs * 0.36, s: String(cells[i]), size: fs, bold: isGiven, gray: isGiven ? 0 : 0.35, align: 'center' });
    }
  }
  function sudokuBox(a, y) { var size = Math.min(a.w, a.y1 - y); return { x: a.x0 + (a.w - size) / 2, y: y + (a.y1 - y - size) / 2, size: size }; }

  // ---- word search
  function wsGrid(steps, x, y, size, ws, solved) {
    var c = size / ws.size, fs = Math.max(KDP.MIN_FONT_PT, Math.min(16, c * 0.62));
    if (solved) ws.placed.forEach(function (p) {
      var k = c * 0.3;
      steps.push({ t: 'line', x1: x + (p.c + 0.5) * c - p.dc * k, y1: y + (p.r + 0.5) * c - p.dr * k,
        x2: x + (p.c + p.dc * (p.len - 1) + 0.5) * c + p.dc * k, y2: y + (p.r + p.dr * (p.len - 1) + 0.5) * c + p.dr * k, w: c * 0.72, gray: 0.8 });
    });
    for (var i = 0; i < ws.grid.length; i++) {
      steps.push({ t: 'text', x: x + (i % ws.size + 0.5) * c, y: y + (((i / ws.size) | 0) + 0.5) * c + fs * 0.36, s: ws.grid[i], size: fs, align: 'center' });
    }
    steps.push({ t: 'rect', x: x, y: y, w: size, h: size, line: 1 });
  }

  // ---- maze
  function mazeDraw(steps, x, y, w, h, m, weight, solved) {
    var c = Math.min(w / m.cols, h / m.rows), ox = x + (w - c * m.cols) / 2, oy = y + (h - c * m.rows) / 2;
    var X = function (i) { return ox + i * c; }, Y = function (i) { return oy + i * c; }, r, col, start;
    if (solved) { // the way through, joined into straight runs
      var pts = [[X(0.5), Y(0)]].concat(m.path.map(function (p) { return [X(p % m.cols + 0.5), Y(((p / m.cols) | 0) + 0.5)]; }), [[X(m.cols - 0.5), Y(m.rows)]]);
      var pw = Math.max(1.5, c * 0.28), from = pts[0], flat = null;
      for (var i = 1; i < pts.length; i++) {
        var isFlat = pts[i][1] === pts[i - 1][1];
        if (flat !== null && isFlat !== flat) { seg(steps, from[0], from[1], pts[i - 1][0], pts[i - 1][1], pw, 0.6); from = pts[i - 1]; }
        flat = isFlat;
      }
      seg(steps, from[0], from[1], pts[pts.length - 1][0], pts[pts.length - 1][1], pw, 0.6);
    }
    seg(steps, X(1), Y(0), X(m.cols), Y(0), weight);               // top, open above the first cell
    seg(steps, X(0), Y(m.rows), X(m.cols - 1), Y(m.rows), weight); // bottom, open under the last cell
    seg(steps, X(0), Y(0), X(0), Y(m.rows), weight);
    seg(steps, X(m.cols), Y(0), X(m.cols), Y(m.rows), weight);
    for (r = 0; r < m.rows - 1; r++) {       // walls under each row, joined into runs
      for (col = 0, start = -1; col <= m.cols; col++) {
        var wall = col < m.cols && m.down[r * m.cols + col];
        if (wall && start < 0) start = col;
        if (!wall && start >= 0) { seg(steps, X(start), Y(r + 1), X(col), Y(r + 1), weight); start = -1; }
      }
    }
    for (col = 0; col < m.cols - 1; col++) { // walls right of each column
      for (r = 0, start = -1; r <= m.rows; r++) {
        var wl = r < m.rows && m.right[r * m.cols + col];
        if (wl && start < 0) start = r;
        if (!wl && start >= 0) { seg(steps, X(col + 1), Y(start), X(col + 1), Y(r), weight); start = -1; }
      }
    }
    return { x0: ox, y0: oy, x1: X(m.cols), y1: Y(m.rows), cell: c };
  }

  // ---- the puzzles of a book are made once and kept while only the title or layout changes
  var kept = { key: '', items: null };
  function puzzles(type, level, count, seed, lists, mazeShape) {
    var key = JSON.stringify([type, level, count, seed, lists, mazeShape]);
    if (kept.key === key) return kept.items;
    var r = G.rng(seed), items = [];
    if (type === 'sudoku') for (var i = 0; i < count; i++) items.push(G.sudoku(r, level));
    if (type === 'maze') for (var j = 0; j < count; j++) items.push(G.maze(r, mazeShape[0], mazeShape[1]));
    if (type === 'wordsearch') lists.forEach(function (l) { var ws = G.wordSearch(r, l.words, level); ws.title = l.title; items.push(ws); });
    kept = { key: key, items: items };
    return items;
  }

  function build(o) {
    o = o || {};
    var type = TYPES.filter(function (t) { return t.id === o.type; })[0] || TYPES[0];
    var level = LEVELS.indexOf(o.difficulty) >= 0 ? o.difficulty : 'medium';
    var seed = (parseInt(o.seed, 10) >>> 0) || 1;
    var trim = KDP.trim(o.trim || '6x9');
    var lists = type.id === 'wordsearch' ? parseLists(o.lists).slice(0, MAX_PUZZLES) : null;
    var asked = type.id === 'wordsearch' ? lists.length : Math.round(Number(o.count) || (type.id === 'maze' ? 60 : 100));
    var per = type.id === 'wordsearch' ? (trim.w < 6 ? 2 : 6) : type.perSolutionPage;
    var notes = [];
    var x = E.read(o, HOWTO[type.id]);
    var frontCount = (x.copyright ? 1 : 0) + (x.contents ? 1 : 0) + (x.howTo.length ? 1 : 0), backCount = E.hasBack(x) ? 1 : 0;

    // how many puzzles fit: title + how-to + one page each + solution pages
    var count = Math.max(1, Math.min(asked, MAX_PUZZLES));
    var total = function (n) { return 1 + frontCount + n + Math.ceil(n / per) + backCount; };
    while (total(count) > trim.maxPages) count--;
    if (count < asked) notes.push('Only ' + count + ' of ' + asked + ' puzzles fit in one book.');
    if (lists) lists = lists.slice(0, count);

    var f = L.frame({ trim: trim.id, pages: total(count), pageNumbers: o.pageNumbers });
    var filler = f.pages - total(count);
    if (filler > 1) notes.push('Only ' + count + ' puzzles: ' + filler + ' note pages were added to reach KDP\'s minimum of 24 pages. Add more puzzles.');

    var a0 = f.area(1), mazeShape = null;
    if (type.id === 'maze') {
      var mc = G.MAZE_COLS[level] + (trim.w >= 8 ? 4 : 0);
      mazeShape = [mc, Math.max(4, Math.floor((a0.h - 26 - 26) / (a0.w / mc)))];
    }
    var items = puzzles(type.id, level, count, seed, lists, mazeShape);
    var book = { wPt: f.W, hPt: f.H, pages: [], templates: {} };
    var levelName = level.charAt(0).toUpperCase() + level.slice(1);
    var add = function (steps) { book.pages.push(L.numberPage(f, steps, book.pages.length)); };

    // title page, then the front pages the customer wants
    var where = { title: 0 };
    book.pages.push(L.titlePage(f, { title: o.title, subtitle: o.subtitle, author: x.author, owner: o.ownerLines, ownerFields: ['Name'] }));
    if (x.copyright) { where.copyright = book.pages.length; book.pages.push(E.copyrightPage(f.area(book.pages.length), x, String(o.title || ''))); }
    var contentsAt = -1;
    if (x.contents) { contentsAt = where.contents = book.pages.length; book.pages.push([]); } // filled in once the page numbers are known
    if (x.howTo.length) {
      where.howto = book.pages.length;
      add(E.textPage(f.area(book.pages.length), 'How to play', x.howTo.concat(['Level: ' + levelName + '.   ' + type.one + 's in this book: ' + count + '.'])));
    }
    where.first = book.pages.length;

    // sudoku grids are the same drawing on every page: stored once per side
    if (type.id === 'sudoku') ['L', 'R'].forEach(function (side) {
      var a = f.area(side === 'R' ? 2 : 1), y = a.y0 + 26, b = sudokuBox(a, y), steps = [];
      sudokuLines(steps, b.x, b.y, b.size, 0.75, 2);
      book.templates['P' + side] = steps;
      var s2 = [];
      slots(a, y, 2, 3).forEach(function (sl) { var g = Math.min(sl.w, sl.h - 14); sudokuLines(s2, sl.x + (sl.w - g) / 2, sl.y + 14, g, 0.75, 1.4); });
      book.templates['S' + side] = s2;
    });

    // one puzzle per page
    items.forEach(function (it, n) {
      var index = book.pages.length, a = f.area(index), side = index % 2 === 0 ? 'R' : 'L', steps = [];
      if (type.id === 'sudoku') {
        var y = heading(steps, a, 'Puzzle ' + (n + 1), levelName), b = sudokuBox(a, y);
        steps.unshift({ t: 'tpl', key: 'P' + side });
        sudokuDigits(steps, b.x, b.y, b.size, it.puzzle);
      } else if (type.id === 'wordsearch') {
        var yw = heading(steps, a, it.title || 'Puzzle ' + (n + 1), 'Puzzle ' + (n + 1));
        var cols = a.w > 400 ? 4 : 3, rows = Math.ceil(it.placed.length / cols), listH = rows * 15 + 12;
        var size = Math.min(a.w, a.y1 - yw - listH);
        wsGrid(steps, a.x0 + (a.w - size) / 2, yw, size, it, false);
        it.placed.forEach(function (p, i) {
          var cw = a.w / cols;
          steps.push({ t: 'text', x: a.x0 + (i % cols) * cw, y: yw + size + 22 + ((i / cols) | 0) * 15, s: p.show, size: 9.5, maxW: cw - 6 });
        });
      } else {
        var ym = heading(steps, a, 'Maze ' + (n + 1), levelName);
        var box = mazeDraw(steps, a.x0, ym + 12, a.w, a.y1 - ym - 24, it, 1.2, false);
        steps.push({ t: 'text', x: box.x0 + box.cell / 2, y: box.y0 - 4, s: 'START', size: 7, bold: true, align: 'center' });
        steps.push({ t: 'text', x: box.x1 - box.cell / 2, y: box.y1 + 9, s: 'FINISH', size: 7, bold: true, align: 'center' });
      }
      add(steps);
    });

    // solutions, several to a page
    where.solutions = book.pages.length;
    for (var s = 0; s < items.length; s += per) {
      var index = book.pages.length, a = f.area(index), side = index % 2 === 0 ? 'R' : 'L', steps = [];
      var y = heading(steps, a, 'Solutions'), group = items.slice(s, s + per);
      var grid = per === 6 ? [2, 3] : per === 2 ? [1, 2] : [2, 2], sl = slots(a, y, grid[0], grid[1]);
      if (type.id === 'sudoku' && group.length === per) steps.unshift({ t: 'tpl', key: 'S' + side });
      group.forEach(function (it, i) {
        var b = sl[i], g = Math.min(b.w, b.h - 14), gx = b.x + (b.w - g) / 2, gy = b.y + 14;
        steps.push({ t: 'text', x: gx, y: b.y + 9, s: type.one + ' ' + (s + i + 1), size: 8, bold: true });
        if (type.id === 'sudoku') {
          if (group.length !== per) sudokuLines(steps, gx, gy, g, 0.75, 1.4);
          sudokuDigits(steps, gx, gy, g, it.solution, it.puzzle);
        } else if (type.id === 'wordsearch') wsGrid(steps, gx, gy, g, it, true);
        else mazeDraw(steps, b.x, gy, b.w, b.h - 14, it, 0.75, true);
      });
      add(steps);
    }

    // note pages, only when the book would otherwise be under 24 pages or odd
    while (book.pages.length < f.pages - backCount) {
      var ai = f.area(book.pages.length), st = [], yn = heading(st, ai, 'Notes');
      for (var ly = yn + 24; ly <= ai.y1; ly += 24) st.push({ t: 'line', x1: ai.x0, y1: ly, x2: ai.x1, y2: ly, w: 0.75, gray: 0.45 });
      add(st);
    }

    if (backCount) { where.last = book.pages.length; book.pages.push(E.thanksPage(f.area(book.pages.length), x)); }
    if (contentsAt >= 0) {
      var entries = [];
      if (where.howto != null) entries.push({ label: 'How to play', page: where.howto + 1 });
      entries.push({ label: type.one + 's 1 to ' + count, page: where.first + 1 });
      entries.push({ label: 'Solutions', page: where.solutions + 1 });
      book.pages[contentsAt] = L.numberPage(f, E.contentsPage(f.area(contentsAt), entries), contentsAt);
    }
    book.index = where;
    L.finish(f, book, { title: o.title, kind: type.id + '-book', paper: o.paper });
    book.warnings = notes;
    if (type.id === 'wordsearch') {
      var lost = [];
      items.forEach(function (it, n) { if (it.dropped.length) lost.push((it.title || 'Puzzle ' + (n + 1)) + ': ' + it.dropped.join(', ')); });
      if (lost.length) book.warnings.push('Left out (too short, too long, repeated, or no room; ' + G.MAX_WORDS + ' words at most per puzzle): ' + lost.slice(0, 6).join(' | ') + (lost.length > 6 ? ' ...' : ''));
      var thin = items.filter(function (it) { return it.placed.length < 6; }).length;
      if (thin) book.warnings.push(thin + ' puzzle(s) have fewer than 6 words. 10 to 18 words per puzzle reads best.');
    }
    book.type = type.id; book.count = count; book.seed = seed; book.level = level; book.items = items;
    return book;
  }

  var api = { build: build, PRESETS: PRESETS, TYPES: TYPES, LEVELS: LEVELS, parseLists: parseLists, mazeDraw: mazeDraw, wsGrid: wsGrid, SAMPLE_LISTS: SAMPLE_LISTS }; // the drawing helpers are reused by the activity book maker
  root.OceanPuzzle = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
