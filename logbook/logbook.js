/* Log book maker: a title page, then the same log table on every page.
   build(options) returns a book for shared/render.js. */
(function (root) {
  'use strict';
  var KDP = root.OceanKDP || (typeof require !== 'undefined' ? require('../shared/kdp.js') : null);

  // Starting points only; the customer edits every word.
  var PRESETS = [
    { id: 'blank', name: 'Blank log', title: 'Log Book', subtitle: '', fields: ['Date'], columns: ['Time', 'Entry | 4', 'Notes | 3'] },
    { id: 'fishing', name: 'Fishing', title: 'Fishing Log Book', subtitle: 'Record every trip, catch and condition', fields: ['Date', 'Location', 'Weather'], columns: ['Time', 'Species | 2', 'Length', 'Weight', 'Bait / Lure | 2', 'Notes | 3'] },
    { id: 'workout', name: 'Workout', title: 'Workout Log Book', subtitle: 'Track exercises, sets, reps and weight', fields: ['Date', 'Focus', 'Body weight'], columns: ['Exercise | 4', 'Set 1', 'Set 2', 'Set 3', 'Set 4', 'Notes | 3'] },
    { id: 'mileage', name: 'Vehicle mileage', title: 'Mileage Log Book', subtitle: 'Vehicle trips for business and tax records', fields: ['Vehicle', 'Year'], columns: ['Date', 'From - To | 3', 'Purpose | 3', 'Start', 'End', 'Total'] },
    { id: 'bp', name: 'Blood pressure', title: 'Blood Pressure Log Book', subtitle: 'Daily readings in one place', fields: ['Name', 'Week of'], columns: ['Date', 'Time', 'Systolic', 'Diastolic', 'Pulse', 'Notes | 3'] },
    { id: 'reading', name: 'Reading', title: 'Reading Log Book', subtitle: 'Every book you read, rated and remembered', fields: ['Year'], columns: ['Title | 4', 'Author | 3', 'Started', 'Finished', 'Rating'] },
    { id: 'visitor', name: 'Visitor sign-in', title: 'Visitor Log Book', subtitle: 'Sign in and sign out register', fields: ['Date'], columns: ['Name | 3', 'Company | 3', 'Visiting | 2', 'Time in', 'Time out', 'Signature | 2'] },
    { id: 'expense', name: 'Daily expenses', title: 'Expense Log Book', subtitle: 'Know where the money goes', fields: ['Month', 'Budget'], columns: ['Date', 'Description | 4', 'Category | 2', 'Paid with', 'Amount'] },
    { id: 'inventory', name: 'Inventory', title: 'Inventory Log Book', subtitle: 'Stock in, stock out, stock left', fields: ['Location', 'Checked by'], columns: ['Item | 4', 'Code', 'In', 'Out', 'Balance', 'Notes | 2'] }
  ];

  // "Notes | 3" -> { name: 'Notes', weight: 3 }
  function parseColumns(list) {
    var out = [];
    (list || []).forEach(function (raw) {
      var parts = String(raw).split('|');
      var name = parts[0].trim();
      var weight = Math.min(8, Math.max(1, parseFloat(parts[1]) || 1));
      if (name || parts.length > 1) out.push({ name: name, weight: weight });
    });
    return out.slice(0, 12);
  }

  function wrap(text, maxChars) {
    var words = String(text || '').trim().split(/\s+/), lines = [], cur = '';
    words.forEach(function (w) {
      if (cur && (cur + ' ' + w).length > maxChars) { lines.push(cur); cur = w; }
      else cur = cur ? cur + ' ' + w : w;
    });
    if (cur) lines.push(cur);
    return lines;
  }

  function build(o) {
    o = o || {};
    var t = KDP.trim(o.trim || '6x9');
    var pages = KDP.fixPages(o.pages || 120, t.id);
    var m = KDP.margins(pages);
    var W = t.w * 72, H = t.h * 72;
    var title = String(o.title || 'Log Book').trim();
    var subtitle = String(o.subtitle || '').trim();
    var heading = String(o.heading == null ? title : o.heading).trim();
    var fields = (o.fields || []).map(function (f) { return String(f).trim(); }).filter(Boolean).slice(0, 8);
    var cols = parseColumns(o.columns);
    if (!cols.length) cols = parseColumns(['Date', 'Entry | 4', 'Notes | 3']);
    var rows = Math.min(40, Math.max(5, Math.round(o.rows || (t.h >= 10 ? 24 : 18))));
    var numbers = o.pageNumbers !== false;
    var owner = o.ownerLines !== false;
    var warnings = [];
    var book = { wPt: W, hPt: H, pages: [] };

    // x range of the writing area; page 1 is a right-hand page, its inside edge is the left one.
    function span(index) {
      var right = index % 2 === 0;
      var x0 = (right ? m.inside : m.outside) * 72;
      var x1 = W - (right ? m.outside : m.inside) * 72;
      return { x0: x0, x1: x1, w: x1 - x0, cx: (x0 + x1) / 2 };
    }
    var top = m.top * 72, bottom = H - m.bottom * 72;

    // ---- page 1: title page
    (function () {
      var s = span(0), steps = [];
      var size = Math.round(W / 432 * 30);
      var lines = wrap(title, Math.max(8, Math.floor((s.w - 40) / (size * 0.6))));
      if (lines.length > 3) { // long title: smaller letters, fewer lines
        size = Math.round(size * 0.7);
        lines = wrap(title, Math.max(8, Math.floor((s.w - 40) / (size * 0.6))));
      }
      var y = H * 0.3;
      steps.push({ t: 'rect', x: s.x0, y: top, w: s.w, h: bottom - top, line: 1.5 });
      steps.push({ t: 'rect', x: s.x0 + 5, y: top + 5, w: s.w - 10, h: bottom - top - 10, line: 0.75 });
      lines.forEach(function (ln) {
        steps.push({ t: 'text', x: s.cx, y: y, s: ln, size: size, bold: true, align: 'center', maxW: s.w - 40 });
        y += size * 1.2;
      });
      if (subtitle) {
        y += 6;
        wrap(subtitle, Math.floor((s.w - 40) / (12 * 0.5))).forEach(function (ln) {
          steps.push({ t: 'text', x: s.cx, y: y, s: ln, size: 12, align: 'center', maxW: s.w - 40, gray: 0.25 });
          y += 17;
        });
      }
      if (owner && Math.max(H * 0.66, y + 30) + 34 + 3 * 30 + 12 < bottom) {
        var oy = Math.max(H * 0.66, y + 30), lx0 = s.x0 + 36, lx1 = s.x1 - 36;
        steps.push({ t: 'text', x: s.cx, y: oy, s: 'This book belongs to', size: 10, bold: true, align: 'center' });
        ['Name', 'Phone', 'Email', 'Dates covered'].forEach(function (lab, i) {
          var ly = oy + 34 + i * 30;
          steps.push({ t: 'text', x: lx0, y: ly, s: lab, size: 9, gray: 0.25 });
          steps.push({ t: 'line', x1: lx0 + 72, y1: ly + 2, x2: lx1, y2: ly + 2, w: 0.75 });
        });
      }
      book.pages.push(steps);
    })();

    // ---- log pages: one layout for right-hand pages, one for left-hand pages
    function logPage(index) {
      var s = span(index), steps = [], y = top;
      if (heading) {
        steps.push({ t: 'text', x: s.x0, y: y + 11, s: heading, size: 11, bold: true, maxW: s.w });
        y += 18;
      }
      var perRow = Math.min(fields.length, t.w >= 7 ? 4 : 3);
      for (var f = 0; f < fields.length; f++) {
        var col = f % perRow, cellW = s.w / perRow;
        if (col === 0 && f > 0) y += 22;
        var fx = s.x0 + col * cellW, label = fields[f] + ':';
        var labW = Math.min(cellW * 0.6, label.length * 9 * 0.56 + 4);
        steps.push({ t: 'text', x: fx, y: y + 15, s: label, size: 9, maxW: labW });
        steps.push({ t: 'line', x1: fx + labW + 2, y1: y + 17, x2: fx + cellW - (col === perRow - 1 ? 0 : 10), y2: y + 17, w: 0.75 });
      }
      if (fields.length) y += 22;
      y += 8;

      var tableBottom = bottom - (numbers ? 16 : 0);
      var total = cols.reduce(function (a, c) { return a + c.weight; }, 0);
      // a header too wide for its column goes on two lines, split at the middle space
      var heads = cols.map(function (c) {
        var cw = s.w * c.weight / total, n = c.name;
        if (n.length * 8.5 * 0.6 <= cw - 6 || n.indexOf(' ') < 0) return [n];
        var best = -1, mid = n.length / 2;
        for (var k = 0; k < n.length; k++) if (n[k] === ' ' && (best < 0 || Math.abs(k - mid) < Math.abs(best - mid))) best = k;
        return [n.slice(0, best), n.slice(best + 1)];
      });
      var two = heads.some(function (h) { return h.length > 1; });
      var headH = two ? 30 : 22, rowH = (tableBottom - y - headH) / rows;
      steps.push({ t: 'rect', x: s.x0, y: y, w: s.w, h: headH, line: 0, fill: 0.88 });
      var x = s.x0;
      cols.forEach(function (c, i) {
        var cw = s.w * c.weight / total;
        var h = heads[i], y0 = y + headH / 2 + 3 - (h.length - 1) * 5;
        h.forEach(function (ln, k) {
          steps.push({ t: 'text', x: x + cw / 2, y: y0 + k * 10, s: ln, size: 8.5, bold: true, align: 'center', maxW: cw - 6 });
        });
        if (i > 0) steps.push({ t: 'line', x1: x, y1: y, x2: x, y2: tableBottom, w: 0.75 });
        x += cw;
      });
      steps.push({ t: 'line', x1: s.x0, y1: y + headH, x2: s.x1, y2: y + headH, w: 1 });
      for (var r = 1; r < rows; r++) {
        var ry = y + headH + r * rowH;
        steps.push({ t: 'line', x1: s.x0, y1: ry, x2: s.x1, y2: ry, w: 0.75, gray: 0.45 });
      }
      steps.push({ t: 'rect', x: s.x0, y: y, w: s.w, h: tableBottom - y, line: 1 });
      return { steps: steps, rowH: rowH, cx: s.cx };
    }

    var even = logPage(0), odd = logPage(1); // index 0,2,4.. are right-hand pages
    if (even.rowH < 15) warnings.push('Rows are only ' + (even.rowH / 72).toFixed(2) + ' in high: hard to write in. Use fewer rows per page.');
    for (var i = 1; i < pages; i++) {
      var base = i % 2 === 0 ? even : odd;
      book.pages.push(numbers
        ? base.steps.concat([{ t: 'text', x: base.cx, y: bottom - 1, s: String(i + 1), size: 8, align: 'center', gray: 0.3 }])
        : base.steps);
    }

    book.setup = KDP.setup(t.id, pages, o.paper || 'white');
    book.margins = m;
    book.rows = rows;
    book.warnings = warnings;
    book.fileName = (title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'log-book') +
      '-interior-' + t.id + '-' + pages + 'p.pdf';
    return book;
  }

  var api = { build: build, PRESETS: PRESETS, parseColumns: parseColumns };
  root.OceanLogbook = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
