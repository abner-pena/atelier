/* ==========================================================================
   ATELIER — Game 2: CHROMA (5×5 2D Color Gradient Mosaic — I Love Hue Style)
   4 pinned anchor corners, 21 scrambled tiles blended smoothly in CIELAB.
   Swap any two tiles until the entire chromatic quilt flows seamlessly!
   ========================================================================== */
(function (global) {
  'use strict';

  const Atelier = (global.Atelier = global.Atelier || {});
  const N = 5;
  const LOCKED = new Set([0, N - 1, N * (N - 1), N * N - 1]); // 4 corners

  // Curated joyful, distinct, design-forward 4-corner color harmonies
  // [Top-Left, Top-Right, Bottom-Left, Bottom-Right]
  const MOSAIC_PALETTES = [
    { name: 'Bauhaus Sunrise', corners: ['#E64B3C', '#F2C14E', '#2B3A67', '#35A79C'], note: 'Warm coral and ochre across the top transition smoothly into cool cobalt and seafoam along the base.' },
    { name: 'Botanical Greenhouse', corners: ['#D8E052', '#2E8B6E', '#E37A59', '#323E5C'], note: 'Diagonal warm-cool tension between luminous chartreuse-terracotta and deep botanical blue-greens.' },
    { name: 'Risograph Sunset', corners: ['#E85D75', '#F4B860', '#4A3F7A', '#2EA3B0'], note: 'Inspired by 4-drum Risograph overprinting: fluorescent rose, sunflower yellow, violet indigo, and aqua.' },
    { name: 'Mediterranean Tile', corners: ['#1D5B8C', '#E8D9B5', '#C8523B', '#3E8262'], note: 'Cobalt azure, limestone cream, baked terracotta, and olive glaze create rich natural mid-tones.' },
    { name: 'Spring Pastel Studio', corners: ['#F28B82', '#F7DC6F', '#7B8CDE', '#66C7A8'], note: 'High-value gouache pastels demand careful sensitivity to subtle hue warmth and saturation shifts.' },
    { name: 'Autumn Monograph', corners: ['#C93B2B', '#E5A93B', '#543855', '#4C7A68'], note: 'Vermilion and amber fold into deep plum shadows and muted sage greens.' },
    { name: 'Electric Twilight', corners: ['#E63E7A', '#45B7D1', '#F0A830', '#273059'], note: 'High-chroma magenta and cyan balanced against golden ochre and midnight navy.' },
    { name: 'Coastal Mineral', corners: ['#2274A5', '#87C38F', '#D96B43', '#F3D27A'], note: 'Ocean cerulean and verdigris flow downward into warm sandstone and sunlit Naples yellow.' }
  ];

  // Exact minimum swaps to sort a permutation back to identity (n - cycles)
  function minSwapsToSolve(board) {
    const visited = new Array(board.length).fill(false);
    let swaps = 0;
    for (let i = 0; i < board.length; i++) {
      if (visited[i] || board[i] === i) continue;
      let cycleLen = 0;
      let cur = i;
      while (!visited[cur]) {
        visited[cur] = true;
        cur = board[cur];
        cycleLen += 1;
      }
      if (cycleLen > 1) swaps += cycleLen - 1;
    }
    return swaps;
  }

  function generatePuzzle(seed) {
    const rng = Atelier.rng.createRng('chroma:' + seed);
    const chosen = rng.pick(MOSAIC_PALETTES);
    // Deterministically rotate corners so palettes feel fresh every repetition
    const rot = rng.int(0, 3);
    const cRaw = chosen.corners;
    const rotated = [cRaw[rot % 4], cRaw[(rot + 1) % 4], cRaw[(rot + 3) % 4], cRaw[(rot + 2) % 4]];
    const cornerLabs = rotated.map((hex) => Atelier.color.rgbToLab(Atelier.color.hexToRgb(hex)));

    // Bilinear CIELAB interpolation across 5x5 grid
    const tiles = [];
    for (let r = 0; r < N; r++) {
      const ty = r / (N - 1);
      for (let c = 0; c < N; c++) {
        const tx = c / (N - 1);
        const L =
          cornerLabs[0].L * (1 - tx) * (1 - ty) +
          cornerLabs[1].L * tx * (1 - ty) +
          cornerLabs[2].L * (1 - tx) * ty +
          cornerLabs[3].L * tx * ty;
        const a =
          cornerLabs[0].a * (1 - tx) * (1 - ty) +
          cornerLabs[1].a * tx * (1 - ty) +
          cornerLabs[2].a * (1 - tx) * ty +
          cornerLabs[3].a * tx * ty;
        const b =
          cornerLabs[0].b * (1 - tx) * (1 - ty) +
          cornerLabs[1].b * tx * (1 - ty) +
          cornerLabs[2].b * (1 - tx) * ty +
          cornerLabs[3].b * tx * ty;
        const rgb = Atelier.color.labToRgb(L, a, b);
        tiles.push({ id: r * N + c, hex: Atelier.color.rgbToHex(rgb.r, rgb.g, rgb.b) });
      }
    }

    // Scramble only the 21 unlocked tiles cleanly
    const unlockedIndices = [];
    for (let i = 0; i < N * N; i++) {
      if (!LOCKED.has(i)) unlockedIndices.push(i);
    }
    const shuffledVals = rng.shuffle(unlockedIndices);
    const board = [];
    let u = 0;
    for (let i = 0; i < N * N; i++) {
      board.push(LOCKED.has(i) ? i : shuffledVals[u++]);
    }
    // Guarantee at least 12 swaps needed
    if (minSwapsToSolve(board) < 10) {
      const alt = rng.shuffle(unlockedIndices);
      u = 0;
      for (let i = 0; i < N * N; i++) {
        board[i] = LOCKED.has(i) ? i : alt[u++];
      }
    }

    const optimal = minSwapsToSolve(board);
    const par = optimal + 3;

    return {
      name: chosen.name,
      note: chosen.note,
      tiles: tiles,
      initialBoard: board,
      optimal: optimal,
      par: par
    };
  }

  function mount(container, opts) {
    const isPractice = !!opts.practice;
    const dateKey = opts.dateKey;
    const seed = isPractice ? opts.practiceSeed : dateKey;
    const puzzle = generatePuzzle(seed);
    const existingDaily = !isPractice ? Atelier.storage.getDailyRecord(dateKey, 'chroma') : null;

    let board = existingDaily ? puzzle.tiles.map((t) => t.id) : puzzle.initialBoard.slice();
    let selectedPos = -1;
    let moves = existingDaily ? existingDaily.attempts : 0;
    let done = !!existingDaily;
    let finalScore = existingDaily ? existingDaily.score : 0;
    let showCheckFlash = false;
    let checkTimer = null;

    function countCorrect() {
      let c = 0;
      for (let i = 0; i < board.length; i++) {
        if (!LOCKED.has(i) && board[i] === i) c += 1;
      }
      return c;
    }

    function swapPositions(posA, posB) {
      if (posA === posB || LOCKED.has(posA) || LOCKED.has(posB) || done) return;
      const tmp = board[posA];
      board[posA] = board[posB];
      board[posB] = tmp;
      moves += 1;
      selectedPos = -1;

      // Check victory!
      if (countCorrect() === 21) {
        done = true;
        const over = Math.max(0, moves - puzzle.par);
        finalScore = Math.max(75, 100 - over * 2);
        if (!isPractice) {
          opts.onComplete({
            score: finalScore,
            won: true,
            attempts: moves
          });
        }
      }
      render();
    }

    function render() {
      const aligned = countCorrect();
      const badge = finalScore >= 100 ? 'CHROMATIC ZEN' : finalScore >= 90 ? 'SEAMLESS' : 'HARMONIZED';

      const gridHtml =
        '<div class="chroma-grid" id="chroma-grid">' +
          board.map((tileId, pos) => {
            const tile = puzzle.tiles[tileId];
            const isLocked = LOCKED.has(pos);
            const isSelected = selectedPos === pos;
            const isRight = !isLocked && tileId === pos;
            return (
              '<button class="chroma-tile ' + (isLocked ? 'locked' : '') + (isSelected ? ' selected' : '') + '" ' +
                'style="background:' + tile.hex + ';" ' +
                'data-pos="' + pos + '" ' +
                (isLocked ? 'aria-label="Anchored corner tile"' : 'draggable="true" aria-label="Color tile ' + (pos + 1) + '"') + '>' +
                (isLocked ? '<span class="chroma-anchor-dot"></span>' : '') +
                (showCheckFlash && isRight ? '<span class="chroma-hint-mark">✓</span>' : '') +
              '</button>'
            );
          }).join('') +
        '</div>';

      let html =
        '<div class="round-bar">' +
          '<span>' + puzzle.name.toUpperCase() + ' · 5×5 MOSAIC</span>' +
          '<span>MOVES: <strong>' + moves + '</strong> · PAR ' + puzzle.par + '</span>' +
        '</div>' +
        '<p class="studio-instruction">The 4 dotted corners are anchored. Click or drag any two color tiles to swap them until all 25 colors flow smoothly across every row and column.</p>' +
        gridHtml;

      if (!done) {
        html +=
          '<div class="chroma-header-bar" style="max-width:470px; margin:0 auto;">' +
            '<span class="mono" style="font-size:0.78rem; color:var(--ink-secondary);">' + aligned + ' / 21 TILES IN PLACE</span>' +
            '<div style="display:flex; gap:8px;">' +
              '<button class="btn btn-secondary btn-sm" id="chroma-peek-btn">Flash Aligned Tiles</button>' +
            '</div>' +
          '</div>';
      } else {
        html +=
          '<div class="result-card">' +
            '<div class="result-header">' +
              '<div>' +
                '<span class="tag tag-solid">' + badge + '</span>' +
                '<h2 class="serif" style="margin:8px 0 0; font-size:1.85rem; font-weight:400;">' + puzzle.name + ' Restored</h2>' +
              '</div>' +
              '<div class="result-score-big">' + finalScore + '%</div>' +
            '</div>' +
            '<div class="mono" style="font-size:0.78rem; color:var(--ink-secondary);">SOLVED IN ' + moves + ' SWAPS (PAR ' + puzzle.par + ' · OPTIMAL ' + puzzle.optimal + ')</div>' +
            '<div class="studio-note"><strong>Color Harmony Note</strong>' + puzzle.note + '</div>' +
            '<div class="result-actions">' +
              (!isPractice ? '<button class="btn btn-primary" id="chroma-share-btn">' + Atelier.icons.ui.share + ' Share Result</button>' : '') +
              '<button class="btn btn-secondary" id="chroma-practice-btn">' + Atelier.icons.ui.refresh + ' ' + (isPractice ? 'New Gradient Mosaic' : 'Practice Endless') + '</button>' +
              '<button class="btn btn-ghost" id="chroma-home-btn">Back to Studio</button>' +
            '</div>' +
          '</div>';
      }

      container.innerHTML = '<div class="studio-panel">' + html + '</div>';
      bindEvents();
    }

    function bindEvents() {
      let dragSrcPos = -1;

      container.querySelectorAll('.chroma-tile').forEach((btn) => {
        const pos = Number(btn.getAttribute('data-pos'));
        if (LOCKED.has(pos) || done) return;

        btn.addEventListener('click', () => {
          if (selectedPos === -1) {
            selectedPos = pos;
            render();
          } else if (selectedPos === pos) {
            selectedPos = -1;
            render();
          } else {
            swapPositions(selectedPos, pos);
          }
        });

        btn.addEventListener('dragstart', (e) => {
          dragSrcPos = pos;
          if (e.dataTransfer) e.dataTransfer.setData('text/plain', String(pos));
        });
        btn.addEventListener('dragover', (e) => e.preventDefault());
        btn.addEventListener('drop', (e) => {
          e.preventDefault();
          const from = dragSrcPos >= 0 ? dragSrcPos : Number(e.dataTransfer && e.dataTransfer.getData('text/plain'));
          dragSrcPos = -1;
          if (!isNaN(from) && from >= 0) swapPositions(from, pos);
        });
      });

      const peekBtn = container.querySelector('#chroma-peek-btn');
      if (peekBtn) {
        peekBtn.addEventListener('click', () => {
          showCheckFlash = true;
          render();
          if (checkTimer) clearTimeout(checkTimer);
          checkTimer = setTimeout(() => {
            showCheckFlash = false;
            if (document.body.contains(container)) render();
          }, 1400);
        });
      }

      const shareBtn = container.querySelector('#chroma-share-btn');
      if (shareBtn) {
        shareBtn.addEventListener('click', () => {
          opts.onCopy(
            Atelier.storage.buildGameShareText(
              'chroma',
              dateKey,
              finalScore,
              puzzle.name + ' · ' + moves + ' swaps (Par ' + puzzle.par + ')'
            ),
            'Chroma result copied to clipboard'
          );
        });
      }

      const pBtn = container.querySelector('#chroma-practice-btn');
      if (pBtn) pBtn.addEventListener('click', () => opts.onStartPractice());
      const hBtn = container.querySelector('#chroma-home-btn');
      if (hBtn) hBtn.addEventListener('click', () => opts.onGoHome());
    }

    render();
  }

  Atelier.games = Atelier.games || {};
  Atelier.games.chroma = { mount: mount };
})(window);
