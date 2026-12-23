/* ==========================================================================
   ATELIER — Portable Save Code Modal (Move across websites & browsers!)
   ========================================================================== */
(function (global) {
  'use strict';

  const Atelier = (global.Atelier = global.Atelier || {});

  function renderModal(dialogEl, ctx, prefillCode) {
    const currentCode = Atelier.storage.exportSaveCode();
    let pendingParsed = null;

    dialogEl.innerHTML =
      '<div class="modal-header">' +
        '<div>' +
          '<div class="mono" style="font-size:0.7rem; color:var(--ink-muted);">PORTABLE STUDIO ARCHIVE</div>' +
          '<h2 id="modal-title">Transfer Save Code</h2>' +
        '</div>' +
        '<button class="icon-btn" id="transfer-close" aria-label="Close">' + Atelier.icons.ui.close + '</button>' +
      '</div>' +

      '<p class="studio-instruction" style="margin-bottom:18px;">Move your entire daily history, streaks, and trophies between browsers, phones, laptops, or different hosted copies of Atelier — no account required.</p>' +

      '<div class="transfer-section">' +
        '<h3>1. Export Your Current Progress</h3>' +
        '<textarea class="code-textarea" id="export-code-box" readonly aria-label="Your Atelier Save Code">' + currentCode + '</textarea>' +
        '<div style="display:flex; flex-wrap:wrap; gap:8px; margin-top:10px;">' +
          '<button class="btn btn-primary btn-sm" id="btn-copy-code">' + Atelier.icons.ui.copy + ' Copy Save Code</button>' +
          '<button class="btn btn-secondary btn-sm" id="btn-copy-link">Copy Transfer Link</button>' +
          '<button class="btn btn-secondary btn-sm" id="btn-download-backup">Download Backup File</button>' +
        '</div>' +
      '</div>' +

      '<div class="transfer-section" style="margin-bottom:0; padding-top:18px; border-top:1px solid var(--border);">' +
        '<h3>2. Import Save Code from Another Browser / Site</h3>' +
        '<textarea class="code-textarea" id="import-code-box" placeholder="Paste an ATL2-... save code here...">' + (prefillCode || '') + '</textarea>' +
        '<div style="display:flex; align-items:center; justify-content:space-between; gap:8px; margin-top:10px; flex-wrap:wrap;">' +
          '<label class="btn btn-secondary btn-sm" style="cursor:pointer;">' +
            'Load .atelier File' +
            '<input type="file" id="import-file-input" accept=".atelier,.txt,text/plain" style="display:none;" />' +
          '</label>' +
          '<button class="btn btn-secondary btn-sm" id="btn-validate-code">Verify Code</button>' +
        '</div>' +
        '<div id="import-feedback"></div>' +
      '</div>';

    const importBox = dialogEl.querySelector('#import-code-box');
    const feedbackEl = dialogEl.querySelector('#import-feedback');

    function validateAndPreview() {
      const val = importBox.value.trim();
      if (!val) {
        pendingParsed = null;
        feedbackEl.innerHTML = '';
        return;
      }
      const res = Atelier.storage.parseSaveCode(val);
      if (!res.ok) {
        pendingParsed = null;
        feedbackEl.innerHTML =
          '<div class="transfer-preview" style="border-style:dashed;">' +
            '<strong class="mono" style="font-size:0.74rem;">INVALID CODE</strong>' +
            '<div style="margin-top:4px; color:var(--ink-secondary);">' + res.error + '</div>' +
          '</div>';
        return;
      }
      pendingParsed = res;
      const s = res.summary;
      feedbackEl.innerHTML =
        '<div class="transfer-preview">' +
          '<div class="mono" style="font-size:0.72rem; margin-bottom:6px;">✓ VALID SAVE CODE DETECTED</div>' +
          '<div style="margin-bottom:12px;">' +
            '<strong>' + s.daysCount + '</strong> ' + (s.daysCount === 1 ? 'day' : 'days') + ' logged · ' +
            '<strong>' + s.gamesCount + '</strong> completed ' + (s.gamesCount === 1 ? 'study' : 'studies') + ' · ' +
            '<strong>' + s.trophiesCount + '</strong> ' + (s.trophiesCount === 1 ? 'trophy' : 'trophies') + ' · ' +
            'Best streak <strong>' + s.bestStreak + 'd</strong>' +
          '</div>' +
          '<div style="display:flex; flex-wrap:wrap; gap:8px;">' +
            '<button class="btn btn-primary btn-sm" id="btn-apply-merge">Merge with Current (Recommended)</button>' +
            '<button class="btn btn-secondary btn-sm" id="btn-apply-replace">Replace All Progress</button>' +
          '</div>' +
        '</div>';

      feedbackEl.querySelector('#btn-apply-merge').addEventListener('click', () => {
        Atelier.storage.applyImportedState(pendingParsed.state, 'merge');
        ctx.onImported('Progress merged cleanly!');
      });
      feedbackEl.querySelector('#btn-apply-replace').addEventListener('click', () => {
        Atelier.storage.applyImportedState(pendingParsed.state, 'replace');
        ctx.onImported('Progress restored from save code!');
      });
    }

    dialogEl.querySelector('#transfer-close').addEventListener('click', () => ctx.closeModal());

    dialogEl.querySelector('#btn-copy-code').addEventListener('click', () => {
      ctx.copyText(currentCode, 'Save code copied — paste it in any browser!');
    });

    dialogEl.querySelector('#btn-copy-link').addEventListener('click', () => {
      const base = window.location.href.split('#')[0];
      const url = base + '#import=' + encodeURIComponent(currentCode);
      ctx.copyText(url, 'Transfer link copied to clipboard!');
    });

    dialogEl.querySelector('#btn-download-backup').addEventListener('click', () => {
      const blob = new Blob([currentCode + '\n'], { type: 'text/plain;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'atelier-backup-' + Atelier.rng.getTodayKey() + '.atelier';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      ctx.toast('Downloaded .atelier backup file');
    });

    dialogEl.querySelector('#btn-validate-code').addEventListener('click', validateAndPreview);
    importBox.addEventListener('input', () => {
      if (importBox.value.trim().startsWith('ATL2-')) validateAndPreview();
    });

    dialogEl.querySelector('#import-file-input').addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        importBox.value = String(reader.result || '').trim();
        validateAndPreview();
      };
      reader.readAsText(file);
    });

    if (prefillCode) validateAndPreview();
  }

  Atelier.views = Atelier.views || {};
  Atelier.views.transfer = { renderModal: renderModal };
})(window);
