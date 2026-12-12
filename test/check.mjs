// Builds log books, journals, puzzle books, coloring books, kids workbooks and kids activity books and checks each PDF against the KDP rules in shared/kdp.js.
// Run: node test/check.mjs      (sample PDFs land in test/out/)
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const here = path.dirname(fileURLToPath(import.meta.url));
const PDFLib = require('../vendor/pdf-lib.min.js');
const fontkit = require('../vendor/fontkit.umd.min.js');
const fonts = require('../vendor/inter-font.js');
const KDP = require('../shared/kdp.js');
const Render = require('../shared/render.js');
const Logbook = require('../logbook/logbook.js');
const Journal = require('../journal/journal.js');
const Puzzle = require('../puzzle/puzzle.js');
const Gen = require('../puzzle/generate.js');
const Coloring = require('../coloring/coloring.js');
const Workbook = require('../workbook/workbook.js');
const Glyphs = require('../workbook/glyphs.js');
const Activity = require('../activity/activity.js');
const zlib = require('node:zlib');

// A small PNG made here, so the "own pictures" path is tested without shipping picture files.
function png(w, h, alpha) {
  const ch = alpha ? 4 : 1, raw = Buffer.alloc((w * ch + 1) * h, alpha ? 0 : 255); // see-through background when alpha
  for (let y = 0; y < h; y++) { raw[y * (w * ch + 1)] = 0; for (let x = 0; x < w; x++) if ((x % 40 < 3) || (y % 40 < 3)) raw[y * (w * ch + 1) + 1 + x * ch + (alpha ? 3 : 0)] = alpha ? 255 : 0; }
  const crcT = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; crcT[n] = c >>> 0; }
  const crc = b => { let c = 0xFFFFFFFF; for (const v of b) c = crcT[(c ^ v) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([len, td, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = alpha ? 6 : 0;
  return new Uint8Array(Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
}

const out = path.join(here, 'out');
fs.mkdirSync(out, { recursive: true });
let failed = 0;
const ix0 = book => book.index.first;
const fail = (name, msg) => { failed++; console.log('FAIL ' + name + ': ' + msg); };

const cases = [];
for (const p of Logbook.PRESETS) cases.push({ ...p, trim: '6x9', pages: 120 });
for (const p of Journal.PRESETS) cases.push({ ...p, id: 'journal-' + p.id, maker: Journal, trim: '6x9', pages: 120 });
for (const st of Journal.STYLES) for (const trim of ['5x8', '8.5x11']) cases.push({ id: 'journal-' + st.id, maker: Journal, title: st.name, style: st.id, trim, pages: trim === '5x8' ? 24 : 590, weekStart: 'sun', spacing: 'narrow', prompts: ['One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven'] });
for (const p of Puzzle.PRESETS) for (const [trim, difficulty, seed] of [['6x9', 'medium', 11], ['5x8', 'easy', 12], ['8.5x11', 'hard', 13]]) cases.push({ ...p, id: 'puzzle-' + p.id + '-' + difficulty, maker: Puzzle, trim, difficulty, seed });
cases.push({ id: 'puzzle-few', maker: Puzzle, title: 'Tiny', type: 'wordsearch', seed: 5, trim: '6x9', lists: ['Pets: cat, dog, ox, hamster, a-very-long-word-that-cannot-fit-anywhere, cat', 'no title, just, some, words, here, okay'] });
cases.push({ id: 'puzzle-many', maker: Puzzle, title: 'Many', type: 'sudoku', count: 5000, seed: 6, trim: '8.5x11' });
cases.push({ id: 'puzzle-odd', maker: Puzzle, title: 'Odd', type: 'maze', count: 31, seed: 7, trim: '7x10', difficulty: 'hard' });
for (const p of Coloring.PRESETS.slice(0, 3)) for (const [trim, level, seed] of [['8.5x11', 'medium', 21], ['6x9', 'simple', 22], ['8x10', 'detailed', 23]]) cases.push({ ...p, id: 'coloring-' + p.id + '-' + level, maker: Coloring, trim, level, seed, count: 24 });
cases.push({ id: 'coloring-two-sided', maker: Coloring, title: 'Both sides', source: 'mix', count: 31, seed: 24, trim: '8.5x11', oneSided: false, border: true, pageNumbers: true, testPage: false });
cases.push({ id: 'coloring-many', maker: Coloring, title: 'Many', source: 'mandala', count: 5000, seed: 25, trim: '8.5x11', level: 'simple' });
cases.push({ id: 'coloring-own', maker: Coloring, title: 'Own pictures', source: 'own', trim: '8.5x11', border: true, images: [...Array(12)].map((_, i) => ({ name: 'page-' + (i + 1) + '.png', bytes: i === 1 ? png(300, 200, false) : i === 2 ? png(400, 900, true) : png(600, 800, false) })).concat([{ name: 'notes.txt', bytes: new Uint8Array(40) }]) });
Workbook.PRESETS.forEach((p, i) => cases.push({ ...p, id: 'workbook-' + p.id, maker: Workbook, trim: ['8.5x11', '6x9', '5x8'][i % 3], level: ['easy', 'medium', 'hard'][i % 3], seed: 31 + i, count: 30 }));
cases.push({ id: 'workbook-many', maker: Workbook, title: 'Many', type: 'add', level: 'hard', count: 5000, seed: 41, trim: '8.5x11' });
cases.push({ id: 'workbook-few-words', maker: Workbook, title: 'Few words', type: 'words', size: 'large', each: 1, trim: '5x8', words: 'cat, na\u00EFve, supercalifragilisticexpialidocious, dog, cat' });
cases.push({ id: 'workbook-small-letters', maker: Workbook, title: 'Small letters', type: 'letters', letterCase: 'lower', each: 4, size: 'small', trim: '5.5x8.5', pageNumbers: false });
cases.push({ id: 'workbook-to-ten', maker: Workbook, title: 'To ten', type: 'numbers', upto: 10, each: 1, size: 'medium', trim: '7x10' });
[['8.5x11', 'easy'], ['6x9', 'medium'], ['5x8', 'hard']].forEach(([trim, level], i) => cases.push({ ...Activity.PRESETS[0], id: 'activity-mix-' + level, maker: Activity, trim, level, seed: 51 + i, count: 48 }));
cases.push({ id: 'activity-some', maker: Activity, title: 'Some', activities: 'maze, dots, color', count: 30, seed: 54, trim: '7x10', answers: false, pageNumbers: false });
cases.push({ id: 'activity-many', maker: Activity, title: 'Many', count: 5000, seed: 55, trim: '8.5x11', level: 'medium', lists: Activity.PRESETS[0].lists });
cases.push({ id: 'activity-no-lists', maker: Activity, title: 'No lists', activities: ['wordsearch'], count: 20, seed: 56, trim: '8x10' });
cases.push({ id: 'activity-few', maker: Activity, title: 'Few', activities: 'sudoku pattern count lines', count: 3, seed: 57, trim: '5.5x8.5', level: 'hard' });
const full = { author: 'A Very Long Pen Name For An Author Of Many Books', year: 2026, about: ['First paragraph about the author, long enough to wrap over more than one line on a small page.', 'Second paragraph.'], alsoBy: ['Book one', 'Book two', 'Book three'] };
const bare = { copyrightPage: false, howTo: false, contentsPage: false, thanksPage: false };
cases.push({ ...Logbook.PRESETS[1], ...full, id: 'extras-full-log', trim: '5x8', pages: 24 });
cases.push({ ...Logbook.PRESETS[1], ...bare, id: 'extras-bare-log', trim: '6x9', pages: 24 });
cases.push({ ...Journal.PRESETS[3], ...full, howTo: ['My own how-to text.'], id: 'extras-full-journal', maker: Journal, trim: '8.5x11', pages: 50 });
cases.push({ ...Journal.PRESETS[5], ...bare, id: 'extras-bare-journal', maker: Journal, trim: '6x9', pages: 30 });
cases.push({ ...Puzzle.PRESETS[0], ...full, id: 'extras-full-puzzle', maker: Puzzle, trim: '5x8', count: 30, seed: 3 });
cases.push({ ...Puzzle.PRESETS[2], ...bare, id: 'extras-bare-puzzle', maker: Puzzle, trim: '6x9', count: 30, seed: 4 });
cases.push({ ...Coloring.PRESETS[0], ...full, id: 'extras-full-coloring', maker: Coloring, trim: '6x9', count: 12, seed: 26 });
cases.push({ ...Coloring.PRESETS[1], ...bare, id: 'extras-bare-coloring', maker: Coloring, trim: '8.5x11', count: 12, seed: 27 });
cases.push({ ...Workbook.PRESETS[0], ...full, id: 'extras-full-workbook', maker: Workbook, trim: '6x9' });
cases.push({ ...Workbook.PRESETS[5], ...bare, id: 'extras-bare-workbook', maker: Workbook, trim: '8.5x11', count: 30, seed: 42, answers: false });
cases.push({ ...Activity.PRESETS[0], ...full, id: 'extras-full-activity', maker: Activity, trim: '6x9', count: 20, seed: 58 });
cases.push({ ...Activity.PRESETS[0], ...bare, id: 'extras-bare-activity', maker: Activity, trim: '8.5x11', count: 30, seed: 59 });
cases.push({ ...Logbook.PRESETS[1], trim: '8.5x11', pages: 200 });
cases.push({ ...Logbook.PRESETS[2], trim: '5x8', pages: 24 });
cases.push({ ...Logbook.PRESETS[3], trim: '8.5x11', pages: 9999 });   // must clamp to 590
cases.push({ ...Logbook.PRESETS[4], trim: '6x9', pages: 827 });       // must become even, widest gutter
cases.push({ id: 'long', title: 'The Extraordinarily Long Title Of A Very Specific Saltwater Kayak Fishing Log Book For Beginners', subtitle: 'A subtitle that also runs long enough to need more than a single line on the title page', fields: ['Date', 'Location', 'Weather', 'Tide', 'Moon', 'Partner'], columns: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'Notes | 3'], trim: '5x8', pages: 151, rows: 40 });

for (const c of cases) {
  const name = `${c.id} ${c.trim} ${c.pages || ''}`;
  const book = (c.maker || Logbook).build(c);
  const s = book.setup, t = s.trim;
  const { bytes, cut, seeThrough } = await Render.toPdf(book, { PDFLib, fontkit, fonts });
  if (seeThrough !== (c.id === 'coloring-own' ? 1 : 0)) fail(name, seeThrough + ' see-through pictures found');
  fs.writeFileSync(path.join(out, c.id + '-' + book.fileName), bytes);
  if (book.kind !== 'coloring' && book.pages.some((_, i) => i > 0 && Render.flat(book, i).length < 3)) fail(name, 'a page is almost empty');

  // 0a. coloring books: the right number of pictures; on one-sided books each is on a right-hand page with an empty back
  if (book.kind === 'coloring') {
    const pic = i => book.pages[i].some(o => o.t === 'path' || o.t === 'image');
    const at = book.pages.map((_, i) => i).filter(pic);
    if (at.length !== book.count) fail(name, `${at.length} pictures, expected ${book.count}`);
    if (book.oneSided && at.some(i => i % 2 || book.pages[i + 1].length)) fail(name, 'a picture is on a left-hand page or its back is not empty');
    let run = 0; book.pages.forEach((p, i) => { run = p.length ? 0 : run + 1; if (run > 2 && i < book.pages.length - 10) fail(name, 'more than two empty pages in a row'); });
    for (const i of at) for (const o of book.pages[i]) if (o.t === 'path' && (!/^[MLQCZ0-9 .\-]+$/.test(o.d) || o.w < KDP.MIN_LINE_PT)) fail(name, 'a drawing is broken or its line is too thin');
    if (c.id === 'coloring-own' && (book.count !== 12 || book.warnings.length !== 2)) fail(name, 'own pictures: expected 12 pictures and 2 warnings, got ' + book.count + ' and ' + book.warnings.length);
  }

  // 0c. workbooks: every printed answer is right, every letter can be drawn, tracing pages have dashed letters
  if (book.kind === 'workbook') {
    if (book.pages.length !== s.pages) fail(name, 'page count mismatch');
    if (book.trace) {
      if (Glyphs.missing('ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789').length) fail(name, 'a letter or number has no drawing');
      const paths = Render.flat(book, ix0(book)).filter(o => o.t === 'path');
      if (!paths.some(o => o.dash) || !paths.some(o => !o.dash)) fail(name, 'the first practice page needs solid and dashed letters');
      for (const p of book.pages) for (const o of p) if (o.t === 'path' && (!/^[MLCZ0-9 .\-]+$/.test(o.d) || o.w < KDP.MIN_LINE_PT)) fail(name, 'a letter is broken or its line is too thin');
      if (c.id === 'workbook-few-words' && (book.count !== 2 || book.warnings.length !== 3)) fail(name, 'few words: expected 2 words and 3 warnings, got ' + book.count + ' and ' + book.warnings.length);
    } else {
      if (book.problems.length !== book.count || book.problems.some(l => l.length !== book.per)) fail(name, 'wrong number of problems');
      for (const l of book.problems) for (const p of l) {
        const right = p.op === 'add' ? p.a + p.b : p.op === 'subtract' ? p.a - p.b : p.op === 'multiply' ? p.a * p.b : p.a / p.b;
        if (p.ans !== right || !Number.isInteger(right) || right < 0 || p.a > 144 || (p.op === 'add' && right > 100)) fail(name, 'a problem or its answer is wrong: ' + JSON.stringify(p));
      }
      const key = book.index.answers == null ? '' : book.pages.slice(book.index.answers).flatMap(p => p.filter(o => o.t === 'text').map(o => o.s)).join('|');
      if (book.answers && !key.includes('|1) ' + book.problems[0][0].ans + '|')) fail(name, 'the answer pages do not print the answers');
      if (!book.answers && book.index.answers != null) fail(name, 'answers switched off but still there');
      if (c.id === 'workbook-many' && (book.count >= 5000 || !book.warnings.length)) fail(name, 'too many practice pages were not cut');
    }
  }

  // 0d. activity books: every answer is right, the kinds take turns, the answers are printed
  if (book.kind === 'activity') {
    if (book.pages.length !== s.pages || book.acts.length !== book.count) fail(name, 'page or activity count mismatch');
    if (book.activities.length > 2 && book.acts.some((it, i) => i && it.kind === book.acts[i - 1].kind)) fail(name, 'the same activity twice in a row');
    for (const it of book.acts) {
      const page = book.pages[it.page - 1], A = it.answer;
      if (it.kind === 'maze') {
        const n = A.cols * A.rows; let ok = A.path[0] === 0 && A.path[A.path.length - 1] === n - 1;
        for (let i = 1; i < A.path.length; i++) {
          const a = A.path[i - 1], b = A.path[i];
          if (!(b === a + 1 ? !A.right[a] : b === a - 1 ? !A.right[b] : b === a + A.cols ? !A.down[a] : b === a - A.cols ? !A.down[b] : false)) ok = false;
        }
        if (!ok) fail(name, it.label + ': the solution walks through a wall');
      } else if (it.kind === 'wordsearch') {
        for (const p of A.placed) { let w = ''; for (let i = 0; i < p.len; i++) w += A.grid[(p.r + p.dr * i) * A.size + p.c + p.dc * i]; if (w !== p.letters) fail(name, it.label + ': a word is not where the solution says'); }
        if (A.placed.length < 3) fail(name, it.label + ': fewer than 3 words');
      } else if (it.kind === 'sudoku') {
        for (const sd of A) {
          if (Activity.solve4(sd.puzzle.slice(), 2) !== 1) fail(name, it.label + ': not exactly one solution');
          if (sd.puzzle.some((v, i) => v && v !== sd.solution[i]) || sd.solution.some(v => v < 1 || v > 4)) fail(name, it.label + ': the printed solution is wrong');
          for (let i = 0; i < 4; i++) if (new Set(sd.solution.slice(i * 4, i * 4 + 4)).size !== 4 || new Set([0, 1, 2, 3].map(k => sd.solution[k * 4 + i])).size !== 4) fail(name, it.label + ': a row or column repeats a number');
        }
      } else if (it.kind === 'count') {
        const rows = page.filter(o => o.t === 'path').map(o => (o.d.match(/Z/g) || []).length);
        if (rows.length !== A.length || rows.some((k, i) => A[i] !== (i + 1) + ') ' + k)) fail(name, it.label + ': a count is wrong');
      } else if (it.kind === 'dots') {
        if (page.filter(o => o.t === 'dot').length !== A.pts.length || A.pts.length < 5) fail(name, it.label + ': dots and numbers do not match');
      } else if (it.kind === 'pattern') {
        if (!A.length || A.some(l => !/^\d+\) \w+, \w+$/.test(l))) fail(name, it.label + ': no answer');
      } else if (A) fail(name, it.label + ': an answer that should not be there');
    }
    const printed = book.index.answers == null ? '' : book.pages.slice(book.index.answers).flatMap(p => p.filter(o => o.t === 'text').map(o => o.s)).join('|');
    for (const it of book.acts) if (book.answers && it.answer && !printed.includes(it.label)) fail(name, it.label + ': its answer is not printed');
    if (!book.answers && book.index.answers != null) fail(name, 'answers switched off but still there');
    if (c.id === 'activity-no-lists' && (book.activities.includes('wordsearch') || !book.warnings.length)) fail(name, 'word search without lists was not left out');
    if (c.id === 'activity-many' && (book.count !== Activity.MAX_PAGES || !book.warnings.length)) fail(name, 'too many pages were not cut');
    if (c.id === 'activity-few' && !book.warnings.some(w => w.includes('short'))) fail(name, 'a short book gave no warning');
  }

  // 0. puzzles: every answer in the book is right
  for (const it of book.items || []) {
    if (book.type === 'sudoku') {
      if (Gen.sudokuSolve(it.puzzle.slice(), 2) !== 1) fail(name, 'a sudoku does not have exactly one solution');
      const full = it.puzzle.slice(); Gen.sudokuSolve(full, 1, () => 0.5);
      if (full.join('') !== it.solution.join('')) fail(name, 'a printed sudoku solution is wrong');
    } else if (book.type === 'wordsearch') {
      for (const p of it.placed) {
        let s = ''; for (let i = 0; i < p.len; i++) s += it.grid[(p.r + p.dr * i) * it.size + p.c + p.dc * i];
        if (s !== p.letters) fail(name, 'word ' + p.show + ' is not where the solution says');
      }
      if (it.grid.some(ch => !/^[A-Z]$/.test(ch))) fail(name, 'a word search square is empty');
    } else if (book.type === 'maze') {
      const n = it.cols * it.rows; let ok = it.path[0] === 0 && it.path[it.path.length - 1] === n - 1;
      for (let i = 1; i < it.path.length; i++) {
        const a = it.path[i - 1], b = it.path[i];
        const open = b === a + 1 ? !it.right[a] : b === a - 1 ? !it.right[b] : b === a + it.cols ? !it.down[a] : b === a - it.cols ? !it.down[b] : false;
        if (!open) ok = false;
      }
      if (!ok) fail(name, 'a maze solution walks through a wall');
    }
  }
  if (book.items && (book.items.length !== book.count || book.pages.length !== book.setup.pages)) fail(name, 'puzzle or page count mismatch');

  // 0b. the extra pages are where the book says, and switched-off ones are gone
  const ix = book.index || {};
  if (c.id.startsWith('extras-bare') && (ix.copyright != null || ix.howto != null || ix.contents != null || ix.last != null)) fail(name, 'a switched-off page is still there');
  if (c.id.startsWith('extras-full')) {
    const end = book.pages.length - (book.kind === 'coloring' ? 2 : 1); // a coloring book may close with one empty page to stay even
    if (ix.copyright !== 1 || ix.last < end || ix.howto == null) fail(name, 'an extra page is missing');
    const words = i => Render.flat(book, i).filter(o => o.t === 'text').map(o => o.s).join(' ');
    if (!words(0).includes(c.author) || !words(1).includes('2026') || !words(ix.last).includes('Book three')) fail(name, 'author, year or book list is not printed');
  }

  // 1. page count: even, 24..max for the trim
  if (s.pages % 2 || s.pages < 24 || s.pages > t.maxPages) fail(name, 'page count ' + s.pages);
  const pdf = await PDFLib.PDFDocument.load(bytes);
  if (pdf.getPageCount() !== s.pages) fail(name, `PDF has ${pdf.getPageCount()} pages, expected ${s.pages}`);

  // 2. every page is exactly the trim size (no bleed)
  for (const pg of pdf.getPages()) {
    const { width, height } = pg.getSize();
    if (Math.abs(width - t.w * 72) > 0.01 || Math.abs(height - t.h * 72) > 0.01) { fail(name, `page size ${width}x${height}`); break; }
  }

  // 3. nothing inside KDP's minimum margins; line weight and font size at or above the minimum
  const gut = KDP.minGutter(s.pages) * 72, edge = 0.25 * 72, W = t.w * 72, H = t.h * 72;
  book.pages.forEach((_, i) => {
    const steps = Render.flat(book, i);
    const right = i % 2 === 0;
    const minX = right ? gut : edge, maxX = W - (right ? edge : gut);
    for (const o of steps) {
      const xs = o.t === 'path' ? [o.box[0], o.box[2]] : o.t === 'line' ? [o.x1, o.x2] : o.t === 'rect' || o.t === 'image' ? [o.x, o.x + o.w] : o.t === 'dot' ? [o.x - o.r, o.x + o.r] : [o.x];
      const ys = o.t === 'path' ? [o.box[1], o.box[3]] : o.t === 'line' ? [o.y1, o.y2] : o.t === 'rect' || o.t === 'image' ? [o.y, o.y + o.h] : o.t === 'dot' ? [o.y - o.r, o.y + o.r] : [o.y - o.size, o.y];
      if (Math.min(...xs) < minX - 0.01 || Math.max(...xs) > maxX + 0.01 || Math.min(...ys) < edge - 0.01 || Math.max(...ys) > H - edge + 0.01) {
        fail(name, `page ${i + 1}: ${o.t} outside the margins`); return;
      }
      if (o.t === 'text' && o.size < KDP.MIN_FONT_PT) { fail(name, 'font under 7 pt'); return; }
    }
  });

  // 4. both fonts are embedded in the file
  let embedded = 0;
  for (const [, obj] of pdf.context.enumerateIndirectObjects()) {
    if (obj instanceof PDFLib.PDFDict && obj.has(PDFLib.PDFName.of('FontFile2'))) embedded++;
  }
  if (embedded < 2) fail(name, 'fonts not embedded (' + embedded + ')');

  console.log(`ok   ${name} -> ${s.pages} pages, ${(bytes.length / 1024).toFixed(0)} KB, gutter ${book.margins.inside} in` +
    (cut.length ? `, CUT TEXT: ${[...new Set(cut)].join(' / ')}` : '') + (book.warnings.length ? `, warning: ${book.warnings[0]}` : ''));
}
console.log(failed ? `\n${failed} check(s) FAILED` : '\nAll checks passed');
process.exit(failed ? 1 : 0);
