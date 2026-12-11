#!/usr/bin/env node
/* Makes a log book interior PDF from the command line (same engine as the web page).

   node make-logbook.js --title "Kayak Fishing Log Book" --subtitle "Every trip, catch and tide" \
     --fields "Date;Launch site;Weather" --columns "Time;Species|2;Length;Bait / Lure|2;Notes|3" \
     --trim 6x9 --pages 120 --out "C:/Users/me/Documents/OceanFinder/Kayak fishing"

   Prints one JSON object: { ok, file, pages, trim, kdp, warnings, link }.
   Exit code 0 = PDF written and nothing to fix, 2 = PDF written but read "warnings", 1 = no PDF. */
'use strict';
const { run, list } = require('./shared/cli.js');
const Logbook = require('./logbook/logbook.js');

run({
  page: 'logbook/index.html',
  presets: Logbook.PRESETS,
  options: ['fields', 'columns', 'rows'],
  build: Logbook.build,
  help: `Usage: node make-logbook.js --title "..." --columns "A;B|2;C" [options]
  --fields     lines to fill in at the top of each page, separated by ;   (max 8)
  --columns    table columns separated by ;   add |3 to make one 3 times wider   (max 12)
  --rows       rows per page, 5 to 40   (default 18, or 24 on tall pages)
  --preset     start from: ${Logbook.PRESETS.map(p => p.id).join(', ')}`,
  fill(a, o) {
    const warnings = [];
    if (a.fields != null) o.fields = list(a.fields);
    if (a.columns != null) o.columns = list(a.columns);
    if (!o.columns || !o.columns.length) throw new Error('--columns is missing (or use --preset).');
    if (a.rows) { o.rows = parseInt(a.rows, 10); if (!(o.rows > 0)) throw new Error('--rows must be a number.'); }
    if ((o.fields || []).length > 8) warnings.push('Only the first 8 fields were used.');
    if (o.columns.length > 12) warnings.push('Only the first 12 columns were used.');
    return warnings;
  },
  query(o, book) {
    return { fields: (o.fields || []).join(';'), columns: o.columns.join(';'), rows: String(book.rows) };
  }
});
