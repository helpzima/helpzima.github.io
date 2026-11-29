/* Набор фигур: плоские силуэты с бликом и длинной тенью под 45°. viewBox 0 0 100 100.
   «Белые» — золотые, «чёрные» — тёмно-синие. Тень красится в --sh клетки и обрезается её краем. */
(function () {
  var BASE =
    '<rect x="30" y="75" width="40" height="5" rx="2.5"/>' +
    '<rect x="25" y="80" width="50" height="8" rx="3"/>';
  var BASE_HI = '<rect x="28" y="82.2" width="11" height="2.2" rx="1.1"/>';

  var BODY_Q = '<path d="M44.5 37.5 C44.5 56 40 67.5 33 75.5 L67 75.5 C60 67.5 55.5 56 55.5 37.5 Z"/>';
  var HI_Q = '<path d="M46.5 39.5 C46.5 56 43 66.5 37.5 73.5 L40.5 73.5 C45.5 66.5 48.5 56 48.5 39.5 Z"/>';

  // shapes — silhouette (also used for the shadow); hi — light glints; marks — darker details.
  var P = {
    p: {
      shapes:
        '<circle cx="50" cy="33" r="9"/>' +
        '<ellipse cx="50" cy="44" rx="10" ry="2.8"/>' +
        '<path d="M45 46 C45 60 41 68 34 75.5 L66 75.5 C59 68 55 60 55 46 Z"/>' + BASE,
      hi:
        '<ellipse cx="46.3" cy="29.6" rx="1.9" ry="3.2" transform="rotate(35 46.3 29.6)"/>' +
        '<path d="M46.8 48 C46.8 60 43.5 67 38.5 73.5 L41.5 73.5 C46 67 48.8 60 48.8 48 Z"/>'
    },
    b: {
      shapes:
        '<circle cx="50" cy="12.5" r="3.2"/>' +
        '<path d="M50 15.5 C41.5 23 40.5 32 44 38.5 L56 38.5 C59.5 32 58.5 23 50 15.5 Z"/>' +
        '<ellipse cx="50" cy="40.5" rx="10" ry="2.6"/>' +
        '<path d="M45 42.5 C45 58 41 67.5 34 75.5 L66 75.5 C59 67.5 55 58 55 42.5 Z"/>' + BASE,
      hi:
        '<path d="M44.6 34 C43.2 29 44.6 24 48 20 L48.9 21.4 C46.6 25 45.7 29 46.5 34 Z"/>' +
        '<path d="M46.8 44.5 C46.8 58 43.5 66.5 38.5 73.5 L41.5 73.5 C46 66.5 48.8 58 48.8 44.5 Z"/>',
      marks: '<path d="M54.5 21.5 L48.5 29.5" stroke-width="2.2" stroke-linecap="round" fill="none"/>'
    },
    q: {
      shapes:
        '<circle cx="50" cy="13.5" r="3"/>' +
        '<path d="M41 20 L44.5 33.5 L55.5 33.5 L59 20 L54.5 25 L50 16.5 L45.5 25 Z"/>' +
        '<ellipse cx="50" cy="35.5" rx="10.5" ry="2.6"/>' + BODY_Q + BASE,
      hi: HI_Q + '<path d="M43.8 22.8 L46 31.5 L47.4 31.5 L45.6 24.6 Z"/>'
    },
    k: {
      shapes:
        '<path d="M47.5 1.5 h5 v5 h6.5 v5 h-6.5 v8 h-5 v-8 h-6.5 v-5 h6.5 Z"/>' +
        '<path d="M41 20 Q50 14.5 59 20 L55.5 33.5 L44.5 33.5 Z"/>' +
        '<ellipse cx="50" cy="35.5" rx="10.5" ry="2.6"/>' + BODY_Q + BASE,
      hi: HI_Q + '<path d="M43.6 21.6 L46 31.5 L47.4 31.5 L45.4 20.7 Z"/>'
    },
    r: {
      shapes:
        '<path d="M37.5 21 L37.5 34 L62.5 34 L62.5 21 L57.5 21 L57.5 25.5 L52.5 25.5 L52.5 21 L47.5 21 L47.5 25.5 L42.5 25.5 L42.5 21 Z"/>' +
        '<rect x="39" y="34" width="22" height="3.5" rx="1.5"/>' +
        '<path d="M42 37.5 L58 37.5 C58 54 60 66 65 75.5 L35 75.5 C40 66 42 54 42 37.5 Z"/>' + BASE,
      hi:
        '<rect x="39.6" y="23" width="2" height="9" rx="1"/>' +
        '<path d="M44 39.5 L46 39.5 C46 54 44.5 65 40.5 73.5 L38 73.5 C42 65 44 54 44 39.5 Z"/>'
    },
    n: {
      shapes:
        '<path d="M37 67 C36 56 41 50 46 45 C42 45 37 47 33 49 C29 47 27 43 30 39 C34 33 39 26 43 22 L43 13 L49 19 C57 18 65 26 67 38 C69 50 65 59 64 67 Z"/>' +
        '<rect x="34" y="64.5" width="32" height="4.5" rx="2"/>' +
        '<path d="M36 69 L64 69 C64.5 72 65.5 74 67 75.5 L33 75.5 C34.5 74 35.5 72 36 69 Z"/>' + BASE,
      hi:
        '<path d="M50 20.5 C57 21 62.5 28 64 38 C65.5 48 62.5 57 61.5 64 L59.5 64 C60.5 57 63 48 61.8 38 C60.5 29 56 23.5 50 22.5 Z"/>' +
        '<path d="M32.2 41 C35 36 38.5 31.5 41.5 28 L42.6 29 C39.8 32.5 36.5 37 34 41.6 Z"/>',
      marks: '<circle cx="45.5" cy="29" r="1.9"/>'
    }
  };

  var COLORS = {
    w: { body: '#f6f1e8', hi: '#ffffff', mark: '#1b1b1f', stroke: '#1b1b1f' },
    b: { body: '#1b1b1f', hi: '#5a5a64', mark: '#8c8c98' }
  };

  // Shadow: the silhouette swept along (1,1). Silhouettes live once per document as <symbol>s.
  var SHADOW_LEN = 90, SHADOW_STEP = 1.5;
  function ensureDefs() {
    if (document.getElementById('cq-defs')) return;
    var s = '<svg id="cq-defs" width="0" height="0" style="position:absolute;width:0;height:0;overflow:hidden" aria-hidden="true"><defs>';
    Object.keys(P).forEach(function (t) { s += '<g id="cq-sil-' + t + '">' + P[t].shapes + '</g>'; });
    document.body.insertAdjacentHTML('afterbegin', s + '</defs></svg>');
  }
  var SHADOW_CACHE = {};
  function shadow(t) {
    if (SHADOW_CACHE[t]) return SHADOW_CACHE[t];
    var s = '<g class="pc-shadow" style="fill:var(--sh, transparent)">';
    for (var d = SHADOW_STEP; d <= SHADOW_LEN; d += SHADOW_STEP) {
      s += '<use href="#cq-sil-' + t + '" x="' + d + '" y="' + d + '"/>';
    }
    return (SHADOW_CACHE[t] = s + '</g>');
  }

  window.pieceSVG = function (c, t) {
    ensureDefs();
    var d = P[t], col = COLORS[c];
    var s = '<svg viewBox="0 0 100 100" overflow="visible" aria-hidden="true">' + shadow(t);
    s += '<g fill="' + col.body + '"' +
      (col.stroke ? ' stroke="' + col.stroke + '" stroke-width="2.4" stroke-linejoin="round"' : '') +
      '>' + d.shapes + '</g>';
    s += '<g fill="' + col.hi + '">' + d.hi + BASE_HI + '</g>';
    if (d.marks) s += '<g fill="' + col.mark + '" stroke="' + col.mark + '">' + d.marks + '</g>';
    return s + '</svg>';
  };
})();
