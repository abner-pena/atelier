/* ==========================================================================
   ATELIER — Persistence, Streak Engine & Portable Checksummed Save Codes
   ========================================================================== */
(function (global) {
  'use strict';

  const Atelier = (global.Atelier = global.Atelier || {});
  const STORAGE_KEY = 'atelier_studio_v2';
  const CODE_PREFIX = 'ATL2-';

  function defaultState() {
    let prefersDark = false;
    try {
      prefersDark = !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
    } catch (e) {}
    return {
      version: 1,
      days: {},      // { "YYYY-MM-DD": { [gameId]: { score, won, attempts, meta? } } }
      trophies: {},  // { [trophyId]: "YYYY-MM-DD" }
      prefs: {
        theme: prefersDark ? 'dark' : 'light'
      }
    };
  }

  let state = loadState();

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      return normalizeState(parsed);
    } catch (e) {
      return defaultState();
    }
  }

  function normalizeState(raw) {
    const base = defaultState();
    if (!raw || typeof raw !== 'object') return base;
    if (raw.prefs && (raw.prefs.theme === 'dark' || raw.prefs.theme === 'light')) {
      base.prefs.theme = raw.prefs.theme;
    }
    if (raw.days && typeof raw.days === 'object') {
      Object.keys(raw.days).forEach((dk) => {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(dk)) return;
        const srcDay = raw.days[dk];
        if (!srcDay || typeof srcDay !== 'object') return;
        const cleanDay = {};
        Atelier.GAMES.forEach((g) => {
          const entry = srcDay[g.id];
          if (entry && typeof entry.score === 'number') {
            cleanDay[g.id] = {
              score: Math.max(0, Math.min(100, Math.round(entry.score))),
              won: !!entry.won,
              attempts: typeof entry.attempts === 'number' ? entry.attempts : 1,
              meta: entry.meta && typeof entry.meta === 'object' ? entry.meta : undefined
            };
          }
        });
        if (Object.keys(cleanDay).length > 0) base.days[dk] = cleanDay;
      });
    }
    if (raw.trophies && typeof raw.trophies === 'object') {
      Object.keys(raw.trophies).forEach((tid) => {
        if (Atelier.trophies.getById(tid) && /^\d{4}-\d{2}-\d{2}$/.test(raw.trophies[tid])) {
          base.trophies[tid] = raw.trophies[tid];
        }
      });
    }
    return base;
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {}
  }

  function getState() {
    return state;
  }

  function getTheme() {
    return state.prefs.theme;
  }

  function setTheme(theme) {
    state.prefs.theme = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', state.prefs.theme);
    saveState();
  }

  function getDailyRecord(dateKey, gameId) {
    const d = state.days[dateKey];
    return d && d[gameId] ? d[gameId] : null;
  }

  // Record a daily game completion; returns { newlyUnlockedTrophies }
  function recordDailyResult(dateKey, gameId, result) {
    if (!state.days[dateKey]) state.days[dateKey] = {};
    // Preserve first daily run (daily games are once-a-day official attempts)
    if (!state.days[dateKey][gameId]) {
      state.days[dateKey][gameId] = {
        score: Math.max(0, Math.min(100, Math.round(result.score))),
        won: !!result.won,
        attempts: result.attempts || 1,
        meta: result.meta || undefined
      };
    }
    const newlyUnlocked = evaluateAndUnlockTrophies(dateKey);
    saveState();
    return { newlyUnlocked: newlyUnlocked };
  }

  function evaluateAndUnlockTrophies(dateKey) {
    const stats = computeStats();
    const unlockedNow = [];
    const today = dateKey || Atelier.rng.getTodayKey();
    Atelier.trophies.LIST.forEach((t) => {
      if (state.trophies[t.id]) return;
      const res = t.evaluate(state, stats);
      if (res.unlocked) {
        state.trophies[t.id] = today;
        unlockedNow.push(t);
      }
    });
    return unlockedNow;
  }

  /* ========================================================================
     Streak & Statistics Computation
     ======================================================================== */
  function computeStreakFromDates(sortedDateKeys, todayKey) {
    if (!sortedDateKeys.length) return { current: 0, best: 0 };
    const set = new Set(sortedDateKeys);
    let best = 0;
    let run = 0;
    let prev = null;
    for (let i = 0; i < sortedDateKeys.length; i++) {
      const dk = sortedDateKeys[i];
      if (prev && Atelier.rng.shiftDateKey(prev, 1) === dk) {
        run += 1;
      } else {
        run = 1;
      }
      if (run > best) best = run;
      prev = dk;
    }

    // Current streak stays alive if played today OR yesterday
    let anchor = todayKey;
    if (!set.has(anchor)) {
      const yest = Atelier.rng.shiftDateKey(todayKey, -1);
      if (set.has(yest)) anchor = yest;
      else return { current: 0, best: best };
    }
    let current = 0;
    let cursor = anchor;
    while (set.has(cursor)) {
      current += 1;
      cursor = Atelier.rng.shiftDateKey(cursor, -1);
    }
    return { current: current, best: best };
  }

  function computeStats() {
    const todayKey = Atelier.rng.getTodayKey();
    const allDates = Object.keys(state.days).sort();
    const activeDates = [];
    const fullDates = [];
    let totalCompleted = 0;
    let scoreSum = 0;
    let maxGamesInOneDay = 0;

    const byGame = {};
    Atelier.GAMES.forEach((g) => {
      byGame[g.id] = {
        played: 0,
        won: 0,
        scoreSum: 0,
        avgScore: 0,
        bestScore: 0,
        dates: [],
        currentStreak: 0,
        bestStreak: 0
      };
    });

    allDates.forEach((dk) => {
      const day = state.days[dk];
      const keys = Object.keys(day);
      if (keys.length > 0) activeDates.push(dk);
      if (keys.length > maxGamesInOneDay) maxGamesInOneDay = keys.length;
      if (keys.length === Atelier.GAMES.length) fullDates.push(dk);
      keys.forEach((gid) => {
        const entry = day[gid];
        if (!byGame[gid]) return;
        totalCompleted += 1;
        scoreSum += entry.score;
        byGame[gid].played += 1;
        if (entry.won) byGame[gid].won += 1;
        byGame[gid].scoreSum += entry.score;
        if (entry.score > byGame[gid].bestScore) byGame[gid].bestScore = entry.score;
        byGame[gid].dates.push(dk);
      });
    });

    Atelier.GAMES.forEach((g) => {
      const bg = byGame[g.id];
      bg.avgScore = bg.played ? Math.round(bg.scoreSum / bg.played) : 0;
      const st = computeStreakFromDates(bg.dates, todayKey);
      bg.currentStreak = st.current;
      bg.bestStreak = st.best;
    });

    const studioStreak = computeStreakFromDates(activeDates, todayKey);
    const fullStreak = computeStreakFromDates(fullDates, todayKey);
    const todayObj = state.days[todayKey] || {};
    const todayCount = Object.keys(todayObj).length;

    return {
      todayKey: todayKey,
      todayCount: todayCount,
      daysActive: activeDates.length,
      fullDays: fullDates.length,
      maxGamesInOneDay: maxGamesInOneDay,
      totalCompleted: totalCompleted,
      avgScore: totalCompleted ? Math.round(scoreSum / totalCompleted) : 0,
      studioStreak: studioStreak.current,
      bestStudioStreak: studioStreak.best,
      fullStreak: fullStreak.current,
      bestFullStreak: fullStreak.best,
      byGame: byGame,
      trophiesUnlocked: Object.keys(state.trophies).length
    };
  }

  /* ========================================================================
     Portable Checksummed Save Code (Move across browsers & websites!)
     Format: ATL1-<base64url(compactJson)>-<4charFnv1a>
     ======================================================================== */
  const ID_TO_CODE = {};
  const CODE_TO_ID = {};
  Atelier.GAMES.forEach((g) => {
    ID_TO_CODE[g.id] = g.code;
    CODE_TO_ID[g.code] = g.id;
  });

  function toBase64Url(str) {
    const bytes = new TextEncoder().encode(str);
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function fromBase64Url(b64) {
    const norm = b64.replace(/-/g, '+').replace(/_/g, '/');
    const pad = norm.length % 4 ? '='.repeat(4 - (norm.length % 4)) : '';
    const bin = atob(norm + pad);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }

  function checksum4(str) {
    return (Atelier.rng.hashString('ATELIER_CHK:' + str) & 0xffff).toString(16).padStart(4, '0').toUpperCase();
  }

  function packDate(dk) {
    return dk.replace(/-/g, '');
  }

  function unpackDate(compact) {
    if (!/^\d{8}$/.test(compact)) return null;
    return compact.slice(0, 4) + '-' + compact.slice(4, 6) + '-' + compact.slice(6, 8);
  }

  function exportSaveCode() {
    const compactDays = {};
    Object.keys(state.days).sort().forEach((dk) => {
      const day = state.days[dk];
      const packedDay = {};
      Object.keys(day).forEach((gid) => {
        const code = ID_TO_CODE[gid];
        if (!code) return;
        const r = day[gid];
        // Compact tuple: [score, won(0/1), attempts, cluesFlag(optional)]
        const arr = [r.score, r.won ? 1 : 0, r.attempts || 1];
        if (r.meta && r.meta.cluesUsed) arr.push(1);
        packedDay[code] = arr;
      });
      if (Object.keys(packedDay).length > 0) {
        compactDays[packDate(dk)] = packedDay;
      }
    });

    const compactTrophies = {};
    Object.keys(state.trophies).forEach((tid) => {
      compactTrophies[tid] = packDate(state.trophies[tid]);
    });

    const payloadObj = {
      v: 1,
      t: state.prefs.theme === 'dark' ? 'd' : 'l',
      d: compactDays,
      a: compactTrophies
    };
    const encoded = toBase64Url(JSON.stringify(payloadObj));
    return CODE_PREFIX + encoded + '-' + checksum4(encoded);
  }

  function parseSaveCode(rawInput) {
    const trimmed = String(rawInput || '').trim().replace(/\s+/g, '');
    if (!trimmed) return { ok: false, error: 'Please paste a save code first.' };
    if (!trimmed.startsWith(CODE_PREFIX)) {
      return { ok: false, error: 'Unrecognized format. Codes must begin with "' + CODE_PREFIX + '".' };
    }
    const rest = trimmed.slice(CODE_PREFIX.length);
    const lastDash = rest.lastIndexOf('-');
    if (lastDash < 4) return { ok: false, error: 'Save code appears incomplete or truncated.' };

    const encoded = rest.slice(0, lastDash);
    const providedChk = rest.slice(lastDash + 1).toUpperCase();
    if (checksum4(encoded) !== providedChk) {
      return { ok: false, error: 'Checksum mismatch — please double-check that the entire code was copied cleanly.' };
    }

    try {
      const obj = JSON.parse(fromBase64Url(encoded));
      if (!obj || obj.v !== 1) return { ok: false, error: 'Unsupported save version.' };

      const restored = defaultState();
      restored.prefs.theme = obj.t === 'd' ? 'dark' : 'light';

      let gamesCount = 0;
      if (obj.d && typeof obj.d === 'object') {
        Object.keys(obj.d).forEach((pdk) => {
          const dk = unpackDate(pdk);
          if (!dk) return;
          const srcDay = obj.d[pdk];
          const outDay = {};
          Object.keys(srcDay).forEach((code) => {
            const gid = CODE_TO_ID[code];
            const tuple = srcDay[code];
            if (!gid || !Array.isArray(tuple)) return;
            outDay[gid] = {
              score: Math.max(0, Math.min(100, Number(tuple[0]) || 0)),
              won: !!tuple[1],
              attempts: Number(tuple[2]) || 1,
              meta: tuple[3] ? { cluesUsed: 1 } : undefined
            };
            gamesCount += 1;
          });
          if (Object.keys(outDay).length > 0) restored.days[dk] = outDay;
        });
      }

      if (obj.a && typeof obj.a === 'object') {
        Object.keys(obj.a).forEach((tid) => {
          const dk = unpackDate(obj.a[tid]);
          if (dk && Atelier.trophies.getById(tid)) {
            restored.trophies[tid] = dk;
          }
        });
      }

      const dayKeys = Object.keys(restored.days).sort();
      const streak = computeStreakFromDates(dayKeys, Atelier.rng.getTodayKey());

      return {
        ok: true,
        state: restored,
        summary: {
          daysCount: dayKeys.length,
          gamesCount: gamesCount,
          trophiesCount: Object.keys(restored.trophies).length,
          studioStreak: streak.current,
          bestStreak: streak.best
        }
      };
    } catch (e) {
      return { ok: false, error: 'Could not decode save payload.' };
    }
  }

  function applyImportedState(incoming, mode) {
    if (mode === 'replace') {
      state = normalizeState(incoming);
    } else {
      // Smart Merge: union of days, keep higher score per game/day, union of trophies (earliest date)
      Object.keys(incoming.days).forEach((dk) => {
        if (!state.days[dk]) state.days[dk] = {};
        Object.keys(incoming.days[dk]).forEach((gid) => {
          const inc = incoming.days[dk][gid];
          const cur = state.days[dk][gid];
          if (!cur || inc.score > cur.score) {
            state.days[dk][gid] = inc;
          }
        });
      });
      Object.keys(incoming.trophies).forEach((tid) => {
        const incDate = incoming.trophies[tid];
        if (!state.trophies[tid] || incDate < state.trophies[tid]) {
          state.trophies[tid] = incDate;
        }
      });
    }
    evaluateAndUnlockTrophies(Atelier.rng.getTodayKey());
    document.documentElement.setAttribute('data-theme', state.prefs.theme);
    saveState();
  }

  function buildDailyShareText(dateKey) {
    const day = state.days[dateKey] || {};
    const stats = computeStats();
    const issue = Atelier.rng.formatIssue(dateKey);
    const lines = [
      'ATELIER ' + issue + ' · ' + Atelier.rng.formatShortDate(dateKey),
      'Studio Streak: ' + stats.studioStreak + 'd · ' + Object.keys(day).length + '/6 Complete',
      ''
    ];
    Atelier.GAMES.forEach((g) => {
      const r = day[g.id];
      const label = g.title.toUpperCase().padEnd(11, ' ');
      if (!r) {
        lines.push(label + '□□□□□  —');
      } else {
        const filled = Math.round((r.score / 100) * 5);
        const bar = '■'.repeat(filled) + '□'.repeat(5 - filled);
        lines.push(label + bar + ' ' + r.score + '%');
      }
    });
    return lines.join('\n');
  }

  function buildGameShareText(gameId, dateKey, score, detailLine) {
    const g = Atelier.GAME_MAP[gameId];
    const issue = Atelier.rng.formatIssue(dateKey);
    const filled = Math.round((score / 100) * 5);
    const bar = '■'.repeat(filled) + '□'.repeat(5 - filled);
    return [
      'ATELIER ' + issue + ' — ' + g.title.toUpperCase(),
      bar + ' ' + score + '%',
      detailLine || ''
    ].filter(Boolean).join('\n');
  }

  Atelier.storage = {
    getState: getState,
    getTheme: getTheme,
    setTheme: setTheme,
    getDailyRecord: getDailyRecord,
    recordDailyResult: recordDailyResult,
    computeStats: computeStats,
    exportSaveCode: exportSaveCode,
    parseSaveCode: parseSaveCode,
    applyImportedState: applyImportedState,
    buildDailyShareText: buildDailyShareText,
    buildGameShareText: buildGameShareText
  };
})(window);
