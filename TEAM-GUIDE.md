# Guide for the AI team: making a log book for the customer

You make the book with one command, check the answer, then open the web page so the customer can look and change it.
Do not fill in the web form by hand and do not click Download yourself: the save window is not visible to you.

## 1. Decide the book (from the niche the customer researched)
- **Title and subtitle**: use the customer's pick from the title ideas, or ask. Never use a brand, a character,
  a celebrity name or another author's title. If the trademark check flagged a word, leave it out.
- **Fields** (top of every page, filled in once per page): 1 to 3 short labels, the things that stay the same
  for the whole page. Examples: Date, Location, Weather, Vehicle, Week of.
- **Columns** (one row per entry): 4 to 7 on a 6x9 page, up to 9 on 8.5x11. Order them the way a person
  writes an entry: when, what, how much, notes last. Give text columns more width: `Notes|3`, `Description|4`.
  Number columns (Time, Weight, Amount) keep width 1.
- Keep every label short (one or two words). A long label is put on two lines; a label that still does not
  fit is cut and reported in `warnings`.
- **Trim**: `6x9` for most log books. `8.5x11` when there are 7 or more columns or the user writes a lot per row.
- **Pages**: 100 to 120 is usual. KDP needs 24 or more, and an even number.
- **Rows**: leave the default unless the customer asks. Fewer rows means more room to write.

## 2. Make the PDF
```
node make-logbook.js --title "Kayak Fishing Log Book" --subtitle "Every trip, catch and tide" --fields "Date;Launch site;Weather" --columns "Time;Species|2;Length;Weight;Bait / Lure|2;Notes|3" --trim 6x9 --pages 120 --out "<customer's niche folder>"
```
`--preset fishing` (blank, fishing, workout, mileage, bp, reading, visitor, expense, inventory) starts from a
ready layout; any option you add replaces that part. `node make-logbook.js --help` lists every option.

## 3. Read the answer (JSON)
- `ok: true` and exit code 0: the PDF is at `file`. Done.
- Exit code 2: the PDF was written, but `warnings` names something to fix (a cut label, rows too small, page
  count changed). Fix the options and run again; the file is replaced.
- `ok: false`, exit code 1: no PDF. `error` says which option is wrong.

## 4. Show the customer
- Open `link` from the answer (it is relative to this folder or to the site where it is deployed). The page
  shows the same book; the customer can change anything and download again.
- Tell the customer, from `kdp` in the answer: trim size, No Bleed, page count, black & white interior on
  white paper, and the spine width and full cover size for the cover.
- Say plainly: this is the interior only, the cover and the listing are separate; look at KDP's Print
  Previewer before publishing; nothing here promises sales.
