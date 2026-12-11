#!/usr/bin/env node
/* Makes a log book interior PDF from the command line (same engine as the web page).

   node make-logbook.js --title "Kayak Fishing Log Book" --subtitle "Every trip, catch and tide" \
     --fields "Date;Launch site;Weather" --columns "Time;Species|2;Length;Bait / Lure|2;Notes|3" \
     --trim 6x9 --pages 120 --out "C:/Users/me/Documents/OceanFinder/Kayak fishing"

   Prints one JSON object: { ok, file, pages, trim, kdp, warnings, link }.
   Exit code 0 = PDF written and nothing to fix, 2 = PDF written but read "warnings", 1 = no PDF. */
'use strict';
const fs = require('fs');
const path = require('path');
const PDFLib = require('./vendor/pdf-lib.min.js');
const fontkit = require('./vendor/fontkit.umd.min.js');
const fonts = require('./vendor/inter-font.js');
const KDP = require('./shared/kdp.js');
const Render = require('./shared/render.js');
const Logbook = require('./logbook/logbook.js');

const HELP = `Usage: node make-logbook.js --title "..." --columns "A;B|2;C" [options]
  --title      book title (title page and top of every page)
  --subtitle   line under the title on the title page
  --fields     lines to fill in at the top of each page, separated by ;   (max 8)
  --columns    table columns separated by ;   add |3 to make one 3 times wider   (max 12)
  --preset     start from: ${Logbook.PRESETS.map(p => p.id).join(', ')}
  --trim       ${KDP.TRIMS.map(t => t.id).join(', ')}   (default 6x9)
  --pages      24 to 828 (590 for 8.5x11), made even   (default 120)
  --rows       rows per page, 5 to 40   (default 18, or 24 on tall pages)
  --no-numbers no page numbers        --no-owner   no "This book belongs to" lines
  --out        folder or .pdf file to write   (default: current folder)`;

function args(argv) {
  const o = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) throw new Error('Unexpected "' + a + '". Put values with spaces in quotes.');
    const k = a.slice(2);
    if (k === 'help' || k === 'no-numbers' || k === 'no-owner') { o[k] = true; continue; }
    if (i + 1 >= argv.length) throw new Error('--' + k + ' needs a value.');
    o[k] = argv[++i];
  }
  return o;
}
const list = v => String(v).split(';').map(s => s.trim()).filter(Boolean);

async function main() {
  const a = args(process.argv.slice(2));
  if (a.help || !Object.keys(a).length) { console.log(HELP); return 0; }
  const known = ['title', 'subtitle', 'fields', 'columns', 'preset', 'trim', 'pages', 'rows', 'no-numbers', 'no-owner', 'out'];
  const bad = Object.keys(a).filter(k => !known.includes(k));
  if (bad.length) throw new Error('Unknown option --' + bad[0] + '. Run with --help.');

  let o = {};
  if (a.preset) {
    const p = Logbook.PRESETS.find(x => x.id === a.preset);
    if (!p) throw new Error('Unknown preset "' + a.preset + '". Use one of: ' + Logbook.PRESETS.map(x => x.id).join(', '));
    o = { title: p.title, subtitle: p.subtitle, fields: p.fields.slice(), columns: p.columns.slice() };
  }
  if (a.title != null) o.title = a.title;
  if (a.subtitle != null) o.subtitle = a.subtitle;
  if (a.fields != null) o.fields = list(a.fields);
  if (a.columns != null) o.columns = list(a.columns);
  if (!o.title) throw new Error('--title is missing.');
  if (!o.columns || !o.columns.length) throw new Error('--columns is missing (or use --preset).');
  if (a.trim && !KDP.TRIMS.some(t => t.id === a.trim)) throw new Error('Unknown trim "' + a.trim + '". Use one of: ' + KDP.TRIMS.map(t => t.id).join(', '));
  o.trim = a.trim || '6x9';
  o.pages = a.pages ? parseInt(a.pages, 10) : 120;
  if (a.rows) o.rows = parseInt(a.rows, 10);
  if (a.pages && !(o.pages > 0)) throw new Error('--pages must be a number.');
  if (a.rows && !(o.rows > 0)) throw new Error('--rows must be a number.');
  o.pageNumbers = !a['no-numbers'];
  o.ownerLines = !a['no-owner'];

  const book = Logbook.build(o);
  const res = await Render.toPdf(book, { PDFLib, fontkit, fonts });
  const s = book.setup;

  let file = path.resolve(a.out || '.');
  if (!/\.pdf$/i.test(file)) file = path.join(file, book.fileName);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, res.bytes);

  const warnings = book.warnings.slice();
  if (a.pages && s.pages !== o.pages) warnings.push('Page count changed from ' + o.pages + ' to ' + s.pages + ' (KDP: 24 to ' + s.trim.maxPages + ' for this size, even).');
  if (list(a.fields || '').length > 8) warnings.push('Only the first 8 fields were used.');
  if ((o.columns || []).length > 12) warnings.push('Only the first 12 columns were used.');
  [...new Set(res.cut)].forEach(c => warnings.push('"' + c + '" does not fit and is cut. Shorten it or give its column more width.'));

  // The same book opened in the web page, for the customer to look at and change.
  const q = new URLSearchParams({ title: o.title, subtitle: o.subtitle || '', fields: (o.fields || []).join(';'), columns: o.columns.join(';'), trim: s.trim.id, pages: String(s.pages), rows: String(book.rows) });
  const n = v => Number(v.toFixed(3));
  console.log(JSON.stringify({
    ok: true, file, pages: s.pages, trim: s.trim.label, rowsPerPage: book.rows, sizeKB: Math.round(res.bytes.length / 1024),
    kdp: { interior: 'Black & white interior, white paper', trimSize: s.trim.label, bleed: 'No Bleed', pageCount: s.pages, spineWidthIn: n(s.spine), fullCoverIn: n(s.coverW) + ' x ' + n(s.coverH) },
    warnings, link: 'logbook/index.html?' + q.toString()
  }, null, 2));
  return warnings.length ? 2 : 0;
}

main().then(code => process.exit(code), err => {
  console.log(JSON.stringify({ ok: false, error: err.message }, null, 2));
  process.exit(1);
});
