/* Log book maker: a title page, then the same log table on every page.
   build(options) returns a book for shared/render.js. */
(function (root) {
  'use strict';
  var need = function (name, file) { return root[name] || (typeof require !== 'undefined' ? require(file) : null); };
  var L = need('OceanLayout', '../shared/layout.js');
  var E = need('OceanExtras', '../shared/extras.js');
  var HOWTO = ['Fill in the line at the top of the page, then use one row for each entry.', 'Write it down at the time, while the details are fresh. A few words are enough.', 'The pages are numbered, so you can note where an important entry is and find it again.'];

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

  function build(o) {
    o = o || {};
    var f = L.frame(o);
    var title = String(o.title || 'Log Book').trim();
    var heading = String(o.heading == null ? title : o.heading).trim();
    var fields = (o.fields || []).map(function (x) { return String(x).trim(); }).filter(Boolean).slice(0, 8);
    var cols = parseColumns(o.columns);
    if (!cols.length) cols = parseColumns(['Date', 'Entry | 4', 'Notes | 3']);
    var rows = Math.min(40, Math.max(5, Math.round(o.rows || (f.t.h >= 10 ? 24 : 18))));
    var rowHeight = 0;

    function body(a) {
      var steps = [], y = a.y0;
      if (heading) {
        steps.push({ t: 'text', x: a.x0, y: y + 11, s: heading, size: 11, bold: true, maxW: a.w });
        y += 18;
      }
      var perRow = Math.min(fields.length, f.t.w >= 7 ? 4 : 3);
      for (var i = 0; i < fields.length; i += perRow) {
        var chunk = fields.slice(i, i + perRow);
        y = L.fieldRow(steps, a.x0, a.w * chunk.length / perRow, y, chunk);
      }
      y += 8;

      var total = cols.reduce(function (s, c) { return s + c.weight; }, 0);
      // a header too wide for its column goes on two lines, split at the middle space
      var heads = cols.map(function (c) {
        var cw = a.w * c.weight / total, n = c.name;
        if (n.length * 8.5 * 0.6 <= cw - 6 || n.indexOf(' ') < 0) return [n];
        var best = -1, mid = n.length / 2;
        for (var k = 0; k < n.length; k++) if (n[k] === ' ' && (best < 0 || Math.abs(k - mid) < Math.abs(best - mid))) best = k;
        return [n.slice(0, best), n.slice(best + 1)];
      });
      var two = heads.some(function (h) { return h.length > 1; });
      var headH = two ? 30 : 22, rowH = (a.y1 - y - headH) / rows;
      rowHeight = rowH;
      steps.push({ t: 'rect', x: a.x0, y: y, w: a.w, h: headH, line: 0, fill: 0.88 });
      var x = a.x0;
      cols.forEach(function (c, i) {
        var cw = a.w * c.weight / total;
        var h = heads[i], y0 = y + headH / 2 + 3 - (h.length - 1) * 5;
        h.forEach(function (ln, k) {
          steps.push({ t: 'text', x: x + cw / 2, y: y0 + k * 10, s: ln, size: 8.5, bold: true, align: 'center', maxW: cw - 6 });
        });
        if (i > 0) steps.push({ t: 'line', x1: x, y1: y, x2: x, y2: a.y1, w: 0.75 });
        x += cw;
      });
      steps.push({ t: 'line', x1: a.x0, y1: y + headH, x2: a.x1, y2: y + headH, w: 1 });
      for (var r = 1; r < rows; r++) {
        var ry = y + headH + r * rowH;
        steps.push({ t: 'line', x1: a.x0, y1: ry, x2: a.x1, y2: ry, w: 0.75, gray: 0.45 });
      }
      steps.push({ t: 'rect', x: a.x0, y: y, w: a.w, h: a.y1 - y, line: 1 });
      return steps;
    }

    var x = E.read(o, HOWTO);
    var book = L.assemble(f, {
      extras: x, author: x.author, title: title, subtitle: o.subtitle, owner: o.ownerLines, ownerFields: ['Name', 'Phone', 'Email', 'Dates covered'], kind: 'log-book', paper: o.paper
    }, body);
    book.rows = rows;
    if (rowHeight < 15) book.warnings.push('Rows are only ' + (rowHeight / 72).toFixed(2) + ' in high: hard to write in. Use fewer rows per page.');
    return book;
  }

  var api = { build: build, PRESETS: PRESETS, parseColumns: parseColumns };
  root.OceanLogbook = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
