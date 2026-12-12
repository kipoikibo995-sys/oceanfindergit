#!/usr/bin/env node
/* Makes a kids activity book interior PDF from the command line (same engine as the web page).

   node make-activity.js --title "Ocean Activity Book for Kids" --count 60 --level easy --lists-file "<lists.txt>" --out "<folder>"
   node make-activity.js --title "Mazes and Dot to Dots" --activities "maze, dots, color" --count 50 --out "<folder>"

   Prints one JSON object: { ok, file, pages, activityPages, activities, seed, kdp, warnings, link }.
   Exit code 0 = PDF written and nothing to fix, 2 = PDF written but read "warnings", 1 = no PDF. */
'use strict';
const fs = require('fs');
const { run } = require('./shared/cli.js');
const Activity = require('./activity/activity.js');

const ids = Activity.KINDS.map(k => k.id);

run({
  page: 'activity/index.html',
  presets: Activity.PRESETS,
  options: ['activities', 'level', 'count', 'lists', 'lists-file', 'seed'],
  flags: ['no-answers'],
  noPages: true,
  trim: '8.5x11',
  build: Activity.build,
  help: `Usage: node make-activity.js --title "..." [options]
  --activities which kinds of page, separated by commas   (default: all)
               ${ids.join(', ')}
  --level      ${Activity.LEVELS.join(', ')}   (default easy: bigger and fewer; hard: smaller and more)
  --count      how many activity pages   (default 60; ${Activity.MAX_PAGES} at most). The kinds take turns.
  --lists      word search: one puzzle per list, lists separated by ;   "Animals: lion, tiger, zebra; Fruits: apple, pear, plum"
  --lists-file word search: a text file with one "Title: word, word, word" per line   (default: 20 ready lists)
  --seed       a number; the same seed makes the same book again   (default: a new one each run)
  --no-answers leave out the answers at the back
  The page count is worked out from the activity pages (plus the answers).`,
  fill(a, o) {
    if (!o.lists) o.lists = Activity.PRESETS[0].lists;
    if (a.activities != null) {
      const want = a.activities.split(/[\s,;]+/).filter(Boolean), bad = want.filter(w => !ids.includes(w.toLowerCase()));
      if (bad.length || !want.length) throw new Error('Unknown activity "' + (bad[0] || '') + '". Use: ' + ids.join(', '));
      o.activities = want;
    }
    if (a.level != null) { if (!Activity.LEVELS.includes(a.level)) throw new Error('--level is ' + Activity.LEVELS.join(', ') + '.'); o.level = a.level; }
    if (a.count != null) { o.count = parseInt(a.count, 10); if (!(o.count > 0)) throw new Error('--count must be a number.'); }
    if (a['lists-file'] != null) {
      if (!fs.existsSync(a['lists-file'])) throw new Error('--lists-file not found: ' + a['lists-file']);
      o.lists = fs.readFileSync(a['lists-file'], 'utf8').replace(/^﻿/, '').split(/\r?\n/);
    } else if (a.lists != null) o.lists = a.lists.split(';');
    o.seed = a.seed != null ? parseInt(a.seed, 10) : (Date.now() % 2147483647) + 1;
    if (!(o.seed > 0)) throw new Error('--seed must be a number above 0.');
    o.answers = !a['no-answers'];
    o.ownLists = a.lists != null || a['lists-file'] != null;
    return [];
  },
  report(o, book) { return { activityPages: book.count, activities: book.activities, seed: book.seed }; },
  query(o, book) {
    const q = { activities: book.activities.join(','), level: book.level, count: String(book.count), seed: String(book.seed) };
    if (o.ownLists) q.lists = o.lists.map(s => String(s).trim()).filter(Boolean).join(';');
    if (!book.answers) q.answers = '0';
    return q;
  }
});
