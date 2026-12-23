/* ==========================================================================
   ATELIER — Game 5: SWATCHES (Color Names, Odd Shade Out & Albers Illusions)
   6 colorful, rapid-fire daily rounds tailored to Art & Design students:
   1. Name That Pigment (color -> 4 artist names)
   2. Spot the Pigment (artist name -> 4 rich color swatches)
   3. Odd Shade Out (4x4 grid, warm/cool hue shift)
   4. Odd Shade Out II (4x4 grid, tighter chromatic shift)
   5. Albers Illusion I (Simultaneous hue/temperature contrast)
   6. Albers Illusion II (Simultaneous value contrast)
   ========================================================================== */
(function (global) {
  'use strict';

  const Atelier = (global.Atelier = global.Atelier || {});

  function pickSimilarDistractors(target, pool, count, rng) {
    const tRgb = Atelier.color.hexToRgb(target.hex);
    const ranked = pool
      .filter((p) => p.name !== target.name)
      .map((p) => ({ p: p, de: Atelier.color.deltaE2000(tRgb, Atelier.color.hexToRgb(p.hex)) }))
      .filter((x) => x.de >= 8 && x.de <= 48)
      .sort((a, b) => a.de - b.de);
    const candidates = ranked.length >= count + 3 ? ranked.slice(0, 10) : pool.filter((p) => p.name !== target.name).map((p) => ({ p: p }));
    return rng.shuffle(candidates).slice(0, count).map((x) => x.p);
  }

  function makeOddGridRound(rng, difficulty, title) {
    const baseH = rng.int(0, 359);
    const baseS = rng.int(55, 86);
    const baseV = rng.int(54, 84);
    const baseRgb = Atelier.color.hsvToRgb(baseH, baseS, baseV);
    const baseHex = Atelier.color.rgbToHex(baseRgb.r, baseRgb.g, baseRgb.b);

    // Shift hue or value cleanly so it's distinctly noticeable to a sharp eye
    const sign = rng.chance(0.5) ? 1 : -1;
    let oddRgb;
    if (difficulty === 1) {
      oddRgb = Atelier.color.hsvToRgb((baseH + sign * rng.int(11, 15) + 360) % 360, baseS, Math.max(25, Math.min(96, baseV + sign * 6)));
    } else {
      oddRgb = Atelier.color.hsvToRgb((baseH + sign * rng.int(7, 10) + 360) % 360, Math.max(30, Math.min(98, baseS + sign * 8)), Math.max(25, Math.min(96, baseV - sign * 5)));
    }
    const oddHex = Atelier.color.rgbToHex(oddRgb.r, oddRgb.g, oddRgb.b);
    const oddIdx = rng.int(0, 15);
    const cells = Array.from({ length: 16 }, (_, i) => (i === oddIdx ? oddHex : baseHex));

    return {
      type: 'odd',
      title: title,
      cells: cells,
      oddIdx: oddIdx,
      baseHex: baseHex,
      oddHex: oddHex,
      note: 'Spotting subtle shifts inside repeating fields of color sharpens hue discrimination — essential for brand consistency, digital coloring, and glaze matching.'
    };
  }

  function makeAlbersRound(rng, mode, title) {
    let centerLab, surroundHex, note;
    if (mode === 'hue') {
      // Mid-tone desaturated/warm-neutral center inside a vibrant complementary surround
      const h = rng.int(0, 359);
      const cRgb = Atelier.color.hsvToRgb(h, rng.int(34, 52), rng.int(56, 72));
      centerLab = Atelier.color.rgbToLab(cRgb);
      const surRgb = Atelier.color.hsvToRgb((h + rng.pick([130, 180, 230])) % 360, rng.int(78, 95), rng.int(68, 88));
      surroundHex = Atelier.color.rgbToHex(surRgb.r, surRgb.g, surRgb.b);
      note = 'Josef Albers’ Simultaneous Contrast: a strong surrounding hue pushes your eye to perceive the center color as shifting toward the surround’s opposite!';
    } else {
      // Mid-value color inside very light OR very dark surround
      const h = rng.int(0, 359);
      const cRgb = Atelier.color.hsvToRgb(h, rng.int(42, 65), rng.int(52, 64));
      centerLab = Atelier.color.rgbToLab(cRgb);
      const lightSur = rng.chance(0.5);
      const surRgb = Atelier.color.hsvToRgb((h + rng.int(-30, 30) + 360) % 360, rng.int(22, 48), lightSur ? 94 : 18);
      surroundHex = Atelier.color.rgbToHex(surRgb.r, surRgb.g, surRgb.b);
      note = 'Value Relativity (Albers): the exact same pigment appears noticeably darker against a bright field and glowing lighter against a deep shadow ground.';
    }

    const trueRgb = Atelier.color.labToRgb(centerLab.L, centerLab.a, centerLab.b);
    const trueHex = Atelier.color.rgbToHex(trueRgb.r, trueRgb.g, trueRgb.b);

    // Generate 3 plausible distractor twins shifted in lightness / warmth
    const offsets = mode === 'hue'
      ? [[0, 12, -10], [0, -12, 10], [8, 6, 8]]
      : [[11, 0, 0], [-11, 0, 0], [6, 8, -6]];

    const choices = [{ hex: trueHex, isTrue: true }].concat(
      offsets.map((off) => {
        const rgb = Atelier.color.labToRgb(
          Math.max(12, Math.min(90, centerLab.L + off[0])),
          centerLab.a + off[1],
          centerLab.b + off[2]
        );
        return { hex: Atelier.color.rgbToHex(rgb.r, rgb.g, rgb.b), isTrue: false };
      })
    );

    return {
      type: 'albers',
      title: title,
      trueHex: trueHex,
      surroundHex: surroundHex,
      choices: rng.shuffle(choices),
      note: note
    };
  }

  function generateRounds(seed) {
    const rng = Atelier.rng.createRng('swatches:' + seed);
    const pool = Atelier.color.ARCHIVAL_PIGMENTS;
    const picks = rng.shuffle(pool);

    const p1 = picks[0];
    const d1 = pickSimilarDistractors(p1, pool, 3, rng);

    const p2 = picks[1];
    const d2 = pickSimilarDistractors(p2, pool, 3, rng);

    return [
      {
        type: 'name_from_color',
        title: 'Name That Pigment',
        target: p1,
        options: rng.shuffle([p1].concat(d1)),
        note: p1.note
      },
      {
        type: 'color_from_name',
        title: 'Spot the Swatch',
        target: p2,
        options: rng.shuffle([p2].concat(d2)),
        note: p2.note
      },
      makeOddGridRound(rng, 1, 'Odd Shade Out I'),
      makeOddGridRound(rng, 2, 'Odd Shade Out II'),
      makeAlbersRound(rng, 'hue', 'Albers Illusion I'),
      makeAlbersRound(rng, 'value', 'Albers Illusion II')
    ];
  }

  function mount(container, opts) {
    const isPractice = !!opts.practice;
    const dateKey = opts.dateKey;
    const seed = isPractice ? opts.practiceSeed : dateKey;
    const rounds = generateRounds(seed);
    const existingDaily = !isPractice ? Atelier.storage.getDailyRecord(dateKey, 'swatches') : null;

    let roundIdx = 0;
    let answered = false;
    let picked = null;
    let results = []; // { correct, label }
    let finished = !!existingDaily;
    let finalScore = existingDaily ? existingDaily.score : 0;

    function render() {
      if (finished) {
        const correctCount = results.length ? results.filter((r) => r.correct).length : Math.round((finalScore / 100) * 6);
        const badge = finalScore === 100 ? 'ALBERS SCHOLAR' : finalScore >= 67 ? 'SHARP EYE' : 'STUDIED';
        container.innerHTML =
          '<div class="studio-panel">' +
            '<div class="result-card" style="margin-top:0;">' +
              '<div class="result-header">' +
                '<div>' +
                  '<span class="tag tag-solid">' + badge + '</span>' +
                  '<h2 class="serif" style="margin:8px 0 0; font-size:1.85rem; font-weight:400;">' + correctCount + ' of 6 Color Rounds Nailed</h2>' +
                '</div>' +
                '<div class="result-score-big">' + finalScore + '%</div>' +
              '</div>' +
              (results.length
                ? '<div class="swatch-history" style="margin-top:14px;">' +
                    results.map((r, i) =>
                      '<div class="day-detail-row">' +
                        '<span><strong>' + rounds[i].title + '</strong></span>' +
                        '<span class="mono">' + (r.correct ? '✓ CORRECT' : '✕ MISSED') + '</span>' +
                      '</div>'
                    ).join('') +
                  '</div>'
                : '') +
              '<div class="studio-note"><strong>Color Literacy</strong>First-year color foundations combine pigment vocabulary, fine hue discrimination, and Josef Albers’ laws of color interaction — because no color is ever truly seen alone.</div>' +
              '<div class="result-actions">' +
                (!isPractice ? '<button class="btn btn-primary" id="sw-share-btn">' + Atelier.icons.ui.share + ' Share Result</button>' : '') +
                '<button class="btn btn-secondary" id="sw-practice-btn">' + Atelier.icons.ui.refresh + ' ' + (isPractice ? 'Play 6 New Rounds' : 'Practice Endless') + '</button>' +
                '<button class="btn btn-ghost" id="sw-home-btn">Back to Studio</button>' +
              '</div>' +
            '</div>' +
          '</div>';
        bindDoneEvents();
        return;
      }

      const rd = rounds[roundIdx];
      const letters = ['A', 'B', 'C', 'D'];
      let body =
        '<div class="round-bar">' +
          '<span>ROUND ' + (roundIdx + 1) + ' OF ' + rounds.length + ' · ' + rd.title.toUpperCase() + '</span>' +
          '<div class="round-dots">' +
            rounds.map((_, i) =>
              '<span class="round-dot ' + (i < roundIdx ? 'done' : i === roundIdx ? 'current' : '') + '"></span>'
            ).join('') +
          '</div>' +
        '</div>';

      if (rd.type === 'name_from_color') {
        body +=
          '<p class="studio-instruction">Which classic artist or design pigment is shown below?</p>' +
          '<div class="swatch-hero-card" style="background:' + rd.target.hex + ';">' +
            (answered ? '<span class="value-badge-overlay">' + rd.target.name + ' · ' + rd.target.hex + '</span>' : '') +
          '</div>' +
          '<div class="swatch-choice-grid">' +
            rd.options.map((opt, i) => {
              let cls = 'option-btn';
              if (answered) {
                if (opt.name === rd.target.name) cls += ' correct';
                else if (opt.name === picked) cls += ' wrong';
              }
              return (
                '<button class="' + cls + '" data-pick-name="' + opt.name + '" ' + (answered ? 'disabled' : '') + '>' +
                  '<span class="option-title">' + opt.name + '</span>' +
                  '<span class="option-key">' + letters[i] + '</span>' +
                '</button>'
              );
            }).join('') +
          '</div>';
      } else if (rd.type === 'color_from_name') {
        body +=
          '<p class="studio-instruction">Click the exact swatch that represents this classic artist pigment:</p>' +
          '<div style="text-align:center; padding:12px 16px 20px;">' +
            '<span class="tag">PIGMENT CALL</span>' +
            '<h2 class="serif" style="margin:8px 0 0; font-size:2.3rem; font-weight:400; line-height:1.05;">' + rd.target.name + '</h2>' +
          '</div>' +
          '<div class="swatch-choice-grid">' +
            rd.options.map((opt, i) => {
              let cls = 'swatch-tile-choice';
              if (answered) {
                if (opt.name === rd.target.name) cls += ' correct';
                else if (opt.name === picked) cls += ' wrong';
              }
              return (
                '<button class="' + cls + '" data-pick-name="' + opt.name + '" ' + (answered ? 'disabled' : '') + '>' +
                  '<div class="swatch-tile-color" style="background:' + opt.hex + ';"></div>' +
                  '<div style="display:flex; justify-content:space-between; align-items:center; font-family:var(--font-mono); font-size:0.74rem;">' +
                    '<span>' + (answered ? opt.name : 'SWATCH ' + letters[i]) + '</span>' +
                    '<span>' + (answered ? opt.hex : letters[i]) + '</span>' +
                  '</div>' +
                '</button>'
              );
            }).join('') +
          '</div>';
      } else if (rd.type === 'odd') {
        body +=
          '<p class="studio-instruction">Fifteen tiles share the exact same color — <strong>one single tile is subtly shifted</strong>. Click the odd shade out!</p>' +
          '<div class="odd-grid-4x4">' +
            rd.cells.map((hex, i) => {
              let cls = 'odd-cell';
              if (answered) {
                if (i === rd.oddIdx) cls += ' is-target-reveal';
                else if (i === picked) cls += ' is-wrong-pick';
              }
              return '<button class="' + cls + '" style="background:' + hex + ';" data-pick-odd="' + i + '" ' + (answered ? 'disabled' : '') + ' aria-label="Color cell ' + (i + 1) + '"></button>';
            }).join('') +
          '</div>';
      } else if (rd.type === 'albers') {
        body +=
          '<p class="studio-instruction"><strong>Josef Albers Illusion:</strong> Don’t let the bright surround fool your eyes! Pick the swatch below that is <em>100% identical</em> to the center square.</p>' +
          '<div class="albers-stage">' +
            '<div class="albers-outer" style="background:' + (answered ? 'var(--bg-subtle)' : rd.surroundHex) + ';">' +
              '<div class="albers-inner" style="background:' + rd.trueHex + ';"></div>' +
            '</div>' +
          '</div>' +
          '<div class="swatch-choice-grid">' +
            rd.choices.map((ch, i) => {
              let cls = 'swatch-tile-choice';
              if (answered) {
                if (ch.isTrue) cls += ' correct';
                else if (i === picked) cls += ' wrong';
              }
              return (
                '<button class="' + cls + '" data-pick-albers="' + i + '" ' + (answered ? 'disabled' : '') + '>' +
                  '<div class="swatch-tile-color" style="background:' + ch.hex + '; height:64px;"></div>' +
                  '<div style="display:flex; justify-content:space-between; font-family:var(--font-mono); font-size:0.74rem;">' +
                    '<span>' + (answered ? (ch.isTrue ? '✓ IDENTICAL TWIN' : 'SHIFTED') : 'OPTION ' + letters[i]) + '</span>' +
                    '<span>' + (answered ? ch.hex : letters[i]) + '</span>' +
                  '</div>' +
                '</button>'
              );
            }).join('') +
          '</div>';
      }

      if (answered) {
        const last = results[roundIdx];
        body +=
          '<div class="studio-note"><strong>' + (last.correct ? '✓ Correct!' : '✕ Close — Illusion Caught You!') + '</strong>' + rd.note + '</div>' +
          '<button class="btn btn-primary" id="sw-next-btn">' + (roundIdx === rounds.length - 1 ? 'See Final Score' : 'Next Round →') + '</button>';
      }

      container.innerHTML = '<div class="studio-panel">' + body + '</div>';
      bindRoundEvents(rd);
    }

    function recordAnswer(isCorrect) {
      answered = true;
      results.push({ correct: isCorrect });
      render();
    }

    function bindRoundEvents(rd) {
      container.querySelectorAll('[data-pick-name]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (answered) return;
          picked = btn.getAttribute('data-pick-name');
          recordAnswer(picked === rd.target.name);
        });
      });

      container.querySelectorAll('[data-pick-odd]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (answered) return;
          picked = Number(btn.getAttribute('data-pick-odd'));
          recordAnswer(picked === rd.oddIdx);
        });
      });

      container.querySelectorAll('[data-pick-albers]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (answered) return;
          picked = Number(btn.getAttribute('data-pick-albers'));
          recordAnswer(!!rd.choices[picked].isTrue);
        });
      });

      const nextBtn = container.querySelector('#sw-next-btn');
      if (nextBtn) {
        nextBtn.addEventListener('click', () => {
          if (roundIdx < rounds.length - 1) {
            roundIdx += 1;
            answered = false;
            picked = null;
            render();
          } else {
            const correctCount = results.filter((r) => r.correct).length;
            finalScore = Math.round((correctCount / rounds.length) * 100);
            finished = true;
            if (!isPractice) {
              opts.onComplete({
                score: finalScore,
                won: finalScore >= 67,
                attempts: rounds.length
              });
            }
            render();
          }
        });
      }
    }

    function bindDoneEvents() {
      const shareBtn = container.querySelector('#sw-share-btn');
      if (shareBtn) {
        shareBtn.addEventListener('click', () => {
          const glyphs = results.length ? results.map((r) => (r.correct ? '■' : '□')).join('') : '6 Color Rounds';
          opts.onCopy(
            Atelier.storage.buildGameShareText('swatches', dateKey, finalScore, glyphs),
            'Swatches result copied to clipboard'
          );
        });
      }
      const pBtn = container.querySelector('#sw-practice-btn');
      if (pBtn) pBtn.addEventListener('click', () => opts.onStartPractice());
      const hBtn = container.querySelector('#sw-home-btn');
      if (hBtn) hBtn.addEventListener('click', () => opts.onGoHome());
    }

    render();
  }

  Atelier.games = Atelier.games || {};
  Atelier.games.swatches = { mount: mount };
})(window);
