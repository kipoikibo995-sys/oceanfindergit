#!/usr/bin/env node
/* Makes a kids workbook interior PDF from the command line (same engine as the web page).

   node make-workbook.js --title "Alphabet Tracing Workbook" --type letters --out "<folder>"
   node make-workbook.js --title "Addition to 20" --type add --level medium --count 60 --out "<folder>"
   node make-workbook.js --title "My First Words" --type words --words "cat, dog, sun, mom, dad" --out "<folder>"

   Prints one JSON object: { ok, file, pages, practicePages, kdp, warnings, link }.
   Exit code 0 = PDF written and nothing to fix, 2 = PDF written but read "warnings", 1 = no PDF. */
'use strict';
const fs = require('fs');
const { run } = require('./shared/cli.js');
const Workbook = require('./workbook/workbook.js');

const types = Workbook.TYPES.map(t => t.id);
const tracing = id => Workbook.TYPES.find(t => t.id === id).trace;

run({
  page: 'workbook/index.html',
  presets: Workbook.PRESETS,
  options: ['type', 'size', 'each', 'case', 'upto', 'words', 'words-file', 'level', 'count', 'seed'],
  flags: ['no-answers'],
  noPages: true,
  trim: '8.5x11',
  build: Workbook.build,
  help: `Usage: node make-workbook.js --title "..." --type <type> [options]
  --type       ${types.join(', ')}
 Tracing (letters, numbers, words):
  --size       ${Workbook.SIZES.join(', ')}   how big the letters are   (default large; words medium)
  --each       letters, numbers: pages for each letter or number, 1 to 4   (default 2); words: 1 = two lines a word, 2 = four lines, ...
  --case       letters: both, upper, lower   (default both)
  --upto       numbers: 10 or 20   (default 20)
  --words      words: the words to trace, separated by commas   "cat, dog, sun"
  --words-file words: a text file with the words, one per line or separated by commas
 Math (add, subtract, multiply, divide, mixed):
  --level      ${Workbook.LEVELS.join(', ')}   (add: sums to 10 / 20 / 100; multiply and divide: tables to 5 / 10 / 12)
  --count      how many practice pages   (default 60; ${Workbook.MAX_PRACTICE} at most)
  --seed       a number; the same seed makes the same problems again   (default: a new one each run)
  --no-answers leave out the answers at the back
  --preset     start from: ${Workbook.PRESETS.map(p => p.id).join(', ')}
  The page count is worked out from the practice pages.`,
  fill(a, o) {
    if (a.type != null) {
      if (!types.includes(a.type)) throw new Error('Unknown type "' + a.type + '". Use one of: ' + types.join(', '));
      if (a.type !== o.type) { delete o.words; delete o.count; delete o.each; delete o.level; delete o.size; }
      o.type = a.type;
    }
    if (!o.type) throw new Error('--type is missing (or use --preset).');
    const trace = tracing(o.type);
    const only = (keys, when, what) => keys.forEach(k => { if (a[k] != null && !when) throw new Error('--' + k + ' goes with ' + what + '.'); });
    only(['size'], trace, 'letters, numbers and words');
    only(['each'], trace, 'letters, numbers and words');
    only(['case'], o.type === 'letters', '--type letters');
    only(['upto'], o.type === 'numbers', '--type numbers');
    only(['words', 'words-file'], o.type === 'words', '--type words');
    only(['level', 'count', 'seed', 'no-answers'], !trace, 'the math types');
    if (a.size != null) { if (!Workbook.SIZES.includes(a.size)) throw new Error('--size is ' + Workbook.SIZES.join(', ') + '.'); o.size = a.size; }
    if (!o.size && o.type === 'words') o.size = 'medium';
    if (a.each != null) { o.each = parseInt(a.each, 10); if (!(o.each >= 1 && o.each <= 4)) throw new Error('--each is 1 to 4.'); }
    if (a.case != null) { if (!['both', 'upper', 'lower'].includes(a.case)) throw new Error('--case is both, upper or lower.'); o.letterCase = a.case; }
    if (a.upto != null) { if (!['10', '20'].includes(a.upto)) throw new Error('--upto is 10 or 20.'); o.upto = Number(a.upto); }
    if (a['words-file'] != null) {
      if (!fs.existsSync(a['words-file'])) throw new Error('--words-file not found: ' + a['words-file']);
      o.words = fs.readFileSync(a['words-file'], 'utf8').replace(/^﻿/, '');
    } else if (a.words != null) o.words = a.words;
    if (o.type === 'words' && !Workbook.parseWords(o.words).length) throw new Error('Word tracing needs --words or --words-file.');
    if (a.level != null) { if (!Workbook.LEVELS.includes(a.level)) throw new Error('--level is ' + Workbook.LEVELS.join(', ') + '.'); o.level = a.level; }
    if (a.count != null) { o.count = parseInt(a.count, 10); if (!(o.count > 0)) throw new Error('--count must be a number.'); }
    if (!trace) {
      o.seed = a.seed != null ? parseInt(a.seed, 10) : (Date.now() % 2147483647) + 1;
      if (!(o.seed > 0)) throw new Error('--seed must be a number above 0.');
      o.answers = !a['no-answers'];
    }
    return [];
  },
  report(o, book) {
    return book.trace ? Object.assign({ practicePages: book.mainPages }, book.type === 'words' ? { words: book.count } : {})
      : { practicePages: book.count, problemsPerPage: book.per, seed: book.seed };
  },
  query(o, book) {
    const q = { type: book.type };
    if (book.trace) {
      q.size = book.size;
      if (book.type === 'letters') { q.each = String(o.each || 2); q.case = o.letterCase || 'both'; }
      if (book.type === 'numbers') { q.each = String(o.each || 2); q.upto = String(o.upto === 10 ? 10 : 20); }
      if (book.type === 'words') { q.each = String(o.each || 2); q.words = Workbook.parseWords(o.words).join(', '); }
    } else {
      q.level = book.level; q.count = String(book.count); q.seed = String(book.seed);
      if (!book.answers) q.answers = '0';
    }
    return q;
  }
});
