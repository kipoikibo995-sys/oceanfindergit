# Book Makers (OceanFinder upsell)

Small web tools that make print-ready KDP paperback interiors. One kind of book at a time.

| Kind | State |
|---|---|
| Log books | ready (`logbook/`) |
| Journals & planners, puzzle & activity, coloring, kids workbooks, kids activity | not built yet |

## What the customer gets
A PDF interior that follows KDP's paperback rules: exact trim size (no bleed), mirrored margins with the
gutter KDP asks for at that page count, an even page count between 24 and the limit of the trim size,
embedded fonts, lines of 0.75 pt or more, text of 7 pt or more. The page also shows what to type into KDP
(trim size, bleed, page count) and the spine width and full cover size for the cover.

It does not make the cover or the listing.

## Run it
Static files, no server code and no build step.
- On a computer: open `index.html` in a browser.
- Deploy: upload the whole folder to any static host (GitHub Pages, Netlify, Vercel, cPanel).

## Make a log book with one command (for the AI team)
```
node make-logbook.js --title "Kayak Fishing Log Book" --fields "Date;Launch site" --columns "Time;Species|2;Notes|3" --out "<folder>"
```
Writes the PDF, prints JSON (file, KDP values, warnings, the link that opens the same book in the web page).
Needs Node.js only, nothing to install. How to choose fields and columns: `TEAM-GUIDE.md`.

## Open a log book already filled in (for the OceanFinder office)
```
logbook/index.html?title=Kayak Fishing Log Book&subtitle=...&fields=Date;Launch site&columns=Time;Species|2;Notes|3&trim=6x9&pages=120&rows=18
```
`fields` and `columns` are separated by `;`. `|3` makes a column three times wider. `preset=fishing` starts from a built-in layout
(blank, fishing, workout, mileage, bp, reading, visitor, expense, inventory). Encode the values as a URL.

## Check
```
node test/check.mjs
```
Builds 14 log books into `test/out/` and checks page count, page size, margins, font size and embedded fonts.
`test/preview.html` shows the first three pages side by side.

## Files
- `shared/kdp.js`: KDP trim sizes, page limits, gutter table, spine formula. Read on 2026-12-11 from
  https://kdp.amazon.com/en_US/help/topic/GVBQ3CMEQW3W2VL6 and https://kdp.amazon.com/en_US/help/topic/G201857950
- `shared/render.js`: turns pages into a PDF (pdf-lib) or a canvas preview. Every new maker reuses it.
- `logbook/logbook.js`: lays out the log book pages.
- `vendor/`: pdf-lib and fontkit (MIT), Inter font (SIL OFL 1.1). Licences are in the folder.

## Notes
- Independent tool, not affiliated with or endorsed by Amazon. KDP is a trademark of Amazon.com, Inc.
- KDP can change its rules: the customer should always look at KDP's Print Previewer before publishing.
- Not yet uploaded to a real KDP account: the first real upload is still to do.
