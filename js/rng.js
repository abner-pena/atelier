/* ==========================================================================
   ATELIER — Deterministic Seeded PRNG, Calendar & Game Registry
   ========================================================================== */
(function (global) {
  'use strict';

  const Atelier = (global.Atelier = global.Atelier || {});

  const EPOCH_UTC = Date.UTC(2026, 0, 1);

  const GAMES = [
    {
      id: 'hexcode',
      code: 'x',
      title: 'Hexcode',
      discipline: 'Hex Color Wordle',
      subtitle: 'Crack today’s 6-digit #RRGGBB color code in 5 tries with Wordle-style digit clues and live swatch feedback.',
      passThreshold: 92,
      distinctionThreshold: 98
    },
    {
      id: 'chroma',
      code: 'c',
      title: 'Chroma',
      discipline: 'Color Mosaic',
      subtitle: 'Swap scrambled color tiles between 4 anchored corners to restore a seamless 5×5 chromatic gradient.',
      passThreshold: 80,
      distinctionThreshold: 95
    },
    {
      id: 'mixlab',
      code: 'l',
      title: 'Mixlab',
      discipline: 'Paint Mixing',
      subtitle: 'Combine 3 colors from a 7-paint palette (Red, Yellow, Blue, Cyan, Magenta, White, Black) to match today’s blend.',
      passThreshold: 92,
      distinctionThreshold: 98
    },
    {
      id: 'stroke',
      code: 'k',
      title: 'Stroke',
      discipline: 'Sketchbook Studio',
      subtitle: 'Draw freehand with a tapered brush pen across 3 daily prompts: One-Stroke Form, Mirror Sketch & Memory Silhouette.',
      passThreshold: 70,
      distinctionThreshold: 88
    },
    {
      id: 'swatches',
      code: 'w',
      title: 'Swatches',
      discipline: 'Color Eye & Names',
      subtitle: '6 vibrant rounds of artist pigment naming, Odd-Shade-Out color grids, and Josef Albers color illusions.',
      passThreshold: 67,
      distinctionThreshold: 100
    },
    {
      id: 'recall',
      code: 'r',
      title: 'Recall',
      discipline: 'Color Memory',
      subtitle: 'Study a vivid color for 4 seconds before it vanishes, then recreate it on a full-color Procreate-style picker.',
      passThreshold: 80,
      distinctionThreshold: 92
    }
  ];

  const GAME_MAP = {};
  GAMES.forEach((g) => {
    GAME_MAP[g.id] = g;
  });

  function pad2(n) {
    return n < 10 ? '0' + n : '' + n;
  }

  function getTodayKey() {
    const d = new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  function parseDateKey(key) {
    const parts = key.split('-').map(Number);
    return { y: parts[0], m: parts[1], d: parts[2] };
  }

  function dateKeyToUtcMs(key) {
    const p = parseDateKey(key);
    return Date.UTC(p.y, p.m - 1, p.d);
  }

  function utcMsToDateKey(ms) {
    const d = new Date(ms);
    return d.getUTCFullYear() + '-' + pad2(d.getUTCMonth() + 1) + '-' + pad2(d.getUTCDate());
  }

  function shiftDateKey(key, deltaDays) {
    return utcMsToDateKey(dateKeyToUtcMs(key) + deltaDays * 86400000);
  }

  function getIssueNumber(dateKey) {
    const diff = Math.floor((dateKeyToUtcMs(dateKey) - EPOCH_UTC) / 86400000) + 1;
    return Math.max(1, diff);
  }

  function formatIssue(dateKey) {
    const n = getIssueNumber(dateKey);
    return '№ ' + String(n).padStart(3, '0');
  }

  function formatLongDate(dateKey) {
    const p = parseDateKey(dateKey);
    const dt = new Date(Date.UTC(p.y, p.m - 1, p.d));
    const weekdays = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
    const months = [
      'JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE',
      'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER'
    ];
    return weekdays[dt.getUTCDay()] + ', ' + months[dt.getUTCMonth()] + ' ' + p.d + ', ' + p.y;
  }

  function formatShortDate(dateKey) {
    const p = parseDateKey(dateKey);
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return months[p.m - 1] + ' ' + p.d + ', ' + p.y;
  }

  function hashString(str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h >>> 0;
  }

  function createRng(seedInput) {
    let a = typeof seedInput === 'number' ? seedInput >>> 0 : hashString(String(seedInput));
    function next() {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    return {
      next: next,
      float: function (min, max) { return min + next() * (max - min); },
      int: function (min, max) { return Math.floor(min + next() * (max - min + 1)); },
      pick: function (arr) { return arr[Math.floor(next() * arr.length)]; },
      shuffle: function (arr) {
        const copy = arr.slice();
        for (let i = copy.length - 1; i > 0; i--) {
          const j = Math.floor(next() * (i + 1));
          const tmp = copy[i];
          copy[i] = copy[j];
          copy[j] = tmp;
        }
        return copy;
      },
      chance: function (p) { return next() < p; }
    };
  }

  function makePracticeSeed(gameId) {
    return 'practice:' + gameId + ':' + Date.now() + ':' + Math.floor(Math.random() * 1e9);
  }

  Atelier.GAMES = GAMES;
  Atelier.GAME_MAP = GAME_MAP;
  Atelier.rng = {
    getTodayKey: getTodayKey,
    parseDateKey: parseDateKey,
    dateKeyToUtcMs: dateKeyToUtcMs,
    utcMsToDateKey: utcMsToDateKey,
    shiftDateKey: shiftDateKey,
    getIssueNumber: getIssueNumber,
    formatIssue: formatIssue,
    formatLongDate: formatLongDate,
    formatShortDate: formatShortDate,
    hashString: hashString,
    createRng: createRng,
    makePracticeSeed: makePracticeSeed
  };
})(window);
