/* ==========================================================================
   ATELIER — Application Router, Theme Controller, Modals & Toasts
   ========================================================================== */
(function (global) {
  'use strict';

  const Atelier = (global.Atelier = global.Atelier || {});

  let currentRoute = { view: 'hub', gameId: null, practice: false, practiceSeed: null };

  const viewRoot = document.getElementById('view-root');
  const modalBackdrop = document.getElementById('modal-backdrop');
  const modalDialog = document.getElementById('modal-dialog');
  const toastStack = document.getElementById('toast-stack');

  function toast(message, durationMs) {
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = message;
    toastStack.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity 0.2s ease';
      setTimeout(() => el.remove(), 220);
    }, durationMs || 3200);
  }

  function copyText(text, successMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        () => toast(successMsg || 'Copied to clipboard'),
        () => fallbackCopy(text, successMsg)
      );
    } else {
      fallbackCopy(text, successMsg);
    }
  }

  function fallbackCopy(text, successMsg) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      toast(successMsg || 'Copied to clipboard');
    } catch (e) {
      toast('Copy failed — please select and copy manually.');
    }
    document.body.removeChild(ta);
  }

  function updateHeader() {
    const todayKey = Atelier.rng.getTodayKey();
    const issueEl = document.getElementById('header-issue');
    if (issueEl) issueEl.textContent = Atelier.rng.formatIssue(todayKey);

    const stats = Atelier.storage.computeStats();
    const tCount = document.getElementById('nav-trophy-count');
    if (tCount) tCount.textContent = String(stats.trophiesUnlocked);

    const theme = Atelier.storage.getTheme();
    document.documentElement.setAttribute('data-theme', theme);
    const themeSlot = document.getElementById('theme-icon-slot');
    if (themeSlot) {
      themeSlot.innerHTML = theme === 'dark' ? Atelier.icons.ui.sun : Atelier.icons.ui.moon;
    }

    document.querySelectorAll('.nav-pill').forEach((btn) => {
      const target = btn.getAttribute('data-nav');
      const isActive = (currentRoute.view === target) || (currentRoute.view === 'game' && target === 'hub');
      btn.classList.toggle('active', isActive);
    });
  }

  function closeModal() {
    modalBackdrop.classList.add('hidden');
    modalDialog.innerHTML = '';
  }

  function openTransfer(prefillCode) {
    modalBackdrop.classList.remove('hidden');
    Atelier.views.transfer.renderModal(modalDialog, {
      closeModal: closeModal,
      copyText: copyText,
      toast: toast,
      onImported: (msg) => {
        closeModal();
        toast(msg);
        updateHeader();
        renderCurrent();
      }
    }, prefillCode);
  }

  function navigate(view) {
    currentRoute = { view: view, gameId: null, practice: false, practiceSeed: null };
    window.scrollTo({ top: 0, behavior: 'instant' });
    updateHeader();
    renderCurrent();
  }

  function openGame(gameId, practice, practiceSeed) {
    currentRoute = {
      view: 'game',
      gameId: gameId,
      practice: !!practice,
      practiceSeed: practice ? (practiceSeed || Atelier.rng.makePracticeSeed(gameId)) : null
    };
    window.scrollTo({ top: 0, behavior: 'instant' });
    updateHeader();
    renderCurrent();
  }

  function renderGameShell(gameId, isPractice, practiceSeed) {
    const meta = Atelier.GAME_MAP[gameId];
    const todayKey = Atelier.rng.getTodayKey();
    if (!meta || !Atelier.games || !Atelier.games[gameId]) {
      navigate('hub');
      return;
    }

    viewRoot.innerHTML =
      '<div class="game-shell">' +
        '<div class="game-header">' +
          '<div class="game-header-left">' +
            '<button class="back-btn" id="game-back-btn">' + Atelier.icons.ui.arrowLeft + ' Studio</button>' +
            '<div class="game-heading-group">' +
              '<h1>' + meta.title + '</h1>' +
              '<div class="game-heading-meta">' +
                meta.discipline.toUpperCase() + ' · ' +
                (isPractice ? 'PRACTICE STUDIO (UNRANKED)' : 'DAILY ' + Atelier.rng.formatIssue(todayKey) + ' · ' + Atelier.rng.formatShortDate(todayKey).toUpperCase()) +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="mode-switch" role="tablist" aria-label="Game Mode">' +
            '<button class="mode-btn ' + (!isPractice ? 'active' : '') + '" id="mode-daily">Daily</button>' +
            '<button class="mode-btn ' + (isPractice ? 'active' : '') + '" id="mode-practice">Practice</button>' +
          '</div>' +
        '</div>' +
        '<div id="game-mount"></div>' +
      '</div>';

    viewRoot.querySelector('#game-back-btn').addEventListener('click', () => navigate('hub'));
    viewRoot.querySelector('#mode-daily').addEventListener('click', () => {
      if (isPractice) openGame(gameId, false);
    });
    viewRoot.querySelector('#mode-practice').addEventListener('click', () => {
      openGame(gameId, true, Atelier.rng.makePracticeSeed(gameId));
    });

    const mountEl = viewRoot.querySelector('#game-mount');
    Atelier.games[gameId].mount(mountEl, {
      dateKey: todayKey,
      practice: isPractice,
      practiceSeed: practiceSeed,
      onComplete: (result) => {
        const { newlyUnlocked } = Atelier.storage.recordDailyResult(todayKey, gameId, result);
        updateHeader();
        if (newlyUnlocked && newlyUnlocked.length) {
          newlyUnlocked.forEach((tr, idx) => {
            setTimeout(() => {
              toast('Trophy Unlocked: ' + tr.title + ' — ' + tr.description, 4500);
            }, idx * 700);
          });
        }
      },
      onCopy: (text, msg) => copyText(text, msg),
      onStartPractice: () => openGame(gameId, true, Atelier.rng.makePracticeSeed(gameId)),
      onGoHome: () => navigate('hub')
    });
  }

  function renderCurrent() {
    const ctx = {
      navigate: navigate,
      openGame: openGame,
      openTransfer: () => openTransfer(''),
      copyText: copyText,
      toast: toast
    };

    if (currentRoute.view === 'hub') {
      Atelier.views.hub.render(viewRoot, ctx);
    } else if (currentRoute.view === 'ledger') {
      Atelier.views.ledger.render(viewRoot, ctx);
    } else if (currentRoute.view === 'cabinet') {
      Atelier.views.cabinet.render(viewRoot, ctx);
    } else if (currentRoute.view === 'game') {
      renderGameShell(currentRoute.gameId, currentRoute.practice, currentRoute.practiceSeed);
    }
  }

  // Global Event Wiring
  document.getElementById('btn-home').addEventListener('click', () => navigate('hub'));
  document.getElementById('nav-hub').addEventListener('click', () => navigate('hub'));
  document.getElementById('nav-ledger').addEventListener('click', () => navigate('ledger'));
  document.getElementById('nav-cabinet').addEventListener('click', () => navigate('cabinet'));
  document.getElementById('btn-transfer').addEventListener('click', () => openTransfer(''));

  document.getElementById('btn-theme').addEventListener('click', () => {
    const next = Atelier.storage.getTheme() === 'dark' ? 'light' : 'dark';
    Atelier.storage.setTheme(next);
    updateHeader();
    // Re-render current view if canvas colors should adapt to theme
    if (currentRoute.view === 'game' && currentRoute.gameId === 'stroke') {
      renderCurrent();
    }
  });

  modalBackdrop.addEventListener('click', (e) => {
    if (e.target === modalBackdrop) closeModal();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !modalBackdrop.classList.contains('hidden')) {
      closeModal();
    }
  });

  // Boot & detect URL hash #import=ATL1-...
  updateHeader();
  renderCurrent();

  if (window.location.hash && window.location.hash.startsWith('#import=')) {
    const rawCode = decodeURIComponent(window.location.hash.slice('#import='.length));
    try {
      history.replaceState(null, '', window.location.pathname + window.location.search);
    } catch (e) {}
    if (rawCode) openTransfer(rawCode);
  }
})(window);
