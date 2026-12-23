/* ==========================================================================
   ATELIER — Minimalist Monochrome Editorial SVG Iconography
   ========================================================================== */
(function (global) {
  'use strict';

  const Atelier = (global.Atelier = global.Atelier || {});

  const GAME_ICONS = {
    hexcode:
      '<svg viewBox="0 0 28 28" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.7">' +
      '<line x1="10" y1="5" x2="8" y2="23" />' +
      '<line x1="20" y1="5" x2="18" y2="23" />' +
      '<line x1="5" y1="11" x2="23" y2="11" />' +
      '<line x1="5" y1="17" x2="23" y2="17" />' +
      '</svg>',

    chroma:
      '<svg viewBox="0 0 28 28" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.5">' +
      '<rect x="4" y="4" width="6" height="6" fill="currentColor" />' +
      '<rect x="11" y="4" width="6" height="6" fill="currentColor" fill-opacity="0.55" />' +
      '<rect x="18" y="4" width="6" height="6" fill="currentColor" fill-opacity="0.2" />' +
      '<rect x="4" y="11" width="6" height="6" fill="currentColor" fill-opacity="0.55" />' +
      '<rect x="11" y="11" width="6" height="6" fill="currentColor" fill-opacity="0.32" />' +
      '<rect x="18" y="11" width="6" height="6" />' +
      '<rect x="4" y="18" width="6" height="6" fill="currentColor" fill-opacity="0.2" />' +
      '<rect x="11" y="18" width="6" height="6" />' +
      '<rect x="18" y="18" width="6" height="6" fill="currentColor" fill-opacity="0.85" />' +
      '</svg>',

    mixlab:
      '<svg viewBox="0 0 28 28" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.6">' +
      '<circle cx="11" cy="11.5" r="6.5" />' +
      '<circle cx="17" cy="11.5" r="6.5" />' +
      '<circle cx="14" cy="17.2" r="6.5" />' +
      '</svg>',

    stroke:
      '<svg viewBox="0 0 28 28" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M5 22c3-1 5-3 7-7s5-8 10-9c-1 5-5 8-9 10s-6 4-8 6z" />' +
      '<path d="M4 23c4 0 8-1 14-1" stroke-dasharray="2 3" />' +
      '</svg>',

    swatches:
      '<svg viewBox="0 0 28 28" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.6">' +
      '<rect x="4" y="5" width="12" height="17" rx="1" />' +
      '<path d="M16 7l6 2-5 14-6-2" />' +
      '<circle cx="10" cy="18" r="1.4" fill="currentColor" />' +
      '</svg>',

    recall:
      '<svg viewBox="0 0 28 28" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.6">' +
      '<rect x="4" y="5" width="20" height="18" rx="1.5" />' +
      '<line x1="14" y1="5" x2="14" y2="23" />' +
      '<rect x="14" y="5" width="10" height="18" fill="currentColor" fill-opacity="0.16" stroke="none" />' +
      '<circle cx="14" cy="14" r="3" fill="currentColor" stroke="none" />' +
      '</svg>'
  };

  const UI_ICONS = {
    sun:
      '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8">' +
      '<circle cx="12" cy="12" r="4.5" />' +
      '<path d="M12 2.5v2.5M12 19v2.5M4.5 12H2M22 12h-2.5M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M18.4 5.6l-1.8 1.8M7.4 16.6l-1.8 1.8" />' +
      '</svg>',
    moon:
      '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8">' +
      '<path d="M20.5 14.5A8.5 8.5 0 1 1 9.5 3.5a6.8 6.8 0 0 0 11 11z" />' +
      '</svg>',
    streak:
      '<svg viewBox="0 0 16 16" width="13" height="13" fill="currentColor">' +
      '<path d="M8.7 1.2C8.7 4.4 6 5.6 6 8.3c0 1.3.9 2.2 2 2.2 1.2 0 2.1-1 2.1-2.4 0-.7-.2-1.4-.5-2 1.8 1.1 3.1 3 3.1 5.1A4.7 4.7 0 0 1 8 15.8 4.7 4.7 0 0 1 3.3 11c0-3.2 2.4-5.7 5.4-9.8z" />' +
      '</svg>',
    check:
      '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2">' +
      '<polyline points="3 8.5 6.5 12 13 4.5" />' +
      '</svg>',
    arrowLeft:
      '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8">' +
      '<line x1="13" y1="8" x2="3" y2="8" /><polyline points="7 4 3 8 7 12" />' +
      '</svg>',
    arrowRight:
      '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8">' +
      '<line x1="3" y1="8" x2="13" y2="8" /><polyline points="9 4 13 8 9 12" />' +
      '</svg>',
    share:
      '<svg viewBox="0 0 18 18" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7">' +
      '<path d="M9 12V3M5.5 6.5L9 3l3.5 3.5" /><path d="M3.5 11.5v3a1 1 0 0 0 1 1h9a1 1 0 0 0 1-1v-3" />' +
      '</svg>',
    copy:
      '<svg viewBox="0 0 18 18" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7">' +
      '<rect x="6" y="6" width="9" height="9" rx="1" /><path d="M12 6V4a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v7a1 1 0 0 0 1 1h2" />' +
      '</svg>',
    close:
      '<svg viewBox="0 0 18 18" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8">' +
      '<line x1="4" y1="4" x2="14" y2="14" /><line x1="14" y1="4" x2="4" y2="14" />' +
      '</svg>',
    trophy:
      '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6">' +
      '<path d="M7 4h10v6a5 5 0 0 1-10 0V4z" />' +
      '<path d="M7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3" />' +
      '<line x1="12" y1="15" x2="12" y2="19" /><line x1="8" y1="19" x2="16" y2="19" />' +
      '</svg>',
    refresh:
      '<svg viewBox="0 0 18 18" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.7">' +
      '<path d="M14.5 9A5.5 5.5 0 1 1 12.8 5" /><polyline points="13 2.5 13.3 5.5 10.3 5.5" />' +
      '</svg>'
  };

  const TROPHY_ICONS = {
    first:
      '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6"><polygon points="12,3 14.8,9.2 21.5,9.8 16.4,14.2 18,20.8 12,17.2 6,20.8 7.6,14.2 2.5,9.8 9.2,9.2" /></svg>',
    grid:
      '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="4" y="4" width="6.5" height="6.5" /><rect x="13.5" y="4" width="6.5" height="6.5" /><rect x="4" y="13.5" width="6.5" height="6.5" /><rect x="13.5" y="13.5" width="6.5" height="6.5" /></svg>',
    compass:
      '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="9" /><polygon points="15.5,8.5 13.5,13.5 8.5,15.5 10.5,10.5" fill="currentColor" /></svg>',
    flame:
      '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M12.5 3c0 4.5-3.5 6-3.5 9.8a3.5 3.5 0 0 0 7 0c0-1.2-.4-2.3-1-3.2 2.5 1.5 4 4 4 6.7a7 7 0 0 1-14 0c0-4.6 3.2-8.2 7.5-13.3z" /></svg>',
    crown:
      '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M3 18h18l-1.5-10-4.5 4-3-6-3 6-4.5-4L3 18z" /><line x1="4" y1="21" x2="20" y2="21" /></svg>',
    seal:
      '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="10" r="6" /><path d="M8.5 15L7 22l5-2.5L17 22l-1.5-7" /></svg>',
    hash:
      '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7"><line x1="9" y1="4" x2="7" y2="20" /><line x1="17" y1="4" x2="15" y2="20" /><line x1="4" y1="9" x2="20" y2="9" /><line x1="4" y1="15" x2="20" y2="15" /></svg>',
    mosaic:
      '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="3" width="6" height="6" fill="currentColor" /><rect x="9" y="3" width="6" height="6" /><rect x="15" y="3" width="6" height="6" /><rect x="3" y="9" width="6" height="6" /><rect x="9" y="9" width="6" height="6" fill="currentColor" fill-opacity="0.4" /><rect x="15" y="9" width="6" height="6" /><rect x="3" y="15" width="6" height="6" /><rect x="9" y="15" width="6" height="6" /><rect x="15" y="15" width="6" height="6" fill="currentColor" /></svg>',
    flask:
      '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M9 3h6M10 3v5.5L4.5 19a1.5 1.5 0 0 0 1.3 2.2h12.4a1.5 1.5 0 0 0 1.3-2.2L14 8.5V3" /><line x1="7.5" y1="15" x2="16.5" y2="15" /></svg>',
    brush:
      '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M4 20c2.5-1 4.5-3 6-6.5s4.5-7 9-8.5c-1 4.5-4.5 7.5-8 9.5S5.5 18 4 20z" /></svg>',
    eye:
      '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M2.5 12s3.8-6.5 9.5-6.5S21.5 12 21.5 12s-3.8 6.5-9.5 6.5S2.5 12 2.5 12z" /><circle cx="12" cy="12" r="2.8" fill="currentColor" /></svg>',
    loupe:
      '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="10.5" cy="10.5" r="6.5" /><line x1="15.5" y1="15.5" x2="21" y2="21" stroke-width="2" /></svg>',
    book:
      '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v18H6.5A2.5 2.5 0 0 1 4 18.5v-13z" /><line x1="8" y1="3" x2="8" y2="21" /></svg>'
  };

  Atelier.icons = {
    game: GAME_ICONS,
    ui: UI_ICONS,
    trophy: TROPHY_ICONS
  };
})(window);
