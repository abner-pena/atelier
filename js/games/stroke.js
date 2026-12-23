/* ==========================================================================
   ATELIER — Game 4: STROKE (Freehand Brush-Pen Sketchbook Studio)
   3 daily drawing prompts with velocity-tapered ink brush & color palette:
   1. One-Stroke Warm-Up Form (Circle / Heart / Infinity / Five-Point Star)
   2. Mirror Symmetry Sketch (Complete the mirrored half of an art motif)
   3. Memory Silhouette Sketch (Study a drawing, hide it, sketch from memory)
   ========================================================================== */
(function (global) {
  'use strict';

  const Atelier = (global.Atelier = global.Atelier || {});
  const W = 600;
  const H = 450;

  const INK_COLORS = [
    { name: 'Sumi Ink', hex: '#171716' },
    { name: 'Vermilion', hex: '#C93B2B' },
    { name: 'Ultramarine', hex: '#1E4C9A' },
    { name: 'Viridian', hex: '#22785C' },
    { name: 'Ochre Gold', hex: '#C48420' }
  ];

  // Sample dense points along polyline(s)
  function samplePolyline(pts, step) {
    const out = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1];
      const d = Math.hypot(b.x - a.x, b.y - a.y);
      const n = Math.max(1, Math.ceil(d / step));
      for (let k = 0; k < n; k++) {
        const t = k / n;
        out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
      }
    }
    if (pts.length) out.push(pts[pts.length - 1]);
    return out;
  }

  function makeCirclePts(cx, cy, r) {
    const pts = [];
    for (let i = 0; i <= 96; i++) {
      const a = (i / 96) * Math.PI * 2 - Math.PI / 2;
      pts.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r });
    }
    return [pts];
  }

  function makeHeartPts(cx, cy, s) {
    const pts = [];
    for (let i = 0; i <= 96; i++) {
      const t = (i / 96) * Math.PI * 2;
      const x = 16 * Math.pow(Math.sin(t), 3);
      const y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
      pts.push({ x: cx + x * s, y: cy + y * s });
    }
    return [pts];
  }

  function makeInfinityPts(cx, cy, rx, ry) {
    const pts = [];
    for (let i = 0; i <= 96; i++) {
      const t = (i / 96) * Math.PI * 2;
      const denom = 1 + Math.sin(t) * Math.sin(t);
      pts.push({
        x: cx + (rx * Math.cos(t)) / denom,
        y: cy + (ry * Math.sin(t) * Math.cos(t)) / denom
      });
    }
    return [pts];
  }

  function makeStarPts(cx, cy, rOuter, rInner) {
    const verts = [];
    for (let i = 0; i <= 10; i++) {
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      const r = i % 2 === 0 ? rOuter : rInner;
      verts.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r });
    }
    return [samplePolyline(verts, 5)];
  }

  // Mirror motifs: defined as right-half relative offsets from cx=300 (x >= 0)
  const MIRROR_MOTIFS = [
    {
      name: 'Classical Ceramic Vase',
      note: 'Symmetrical vessel studies are a cornerstone of first-year observational drawing — watch how negative space curves inward at the neck.',
      half: [
        [0, 82], [44, 82], [38, 112], [28, 138], [58, 162], [116, 212],
        [124, 272], [96, 330], [64, 364], [74, 384], [0, 384]
      ]
    },
    {
      name: 'Monarch Butterfly',
      note: 'Comparing the sweeping upper wing arc to the tighter scalloped lower wing trains your eye for proportional rhythm.',
      half: [
        [0, 148], [16, 132], [58, 92], [134, 82], [176, 116], [164, 178],
        [108, 224], [148, 266], [136, 336], [76, 360], [26, 326], [12, 262], [0, 290]
      ]
    },
    {
      name: 'Botanical Tulip',
      note: 'Organic symmetry combines crisp S-curves along petals with graceful counterbalance along the stem leaves.',
      half: [
        [0, 108], [32, 136], [68, 114], [92, 168], [86, 232], [42, 266],
        [12, 272], [14, 355], [72, 312], [108, 266], [96, 338], [36, 378], [0, 382]
      ]
    },
    {
      name: 'Studio Cat Portrait',
      note: 'Drawing paired animal silhouettes sharpens sensitivity to subtle angle shifts at the ears and cheekbones.',
      half: [
        [0, 132], [42, 138], [94, 78], [114, 146], [126, 212],
        [118, 286], [78, 344], [32, 368], [0, 372]
      ]
    }
  ];

  // Memory silhouette motifs: expressive stylized illustrations (1-2 clean strokes)
  const MEMORY_MOTIFS = [
    {
      name: 'Crescent Moon',
      note: 'Visual memory drawing forces your brain to hold overall proportion and arc curvature rather than copying tiny segments.',
      paths: [
        [
          [342, 92], [282, 98], [224, 134], [192, 198], [196, 272],
          [236, 336], [306, 364], [372, 352], [408, 324], [352, 328],
          [294, 298], [264, 240], [268, 174], [302, 122], [342, 92]
        ]
      ]
    },
    {
      name: 'Espresso Cup',
      note: 'Remembering simple everyday silhouettes trains graphic simplification — the backbone of illustration and logo design.',
      paths: [
        [[186, 148], [412, 148], [392, 296], [342, 340], [254, 340], [206, 296], [186, 148]],
        [[406, 176], [458, 182], [468, 224], [446, 264], [398, 268]],
        [[160, 358], [438, 358]]
      ]
    },
    {
      name: 'Botanical Leaf',
      note: 'Capturing a single graceful central midrib first gives any botanical illustration immediate gesture and life.',
      paths: [
        [
          [176, 336], [198, 232], [264, 146], [362, 102], [426, 98],
          [408, 174], [366, 262], [286, 324], [176, 336]
        ],
        [[154, 360], [248, 270], [348, 176], [410, 114]]
      ]
    },
    {
      name: 'Sailboat on Wave',
      note: 'Breaking a memory image into bold geometric shapes (triangle sail + curved hull) lets artists recall complex scenes rapidly.',
      paths: [
        [[300, 92], [300, 274], [418, 274], [300, 92]],
        [[286, 134], [286, 274], [198, 274], [286, 134]],
        [[176, 294], [434, 294], [398, 346], [214, 346], [176, 294]]
      ]
    }
  ];

  function toPts(arr) {
    return arr.map((p) => ({ x: p[0], y: p[1] }));
  }

  function generatePrompts(seed) {
    const rng = Atelier.rng.createRng('stroke:' + seed);

    const p1Options = [
      {
        title: 'Freehand Perfect Circle',
        instruction: 'Draw a smooth, confident circle in <strong>one continuous stroke</strong>. The light guide fades the instant your pen touches paper.',
        note: 'Drawing freehand circles from the shoulder (not the wrist!) is the classic daily warm-up in every studio drawing class.',
        refPaths: makeCirclePts(W / 2, H / 2, 138),
        allowShift: true
      },
      {
        title: 'One-Stroke Studio Heart',
        instruction: 'Draw a balanced heart silhouette in <strong>one fluid stroke</strong>. The guide fades as soon as you begin drawing.',
        note: 'Continuous-line contours build smooth hand-eye rhythm and confident curve transitions.',
        refPaths: makeHeartPts(W / 2, H / 2 - 8, 8.2),
        allowShift: true
      },
      {
        title: 'Figure-Eight Infinity Loop',
        instruction: 'Trace a graceful horizontal infinity loop in <strong>one continuous figure-eight</strong>. The guide fades when you start.',
        note: 'Continuous figure-eight loops loosen tight wrists and train smooth reversals of curvature.',
        refPaths: makeInfinityPts(W / 2, H / 2, 185, 135),
        allowShift: true
      },
      {
        title: 'Five-Point Graphic Star',
        instruction: 'Draw a crisp five-point star outline (or continuous star) on the sketchpad. The faint guide fades as you touch down.',
        note: 'Sharp angular reversals demand clean eye-anchoring on each corner vertex before moving the pen.',
        refPaths: makeStarPts(W / 2, H / 2 + 10, 152, 62),
        allowShift: true
      }
    ];
    const p1 = rng.pick(p1Options);

    const mirrorPick = rng.pick(MIRROR_MOTIFS);
    const leftHalf = samplePolyline(mirrorPick.half.map((p) => ({ x: W / 2 - p[0], y: p[1] })), 5);
    const rightHalf = samplePolyline(mirrorPick.half.map((p) => ({ x: W / 2 + p[0], y: p[1] })), 5);

    const memPick = rng.pick(MEMORY_MOTIFS);
    const memPaths = memPick.paths.map((pl) => samplePolyline(toPts(pl), 5));

    return [
      {
        kind: 'form',
        title: p1.title,
        instruction: p1.instruction,
        note: p1.note,
        refPaths: p1.refPaths,
        allowShift: p1.allowShift
      },
      {
        kind: 'mirror',
        title: 'Mirror Sketch: ' + mirrorPick.name,
        instruction: 'Complete the <strong>mirrored right half</strong> of this drawing across the dashed centerline. Take as many strokes as you like!',
        note: mirrorPick.note,
        leftPath: leftHalf,
        refPaths: [rightHalf],
        allowShift: false
      },
      {
        kind: 'memory',
        title: 'Memory Sketch: ' + memPick.name,
        instruction: 'Study this silhouette closely, then click <strong>Hide &amp; Draw</strong> and recreate it from visual memory!',
        note: memPick.note,
        refPaths: memPaths,
        allowShift: true
      }
    ];
  }

  // Bidirectional Chamfer contour similarity score (0..100)
  function gradeDrawing(userStrokes, refPaths, allowShift) {
    let userPts = [];
    userStrokes.forEach((st) => {
      if (st.points.length >= 2) {
        userPts = userPts.concat(samplePolyline(st.points, 6));
      }
    });
    let refPts = [];
    refPaths.forEach((rp) => {
      refPts = refPts.concat(samplePolyline(rp, 6));
    });
    if (userPts.length < 6 || refPts.length < 4) return 0;

    // Optional centroid translation alignment for freehand form & memory prompts
    let shiftX = 0, shiftY = 0;
    if (allowShift) {
      const avg = (arr) => {
        let sx = 0, sy = 0;
        arr.forEach((p) => { sx += p.x; sy += p.y; });
        return { x: sx / arr.length, y: sy / arr.length };
      };
      const uc = avg(userPts);
      const rc = avg(refPts);
      // Forgive up to 75% of centroid offset so well-proportioned slightly off-center drawings shine
      shiftX = (rc.x - uc.x) * 0.75;
      shiftY = (rc.y - uc.y) * 0.75;
    }

    const shiftedUser = userPts.map((p) => ({ x: p.x + shiftX, y: p.y + shiftY }));

    function avgNearest(fromPts, toPtsArr) {
      let sum = 0;
      for (let i = 0; i < fromPts.length; i++) {
        const a = fromPts[i];
        let best = 1e9;
        for (let j = 0; j < toPtsArr.length; j++) {
          const b = toPtsArr[j];
          const d = (a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y);
          if (d < best) best = d;
        }
        sum += Math.sqrt(best);
      }
      return sum / fromPts.length;
    }

    const d1 = avgNearest(shiftedUser, refPts);
    const d2 = avgNearest(refPts, shiftedUser);
    const meanDist = (d1 + d2) / 2;

    // Calibrated generously for joyful freehand drawing:
    // ~5px err -> 97%, ~12px -> 91%, ~22px -> 81%, ~35px -> 67%, ~60px -> 44%
    const score = 100 * Math.exp(-Math.pow(meanDist / 58, 1.25));
    return Math.max(0, Math.min(100, Math.round(score)));
  }

  function mount(container, opts) {
    const isPractice = !!opts.practice;
    const dateKey = opts.dateKey;
    const seed = isPractice ? opts.practiceSeed : dateKey;
    const prompts = generatePrompts(seed);
    const existingDaily = !isPractice ? Atelier.storage.getDailyRecord(dateKey, 'stroke') : null;

    let promptIdx = 0;
    let inkColor = INK_COLORS[0].hex;
    let strokes = []; // { color, points: [{x,y,w}] }
    let drawing = false;
    let memoryHidden = false;
    let hasStartedStroke = false;
    let revealed = false;
    let promptScores = [];
    let gallerySnapshots = [];
    let finished = !!existingDaily;
    let finalScore = existingDaily ? existingDaily.score : 0;

    function resetPromptState() {
      strokes = [];
      drawing = false;
      hasStartedStroke = false;
      memoryHidden = false;
      revealed = false;
    }

    function drawPaperBg(ctx) {
      ctx.fillStyle = '#FAF9F5';
      ctx.fillRect(0, 0, W, H);
      // Faint studio dot grid
      ctx.fillStyle = 'rgba(17,17,16,0.08)';
      for (let x = 25; x < W; x += 25) {
        for (let y = 25; y < H; y += 25) {
          ctx.fillRect(x, y, 1.2, 1.2);
        }
      }
    }

    function drawPolyline(ctx, pts, style, width, dash) {
      if (!pts.length) return;
      ctx.save();
      ctx.strokeStyle = style;
      ctx.lineWidth = width;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      if (dash) ctx.setLineDash(dash);
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
      ctx.stroke();
      ctx.restore();
    }

    function drawBrushStroke(ctx, st) {
      const pts = st.points;
      if (pts.length < 2) return;
      ctx.save();
      ctx.strokeStyle = st.color;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (let i = 1; i < pts.length; i++) {
        const p0 = pts[i - 1], p1 = pts[i];
        ctx.lineWidth = p1.w || 4.5;
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();
      }
      ctx.restore();
    }

    function drawSketchpad(canvas) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      const ctx = canvas.getContext('2d');
      ctx.scale(dpr, dpr);

      const pr = prompts[promptIdx];
      drawPaperBg(ctx);

      if (pr.kind === 'form') {
        // Show gentle guide BEFORE first stroke, fade out during draw, show crisp reveal after submit
        if (!hasStartedStroke && !revealed) {
          pr.refPaths.forEach((rp) => drawPolyline(ctx, rp, 'rgba(17,17,16,0.22)', 2, [6, 6]));
        }
        if (revealed) {
          pr.refPaths.forEach((rp) => drawPolyline(ctx, rp, 'rgba(17,17,16,0.34)', 2.2, [6, 5]));
        }
      } else if (pr.kind === 'mirror') {
        // Center symmetry axis
        ctx.save();
        ctx.strokeStyle = 'rgba(17,17,16,0.3)';
        ctx.lineWidth = 1.4;
        ctx.setLineDash([6, 6]);
        ctx.beginPath(); ctx.moveTo(W / 2, 22); ctx.lineTo(W / 2, H - 22); ctx.stroke();
        ctx.restore();

        // Bold inked left half
        drawPolyline(ctx, pr.leftPath, '#171716', 4.5);

        if (revealed) {
          pr.refPaths.forEach((rp) => drawPolyline(ctx, rp, 'rgba(17,17,16,0.35)', 2.4, [6, 5]));
        }
      } else if (pr.kind === 'memory') {
        if (!memoryHidden && !revealed) {
          pr.refPaths.forEach((rp) => drawPolyline(ctx, rp, '#171716', 4.5));
        } else if (revealed) {
          pr.refPaths.forEach((rp) => drawPolyline(ctx, rp, 'rgba(17,17,16,0.34)', 2.4, [6, 5]));
        }
      }

      // Draw all user brush strokes
      strokes.forEach((st) => drawBrushStroke(ctx, st));
    }

    function render() {
      if (finished) {
        const badge = finalScore >= 88 ? 'STEADY BRUSH' : finalScore >= 70 ? 'EXPRESSIVE' : 'SKETCHED';
        container.innerHTML =
          '<div class="studio-panel">' +
            '<div class="result-card" style="margin-top:0;">' +
              '<div class="result-header">' +
                '<div>' +
                  '<span class="tag tag-solid">' + badge + '</span>' +
                  '<h2 class="serif" style="margin:8px 0 0; font-size:1.85rem; font-weight:400;">Daily Sketchbook Triptych</h2>' +
                '</div>' +
                '<div class="result-score-big">' + finalScore + '%</div>' +
              '</div>' +
              (gallerySnapshots.length
                ? '<div class="stroke-triptych">' +
                    gallerySnapshots.map((snap, i) =>
                      '<div class="triptych-frame">' +
                        '<img src="' + snap + '" alt="' + prompts[i].title + '" />' +
                        '<div style="display:flex; justify-content:space-between; margin-top:6px; font-family:var(--font-mono); font-size:0.7rem;">' +
                          '<span style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">' + prompts[i].title.split(':')[0] + '</span>' +
                          '<strong>' + promptScores[i] + '%</strong>' +
                        '</div>' +
                      '</div>'
                    ).join('') +
                  '</div>'
                : '') +
              '<div class="studio-note"><strong>Studio Habit</strong>Daily 3-minute sketch warm-ups loosen the shoulder, sharpen symmetry perception, and strengthen visual memory — the exact ritual taught in first-year art foundations.</div>' +
              '<div class="result-actions">' +
                (!isPractice ? '<button class="btn btn-primary" id="stroke-share-btn">' + Atelier.icons.ui.share + ' Share Result</button>' : '') +
                '<button class="btn btn-secondary" id="stroke-practice-btn">' + Atelier.icons.ui.refresh + ' ' + (isPractice ? 'New Sketch Prompts' : 'Practice Endless') + '</button>' +
                '<button class="btn btn-ghost" id="stroke-home-btn">Back to Studio</button>' +
              '</div>' +
            '</div>' +
          '</div>';
        bindDoneEvents();
        return;
      }

      const pr = prompts[promptIdx];
      const waitingToHide = pr.kind === 'memory' && !memoryHidden && !revealed;

      container.innerHTML =
        '<div class="studio-panel">' +
          '<div class="round-bar">' +
            '<span>PROMPT ' + (promptIdx + 1) + ' OF ' + prompts.length + ' · ' + pr.title.toUpperCase() + '</span>' +
            '<div class="round-dots">' +
              prompts.map((_, i) =>
                '<span class="round-dot ' + (i < promptIdx ? 'done' : i === promptIdx ? 'current' : '') + '"></span>'
              ).join('') +
            '</div>' +
          '</div>' +
          '<p class="studio-instruction">' + pr.instruction + '</p>' +

          '<div class="ink-toolbar">' +
            '<div class="ink-swatches" role="group" aria-label="Ink Colors">' +
              '<span class="mono" style="font-size:0.7rem; color:var(--ink-muted); margin-right:4px;">INK</span>' +
              INK_COLORS.map((c) =>
                '<button class="ink-dot-btn ' + (inkColor === c.hex ? 'active' : '') + '" data-ink="' + c.hex + '" title="' + c.name + '" style="background:' + c.hex + ';"></button>'
              ).join('') +
            '</div>' +
            '<div style="display:flex; gap:8px;">' +
              (!revealed && !waitingToHide
                ? '<button class="btn btn-secondary btn-sm" id="stroke-clear-btn" ' + (strokes.length === 0 ? 'disabled' : '') + '>Clear &amp; Redraw</button>'
                : '') +
            '</div>' +
          '</div>' +

          '<div class="sketchpad-wrap">' +
            '<canvas id="sketchpad-canvas" class="sketchpad-canvas"></canvas>' +
          '</div>' +

          '<div style="max-width:620px; margin:0 auto;">' +
            (waitingToHide
              ? '<div style="display:flex; justify-content:center;"><button class="btn btn-primary btn-lg" id="stroke-hide-btn">Hide Reference &amp; Draw from Memory</button></div>'
              : revealed
                ? '<div class="studio-note" style="margin-top:0;"><strong>Sketch Score: ' + promptScores[promptIdx] + '%</strong>' + pr.note + '</div>' +
                  '<button class="btn btn-primary" id="stroke-next-btn">' + (promptIdx === prompts.length - 1 ? 'View My Daily Triptych' : 'Next Sketch Prompt →') + '</button>'
                : '<div style="display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap;">' +
                    '<span class="mono" style="font-size:0.74rem; color:var(--ink-muted);">Draw directly on the sketchbook with mouse, finger, or stylus.</span>' +
                    '<button class="btn btn-primary" id="stroke-submit-btn" ' + (strokes.length === 0 ? 'disabled' : '') + '>Submit Sketch</button>' +
                  '</div>') +
          '</div>' +
        '</div>';

      const canvas = container.querySelector('#sketchpad-canvas');
      drawSketchpad(canvas);
      bindPadEvents(canvas, pr, waitingToHide);
    }

    function bindPadEvents(canvas, pr, waitingToHide) {
      function getPos(e) {
        const r = canvas.getBoundingClientRect();
        return {
          x: ((e.clientX - r.left) / r.width) * W,
          y: ((e.clientY - r.top) / r.height) * H
        };
      }

      container.querySelectorAll('[data-ink]').forEach((btn) => {
        btn.addEventListener('click', () => {
          inkColor = btn.getAttribute('data-ink');
          container.querySelectorAll('[data-ink]').forEach((b) => b.classList.toggle('active', b === btn));
        });
      });

      if (!revealed && !waitingToHide) {
        canvas.addEventListener('pointerdown', (e) => {
          drawing = true;
          hasStartedStroke = true;
          canvas.setPointerCapture(e.pointerId);
          const p = getPos(e);
          // For one-stroke warm-up form, fresh touch replaces previous stroke for clean one-stroke play
          if (pr.kind === 'form') strokes = [];
          strokes.push({ color: inkColor, points: [{ x: p.x, y: p.y, w: 5.5, t: Date.now() }] });
          drawSketchpad(canvas);
          const sub = container.querySelector('#stroke-submit-btn');
          if (sub) sub.disabled = false;
          const clr = container.querySelector('#stroke-clear-btn');
          if (clr) clr.disabled = false;
        });

        canvas.addEventListener('pointermove', (e) => {
          if (!drawing) return;
          const st = strokes[strokes.length - 1];
          if (!st) return;
          const p = getPos(e);
          const prev = st.points[st.points.length - 1];
          const dist = Math.hypot(p.x - prev.x, p.y - prev.y);
          if (dist < 2.2) return;
          const dt = Math.max(1, Date.now() - prev.t);
          const speed = dist / dt; // px per ms
          const targetW = Math.max(2.6, Math.min(7.2, 6.8 - speed * 2.2));
          const smoothW = prev.w * 0.65 + targetW * 0.35;
          st.points.push({ x: p.x, y: p.y, w: smoothW, t: Date.now() });
          drawSketchpad(canvas);
        });

        const endStroke = () => { drawing = false; };
        canvas.addEventListener('pointerup', endStroke);
        canvas.addEventListener('pointercancel', endStroke);
      }

      const hideBtn = container.querySelector('#stroke-hide-btn');
      if (hideBtn) {
        hideBtn.addEventListener('click', () => {
          memoryHidden = true;
          render();
        });
      }

      const clearBtn = container.querySelector('#stroke-clear-btn');
      if (clearBtn) {
        clearBtn.addEventListener('click', () => {
          strokes = [];
          hasStartedStroke = false;
          render();
        });
      }

      const submitBtn = container.querySelector('#stroke-submit-btn');
      if (submitBtn) {
        submitBtn.addEventListener('click', () => {
          if (!strokes.length) return;
          const sc = gradeDrawing(strokes, pr.refPaths, pr.allowShift);
          promptScores.push(sc);
          revealed = true;
          drawSketchpad(canvas);
          try {
            gallerySnapshots.push(canvas.toDataURL('image/png'));
          } catch (e) {}
          render();
        });
      }

      const nextBtn = container.querySelector('#stroke-next-btn');
      if (nextBtn) {
        nextBtn.addEventListener('click', () => {
          if (promptIdx < prompts.length - 1) {
            promptIdx += 1;
            resetPromptState();
            render();
          } else {
            finalScore = Math.round(promptScores.reduce((a, b) => a + b, 0) / promptScores.length);
            finished = true;
            if (!isPractice) {
              opts.onComplete({
                score: finalScore,
                won: finalScore >= 70,
                attempts: prompts.length
              });
            }
            render();
          }
        });
      }
    }

    function bindDoneEvents() {
      const shareBtn = container.querySelector('#stroke-share-btn');
      if (shareBtn) {
        shareBtn.addEventListener('click', () => {
          const detail = promptScores.length ? promptScores.map((s) => s + '%').join(' · ') : '3 Daily Sketches';
          opts.onCopy(
            Atelier.storage.buildGameShareText('stroke', dateKey, finalScore, detail),
            'Stroke result copied to clipboard'
          );
        });
      }
      const pBtn = container.querySelector('#stroke-practice-btn');
      if (pBtn) pBtn.addEventListener('click', () => opts.onStartPractice());
      const hBtn = container.querySelector('#stroke-home-btn');
      if (hBtn) hBtn.addEventListener('click', () => opts.onGoHome());
    }

    render();
  }

  Atelier.games = Atelier.games || {};
  Atelier.games.stroke = { mount: mount };
})(window);
