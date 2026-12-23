/* ==========================================================================
   ATELIER — Trophy Cabinet View (18 Monochrome Engraved Studio Seals)
   ========================================================================== */
(function (global) {
  'use strict';

  const Atelier = (global.Atelier = global.Atelier || {});

  function render(container) {
    const state = Atelier.storage.getState();
    const stats = Atelier.storage.computeStats();
    const total = Atelier.trophies.LIST.length;
    const unlockedCount = Object.keys(state.trophies).length;
    const pct = Math.round((unlockedCount / total) * 100);

    const categoriesHtml = Atelier.trophies.CATEGORIES.map((cat) => {
      const items = Atelier.trophies.LIST.filter((t) => t.category === cat);
      const cards = items.map((t) => {
        const earnedDate = state.trophies[t.id];
        const earned = !!earnedDate;
        const evalRes = t.evaluate(state, stats);
        const progPct = evalRes.target > 0 ? Math.min(100, Math.round((evalRes.progress / evalRes.target) * 100)) : 0;

        return (
          '<article class="trophy-card ' + (earned ? 'earned' : 'locked') + '">' +
            '<div class="trophy-medal" aria-hidden="true">' + (Atelier.icons.trophy[t.icon] || Atelier.icons.ui.trophy) + '</div>' +
            '<div style="flex:1; min-width:0;">' +
              '<h3 class="trophy-name">' + t.title + '</h3>' +
              '<p class="trophy-desc">' + t.description + '</p>' +
              (earned
                ? '<div class="trophy-meta">UNLOCKED · ' + Atelier.rng.formatShortDate(earnedDate).toUpperCase() + '</div>'
                : '<div class="trophy-meta">' + evalRes.progress + ' / ' + evalRes.target + '</div>' +
                  '<div class="trophy-progress"><div class="trophy-progress-fill" style="width:' + progPct + '%;"></div></div>') +
            '</div>' +
          '</article>'
        );
      }).join('');

      return (
        '<section class="trophy-category">' +
          '<h2 class="trophy-cat-title">' + cat + '</h2>' +
          '<div class="trophy-grid">' + cards + '</div>' +
        '</section>'
      );
    }).join('');

    container.innerHTML =
      '<div class="section-header">' +
        '<div>' +
          '<div class="hub-date">STUDIO HONORS &amp; SEALS</div>' +
          '<h1>Trophy Cabinet</h1>' +
        '</div>' +
        '<div class="metric-box" style="min-width:160px;">' +
          '<span class="metric-label">Collection</span>' +
          '<span class="metric-value">' + unlockedCount + ' / ' + total + '<span class="metric-sub">' + pct + '%</span></span>' +
        '</div>' +
      '</div>' +
      categoriesHtml;
  }

  Atelier.views = Atelier.views || {};
  Atelier.views.cabinet = { render: render };
})(window);
