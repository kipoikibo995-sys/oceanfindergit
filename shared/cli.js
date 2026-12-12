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

const COMMON = ['title', 'subtitle', 'preset', 'trim', 'pages', 'out', 'author', 'year', 'how-to', 'about', 'also-by'];
const FLAGS = ['help', 'no-numbers', 'no-owner', 'no-copyright', 'no-how-to', 'no-contents', 'no-thanks'];
const PAGES_HELP = '  --pages      24 to 828 (590 for 8.5x11), made even   (default 120)';
const COMMON_HELP = `  --title      book title
  --subtitle   line under the title on the title page
  --trim       ${KDP.TRIMS.map(t => t.id).join(', ')}   (default 6x9; coloring books and workbooks 8.5x11)
  --no-numbers no page numbers        --no-owner   no "This book belongs to" lines
  --author     author or pen name: printed on the title page and the copyright page
  --year       copyright year   (default: this year)
  --how-to     your own text for the how-to page, paragraphs separated by |   (default: a ready text)
  --about      about the author, for the last page, paragraphs separated by |
  --also-by    the author's other books, for the last page, separated by ;
  --no-copyright  --no-how-to  --no-contents  --no-thanks   leave that page out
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
// the extra-page choices, in the form the web page reads
function extrasQuery(a) {
  const q = {};
  if (a.author) q.author = a.author;
  if (a.year) q.year = String(parseInt(a.year, 10));
  if (a['no-copyright']) q.copyright = '0';
  if (a['no-how-to']) q.howto = '0'; else if (a['how-to']) q.howTo = a['how-to'];
  if (a['no-contents']) q.contents = '0';
  if (a['no-thanks']) q.thanks = '0';
  if (a.about) q.about = a.about;
  if (a['also-by']) q.alsoBy = a['also-by'];
  return q;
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
    if (spec.noPages && a.pages) throw new Error('--pages is not used here: the page count comes from the number of puzzles, pictures, practice pages or activity pages.');
    if (a.title != null) o.title = a.title;
    if (a.subtitle != null) o.subtitle = a.subtitle;
    if (!o.title) throw new Error('--title is missing.');
    if (a.trim && !KDP.TRIMS.some(t => t.id === a.trim)) throw new Error('Unknown trim "' + a.trim + '". Use one of: ' + KDP.TRIMS.map(t => t.id).join(', '));
    o.trim = a.trim || spec.trim || o.trim || '6x9';
    o.pages = a.pages ? parseInt(a.pages, 10) : 120;
    if (a.pages && !(o.pages > 0)) throw new Error('--pages must be a number.');
    o.pageNumbers = !a['no-numbers'];
    o.ownerLines = !a['no-owner'];
    if (a.author != null) o.author = a.author;
    if (a.year != null) { o.year = parseInt(a.year, 10); if (!(o.year > 1900 && o.year < 2200)) throw new Error('--year must be a year, for example 2026.'); }
    o.copyrightPage = !a['no-copyright'];
    o.contentsPage = !a['no-contents'];
    o.thanksPage = !a['no-thanks'];
    o.howTo = a['no-how-to'] ? false : a['how-to'] != null ? a['how-to'].split('|') : undefined;
    if (a.about != null) o.about = a.about.split('|');
    if (a['also-by'] != null) o.alsoBy = a['also-by'].split(';');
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
    if (res.seeThrough) warnings.push(res.seeThrough + ' picture(s) have a see-through background. KDP flattens it when it prints: check those pages in KDP\'s Print Previewer, or save the pictures with a white background.');
    res.cut.forEach(c => warnings.push('"' + c + '" does not fit and is cut. Shorten it or give it more room.'));

    // The same book opened in the web page, for the customer to look at and change.
    const q = new URLSearchParams(Object.assign({ title: o.title, subtitle: o.subtitle || '' }, spec.query(o, book), { trim: s.trim.id }, spec.noPages ? {} : { pages: String(s.pages) }, extrasQuery(a)));
    const n = v => Number(v.toFixed(3));
    const has = book.index || {};
    const extraPages = ['copyright', 'contents', 'howto', 'last'].filter(k => has[k] != null).map(k => ({ copyright: 'copyright page', contents: 'contents', howto: 'how-to page', last: 'thank-you / about the author' })[k]);
    console.log(JSON.stringify(Object.assign({
      ok: true, file, pages: s.pages, trim: s.trim.label, sizeKB: Math.round(res.bytes.length / 1024) }, spec.report ? spec.report(o, book) : {}, {
      kdp: { interior: 'Black & white interior, white paper', trimSize: s.trim.label, bleed: 'No Bleed', pageCount: s.pages, spineWidthIn: n(s.spine), fullCoverIn: n(s.coverW) + ' x ' + n(s.coverH) },
      extraPages, warnings: [...new Set(warnings)], link: spec.page + '?' + q.toString()
    }), null, 2));
    process.exit(warnings.length ? 2 : 0);
  } catch (err) {
    console.log(JSON.stringify({ ok: false, error: err.message }, null, 2));
    process.exit(1);
  }
}

module.exports = { run, list };
