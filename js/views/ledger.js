/* ==========================================================================
   ATELIER — Ledger View (Daily Activity Calendar, Streaks & Per-Game Stats)
   ========================================================================== */
(function (global) {
  'use strict';

  const Atelier = (global.Atelier = global.Atelier || {});

  const MONTHS = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  let viewYear = null;
  let viewMonth = null; // 0..11
  let selectedDate = null;

  function pad2(n) { return n < 10 ? '0' + n : '' + n; }

  function render(container, ctx) {
    const todayKey = Atelier.rng.getTodayKey();
    const tp = Atelier.rng.parseDateKey(todayKey);
    if (viewYear === null) {
      viewYear = tp.y;
      viewMonth = tp.m - 1;
      selectedDate = todayKey;
    }

    const state = Atelier.storage.getState();
    const stats = Atelier.storage.computeStats();

    // Build calendar cells for viewYear / viewMonth
    const firstWeekday = new Date(Date.UTC(viewYear, viewMonth, 1)).getUTCDay();
    const daysInMonth = new Date(Date.UTC(viewYear, viewMonth + 1, 0)).getUTCDate();
    const cells = [];
    for (let e = 0; e < firstWeekday; e++) {
      cells.push('<div class="cal-cell empty"></div>');
    }
    for (let day = 1; day <= daysInMonth; day++) {
      const dk = viewYear + '-' + pad2(viewMonth + 1) + '-' + pad2(day);
      const dayRec = state.days[dk] || {};
      const count = Object.keys(dayRec).length;
      let lvl = '';
      if (count >= 6) lvl = 'lvl-4';
      else if (count >= 4) lvl = 'lvl-3';
      else if (count >= 2) lvl = 'lvl-2';
      else if (count >= 1) lvl = 'lvl-1';
      const isToday = dk === todayKey;
      const isSel = dk === selectedDate;
      const dots = count > 0 ? '●'.repeat(Math.min(count, 6)) : '';
      cells.push(
        '<button class="cal-cell ' + lvl + (isToday ? ' today' : '') + (isSel ? ' selected' : '') + '" data-cal-day="' + dk + '">' +
          '<span>' + day + '</span>' +
          (dots ? '<span class="cal-dots">' + dots + '</span>' : '') +
        '</button>'
      );
    }

    // Selected day breakdown
    const selData = state.days[selectedDate] || {};
    const selCount = Object.keys(selData).length;
    const isSelToday = selectedDate === todayKey;

    const detailRows = Atelier.GAMES.map((g) => {
      const r = selData[g.id];
      return (
        '<div class="day-detail-row">' +
          '<span style="display:inline-flex; align-items:center; gap:8px;">' +
            '<strong style="font-weight:600;">' + g.title + '</strong>' +
            '<span class="mono" style="font-size:0.7rem; color:var(--ink-muted);">' + g.discipline + '</span>' +
          '</span>' +
          (r
            ? '<span class="tag tag-solid">' + r.score + '%</span>'
            : isSelToday
              ? '<button class="btn btn-secondary btn-sm" data-play-game="' + g.id + '">Play</button>'
              : '<span class="mono" style="font-size:0.74rem; color:var(--ink-muted);">—</span>') +
        '</div>'
      );
    }).join('');

    // Per-game performance table
    const tableRows = Atelier.GAMES.map((g) => {
      const gs = stats.byGame[g.id];
      return (
        '<tr>' +
          '<td><strong>' + g.title + '</strong> <span class="mono" style="font-size:0.72rem; color:var(--ink-muted);">/ ' + g.discipline + '</span></td>' +
          '<td class="mono">' + gs.played + '</td>' +
          '<td class="mono">' + (gs.played ? gs.avgScore + '%' : '—') + '</td>' +
          '<td class="mono">' + (gs.played ? gs.bestScore + '%' : '—') + '</td>' +
          '<td class="mono">' + gs.currentStreak + 'd</td>' +
          '<td class="mono">' + gs.bestStreak + 'd</td>' +
        '</tr>'
      );
    }).join('');

    container.innerHTML =
      '<div class="section-header">' +
        '<div>' +
          '<div class="hub-date">DAILY TRACKER &amp; STUDIO ARCHIVE</div>' +
          '<h1>Practice Ledger</h1>' +
        '</div>' +
        '<div style="display:flex; gap:8px; flex-wrap:wrap;">' +
          '<button class="btn btn-secondary btn-sm" id="ledger-transfer-btn">Export / Move Progress</button>' +
          (stats.todayCount > 0 ? '<button class="btn btn-primary btn-sm" id="ledger-share-btn">' + Atelier.icons.ui.share + ' Share Today</button>' : '') +
        '</div>' +
      '</div>' +

      '<div class="stats-strip">' +
        '<div class="metric-box"><span class="metric-label">Studio Streak</span><span class="metric-value">' + stats.studioStreak + 'd<span class="metric-sub">best ' + stats.bestStudioStreak + 'd</span></span></div>' +
        '<div class="metric-box"><span class="metric-label">Full 6/6 Days</span><span class="metric-value">' + stats.fullDays + '<span class="metric-sub">streak ' + stats.fullStreak + 'd</span></span></div>' +
        '<div class="metric-box"><span class="metric-label">Total Studies</span><span class="metric-value">' + stats.totalCompleted + '<span class="metric-sub">' + stats.daysActive + ' ' + (stats.daysActive === 1 ? 'day' : 'days') + '</span></span></div>' +
        '<div class="metric-box"><span class="metric-label">Avg Accuracy</span><span class="metric-value">' + (stats.totalCompleted ? stats.avgScore + '%' : '—') + '</span></div>' +
      '</div>' +

      '<div class="ledger-layout">' +
        '<div class="calendar-card">' +
          '<div class="calendar-nav">' +
            '<button class="btn btn-secondary btn-sm" id="cal-prev">← Prev</button>' +
            '<span class="calendar-month">' + MONTHS[viewMonth] + ' ' + viewYear + '</span>' +
            '<button class="btn btn-secondary btn-sm" id="cal-next">Next →</button>' +
          '</div>' +
          '<div class="calendar-weekdays"><span>SUN</span><span>MON</span><span>TUE</span><span>WED</span><span>THU</span><span>FRI</span><span>SAT</span></div>' +
          '<div class="calendar-days">' + cells.join('') + '</div>' +
          '<div class="mono" style="display:flex; align-items:center; justify-content:space-between; margin-top:14px; font-size:0.7rem; color:var(--ink-muted);">' +
            '<span>Click any date to inspect</span>' +
            '<span>Shading: 0 → 6 games</span>' +
          '</div>' +
        '</div>' +

        '<div class="day-detail-card">' +
          '<div style="display:flex; align-items:center; justify-content:space-between; gap:8px;">' +
            '<div>' +
              '<div class="mono" style="font-size:0.72rem; color:var(--ink-muted);">EDITION ' + Atelier.rng.formatIssue(selectedDate) + '</div>' +
              '<h2 class="serif" style="margin:2px 0 0; font-size:1.65rem; font-weight:400;">' + Atelier.rng.formatShortDate(selectedDate) + '</h2>' +
            '</div>' +
            '<span class="tag ' + (selCount === 6 ? 'tag-solid' : '') + '">' + selCount + ' / 6 DONE</span>' +
          '</div>' +
          '<div class="day-detail-list">' + detailRows + '</div>' +
        '</div>' +
      '</div>' +

      '<h2 class="serif" style="font-size:1.65rem; font-weight:400; margin:0 0 12px;">Discipline Breakdown</h2>' +
      '<div style="overflow-x:auto;">' +
        '<table class="per-game-table">' +
          '<thead><tr><th>Discipline</th><th>Played</th><th>Avg</th><th>Best</th><th>Streak</th><th>Best Streak</th></tr></thead>' +
          '<tbody>' + tableRows + '</tbody>' +
        '</table>' +
      '</div>';

    container.querySelector('#cal-prev').addEventListener('click', () => {
      viewMonth -= 1;
      if (viewMonth < 0) { viewMonth = 11; viewYear -= 1; }
      render(container, ctx);
    });
    container.querySelector('#cal-next').addEventListener('click', () => {
      viewMonth += 1;
      if (viewMonth > 11) { viewMonth = 0; viewYear += 1; }
      render(container, ctx);
    });
    container.querySelectorAll('[data-cal-day]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedDate = btn.getAttribute('data-cal-day');
        render(container, ctx);
      });
    });
    container.querySelectorAll('[data-play-game]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ctx.openGame(btn.getAttribute('data-play-game'), false);
      });
    });
    container.querySelector('#ledger-transfer-btn').addEventListener('click', () => ctx.openTransfer());
    const sh = container.querySelector('#ledger-share-btn');
    if (sh) {
      sh.addEventListener('click', () => {
        ctx.copyText(Atelier.storage.buildDailyShareText(todayKey), 'Daily summary copied!');
      });
    }
  }

  Atelier.views = Atelier.views || {};
  Atelier.views.ledger = { render: render };
})(window);
