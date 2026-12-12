/* Coloring book maker: title page, tips, a color test page, then one picture per page.
   Pictures are drawn here (mandalas, geometric patterns) or brought by the customer (PNG or JPG files).
   By default each picture is alone on its sheet: the back stays empty, so ink does not spoil the next one.
   build(options) returns a book for shared/render.js. */
(function (root) {
  'use strict';
  var need = function (name, file) { return root[name] || (typeof require !== 'undefined' ? require(file) : null); };
  var L = need('OceanLayout', '../shared/layout.js');
  var KDP = need('OceanKDP', '../shared/kdp.js');
  var G = need('OceanColoringGen', './generate.js');
  var E = need('OceanExtras', '../shared/extras.js');

  var SOURCES = [
    { id: 'mandala', name: 'Mandalas (drawn for you)' },
    { id: 'pattern', name: 'Geometric patterns (drawn for you)' },
    { id: 'mix', name: 'Mandalas and patterns (drawn for you)' },
    { id: 'own', name: 'My own pictures (PNG or JPG files)' }
  ];
  var LEVELS = G.LEVELS;
  var MAX_PICTURES = 200;
  var GOOD_DPI = 300; // what KDP asks for pictures in a print file

  var PRESETS = [
    { id: 'mandala', name: 'Mandalas', title: 'Mandala Coloring Book', subtitle: 'One design per page, printed on one side', source: 'mandala', level: 'medium', count: 40 },
    { id: 'pattern', name: 'Geometric patterns', title: 'Geometric Pattern Coloring Book', subtitle: 'One pattern per page, printed on one side', source: 'pattern', level: 'medium', count: 40 },
    { id: 'mix', name: 'Mandalas and patterns', title: 'Mandalas and Patterns Coloring Book', subtitle: 'One design per page, printed on one side', source: 'mix', level: 'medium', count: 40 },
    { id: 'own', name: 'My own pictures', title: 'My Coloring Book', subtitle: '', source: 'own' }
  ];

  // Width, height and kind of a PNG or JPG file, read from its first bytes. null = not one of the two.
  function imageInfo(b) {
    if (!b || b.length < 30) return null;
    if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4E && b[3] === 0x47) {
      var u = function (i) { return ((b[i] << 24) | (b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]) >>> 0; };
      return { type: 'png', w: u(16), h: u(20), alpha: b[25] === 4 || b[25] === 6 };
    }
    if (b[0] === 0xFF && b[1] === 0xD8) {
      for (var i = 2; i + 9 < b.length;) {
        if (b[i] !== 0xFF) { i++; continue; }
        var m = b[i + 1];
        if (m === 0xFF) { i++; continue; }
        if (m >= 0xC0 && m <= 0xCF && m !== 0xC4 && m !== 0xC8 && m !== 0xCC) return { type: 'jpg', w: (b[i + 7] << 8) | b[i + 8], h: (b[i + 5] << 8) | b[i + 6], alpha: false };
        if (m === 0xD8 || (m >= 0xD0 && m <= 0xD7) || m === 0x01) { i += 2; continue; }
        i += 2 + ((b[i + 2] << 8) | b[i + 3]);
      }
    }
    return null;
  }

  function tips(oneSided, test) {
    var t = ['Colored pencils, crayons and gel pens work well on this paper. Markers and other wet inks can show through.'];
    t.push(oneSided ? 'Every picture is printed on one side of the sheet only. Slide a spare sheet of paper behind the page you are coloring to protect the next picture.'
      : 'The pictures are printed on both sides of the sheet, so use pencils or crayons rather than markers.');
    if (test) t.push('Try your colors on the test page first.');
    t.push('There is no right way to color. Start anywhere and take your time.');
    return t;
  }

  // The test page: empty boxes to try pens and colors in.
  function testPage(a) {
    var steps = [], y = E.heading(steps, a, 'Color test page');
    y = E.paragraph(steps, a, y, 'Try your pencils, pens and markers here before you start.', 10.5) + 6;
    var cols = a.w > 400 ? 6 : 4, gap = 10, s = (a.w - gap * (cols - 1)) / cols, rows = Math.max(1, Math.floor((a.y1 - y + gap) / (s + gap)));
    for (var r = 0; r < rows; r++) for (var c = 0; c < cols; c++) steps.push({ t: 'rect', x: a.x0 + c * (s + gap), y: y + r * (s + gap), w: s, h: s, line: 1 });
    return steps;
  }

  function build(o) {
    o = o || {};
    var source = SOURCES.filter(function (s) { return s.id === o.source; })[0] || SOURCES[0];
    var level = LEVELS.indexOf(o.level) >= 0 ? o.level : 'medium';
    var seed = (parseInt(o.seed, 10) >>> 0) || 1;
    var trim = KDP.trim(o.trim || '8.5x11');
    var oneSided = o.oneSided !== false, border = !!o.border, test = o.testPage !== false, notes = [];
    var own = source.id === 'own', files = [], images = {};

    if (own) {
      (o.images || []).forEach(function (im, i) {
        var info = im && im.bytes ? imageInfo(im.bytes) : null;
        if (!info || !info.w || !info.h) { notes.push('"' + ((im && im.name) || 'picture ' + (i + 1)) + '" is not a PNG or JPG picture and was left out.'); return; }
        files.push({ name: im.name || 'picture ' + (i + 1), bytes: im.bytes, bitmap: im.bitmap, info: info });
      });
      if (!files.length) notes.push('No pictures yet. Add your PNG or JPG files: one picture becomes one page.');
    }
    var asked = own ? files.length : Math.round(Number(o.count) || 40);

    var x = E.read(o, tips(oneSided, test));
    var front = 1 + (x.copyright ? 1 : 0) + (x.howTo.length ? 1 : 0) + (test ? 1 : 0), back = E.hasBack(x) ? 1 : 0;
    var align = function () { return oneSided && front % 2 ? 1 : 0; }; // pictures start on a right-hand page
    var total = function (n) { return front + align() + (oneSided ? 2 * n : n) + back; };
    var count = Math.max(0, Math.min(asked, MAX_PICTURES));
    while (count > 0 && total(count) > trim.maxPages) count--;
    if (count < asked) notes.push('Only ' + count + ' of ' + asked + ' pictures fit in one book.');
    if (!own && count < 1) count = 1;

    var f = L.frame({ trim: trim.id, pages: total(count), pageNumbers: o.pageNumbers === true });
    var book = { wPt: f.W, hPt: f.H, pages: [], templates: {}, images: images };
    var where = { title: 0 };
    var add = function (steps) { book.pages.push(steps.length ? L.numberPage(f, steps, book.pages.length) : steps); };
    var here = function () { return f.area(book.pages.length); };

    book.pages.push(L.titlePage(f, { title: o.title, subtitle: o.subtitle, author: x.author, owner: o.ownerLines, ownerFields: ['Name'] }));
    if (x.copyright) { where.copyright = book.pages.length; book.pages.push(E.copyrightPage(here(), x, String(o.title || ''))); }
    if (x.howTo.length) { where.howto = book.pages.length; add(E.textPage(here(), 'Coloring tips', x.howTo)); }
    if (test) { where.test = book.pages.length; add(testPage(here())); }
    if (align()) book.pages.push([]);

    var low = [];
    for (var i = 0; i < count; i++) {
      var a = here(), steps = [], pad = border ? 10 : 0;
      var bx = a.x0 + pad, by = a.y0 + pad, bw = a.w - 2 * pad, bh = a.h - 2 * pad;
      if (border) steps.push({ t: 'rect', x: a.x0, y: a.y0, w: a.w, h: a.h, line: 1.5 });
      if (own) {
        var im = files[i], k = Math.min(bw / im.info.w, bh / im.info.h), w = im.info.w * k, h = im.info.h * k, key = 'p' + i;
        images[key] = { bytes: im.bytes, type: im.info.type, bitmap: im.bitmap };
        steps.push({ t: 'image', key: key, x: bx + (bw - w) / 2, y: by + (bh - h) / 2, w: w, h: h });
        var dpi = Math.round(im.info.w / (w / 72));
        if (dpi < GOOD_DPI) low.push(im.name + ' (' + dpi + ' dpi)');
      } else {
        var r = G.rng(seed * 7919 + i * 104729 + 13);
        var kind = source.id === 'mix' ? (i % 2 ? 'pattern' : 'mandala') : source.id;
        steps.push(kind === 'mandala' ? G.mandala(r, level, bx + bw / 2, by + bh / 2, Math.min(bw, bh) / 2 - 1) : G.pattern(r, level, bx + 1, by + 1, bw - 2, bh - 2));
      }
      if (i === 0) where.first = book.pages.length;
      if (i === 1) where.second = book.pages.length;
      add(steps);
      if (oneSided) book.pages.push([]);
    }
    if (back) { where.last = book.pages.length; book.pages.push(E.thanksPage(here(), x)); }
    var empty = 0;
    while (book.pages.length < f.pages) { book.pages.push([]); empty++; }

    book.index = where;
    L.finish(f, book, { title: o.title, kind: 'coloring-book', paper: o.paper });
    if (empty > 2) notes.push(empty + ' empty pages were added at the end to reach KDP\'s minimum of 24 pages. Add more pictures: KDP does not accept more than 10 empty pages at the end.');
    if (low.length) notes.push(low.length + ' picture(s) are under ' + GOOD_DPI + ' dpi at this page size and can print blurry: ' + low.slice(0, 5).join(', ') + (low.length > 5 ? ' ...' : '') + '. For a full ' + trim.label + ' page use about ' + Math.round((f.area(0).w / 72) * GOOD_DPI) + ' x ' + Math.round((f.area(0).h / 72) * GOOD_DPI) + ' pixels.');
    book.warnings = notes;
    book.kind = 'coloring'; book.source = source.id; book.level = level; book.count = count; book.seed = seed; book.oneSided = oneSided;
    return book;
  }

  var api = { build: build, PRESETS: PRESETS, SOURCES: SOURCES, LEVELS: LEVELS, imageInfo: imageInfo, MAX_PICTURES: MAX_PICTURES };
  root.OceanColoring = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
