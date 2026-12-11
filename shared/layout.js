/* Page frame, title page and book assembly shared by every maker. */
(function (root) {
  'use strict';
  var KDP = root.OceanKDP || (typeof require !== 'undefined' ? require('./kdp.js') : null);

  function wrap(text, maxChars) {
    var words = String(text || '').trim().split(/\s+/), lines = [], cur = '';
    words.forEach(function (w) {
      if (cur && (cur + ' ' + w).length > maxChars) { lines.push(cur); cur = w; }
      else cur = cur ? cur + ' ' + w : w;
    });
    if (cur) lines.push(cur);
    return lines;
  }

  function slug(s, fallback) {
    return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || fallback;
  }

  // The printable frame of a book: trim, legal page count, margins, writing area per page.
  function frame(o) {
    var t = KDP.trim(o.trim || '6x9');
    var pages = KDP.fixPages(o.pages || 120, t.id);
    var m = KDP.margins(pages);
    var f = { t: t, pages: pages, m: m, W: t.w * 72, H: t.h * 72, numbers: o.pageNumbers !== false };
    f.top = m.top * 72;
    f.bottom = f.H - m.bottom * 72;
    // index 0 is page 1, a right-hand page: its inside (gutter) edge is the left one.
    f.area = function (index) {
      var right = index % 2 === 0;
      var x0 = (right ? m.inside : m.outside) * 72;
      var x1 = f.W - (right ? m.outside : m.inside) * 72;
      return { x0: x0, x1: x1, w: x1 - x0, cx: (x0 + x1) / 2, y0: f.top, y1: f.bottom - (f.numbers ? 16 : 0), h: f.bottom - (f.numbers ? 16 : 0) - f.top };
    };
    return f;
  }

  // "Label: ______" cells across a strip. Returns the y under the row.
  function fieldRow(steps, x0, w, y, labels) {
    var cellW = w / labels.length;
    labels.forEach(function (lab, i) {
      var fx = x0 + i * cellW, label = lab + ':';
      var labW = Math.min(cellW * 0.6, label.length * 9 * 0.56 + 4);
      steps.push({ t: 'text', x: fx, y: y + 15, s: label, size: 9, maxW: labW });
      steps.push({ t: 'line', x1: fx + labW + 2, y1: y + 17, x2: fx + cellW - (i === labels.length - 1 ? 0 : 10), y2: y + 17, w: 0.75 });
    });
    return y + 22;
  }

  function titlePage(f, o) {
    var a = f.area(0), steps = [], top = f.top, bottom = f.bottom;
    var title = String(o.title || '').trim(), subtitle = String(o.subtitle || '').trim();
    var size = Math.round(f.W / 432 * 30);
    var lines = wrap(title, Math.max(8, Math.floor((a.w - 40) / (size * 0.6))));
    if (lines.length > 3) { // long title: smaller letters, fewer lines
      size = Math.round(size * 0.7);
      lines = wrap(title, Math.max(8, Math.floor((a.w - 40) / (size * 0.6))));
    }
    var y = f.H * 0.3;
    steps.push({ t: 'rect', x: a.x0, y: top, w: a.w, h: bottom - top, line: 1.5 });
    steps.push({ t: 'rect', x: a.x0 + 5, y: top + 5, w: a.w - 10, h: bottom - top - 10, line: 0.75 });
    lines.forEach(function (ln) {
      steps.push({ t: 'text', x: a.cx, y: y, s: ln, size: size, bold: true, align: 'center', maxW: a.w - 40 });
      y += size * 1.2;
    });
    if (subtitle) {
      y += 6;
      wrap(subtitle, Math.floor((a.w - 40) / (12 * 0.5))).forEach(function (ln) {
        steps.push({ t: 'text', x: a.cx, y: y, s: ln, size: 12, align: 'center', maxW: a.w - 40, gray: 0.25 });
        y += 17;
      });
    }
    if (o.author) {
      y += 12;
      steps.push({ t: 'text', x: a.cx, y: y, s: o.author, size: 13, align: 'center', maxW: a.w - 40 });
      y += 18;
    }
    var labels = o.ownerFields || ['Name', 'Phone', 'Email'];
    var oy = Math.max(f.H * 0.66, y + 30);
    if (o.owner !== false && oy + 34 + (labels.length - 1) * 30 + 12 < bottom) {
      var lx0 = a.x0 + 36, lx1 = a.x1 - 36;
      steps.push({ t: 'text', x: a.cx, y: oy, s: 'This book belongs to', size: 10, bold: true, align: 'center' });
      labels.forEach(function (lab, i) {
        var ly = oy + 34 + i * 30;
        steps.push({ t: 'text', x: lx0, y: ly, s: lab, size: 9, gray: 0.25, maxW: 68 });
        steps.push({ t: 'line', x1: lx0 + 72, y1: ly + 2, x2: lx1, y2: ly + 2, w: 0.75 });
      });
    }
    return steps;
  }

  // Title page, copyright page, how-to page, then the same body on every page (one drawing for right-hand
  // pages, one for left), then the thank-you page. o.extras says which of them the customer wants.
  // body(area, index) returns the steps of one page.
  function assemble(f, o, body) {
    var E = root.OceanExtras || require('./extras.js');
    var x = o.extras || E.read({}, '');
    var book = { wPt: f.W, hPt: f.H, pages: [titlePage(f, o)], templates: { R: body(f.area(2), 2), L: body(f.area(1), 1) } };
    var index = { title: 0 }, here = function () { return f.area(book.pages.length); };
    if (x.copyright) { index.copyright = book.pages.length; book.pages.push(E.copyrightPage(here(), x, o.title)); }
    if (x.howTo.length) { index.howto = book.pages.length; book.pages.push(numberPage(f, E.textPage(here(), 'How to use this book', x.howTo), book.pages.length)); }
    var back = E.hasBack(x) ? 1 : 0;
    index.first = book.pages.length;
    while (book.pages.length < f.pages - back) {
      book.pages.push(numberPage(f, [{ t: 'tpl', key: book.pages.length % 2 === 0 ? 'R' : 'L' }], book.pages.length));
    }
    if (back) { index.last = book.pages.length; book.pages.push(E.thanksPage(here(), x)); }
    book.index = index;
    return finish(f, book, o);
  }

  // The page number at the bottom of page index + 1.
  function numberPage(f, steps, index) {
    if (f.numbers) steps.push({ t: 'text', x: f.area(index).cx, y: f.bottom - 1, s: String(index + 1), size: 8, align: 'center', gray: 0.3 });
    return steps;
  }

  // What every finished book carries: KDP values, margins, warnings, file name.
  function finish(f, book, o) {
    book.setup = KDP.setup(f.t.id, f.pages, o.paper || 'white');
    book.margins = f.m;
    book.warnings = [];
    book.fileName = slug(o.title, o.kind || 'book') + '-interior-' + f.t.id + '-' + f.pages + 'p.pdf';
    return book;
  }

  var api = { wrap: wrap, slug: slug, frame: frame, fieldRow: fieldRow, titlePage: titlePage, assemble: assemble, numberPage: numberPage, finish: finish };
  root.OceanLayout = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
