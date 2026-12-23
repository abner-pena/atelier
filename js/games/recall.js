/* ==========================================================================
   ATELIER — Game 6: RECALL (5-Round Color Memory on a Procreate/Figma Picker)
   Study each vivid target color for 4 seconds before it vanishes, then
   recreate it from memory on a full-color 2D Saturation/Value picker + Hue bar!
   ========================================================================== */
(function (global) {
  'use strict';

  const Atelier = (global.Atelier = global.Atelier || {});
  const NUM_ROUNDS = 5;
  const FLASH_MS = 4000;

  function generateRounds(seed) {
    const rng = Atelier.rng.createRng('recall:' + seed);
    const startHue = rng.int(0, 71);
    const offsets = rng.shuffle([0, 72, 144, 216, 288]);
    const rounds = [];

    for (let i = 0; i < NUM_ROUNDS; i++) {
      const h = (startHue + offsets[i] + rng.int(-18, 18) + 360) % 360;
      const s = rng.int(38, 92);
      const v = rng.int(40, 94);
      const rgb = Atelier.color.hsvToRgb(h, s, v);
      rounds.push({
        h: h,
        s: s,
        v: v,
        rgb: rgb,
        hex: Atelier.color.rgbToHex(rgb.r, rgb.g, rgb.b)
      });
    }
    return rounds;
  }

  function ratingLabel(score) {
    if (score >= 97) return 'PHENOMENAL';
    if (score >= 92) return 'SPOT ON';
    if (score >= 85) return 'SHARP EYE';
    if (score >= 74) return 'CLOSE';
    return 'KEPT TRYING';
  }

  function mount(container, opts) {
    const isPractice = !!opts.practice;
    const dateKey = opts.dateKey;
    const seed = isPractice ? opts.practiceSeed : dateKey;
    const rounds = generateRounds(seed);
    const existingDaily = !isPractice ? Atelier.storage.getDailyRecord(dateKey, 'recall') : null;

    let roundIdx = 0;
    let phase = existingDaily ? 'done' : 'memorize'; // 'memorize' | 'pick' | 'reveal' | 'done'
    let pickH = 180;
    let pickS = 50;
    let pickV = 65;
    let roundResults = []; // { targetHex, guessHex, score, de }
    let finalScore = existingDaily ? existingDaily.score : 0;
    let rafId = null;
    let flashStart = 0;

    function stopTimer() {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    }

    function startMemorizeTimer() {
      stopTimer();
      flashStart = performance.now();
      function tick(now) {
        if (!document.body.contains(container) || phase !== 'memorize') {
          stopTimer();
          return;
        }
        const elapsed = now - flashStart;
        const remain = Math.max(0, FLASH_MS - elapsed);
        const pct = (remain / FLASH_MS) * 100;
        const bar = container.querySelector('#recall-timer-fill');
        const txt = container.querySelector('#recall-timer-text');
        if (bar) bar.style.width = pct.toFixed(1) + '%';
        if (txt) txt.textContent = (remain / 1000).toFixed(1) + 's';
        if (remain <= 0) {
          stopTimer();
          enterPickPhase();
          return;
        }
        rafId = requestAnimationFrame(tick);
      }
      rafId = requestAnimationFrame(tick);
    }

    function enterPickPhase() {
      stopTimer();
      phase = 'pick';
      pickH = 180;
      pickS = 50;
      pickV = 65;
      render();
    }

    function drawSvSquare(canvas) {
      const w = 320, h = 220;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      const ctx = canvas.getContext('2d');
      ctx.scale(dpr, dpr);

      const pure = Atelier.color.hsvToRgb(pickH, 100, 100);
      ctx.fillStyle = Atelier.color.rgbToHex(pure.r, pure.g, pure.b);
      ctx.fillRect(0, 0, w, h);

      const gWhite = ctx.createLinearGradient(0, 0, w, 0);
      gWhite.addColorStop(0, 'rgba(255,255,255,1)');
      gWhite.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = gWhite;
      ctx.fillRect(0, 0, w, h);

      const gBlack = ctx.createLinearGradient(0, 0, 0, h);
      gBlack.addColorStop(0, 'rgba(0,0,0,0)');
      gBlack.addColorStop(1, 'rgba(0,0,0,1)');
      ctx.fillStyle = gBlack;
      ctx.fillRect(0, 0, w, h);

      const cx = (pickS / 100) * w;
      const cy = (1 - pickV / 100) * h;
      ctx.beginPath();
      ctx.arc(cx, cy, 9, 0, Math.PI * 2);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, 10.5, 0, Math.PI * 2);
      ctx.strokeStyle = '#111110';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    function drawHueBar(canvas) {
      const w = 320, h = 28;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      const ctx = canvas.getContext('2d');
      ctx.scale(dpr, dpr);

      const grad = ctx.createLinearGradient(0, 0, w, 0);
      grad.addColorStop(0.0, '#FF0000');
      grad.addColorStop(1 / 6, '#FFFF00');
      grad.addColorStop(2 / 6, '#00FF00');
      grad.addColorStop(3 / 6, '#00FFFF');
      grad.addColorStop(4 / 6, '#0000FF');
      grad.addColorStop(5 / 6, '#FF00FF');
      grad.addColorStop(1.0, '#FF0000');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      const hx = (pickH / 360) * w;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(hx - 4, 0, 8, h);
      ctx.strokeStyle = '#111110';
      ctx.lineWidth = 2;
      ctx.strokeRect(hx - 4, 1, 8, h - 2);
    }

    function updateLivePickUI() {
      const rgb = Atelier.color.hsvToRgb(pickH, pickS, pickV);
      const hex = Atelier.color.rgbToHex(rgb.r, rgb.g, rgb.b);
      const preview = container.querySelector('#recall-live-preview');
      if (preview) preview.style.background = hex;
      const readout = container.querySelector('#recall-live-hex');
      if (readout) readout.textContent = hex;
      const svCanvas = container.querySelector('#recall-sv-canvas');
      if (svCanvas) drawSvSquare(svCanvas);
      const hueCanvas = container.querySelector('#recall-hue-canvas');
      if (hueCanvas) drawHueBar(hueCanvas);
    }

    function render() {
      if (phase === 'done') {
        const badge = finalScore >= 92 ? 'PHOTOGRAPHIC EYE' : finalScore >= 80 ? 'VIVID MEMORY' : 'STUDIED';
        container.innerHTML =
          '<div class="studio-panel">' +
            '<div class="result-card" style="margin-top:0;">' +
              '<div class="result-header">' +
                '<div>' +
                  '<span class="tag tag-solid">' + badge + '</span>' +
                  '<h2 class="serif" style="margin:8px 0 0; font-size:1.85rem; font-weight:400;">Color Memory Reel</h2>' +
                '</div>' +
                '<div class="result-score-big">' + finalScore + '%</div>' +
              '</div>' +
              (roundResults.length
                ? '<div class="recall-summary-strip">' +
                    roundResults.map((rr, i) =>
                      '<div class="recall-summary-pair">' +
                        '<div class="recall-mini-split">' +
                          '<span style="background:' + rr.targetHex + ';" title="Target ' + rr.targetHex + '"></span>' +
                          '<span style="background:' + rr.guessHex + ';" title="Yours ' + rr.guessHex + '"></span>' +
                        '</div>' +
                        '<div class="mono" style="display:flex; justify-content:space-between; font-size:0.7rem; margin-top:5px;">' +
                          '<span style="color:var(--ink-muted);">#' + (i + 1) + '</span>' +
                          '<strong>' + rr.score + '%</strong>' +
                        '</div>' +
                      '</div>'
                    ).join('') +
                  '</div>'
                : '') +
              '<div class="studio-note"><strong>Why Artists Train Color Memory</strong>Short-term chromatic recall strengthens your ability to mix and digitally pick cohesive colors across a canvas without constantly eyedropping references.</div>' +
              '<div class="result-actions">' +
                (!isPractice ? '<button class="btn btn-primary" id="rec-share-btn">' + Atelier.icons.ui.share + ' Share Result</button>' : '') +
                '<button class="btn btn-secondary" id="rec-practice-btn">' + Atelier.icons.ui.refresh + ' ' + (isPractice ? 'Play 5 New Colors' : 'Practice Endless') + '</button>' +
                '<button class="btn btn-ghost" id="rec-home-btn">Back to Studio</button>' +
              '</div>' +
            '</div>' +
          '</div>';
        bindDoneEvents();
        return;
      }

      const rd = rounds[roundIdx];
      let body =
        '<div class="round-bar">' +
          '<span>COLOR ' + (roundIdx + 1) + ' OF ' + NUM_ROUNDS + ' · ' + (phase === 'memorize' ? 'MEMORIZE' : phase === 'pick' ? 'RECREATE FROM MEMORY' : 'REVEAL') + '</span>' +
          '<div class="round-dots">' +
            rounds.map((_, i) =>
              '<span class="round-dot ' + (i < roundIdx ? 'done' : i === roundIdx ? 'current' : '') + '"></span>'
            ).join('') +
          '</div>' +
        '</div>';

      if (phase === 'memorize') {
        body +=
          '<p class="studio-instruction">Lock this exact hue, brightness, and saturation into memory — it vanishes when the timer hits zero!</p>' +
          '<div class="recall-flash-card" style="background:' + rd.hex + ';"></div>' +
          '<div class="recall-timer-row">' +
            '<div class="recall-timer-track"><div class="recall-timer-fill" id="recall-timer-fill" style="width:100%;"></div></div>' +
            '<span class="mono" id="recall-timer-text" style="font-size:0.8rem; min-width:38px; text-align:right;">4.0s</span>' +
          '</div>' +
          '<div style="display:flex; justify-content:center; margin-top:16px;">' +
            '<button class="btn btn-primary" id="rec-ready-btn">I’ve Got It — Pick Now</button>' +
          '</div>';
      } else if (phase === 'pick') {
        const curRgb = Atelier.color.hsvToRgb(pickH, pickS, pickV);
        const curHex = Atelier.color.rgbToHex(curRgb.r, curRgb.g, curRgb.b);
        body +=
          '<p class="studio-instruction">Drag across the <strong>2D Color Canvas</strong> (Saturation × Brightness) and slide the <strong>Hue Strip</strong> to dial in the color you just saw.</p>' +
          '<div class="recall-picker-layout">' +
            '<div class="recall-picker-col">' +
              '<canvas id="recall-sv-canvas" class="recall-sv-canvas"></canvas>' +
              '<canvas id="recall-hue-canvas" class="recall-hue-canvas"></canvas>' +
            '</div>' +
            '<div class="recall-preview-col">' +
              '<div class="swatch-frame-label"><span>Your Recall</span><span class="mono" id="recall-live-hex">' + curHex + '</span></div>' +
              '<div id="recall-live-preview" class="recall-live-preview" style="background:' + curHex + ';"></div>' +
              '<button class="btn btn-primary btn-lg" id="rec-lock-btn" style="width:100%;">Lock Color</button>' +
            '</div>' +
          '</div>';
      } else if (phase === 'reveal') {
        const res = roundResults[roundIdx];
        body +=
          '<p class="studio-instruction">Target (left) and your recall (right) snapped flush edge-to-edge — check the seam!</p>' +
          '<div class="recall-flush-reveal">' +
            '<div class="recall-flush-half" style="background:' + res.targetHex + ';">' +
              '<span class="value-badge-overlay">TARGET · ' + res.targetHex + '</span>' +
            '</div>' +
            '<div class="recall-flush-half" style="background:' + res.guessHex + ';">' +
              '<span class="value-badge-overlay">YOURS · ' + res.guessHex + '</span>' +
            '</div>' +
          '</div>' +
          '<div class="recall-reveal-footer">' +
            '<div>' +
              '<span class="tag tag-solid">' + ratingLabel(res.score) + '</span>' +
              '<div class="serif" style="font-size:2.1rem; line-height:1.1; margin-top:4px;">' + res.score + '% Match <span class="mono" style="font-size:0.78rem; color:var(--ink-muted);">(ΔE ' + res.de.toFixed(1) + ')</span></div>' +
            '</div>' +
            '<button class="btn btn-primary" id="rec-next-btn">' + (roundIdx === NUM_ROUNDS - 1 ? 'See My 5-Color Reel' : 'Next Color →') + '</button>' +
          '</div>';
      }

      container.innerHTML = '<div class="studio-panel">' + body + '</div>';
      bindPhaseEvents();
    }

    function bindPhaseEvents() {
      if (phase === 'memorize') {
        startMemorizeTimer();
        const readyBtn = container.querySelector('#rec-ready-btn');
        if (readyBtn) readyBtn.addEventListener('click', enterPickPhase);
      } else if (phase === 'pick') {
        const svCanvas = container.querySelector('#recall-sv-canvas');
        const hueCanvas = container.querySelector('#recall-hue-canvas');
        drawSvSquare(svCanvas);
        drawHueBar(hueCanvas);

        let dragSv = false;
        let dragHue = false;

        function setSvFromEvent(e) {
          const r = svCanvas.getBoundingClientRect();
          const x = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
          const y = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height));
          pickS = Math.round(x * 100);
          pickV = Math.round((1 - y) * 100);
          updateLivePickUI();
        }

        function setHueFromEvent(e) {
          const r = hueCanvas.getBoundingClientRect();
          const x = Math.max(0, Math.min(0.999, (e.clientX - r.left) / r.width));
          pickH = Math.round(x * 360);
          updateLivePickUI();
        }

        svCanvas.addEventListener('pointerdown', (e) => {
          dragSv = true;
          svCanvas.setPointerCapture(e.pointerId);
          setSvFromEvent(e);
        });
        svCanvas.addEventListener('pointermove', (e) => { if (dragSv) setSvFromEvent(e); });
        svCanvas.addEventListener('pointerup', () => { dragSv = false; });
        svCanvas.addEventListener('pointercancel', () => { dragSv = false; });

        hueCanvas.addEventListener('pointerdown', (e) => {
          dragHue = true;
          hueCanvas.setPointerCapture(e.pointerId);
          setHueFromEvent(e);
        });
        hueCanvas.addEventListener('pointermove', (e) => { if (dragHue) setHueFromEvent(e); });
        hueCanvas.addEventListener('pointerup', () => { dragHue = false; });
        hueCanvas.addEventListener('pointercancel', () => { dragHue = false; });

        const lockBtn = container.querySelector('#rec-lock-btn');
        if (lockBtn) {
          lockBtn.addEventListener('click', () => {
            const rd = rounds[roundIdx];
            const gRgb = Atelier.color.hsvToRgb(pickH, pickS, pickV);
            const gHex = Atelier.color.rgbToHex(gRgb.r, gRgb.g, gRgb.b);
            const de = Atelier.color.deltaE2000(gRgb, rd.rgb);
            const sc = Atelier.color.perceptualMatchScore(gRgb, rd.rgb);
            roundResults.push({ targetHex: rd.hex, guessHex: gHex, score: sc, de: de });
            phase = 'reveal';
            render();
          });
        }
      } else if (phase === 'reveal') {
        const nextBtn = container.querySelector('#rec-next-btn');
        if (nextBtn) {
          nextBtn.addEventListener('click', () => {
            if (roundIdx < NUM_ROUNDS - 1) {
              roundIdx += 1;
              phase = 'memorize';
              render();
            } else {
              finalScore = Math.round(roundResults.reduce((a, b) => a + b.score, 0) / roundResults.length);
              phase = 'done';
              if (!isPractice) {
                opts.onComplete({
                  score: finalScore,
                  won: finalScore >= 80,
                  attempts: NUM_ROUNDS
                });
              }
              render();
            }
          });
        }
      }
    }

    function bindDoneEvents() {
      const shareBtn = container.querySelector('#rec-share-btn');
      if (shareBtn) {
        shareBtn.addEventListener('click', () => {
          const detail = roundResults.length ? roundResults.map((r) => r.score + '%').join(' · ') : '5 Color Memory Rounds';
          opts.onCopy(
            Atelier.storage.buildGameShareText('recall', dateKey, finalScore, detail),
            'Recall result copied to clipboard'
          );
        });
      }
      const pBtn = container.querySelector('#rec-practice-btn');
      if (pBtn) pBtn.addEventListener('click', () => opts.onStartPractice());
      const hBtn = container.querySelector('#rec-home-btn');
      if (hBtn) hBtn.addEventListener('click', () => opts.onGoHome());
    }

    render();
  }

  Atelier.games = Atelier.games || {};
  Atelier.games.recall = { mount: mount };
})(window);
