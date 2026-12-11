/* Journal & planner maker: a title page, then one page style repeated.
   Styles: lined, dotted, grid, prompts, daily, weekly, monthly.
   build(options) returns a book for shared/render.js. */
(function (root) {
  'use strict';
  var need = function (name, file) { return root[name] || (typeof require !== 'undefined' ? require(file) : null); };
  var L = need('OceanLayout', '../shared/layout.js');
  var E = need('OceanExtras', '../shared/extras.js');
  var UNDATED = 'The pages have no dates printed on them: write the date yourself and start whenever you like. A missed day leaves no empty page.';
  var HOWTO = {
    lined: [], dotted: [], grid: [],
    prompts: ['Every page asks the same questions. Answer them in a few words or a few lines: there are no wrong answers.', 'Write the date at the top. If you miss a day, pick up where you left off.', 'Read back over old pages now and then. It shows how far you have come.'],
    daily: ['One page for one day. ' + UNDATED, 'Start with the three things that matter most, then block the hours for them in the schedule.', 'Tick off the to-do list as you go and move what is left to tomorrow.'],
    weekly: ['One page for one week. ' + UNDATED, 'On the first day, write the fixed appointments, then the two or three things the week is for.', 'Use the Notes box for what does not belong to a single day.'],
    monthly: ['One page for one month. ' + UNDATED, 'Write the day numbers in the squares to match the month, then add birthdays, deadlines and trips.', 'Use the Notes lines for goals and for what moves to the next month.']
  };

  var STYLES = [
    { id: 'lined', name: 'Lined pages' },
    { id: 'dotted', name: 'Dot grid' },
    { id: 'grid', name: 'Graph paper' },
    { id: 'prompts', name: 'Guided journal (your prompts)' },
    { id: 'daily', name: 'Daily planner' },
    { id: 'weekly', name: 'Weekly planner' },
    { id: 'monthly', name: 'Monthly planner' }
  ];
  var SPACING = { wide: 24.5, college: 20.5, narrow: 18 }; // points between lines
  var CELL = 14.173;                                       // 5 mm dot and graph spacing

  // Starting points only; the customer edits every word.
  var PRESETS = [
    { id: 'lined', name: 'Lined journal', title: 'My Journal', subtitle: '', style: 'lined', dateLine: true },
    { id: 'dotted', name: 'Dot grid notebook', title: 'Dot Grid Notebook', subtitle: '', style: 'dotted', dateLine: false },
    { id: 'grid', name: 'Graph paper notebook', title: 'Graph Paper Notebook', subtitle: '5 mm squares', style: 'grid', dateLine: false },
    { id: 'gratitude', name: 'Gratitude journal', title: 'Gratitude Journal', subtitle: 'A few minutes a day to notice what is good', style: 'prompts', dateLine: true, prompts: ['Today I am grateful for', 'What would make today great', 'Something good that happened today'] },
    { id: 'reflection', name: 'Evening reflection', title: 'Evening Reflection Journal', subtitle: 'Close the day with a clear head', style: 'prompts', dateLine: true, prompts: ['What went well today', 'What I learned', 'What I will do differently tomorrow', 'One thing I am looking forward to'] },
    { id: 'daily', name: 'Daily planner', title: 'Daily Planner', subtitle: 'Undated: start any day', style: 'daily' },
    { id: 'weekly', name: 'Weekly planner', title: 'Weekly Planner', subtitle: 'Undated: start any week', style: 'weekly' },
    { id: 'monthly', name: 'Monthly planner', title: 'Monthly Planner', subtitle: 'Undated: start any month', style: 'monthly' }
  ];
  var DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

  function hline(steps, x0, x1, y, gray) { steps.push({ t: 'line', x1: x0, y1: y, x2: x1, y2: y, w: 0.75, gray: gray == null ? 0.45 : gray }); }
  function label(steps, x, y, s, maxW) { steps.push({ t: 'text', x: x, y: y, s: s, size: 9, bold: true, maxW: maxW }); }
  // ruled lines from just under y to bottom; returns how many
  function rule(steps, x0, x1, y, bottom, gap) {
    var n = Math.floor((bottom - y) / gap);
    for (var i = 1; i <= n; i++) hline(steps, x0, x1, y + i * gap);
    return n;
  }

  var draw = {
    lined: function (a, o) {
      var steps = [], y = a.y0;
      if (o.dateLine) y = L.fieldRow(steps, a.x1 - a.w * 0.45, a.w * 0.45, y, ['Date']) + 2;
      rule(steps, a.x0, a.x1, y, a.y1, SPACING[o.spacing] || SPACING.wide);
      return steps;
    },
    dotted: function (a, o) {
      var steps = [], y = a.y0;
      if (o.dateLine) y = L.fieldRow(steps, a.x1 - a.w * 0.45, a.w * 0.45, y, ['Date']) + 8;
      var cols = Math.floor(a.w / CELL), rows = Math.floor((a.y1 - y) / CELL);
      var ox = a.x0 + (a.w - cols * CELL) / 2, oy = y + (a.y1 - y - rows * CELL) / 2;
      for (var r = 0; r <= rows; r++) for (var c = 0; c <= cols; c++) steps.push({ t: 'dot', x: ox + c * CELL, y: oy + r * CELL, r: 0.65, gray: 0.4 });
      return steps;
    },
    grid: function (a, o) {
      var steps = [], y = a.y0;
      if (o.dateLine) y = L.fieldRow(steps, a.x1 - a.w * 0.45, a.w * 0.45, y, ['Date']) + 8;
      var cols = Math.floor(a.w / CELL), rows = Math.floor((a.y1 - y) / CELL);
      var ox = a.x0 + (a.w - cols * CELL) / 2, oy = y + (a.y1 - y - rows * CELL) / 2;
      for (var r = 0; r <= rows; r++) hline(steps, ox, ox + cols * CELL, oy + r * CELL, 0.6);
      for (var c = 0; c <= cols; c++) steps.push({ t: 'line', x1: ox + c * CELL, y1: oy, x2: ox + c * CELL, y2: oy + rows * CELL, w: 0.75, gray: 0.6 });
      return steps;
    },
    prompts: function (a, o) {
      var steps = [], y = a.y0;
      if (o.dateLine) y = L.fieldRow(steps, a.x1 - a.w * 0.45, a.w * 0.45, y, ['Date']) + 6;
      var list = o.prompts.length ? o.prompts : ['Notes'];
      var block = (a.y1 - y) / list.length, gap = SPACING[o.spacing] || 22;
      list.forEach(function (p, i) {
        var by = y + i * block;
        steps.push({ t: 'text', x: a.x0, y: by + 13, s: p, size: 10, bold: true, maxW: a.w });
        rule(steps, a.x0, a.x1, by + 16, by + block - 4, gap);
      });
      return steps;
    },
    daily: function (a) {
      var steps = [], y = L.fieldRow(steps, a.x0, a.w, a.y0, ['Date', 'Day']) + 10;
      var gap = 14, lw = (a.w - gap) / 2, rx = a.x0 + lw + gap;
      // left: the day by the hour
      label(steps, a.x0, y + 9, 'Schedule', lw);
      var hours = 16, top = y + 14, rh = (a.y1 - top) / hours;
      for (var h = 0; h < hours; h++) {
        var hr = 6 + h, ly = top + (h + 1) * rh;
        steps.push({ t: 'text', x: a.x0, y: ly - 3, s: (hr % 12 || 12) + (hr < 12 ? ' AM' : ' PM'), size: 7.5, gray: 0.3 });
        hline(steps, a.x0 + 32, a.x0 + lw, ly);
      }
      // right: priorities, to-do list, notes
      label(steps, rx, y + 9, 'Top priorities', lw);
      for (var p = 1; p <= 3; p++) {
        steps.push({ t: 'text', x: rx, y: y + 12 + p * 22 - 3, s: p + '.', size: 9 });
        hline(steps, rx + 14, a.x1, y + 12 + p * 22);
      }
      var ty = y + 12 + 3 * 22 + 22, notesY = a.y0 + a.h * 0.7;
      label(steps, rx, ty + 9, 'To do', lw);
      for (var q = ty + 14 + 20; q <= notesY - 14; q += 20) {
        steps.push({ t: 'rect', x: rx, y: q - 9, w: 9, h: 9, line: 0.75 });
        hline(steps, rx + 15, a.x1, q);
      }
      label(steps, rx, notesY + 9, 'Notes', lw);
      rule(steps, rx, a.x1, notesY + 14, a.y1, 20);
      return steps;
    },
    weekly: function (a, o) {
      var steps = [], y = L.fieldRow(steps, a.x0, a.w * 0.55, a.y0, ['Week of']) + 8;
      var names = (o.weekStart === 'sun' ? ['Sunday'].concat(DAYS.slice(0, 6)) : DAYS).concat(['Notes']);
      var gap = 8, bw = (a.w - gap) / 2, bh = (a.y1 - y - gap * 3) / 4;
      names.forEach(function (n, i) {
        var bx = a.x0 + (i % 2) * (bw + gap), by = y + Math.floor(i / 2) * (bh + gap);
        steps.push({ t: 'rect', x: bx, y: by, w: bw, h: 18, line: 0, fill: 0.88 });
        steps.push({ t: 'text', x: bx + 6, y: by + 12.5, s: n, size: 9, bold: true, maxW: bw - 12 });
        var lines = Math.max(2, Math.floor((bh - 18) / 20)), lg = (bh - 18) / lines;
        for (var k = 1; k < lines; k++) hline(steps, bx + 6, bx + bw - 6, by + 18 + k * lg, 0.6);
        steps.push({ t: 'rect', x: bx, y: by, w: bw, h: bh, line: 0.75 });
      });
      return steps;
    },
    monthly: function (a, o) {
      var steps = [], y = L.fieldRow(steps, a.x0, a.w, a.y0, ['Month', 'Year']) + 8;
      var names = o.weekStart === 'sun' ? ['Sunday'].concat(DAYS.slice(0, 6)) : DAYS;
      var head = 18, gh = (a.y1 - y) * 0.72, cw = a.w / 7, ch = (gh - head) / 6;
      steps.push({ t: 'rect', x: a.x0, y: y, w: a.w, h: head, line: 0, fill: 0.88 });
      names.forEach(function (n, i) {
        steps.push({ t: 'text', x: a.x0 + (i + 0.5) * cw, y: y + 12.5, s: n.slice(0, 3), size: 8.5, bold: true, align: 'center', maxW: cw - 4 });
        if (i > 0) steps.push({ t: 'line', x1: a.x0 + i * cw, y1: y, x2: a.x0 + i * cw, y2: y + gh, w: 0.75 });
      });
      for (var r = 0; r < 6; r++) hline(steps, a.x0, a.x1, y + head + r * ch, r === 0 ? 0 : 0.45);
      steps.push({ t: 'rect', x: a.x0, y: y, w: a.w, h: gh, line: 1 });
      label(steps, a.x0, y + gh + 20, 'Notes', a.w);
      rule(steps, a.x0, a.x1, y + gh + 24, a.y1, 20);
      return steps;
    }
  };

  function build(o) {
    o = o || {};
    var f = L.frame(o);
    var style = draw[o.style] ? o.style : 'lined';
    var opt = {
      spacing: SPACING[o.spacing] ? o.spacing : (style === 'prompts' ? 'college' : 'wide'),
      dateLine: o.dateLine !== false && o.dateLine !== 'false',
      weekStart: o.weekStart === 'sun' ? 'sun' : 'mon',
      prompts: (o.prompts || []).map(function (p) { return String(p).trim(); }).filter(Boolean).slice(0, 6)
    };
    var title = String(o.title || 'Journal').trim();
    var x = E.read(o, HOWTO[style]);
    var book = L.assemble(f, {
      extras: x, author: x.author, title: title, subtitle: o.subtitle, owner: o.ownerLines, ownerFields: ['Name', 'Phone', 'Email'], kind: 'journal', paper: o.paper
    }, function (a) { return draw[style](a, opt); });
    book.style = style;
    if (style === 'prompts') {
      var a = f.area(1), block = (a.h - (opt.dateLine ? 28 : 0)) / Math.max(1, opt.prompts.length);
      if (block < 70) book.warnings.push('Each prompt gets only ' + (block / 72).toFixed(1) + ' in to write in. Use fewer prompts or a bigger trim size.');
      if ((o.prompts || []).filter(function (p) { return String(p).trim(); }).length > 6) book.warnings.push('Only the first 6 prompts were used.');
    }
    return book;
  }

  var api = { build: build, PRESETS: PRESETS, STYLES: STYLES };
  root.OceanJournal = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
