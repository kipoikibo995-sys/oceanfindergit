/* The part of the command line every make-*.js shares: read the options, write the PDF, print JSON.
   Exit code 0 = PDF written and nothing to fix, 2 = PDF written but read "warnings", 1 = no PDF. */
'use strict';
const fs = require('fs');
const path = require('path');
const PDFLib = require('../vendor/pdf-lib.min.js');
const fontkit = require('../vendor/fontkit.umd.min.js');
const fonts = require('../vendor/inter-font.js');
const KDP = require('./kdp.js');
const Render = require('./render.js');

const COMMON = ['title', 'subtitle', 'preset', 'trim', 'pages', 'out'];
const FLAGS = ['help', 'no-numbers', 'no-owner'];
const PAGES_HELP = '  --pages      24 to 828 (590 for 8.5x11), made even   (default 120)';
const COMMON_HELP = `  --title      book title
  --subtitle   line under the title on the title page
  --trim       ${KDP.TRIMS.map(t => t.id).join(', ')}   (default 6x9)
  --no-numbers no page numbers        --no-owner   no "This book belongs to" lines
  --out        folder or .pdf file to write   (default: current folder)`;

function parse(argv, flags) {
  const o = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) throw new Error('Unexpected "' + a + '". Put values with spaces in quotes.');
    const k = a.slice(2);
    if (flags.includes(k)) { o[k] = true; continue; }
    if (i + 1 >= argv.length) throw new Error('--' + k + ' needs a value.');
    o[k] = argv[++i];
  }
  return o;
}
const list = v => String(v == null ? '' : v).split(';').map(s => s.trim()).filter(Boolean);

/* spec: { help, options: [extra option names], flags: [extra flags], presets, page: 'logbook/index.html',
           build(options) -> book, fill(a, o) -> extra warnings (reads the maker's own options into o),
           query(o, book) -> the maker's own link values } */
async function run(spec) {
  try {
    const flags = FLAGS.concat(spec.flags || []);
    const a = parse(process.argv.slice(2), flags);
    if (a.help || !Object.keys(a).length) { console.log(spec.help + '\n' + (spec.noPages ? '' : PAGES_HELP + '\n') + COMMON_HELP); process.exit(0); }
    const known = COMMON.concat(flags, spec.options);
    const bad = Object.keys(a).filter(k => !known.includes(k));
    if (bad.length) throw new Error('Unknown option --' + bad[0] + '. Run with --help.');

    let o = {};
    if (a.preset) {
      const p = spec.presets.find(x => x.id === a.preset);
      if (!p) throw new Error('Unknown preset "' + a.preset + '". Use one of: ' + spec.presets.map(x => x.id).join(', '));
      o = JSON.parse(JSON.stringify(p));
      delete o.id; delete o.name;
    }
    if (spec.noPages && a.pages) throw new Error('--pages is not used here: the page count comes from the number of puzzles.');
    if (a.title != null) o.title = a.title;
    if (a.subtitle != null) o.subtitle = a.subtitle;
    if (!o.title) throw new Error('--title is missing.');
    if (a.trim && !KDP.TRIMS.some(t => t.id === a.trim)) throw new Error('Unknown trim "' + a.trim + '". Use one of: ' + KDP.TRIMS.map(t => t.id).join(', '));
    o.trim = a.trim || '6x9';
    o.pages = a.pages ? parseInt(a.pages, 10) : 120;
    if (a.pages && !(o.pages > 0)) throw new Error('--pages must be a number.');
    o.pageNumbers = !a['no-numbers'];
    o.ownerLines = !a['no-owner'];
    const warnings = spec.fill(a, o) || [];

    const book = spec.build(o);
    const res = await Render.toPdf(book, { PDFLib, fontkit, fonts });
    const s = book.setup;
    let file = path.resolve(a.out || '.');
    if (!/\.pdf$/i.test(file)) file = path.join(file, book.fileName);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, res.bytes);

    book.warnings.forEach(w => warnings.push(w));
    if (a.pages && s.pages !== o.pages) warnings.push('Page count changed from ' + o.pages + ' to ' + s.pages + ' (KDP: 24 to ' + s.trim.maxPages + ' for this size, even).');
    res.cut.forEach(c => warnings.push('"' + c + '" does not fit and is cut. Shorten it or give it more room.'));

    // The same book opened in the web page, for the customer to look at and change.
    const q = new URLSearchParams(Object.assign({ title: o.title, subtitle: o.subtitle || '' }, spec.query(o, book), { trim: s.trim.id }, spec.noPages ? {} : { pages: String(s.pages) }));
    const n = v => Number(v.toFixed(3));
    console.log(JSON.stringify(Object.assign({
      ok: true, file, pages: s.pages, trim: s.trim.label, sizeKB: Math.round(res.bytes.length / 1024) }, spec.report ? spec.report(o, book) : {}, {
      kdp: { interior: 'Black & white interior, white paper', trimSize: s.trim.label, bleed: 'No Bleed', pageCount: s.pages, spineWidthIn: n(s.spine), fullCoverIn: n(s.coverW) + ' x ' + n(s.coverH) },
      warnings: [...new Set(warnings)], link: spec.page + '?' + q.toString()
    }), null, 2));
    process.exit(warnings.length ? 2 : 0);
  } catch (err) {
    console.log(JSON.stringify({ ok: false, error: err.message }, null, 2));
    process.exit(1);
  }
}

module.exports = { run, list };
