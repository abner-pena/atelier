/* ==========================================================================
   ATELIER — Game 3: MIXLAB (Colorfle-Style 3-Slot Subtractive Paint Mixing)
   Pick 3 paints from a 12-tube artist box at 50% / 33% / 17% ratios.
   Blends via Kubelka-Munk physics + gives Wordle-style slot deduction clues.
   ========================================================================== */
(function (global) {
  'use strict';

  const Atelier = (global.Atelier = global.Atelier || {});
  const MAX_TRIES = 6;
  const SLOT_WEIGHTS = [3, 2, 1];
  const SLOT_LABELS = ['50% BASE', '33% MID', '17% ACCENT'];

  function mixSlots(slotIds) {
    const map = {};
    for (let i = 0; i < 3; i++) {
      const id = slotIds[i];
      if (id) map[id] = (map[id] || 0) + SLOT_WEIGHTS[i];
    }
    return Atelier.color.mixPigments(map);
  }

  function generatePuzzle(seed) {
    const rng = Atelier.rng.createRng('mixlab7:' + seed);
    const allIds = Atelier.color.MIXLAB_TUBES;
    const chromatic = allIds.filter((id) => id !== 'mix_white' && id !== 'mix_black');

    // Guarantee at least 2 distinct chromatic colors from Red/Yellow/Blue/Cyan/Magenta
    const pickChrom = rng.shuffle(chromatic).slice(0, 2);
    const rem = allIds.filter((id) => pickChrom.indexOf(id) === -1);
    const third = rng.pick(rem);
    const secret = rng.shuffle([pickChrom[0], pickChrom[1], third]);

    const target = mixSlots(secret);
    return {
      secret: secret, // [id0 (50%), id1 (33%), id2 (17%)]
      target: target
    };
  }

  function evaluateSlots(guess, secret) {
    // All 3 secret tubes are distinct, making Wordle feedback crystal clear
    return guess.map((gid, i) => {
      if (gid === secret[i]) return 'exact';
      if (secret.indexOf(gid) !== -1) return 'misplaced';
      return 'absent';
    });
  }

  function mount(container, opts) {
    const isPractice = !!opts.practice;
    const dateKey = opts.dateKey;
    const seed = isPractice ? opts.practiceSeed : dateKey;
    const puzzle = generatePuzzle(seed);
    const existingDaily = !isPractice ? Atelier.storage.getDailyRecord(dateKey, 'mixlab') : null;

    let slots = [null, null, null];
    let activeSlot = 0;
    let attempts = []; // { slots, fb, mix, score }
    let tubeStatus = {}; // id -> 'exact' | 'misplaced' | 'absent'
    let done = !!existingDaily;
    let bestScore = existingDaily ? existingDaily.score : 0;
    let bestHex = existingDaily ? puzzle.target.hex : null;
    let finalAttempts = existingDaily ? existingDaily.attempts : 0;

    function selectTube(tubeId) {
      if (done) return;
      slots[activeSlot] = tubeId;
      // Auto-advance to next empty slot
      const nextEmpty = slots.findIndex((s) => s === null);
      if (nextEmpty !== -1) activeSlot = nextEmpty;
      else activeSlot = (activeSlot + 1) % 3;
      render();
    }

    function submitMix() {
      if (done || slots.some((s) => !s)) return;
      const mix = mixSlots(slots);
      const fb = evaluateSlots(slots, puzzle.secret);
      const exactFormula = fb.every((x) => x === 'exact');
      const score = exactFormula ? 100 : Atelier.color.perceptualMatchScore(mix, puzzle.target);

      slots.forEach((tid, i) => {
        const st = fb[i];
        const prev = tubeStatus[tid];
        if (st === 'exact' || (st === 'misplaced' && prev !== 'exact') || (!prev && st === 'absent')) {
          tubeStatus[tid] = st;
        }
      });

      attempts.push({ slots: slots.slice(), fb: fb, mix: mix, score: score });
      if (score >= bestScore) {
        bestScore = score;
        bestHex = mix.hex;
      }

      if (exactFormula || attempts.length >= MAX_TRIES) {
        done = true;
        finalAttempts = attempts.length;
        if (!isPractice) {
          opts.onComplete({
            score: bestScore,
            won: bestScore >= 92,
            attempts: finalAttempts
          });
        }
      } else {
        // Pre-fill exact-matched slots for effortless flow, clear non-exact slots
        const nextSlots = [null, null, null];
        for (let i = 0; i < 3; i++) {
          if (fb[i] === 'exact') nextSlots[i] = slots[i];
        }
        slots = nextSlots;
        const firstEmpty = slots.findIndex((s) => s === null);
        activeSlot = firstEmpty !== -1 ? firstEmpty : 0;
      }
      render();
    }

    function render() {
      const latest = attempts.length ? attempts[attempts.length - 1] : null;
      const rightHex = done && bestHex ? bestHex : (latest ? latest.mix.hex : null);

      let html =
        '<div class="round-bar">' +
          '<span>3-COLOR FORMULA · 7 STUDIO PAINTS</span>' +
          '<span>' + (done ? 'COMPLETED' : 'MIX ' + (attempts.length + 1) + ' OF ' + MAX_TRIES) + '</span>' +
        '</div>' +
        '<p class="studio-instruction">Combine 3 paints from the <strong>7-color palette</strong> (Red, Yellow, Blue, Cyan, Magenta, White, Black) into the <strong>50% / 33% / 17%</strong> jars. Feedback: <strong>✓</strong> right color &amp; jar · <strong>↔</strong> right color, wrong jar · <strong>✕</strong> not used.</p>' +
        '<div class="pigment-compare">' +
          '<div class="paint-dab-box">' +
            '<div class="swatch-frame-label"><span>Target Paint Mix</span><span class="mono">' + (done ? puzzle.target.hex : 'MYSTERY BLEND') + '</span></div>' +
            '<div class="paint-swatch-large" style="background:' + puzzle.target.hex + ';"></div>' +
          '</div>' +
          '<div class="paint-dab-box">' +
            '<div class="swatch-frame-label"><span>' + (done ? 'Best Mix' : 'Latest Mix') + '</span><span class="mono">' + (rightHex ? (done ? bestScore : latest.score) + '% MATCH' : 'EMPTY WELL') + '</span></div>' +
            (rightHex
              ? '<div class="paint-swatch-large" style="background:' + rightHex + ';"></div>'
              : '<div class="paint-swatch-large swatch-veiled"><div>FILL ALL 3 PAINT JARS<br><span style="opacity:0.75;">Then press Mix Paint</span></div></div>') +
          '</div>' +
        '</div>';

      if (!done) {
        html +=
          '<div class="mixlab-slots">' +
            slots.map((tid, idx) => {
              const tube = tid ? Atelier.color.PAINT_TUBES[tid] : null;
              return (
                '<button class="mix-slot ' + (activeSlot === idx ? 'active-slot ' : '') + (tube ? 'filled' : '') + '" data-slot="' + idx + '">' +
                  '<span class="mix-slot-pct">' + SLOT_LABELS[idx] + '</span>' +
                  (tube
                    ? '<span class="mix-slot-blob" style="background:' + tube.hex + ';"></span>' +
                      '<span style="font-size:0.78rem; font-weight:600;">' + tube.short + '</span>'
                    : '<span class="mono" style="font-size:0.72rem; color:var(--ink-muted);">Pick tube</span>') +
                '</button>'
              );
            }).join('') +
          '</div>' +
          '<div class="tube-box-7">' +
            Atelier.color.MIXLAB_TUBES.map((tid) => {
              const t = Atelier.color.PAINT_TUBES[tid];
              const st = tubeStatus[tid];
              const cls = 'tube-pill' + (st === 'absent' ? ' eliminated' : (st ? ' confirmed' : ''));
              return (
                '<button class="' + cls + '" data-tube="' + tid + '" title="' + t.name + '">' +
                  '<span class="tube-pill-dot" style="background:' + t.hex + ';"></span>' +
                  '<span class="tube-pill-label">' + t.short + '</span>' +
                '</button>'
              );
            }).join('') +
          '</div>' +
          '<div style="display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap;">' +
            '<button class="btn btn-secondary btn-sm" id="mix-clear-btn">Clear Jars</button>' +
            '<button class="btn btn-primary" id="mix-submit-btn" ' + (slots.some((s) => !s) ? 'disabled' : '') + '>Mix Paint (' + (attempts.length + 1) + '/' + MAX_TRIES + ')</button>' +
          '</div>';
      } else {
        const badge = bestScore === 100 ? 'EXACT FORMULA' : bestScore >= 92 ? 'MATCHED' : 'STUDIED';
        const formulaHtml = puzzle.secret.map((tid, i) => {
          const t = Atelier.color.PAINT_TUBES[tid];
          return (
            '<span style="display:inline-flex; align-items:center; gap:6px; margin-right:14px;">' +
              '<span class="slot-fb-dot" style="background:' + t.hex + '; width:14px; height:14px;"></span>' +
              '<strong>' + SLOT_LABELS[i].split(' ')[0] + '</strong> ' + t.name +
            '</span>'
          );
        }).join('');

        html +=
          '<div class="result-card">' +
            '<div class="result-header">' +
              '<div>' +
                '<span class="tag tag-solid">' + badge + '</span>' +
                '<h2 class="serif" style="margin:8px 0 0; font-size:1.85rem; font-weight:400;">Secret Studio Recipe</h2>' +
              '</div>' +
              '<div class="result-score-big">' + bestScore + '%</div>' +
            '</div>' +
            '<div style="padding:12px; border:1px solid var(--border); background:var(--bg); border-radius:var(--radius-xs); font-size:0.84rem; display:flex; flex-wrap:wrap; gap:8px;">' +
              formulaHtml +
            '</div>' +
            '<div class="studio-note"><strong>Subtractive Paint Physics</strong>Unlike screens that add RGB light, physical paint pigments absorb wavelengths and reflect what remains — letting Blue + Yellow blend into living green and complements neutralize into rich earth tones.</div>' +
            '<div class="result-actions">' +
              (!isPractice ? '<button class="btn btn-primary" id="mix-share-btn">' + Atelier.icons.ui.share + ' Share Result</button>' : '') +
              '<button class="btn btn-secondary" id="mix-practice-btn">' + Atelier.icons.ui.refresh + ' ' + (isPractice ? 'New Practice Recipe' : 'Practice Endless') + '</button>' +
              '<button class="btn btn-ghost" id="mix-home-btn">Back to Studio</button>' +
            '</div>' +
          '</div>';
      }

      if (attempts.length > 0) {
        html +=
          '<div class="swatch-history">' +
            attempts.slice().reverse().map((att, revIdx) => {
              const num = attempts.length - revIdx;
              const sym = { exact: '✓', misplaced: '↔', absent: '✕' };
              return (
                '<div class="mixlab-history-row">' +
                  '<span class="mono" style="font-size:0.74rem; color:var(--ink-muted);">#' + num + '</span>' +
                  '<span style="height:32px; border-radius:3px; border:1px solid var(--border); background:' + att.mix.hex + ';"></span>' +
                  '<div class="mixlab-slot-badges">' +
                    att.slots.map((tid, i) => {
                      const t = Atelier.color.PAINT_TUBES[tid];
                      const st = att.fb[i];
                      return (
                        '<span class="slot-fb ' + st + '">' +
                          '<span class="slot-fb-dot" style="background:' + t.hex + ';"></span>' +
                          '<span style="overflow:hidden; text-overflow:ellipsis;">' + t.short + '</span>' +
                          '<span style="margin-left:auto;">' + sym[st] + '</span>' +
                        '</span>'
                      );
                    }).join('') +
                  '</div>' +
                  '<strong class="mono" style="font-size:0.78rem; text-align:right;">' + att.score + '%</strong>' +
                '</div>'
              );
            }).join('') +
          '</div>';
      }

      container.innerHTML = '<div class="studio-panel">' + html + '</div>';
      bindEvents();
    }

    function bindEvents() {
      container.querySelectorAll('[data-slot]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.getAttribute('data-slot'));
          if (activeSlot === idx && slots[idx]) {
            slots[idx] = null;
          } else {
            activeSlot = idx;
          }
          render();
        });
      });

      container.querySelectorAll('[data-tube]').forEach((btn) => {
        btn.addEventListener('click', () => selectTube(btn.getAttribute('data-tube')));
      });

      const clearBtn = container.querySelector('#mix-clear-btn');
      if (clearBtn) {
        clearBtn.addEventListener('click', () => {
          slots = [null, null, null];
          activeSlot = 0;
          render();
        });
      }

      const submitBtn = container.querySelector('#mix-submit-btn');
      if (submitBtn) submitBtn.addEventListener('click', submitMix);

      const shareBtn = container.querySelector('#mix-share-btn');
      if (shareBtn) {
        shareBtn.addEventListener('click', () => {
          const glyphs = attempts.length
            ? attempts[attempts.length - 1].fb.map((f) => (f === 'exact' ? '■' : f === 'misplaced' ? '▣' : '□')).join('')
            : '';
          opts.onCopy(
            Atelier.storage.buildGameShareText(
              'mixlab',
              dateKey,
              bestScore,
              (finalAttempts || 1) + '/' + MAX_TRIES + ' mixes ' + glyphs
            ),
            'Mixlab result copied to clipboard'
          );
        });
      }

      const pBtn = container.querySelector('#mix-practice-btn');
      if (pBtn) pBtn.addEventListener('click', () => opts.onStartPractice());
      const hBtn = container.querySelector('#mix-home-btn');
      if (hBtn) hBtn.addEventListener('click', () => opts.onGoHome());
    }

    render();
  }

  Atelier.games = Atelier.games || {};
  Atelier.games.mixlab = { mount: mount };
})(window);
