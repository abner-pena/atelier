/* ==========================================================================
   ATELIER — Game 1: HEXCODE (Wordle for #RRGGBB Hex Colors)
   Decode today's target swatch in 5 guesses with per-digit directional clues.
   ========================================================================== */
(function (global) {
  'use strict';

  const Atelier = (global.Atelier = global.Atelier || {});
  const MAX_GUESSES = 5;
  const HEX_CHARS = '0123456789ABCDEF';

  function generatePuzzle(seed) {
    const rng = Atelier.rng.createRng('hexcode:' + seed);
    const pick = rng.pick(Atelier.color.ARCHIVAL_PIGMENTS);
    const hex = pick.hex.replace('#', '').toUpperCase();
    return {
      name: pick.name,
      hex: '#' + hex,
      digits: hex,
      rgb: Atelier.color.hexToRgb('#' + hex),
      note: pick.note
    };
  }

  function evaluateDigits(guessStr, targetStr) {
    const out = [];
    for (let i = 0; i < 6; i++) {
      const g = parseInt(guessStr[i], 16);
      const t = parseInt(targetStr[i], 16);
      const diff = t - g;
      if (diff === 0) out.push({ ch: guessStr[i], cls: 'exact', arrow: '✓' });
      else if (Math.abs(diff) <= 2) out.push({ ch: guessStr[i], cls: 'close', arrow: diff > 0 ? '↑' : '↓' });
      else out.push({ ch: guessStr[i], cls: 'far', arrow: diff > 0 ? '▲▲' : '▼▼' });
    }
    return out;
  }

  function mount(container, opts) {
    const isPractice = !!opts.practice;
    const dateKey = opts.dateKey;
    const seed = isPractice ? opts.practiceSeed : dateKey;
    const puzzle = generatePuzzle(seed);
    const existingDaily = !isPractice ? Atelier.storage.getDailyRecord(dateKey, 'hexcode') : null;

    let guesses = []; // { digits, evals, hex, score }
    let current = '';
    let done = !!existingDaily;
    let bestScore = existingDaily ? existingDaily.score : 0;
    let bestHex = existingDaily ? puzzle.hex : null;
    let finalAttempts = existingDaily ? existingDaily.attempts : 0;

    function handleKey(key) {
      if (done) return;
      const k = key.toUpperCase();
      if (k === 'BACKSPACE' || k === 'DEL') {
        if (current.length > 0) {
          current = current.slice(0, -1);
          render();
        }
      } else if (k === 'ENTER') {
        submitGuess();
      } else if (k.length === 1 && HEX_CHARS.indexOf(k) !== -1 && current.length < 6) {
        current += k;
        render();
      }
    }

    function submitGuess() {
      if (done || current.length !== 6) return;
      const gHex = '#' + current;
      const gRgb = Atelier.color.hexToRgb(gHex);
      const exactHit = current === puzzle.digits;
      const score = exactHit ? 100 : Atelier.color.perceptualMatchScore(gRgb, puzzle.rgb);
      const evals = evaluateDigits(current, puzzle.digits);

      guesses.push({ digits: current, evals: evals, hex: gHex, score: score });
      if (score >= bestScore) {
        bestScore = score;
        bestHex = gHex;
      }
      current = '';

      if (exactHit || guesses.length >= MAX_GUESSES) {
        done = true;
        finalAttempts = guesses.length;
        if (!isPractice) {
          opts.onComplete({
            score: bestScore,
            won: bestScore >= 92,
            attempts: finalAttempts
          });
        }
      }
      render();
    }

    function onWindowKeydown(e) {
      if (!document.body.contains(container)) {
        window.removeEventListener('keydown', onWindowKeydown);
        return;
      }
      // Don't hijack typing inside modals/inputs
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key.toUpperCase();
      if (k === 'BACKSPACE' || k === 'ENTER' || (k.length === 1 && HEX_CHARS.indexOf(k) !== -1)) {
        e.preventDefault();
        handleKey(k);
      }
    }
    window.addEventListener('keydown', onWindowKeydown);

    function render() {
      const latestGuess = guesses.length ? guesses[guesses.length - 1] : null;
      const rightHex = done && bestHex ? bestHex : (latestGuess ? latestGuess.hex : null);

      const channelLabels =
        '<div class="hex-row" style="margin-bottom:-2px;">' +
          '<span></span>' +
          '<span class="mono hex-channel-label" style="grid-column:span 2; text-align:center; font-size:0.68rem; color:var(--ink-muted);">RED (00–FF)</span>' +
          '<span class="mono hex-channel-label" style="grid-column:span 2; text-align:center; font-size:0.68rem; color:var(--ink-muted);">GREEN (00–FF)</span>' +
          '<span class="mono hex-channel-label" style="grid-column:span 2; text-align:center; font-size:0.68rem; color:var(--ink-muted);">BLUE (00–FF)</span>' +
          '<span></span><span></span>' +
        '</div>';

      const rowsHtml = Array.from({ length: MAX_GUESSES }, (_, r) => {
        const g = guesses[r];
        if (g) {
          return (
            '<div class="hex-row">' +
              '<span class="hex-hash">#</span>' +
              g.evals.map((ev) =>
                '<div class="hex-cell ' + ev.cls + '">' +
                  '<span>' + ev.ch + '</span>' +
                  '<span class="hex-hint-arrow">' + ev.arrow + '</span>' +
                '</div>'
              ).join('') +
              '<div class="hex-row-chip" style="background:' + g.hex + ';" title="' + g.hex + '"></div>' +
              '<div class="hex-row-score">' + g.score + '%</div>' +
            '</div>'
          );
        }
        const isCurrentRow = !done && r === guesses.length;
        return (
          '<div class="hex-row">' +
            '<span class="hex-hash">#</span>' +
            Array.from({ length: 6 }, (_, c) => {
              const ch = isCurrentRow ? (current[c] || '') : '';
              const cls = isCurrentRow ? (ch ? 'filled' : (c === current.length ? 'active' : '')) : '';
              return '<div class="hex-cell ' + cls + '">' + ch + '</div>';
            }).join('') +
            '<div class="hex-row-chip"></div>' +
            '<div class="hex-row-score">—</div>' +
          '</div>'
        );
      }).join('');

      let html =
        '<div class="round-bar">' +
          '<span>GUESS THE 6-DIGIT HEX COLOR</span>' +
          '<span>' + (done ? 'COMPLETED' : 'TRY ' + (guesses.length + 1) + ' OF ' + MAX_GUESSES) + '</span>' +
        '</div>' +
        '<p class="studio-instruction">Decode today’s color as <strong>#RRGGBB</strong> (0 = darkest, F = brightest). Clues: <strong>✓</strong> exact · <strong>↑ / ↓</strong> within ±2 · <strong>▲▲ / ▼▼</strong> further away.</p>' +
        '<div class="hex-hero">' +
          '<div class="hex-swatch-card">' +
            '<div class="swatch-frame-label"><span>Target Swatch</span><span class="mono">' + (done ? puzzle.hex : '#??????') + '</span></div>' +
            '<div class="hex-swatch-fill" style="background:' + puzzle.hex + ';">' +
              (done ? '<span class="value-badge-overlay">' + puzzle.name + '</span>' : '') +
            '</div>' +
          '</div>' +
          '<div class="hex-swatch-card">' +
            '<div class="swatch-frame-label"><span>' + (done ? 'Best Match' : 'Latest Guess') + '</span><span class="mono">' + (rightHex ? rightHex + ' · ' + (done ? bestScore : latestGuess.score) + '%' : 'AWAITING GUESS') + '</span></div>' +
            (rightHex
              ? '<div class="hex-swatch-fill" style="background:' + rightHex + ';"></div>'
              : '<div class="hex-swatch-fill swatch-veiled"><div>TYPE 6 HEX DIGITS<br><span style="opacity:0.75;">e.g. D4 7A 3C</span></div></div>') +
          '</div>' +
        '</div>' +
        '<div class="hex-board">' + channelLabels + rowsHtml + '</div>';

      if (!done) {
        const row1 = ['0', '1', '2', '3', '4', '5', '6', '7'];
        const row2 = ['8', '9', 'A', 'B', 'C', 'D', 'E', 'F'];
        html +=
          '<div class="hex-keyboard">' +
            '<div class="hex-kb-row">' + row1.map((k) => '<button class="hex-key" data-hex-key="' + k + '">' + k + '</button>').join('') + '</div>' +
            '<div class="hex-kb-row">' + row2.map((k) => '<button class="hex-key" data-hex-key="' + k + '">' + k + '</button>').join('') + '</div>' +
            '<div class="hex-kb-row">' +
              '<button class="hex-key hex-key-wide" data-hex-key="BACKSPACE">⌫ Delete</button>' +
              '<button class="hex-key hex-key-wide btn-primary" style="border-color:var(--invert-bg);" data-hex-key="ENTER" ' + (current.length !== 6 ? 'disabled' : '') + '>Submit #' + (current || '______') + '</button>' +
            '</div>' +
          '</div>';
      } else {
        const badge = bestScore === 100 ? 'EXACT HEX' : bestScore >= 92 ? 'DECODED' : 'STUDIED';
        html +=
          '<div class="result-card">' +
            '<div class="result-header">' +
              '<div>' +
                '<span class="tag tag-solid">' + badge + '</span>' +
                '<h2 class="serif" style="margin:8px 0 0; font-size:1.85rem; font-weight:400;">' + puzzle.name + ' · <span class="mono" style="font-size:1.25rem;">' + puzzle.hex + '</span></h2>' +
              '</div>' +
              '<div class="result-score-big">' + bestScore + '%</div>' +
            '</div>' +
            '<div class="mono" style="font-size:0.78rem; color:var(--ink-secondary);">RGB(' + puzzle.rgb.r + ', ' + puzzle.rgb.g + ', ' + puzzle.rgb.b + ') · ' + (finalAttempts || 1) + ' / ' + MAX_GUESSES + ' GUESSES</div>' +
            '<div class="studio-note"><strong>Color Story</strong>' + puzzle.note + '</div>' +
            '<div class="result-actions">' +
              (!isPractice ? '<button class="btn btn-primary" id="hex-share-btn">' + Atelier.icons.ui.share + ' Share Result</button>' : '') +
              '<button class="btn btn-secondary" id="hex-practice-btn">' + Atelier.icons.ui.refresh + ' ' + (isPractice ? 'New Practice Color' : 'Practice Endless') + '</button>' +
              '<button class="btn btn-ghost" id="hex-home-btn">Back to Studio</button>' +
            '</div>' +
          '</div>';
      }

      container.innerHTML = '<div class="studio-panel">' + html + '</div>';
      bindEvents();
    }

    function bindEvents() {
      container.querySelectorAll('[data-hex-key]').forEach((btn) => {
        btn.addEventListener('click', () => handleKey(btn.getAttribute('data-hex-key')));
      });

      const shareBtn = container.querySelector('#hex-share-btn');
      if (shareBtn) {
        shareBtn.addEventListener('click', () => {
          const lastEvals = guesses.length ? guesses[guesses.length - 1].evals : null;
          const rowGlyphs = lastEvals
            ? lastEvals.map((e) => (e.cls === 'exact' ? '■' : e.cls === 'close' ? '▣' : '□')).join('')
            : '';
          opts.onCopy(
            Atelier.storage.buildGameShareText(
              'hexcode',
              dateKey,
              bestScore,
              puzzle.name + ' · ' + (finalAttempts || 1) + '/' + MAX_GUESSES + ' tries ' + rowGlyphs
            ),
            'Hexcode result copied to clipboard'
          );
        });
      }

      const pBtn = container.querySelector('#hex-practice-btn');
      if (pBtn) pBtn.addEventListener('click', () => opts.onStartPractice());
      const hBtn = container.querySelector('#hex-home-btn');
      if (hBtn) hBtn.addEventListener('click', () => opts.onGoHome());
    }

    render();
  }

  Atelier.games = Atelier.games || {};
  Atelier.games.hexcode = { mount: mount };
})(window);
