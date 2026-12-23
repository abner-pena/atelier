/* ==========================================================================
   ATELIER — Hub View (NYT-Games-Style Daily Studio Landing)
   ========================================================================== */
(function (global) {
  'use strict';

  const Atelier = (global.Atelier = global.Atelier || {});

  function timeUntilMidnight() {
    const now = new Date();
    const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0);
    const diff = Math.max(0, Math.floor((next - now) / 1000));
    const h = String(Math.floor(diff / 3600)).padStart(2, '0');
    const m = String(Math.floor((diff % 3600) / 60)).padStart(2, '0');
    return h + 'h ' + m + 'm';
  }

  function render(container, ctx) {
    const todayKey = Atelier.rng.getTodayKey();
    const stats = Atelier.storage.computeStats();
    const todayData = Atelier.storage.getState().days[todayKey] || {};

    const pipsHtml = Atelier.GAMES.map((g) => {
      const done = !!todayData[g.id];
      return '<span class="progress-pip ' + (done ? 'done' : '') + '" title="' + g.title + ': ' + (done ? todayData[g.id].score + '%' : 'Unplayed') + '"></span>';
    }).join('');

    const cardsHtml = Atelier.GAMES.map((g) => {
      const rec = todayData[g.id];
      const gs = stats.byGame[g.id];
      const done = !!rec;
      const statusHtml = done
        ? '<span class="tag tag-solid">' + Atelier.icons.ui.check + ' ' + rec.score + '%</span>'
        : '<span class="tag">TODAY</span>';

      return (
        '<button class="game-card ' + (done ? 'completed' : '') + '" data-open-game="' + g.id + '">' +
          '<div>' +
            '<div class="card-top">' +
              '<div class="card-icon">' + Atelier.icons.game[g.id] + '</div>' +
              statusHtml +
            '</div>' +
            '<div class="card-discipline">' + g.discipline + '</div>' +
            '<h2 class="card-title">' + g.title + '</h2>' +
            '<p class="card-desc">' + g.subtitle + '</p>' +
          '</div>' +
          '<div class="card-footer">' +
            '<span class="card-streak" title="Current discipline streak">' +
              Atelier.icons.ui.streak + ' ' + gs.currentStreak + 'd' +
              (gs.played ? ' · avg ' + gs.avgScore + '%' : '') +
            '</span>' +
            '<span class="card-cta">' + (done ? 'Review / Practice' : 'Play') + ' ' + Atelier.icons.ui.arrowRight + '</span>' +
          '</div>' +
        '</button>'
      );
    }).join('');

    container.innerHTML =
      '<section class="hub-header">' +
        '<div>' +
          '<div class="hub-date">' + Atelier.rng.formatLongDate(todayKey) + ' · EDITION ' + Atelier.rng.formatIssue(todayKey) + '</div>' +
          '<h1 class="hub-title">Daily Studio Practice</h1>' +
          '<p class="hub-subtitle">Six colorful, tactile daily art &amp; design games refreshed every midnight — hex color decoding, chromatic mosaics, 7-color paint mixing, freehand sketching, color illusions, and color memory.</p>' +
        '</div>' +
        '<div class="hub-metrics">' +
          '<div class="metric-box">' +
            '<span class="metric-label">Studio Streak</span>' +
            '<span class="metric-value">' + Atelier.icons.ui.streak + ' ' + stats.studioStreak + '<span class="metric-sub">best ' + stats.bestStudioStreak + '</span></span>' +
          '</div>' +
          '<div class="metric-box">' +
            '<span class="metric-label">Today</span>' +
            '<span class="metric-value">' + stats.todayCount + '<span class="metric-sub">/ 6</span></span>' +
          '</div>' +
          '<div class="metric-box">' +
            '<span class="metric-label">Trophies</span>' +
            '<span class="metric-value">' + stats.trophiesUnlocked + '<span class="metric-sub">/ ' + Atelier.trophies.LIST.length + '</span></span>' +
          '</div>' +
        '</div>' +
      '</section>' +

      '<div class="daily-progress-bar-wrap">' +
        '<div class="progress-meta">' +
          '<div class="progress-pips">' + pipsHtml + '</div>' +
          '<span class="progress-label">' +
            (stats.todayCount === 6
              ? 'FULL STUDIO COMPLETE · NEXT EDITION IN ' + timeUntilMidnight()
              : (6 - stats.todayCount) + ' DISCIPLINES REMAINING · RESETS IN ' + timeUntilMidnight()) +
          '</span>' +
        '</div>' +
        '<div style="display:flex; gap:8px; flex-wrap:wrap;">' +
          (stats.todayCount > 0
            ? '<button class="btn btn-primary btn-sm" id="hub-share-daily">' + Atelier.icons.ui.share + ' Share Daily Summary</button>'
            : '') +
          '<button class="btn btn-secondary btn-sm" id="hub-open-ledger">Open Ledger</button>' +
        '</div>' +
      '</div>' +

      '<section class="games-grid" aria-label="Daily Mini-Games">' +
        cardsHtml +
      '</section>';

    container.querySelectorAll('[data-open-game]').forEach((card) => {
      card.addEventListener('click', () => {
        ctx.openGame(card.getAttribute('data-open-game'), false);
      });
    });

    const shareBtn = container.querySelector('#hub-share-daily');
    if (shareBtn) {
      shareBtn.addEventListener('click', () => {
        const text = Atelier.storage.buildDailyShareText(todayKey);
        ctx.copyText(text, 'Today’s full studio summary copied!');
      });
    }

    const ledgerBtn = container.querySelector('#hub-open-ledger');
    if (ledgerBtn) {
      ledgerBtn.addEventListener('click', () => ctx.navigate('ledger'));
    }
  }

  Atelier.views = Atelier.views || {};
  Atelier.views.hub = { render: render };
})(window);
