#!/usr/bin/env node
/* Makes a journal or planner interior PDF from the command line (same engine as the web page).

   node make-journal.js --title "Gratitude Journal for Nurses" --style prompts \
     --prompts "Today I am grateful for;A patient who made me smile;How I will rest tonight" \
     --trim 6x9 --pages 120 --out "C:/Users/me/Documents/OceanFinder/Nurse gratitude"

   Prints one JSON object: { ok, file, pages, trim, kdp, warnings, link }.
   Exit code 0 = PDF written and nothing to fix, 2 = PDF written but read "warnings", 1 = no PDF. */
'use strict';
const { run, list } = require('./shared/cli.js');
const Journal = require('./journal/journal.js');

const styles = Journal.STYLES.map(s => s.id);

run({
  page: 'journal/index.html',
  presets: Journal.PRESETS,
  options: ['style', 'prompts', 'spacing', 'week-start'],
  flags: ['no-date'],
  build: Journal.build,
  help: `Usage: node make-journal.js --title "..." --style <style> [options]
  --style      ${styles.join(', ')}
  --prompts    for --style prompts: the questions on each page, separated by ;   (max 6)
  --spacing    for lined and prompts: wide, college, narrow
  --week-start for weekly and monthly: mon or sun   (default mon)
  --no-date    no date line on lined, dotted, grid and prompts pages
  --preset     start from: ${Journal.PRESETS.map(p => p.id).join(', ')}`,
  fill(a, o) {
    if (a.style != null) {
      if (!styles.includes(a.style)) throw new Error('Unknown style "' + a.style + '". Use one of: ' + styles.join(', '));
      o.style = a.style;
    }
    if (!o.style) throw new Error('--style is missing (or use --preset).');
    if (a.prompts != null) o.prompts = list(a.prompts);
    if (o.style === 'prompts' && !(o.prompts || []).length) throw new Error('--style prompts needs --prompts "First question;Second question".');
    if (a.spacing != null) {
      if (!['wide', 'college', 'narrow'].includes(a.spacing)) throw new Error('--spacing is wide, college or narrow.');
      o.spacing = a.spacing;
    }
    if (a['week-start'] != null) {
      if (!['mon', 'sun'].includes(a['week-start'])) throw new Error('--week-start is mon or sun.');
      o.weekStart = a['week-start'];
    }
    if (a['no-date']) o.dateLine = false;
    return [];
  },
  query(o) {
    const q = { style: o.style };
    if (o.style === 'prompts') q.prompts = o.prompts.join(';');
    if (o.spacing) q.spacing = o.spacing;
    if (o.weekStart) q.weekStart = o.weekStart;
    if (o.dateLine === false) q.dateLine = '0';
    return q;
  }
});
