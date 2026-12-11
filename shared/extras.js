/* The pages around the book itself: copyright page, how-to page, contents, thank-you / about the author.
   Every maker uses the same ones. Each function returns the drawing steps of one page for an area. */
(function (root) {
  'use strict';
  var need = function (name, file) { return root[name] || (typeof require !== 'undefined' ? require(file) : null); };
  var L = need('OceanLayout', './layout.js');

  var lines = function (v) {
    return (Array.isArray(v) ? v : String(v == null ? '' : v).split(/\r?\n/)).map(function (s) { return String(s).trim(); }).filter(Boolean);
  };

  // What the customer chose, cleaned. howToDefault: the maker's own text, used when the customer wrote none.
  function read(o, howToDefault) {
    var year = parseInt(o.year, 10);
    return {
      author: String(o.author || '').trim().slice(0, 80),
      year: year > 1900 && year < 2200 ? year : new Date().getFullYear(),
      copyright: o.copyrightPage !== false,
      howTo: (o.howTo === false ? [] : o.howTo != null && lines(o.howTo).length ? lines(o.howTo) : lines(howToDefault)).slice(0, 12),
      contents: o.contentsPage !== false,
      thanks: o.thanksPage !== false,
      about: lines(o.about).slice(0, 8),
      alsoBy: lines(o.alsoBy).slice(0, 12)
    };
  }

  function heading(steps, a, text, right) {
    steps.push({ t: 'text', x: a.x0, y: a.y0 + 13, s: text, size: 13, bold: true, maxW: a.w * (right ? 0.72 : 1) });
    if (right) steps.push({ t: 'text', x: a.x1, y: a.y0 + 13, s: right, size: 9, align: 'right', gray: 0.3, maxW: a.w * 0.26 });
    return a.y0 + 26;
  }

  // Wrapped text; returns the y under it.
  function paragraph(steps, a, y, text, size, opt) {
    opt = opt || {};
    L.wrap(text, Math.floor(a.w / (size * 0.5))).forEach(function (ln) {
      steps.push({ t: 'text', x: opt.center ? a.cx : a.x0, y: y, s: ln, size: size, bold: opt.bold, gray: opt.gray, align: opt.center ? 'center' : 'left', maxW: a.w });
      y += size * 1.5;
    });
    return y + size * 0.6;
  }

  // Back of the title page.
  function copyrightPage(a, x, title) {
    var steps = [], y = a.y0 + a.h * 0.58;
    y = paragraph(steps, a, y, title, 10, { bold: true });
    y = paragraph(steps, a, y, 'Copyright © ' + x.year + (x.author ? ' ' + x.author : ''), 9);
    y = paragraph(steps, a, y, 'All rights reserved. No part of this book may be copied, stored or shared in any form without the written permission of the publisher, except for short quotations in a review.', 9);
    return steps;
  }

  function textPage(a, title, paragraphs) {
    var steps = [], y = heading(steps, a, title) + 14;
    paragraphs.forEach(function (p) { y = paragraph(steps, a, y, p, 11); });
    return steps;
  }

  // entries: [{ label, page }]
  function contentsPage(a, entries) {
    var steps = [], y = heading(steps, a, 'Contents') + 22;
    entries.forEach(function (e) {
      steps.push({ t: 'text', x: a.x0, y: y, s: e.label, size: 11, maxW: a.w - 50 });
      steps.push({ t: 'text', x: a.x1, y: y, s: String(e.page), size: 11, align: 'right' });
      steps.push({ t: 'line', x1: a.x0, y1: y + 7, x2: a.x1, y2: y + 7, w: 0.75, gray: 0.6 });
      y += 28;
    });
    return steps;
  }

  // Last page: thank you, about the author, other books.
  function thanksPage(a, x) {
    var steps = [], y = a.y0 + 30;
    if (x.thanks) {
      y = paragraph(steps, a, y, 'Thank you', 16, { bold: true, center: true }) + 6;
      y = paragraph(steps, a, y, 'Thank you for choosing this book. If it was useful to you, an honest review where you bought it helps other readers find it, and helps us make better books.', 11) + 14;
    }
    if (x.about.length) {
      y = paragraph(steps, a, y, x.author ? 'About ' + x.author : 'About the author', 12, { bold: true });
      x.about.forEach(function (p) { y = paragraph(steps, a, y, p, 10.5); });
      y += 12;
    }
    if (x.alsoBy.length) {
      y = paragraph(steps, a, y, x.author ? 'More books by ' + x.author : 'More books', 12, { bold: true });
      x.alsoBy.forEach(function (b) { if (y < a.y1 - 10) y = paragraph(steps, a, y, b, 10.5) - 4; });
    }
    return steps;
  }
  function hasBack(x) { return x.thanks || x.about.length > 0 || x.alsoBy.length > 0; }

  var api = { read: read, heading: heading, paragraph: paragraph, copyrightPage: copyrightPage, textPage: textPage, contentsPage: contentsPage, thanksPage: thanksPage, hasBack: hasBack, lines: lines };
  root.OceanExtras = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
