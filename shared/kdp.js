/* KDP paperback print rules shared by every book maker.
   Numbers read on 2026-12-11 from KDP Help:
   - Set Trim Size, Bleed, and Margins: https://kdp.amazon.com/en_US/help/topic/GVBQ3CMEQW3W2VL6
   - Paperback Submission Guidelines:   https://kdp.amazon.com/en_US/help/topic/G201857950
   All sizes in inches unless a name ends in Pt (1 inch = 72 pt). */
(function (root) {
  'use strict';

  // Black ink, white paper page limits per trim size.
  var TRIMS = [
    { id: '6x9', label: '6 x 9 in', w: 6, h: 9, maxPages: 828 },
    { id: '8.5x11', label: '8.5 x 11 in', w: 8.5, h: 11, maxPages: 590 },
    { id: '5x8', label: '5 x 8 in', w: 5, h: 8, maxPages: 828 },
    { id: '5.5x8.5', label: '5.5 x 8.5 in', w: 5.5, h: 8.5, maxPages: 828 },
    { id: '7x10', label: '7 x 10 in', w: 7, h: 10, maxPages: 828 },
    { id: '8x10', label: '8 x 10 in', w: 8, h: 10, maxPages: 828 }
  ];
  var MIN_PAGES = 24;
  var MIN_FONT_PT = 7;      // KDP minimum font size
  var MIN_LINE_PT = 0.75;   // KDP minimum line weight
  var BLEED = 0.125;
  var SPINE_PER_PAGE = { white: 0.002252, cream: 0.0025 };

  function trim(id) {
    for (var i = 0; i < TRIMS.length; i++) if (TRIMS[i].id === id) return TRIMS[i];
    return TRIMS[0];
  }

  // KDP minimum inside (gutter) margin for a page count.
  function minGutter(pages) {
    if (pages <= 150) return 0.375;
    if (pages <= 300) return 0.5;
    if (pages <= 500) return 0.625;
    if (pages <= 700) return 0.75;
    return 0.875;
  }

  // Page count KDP will accept: at least 24, no more than the trim allows, even.
  function fixPages(n, trimId) {
    var t = trim(trimId);
    n = Math.round(Number(n) || 0);
    if (n < MIN_PAGES) n = MIN_PAGES;
    if (n % 2) n += 1;
    if (n > t.maxPages) n = t.maxPages - (t.maxPages % 2);
    return n;
  }

  // Margins we lay out with (no bleed). KDP minimum is 0.25 outside/top/bottom;
  // we keep a little more so nothing sits on the limit in KDP's previewer.
  function margins(pages) {
    return { inside: minGutter(pages) + 0.125, outside: 0.375, top: 0.45, bottom: 0.45 };
  }

  // Everything the customer types into KDP and needs for the cover.
  function setup(trimId, pages, paper) {
    var t = trim(trimId);
    var spine = pages * (SPINE_PER_PAGE[paper] || SPINE_PER_PAGE.white);
    return {
      trim: t, pages: pages, bleed: 'No Bleed', paper: paper || 'white',
      minGutter: minGutter(pages),
      spine: spine,
      coverW: BLEED + t.w + spine + t.w + BLEED,
      coverH: BLEED + t.h + BLEED
    };
  }

  var api = {
    TRIMS: TRIMS, MIN_PAGES: MIN_PAGES, MIN_FONT_PT: MIN_FONT_PT, MIN_LINE_PT: MIN_LINE_PT,
    trim: trim, minGutter: minGutter, fixPages: fixPages, margins: margins, setup: setup
  };
  root.OceanKDP = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
