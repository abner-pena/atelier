/* ==========================================================================
   ATELIER — Color Science, CIEDE2000, Artist's RYB Wheel & Kubelka-Munk
   Subtractive Paint Mixing + Curated Historical Artist Pigments
   ========================================================================== */
(function (global) {
  'use strict';

  const Atelier = (global.Atelier = global.Atelier || {});

  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function rgbToHex(r, g, b) {
    const toHex = (c) => clamp(Math.round(c), 0, 255).toString(16).padStart(2, '0');
    return ('#' + toHex(r) + toHex(g) + toHex(b)).toUpperCase();
  }

  function hexToRgb(hex) {
    const clean = hex.replace('#', '');
    const n = parseInt(clean, 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }

  // HSV: h in [0,360), s in [0,100], v in [0,100]
  function hsvToRgb(h, s, v) {
    const H = ((h % 360) + 360) % 360;
    const S = clamp(s, 0, 100) / 100;
    const V = clamp(v, 0, 100) / 100;
    const C = V * S;
    const X = C * (1 - Math.abs(((H / 60) % 2) - 1));
    const m = V - C;
    let r = 0, g = 0, b = 0;
    if (H < 60) { r = C; g = X; b = 0; }
    else if (H < 120) { r = X; g = C; b = 0; }
    else if (H < 180) { r = 0; g = C; b = X; }
    else if (H < 240) { r = 0; g = X; b = C; }
    else if (H < 300) { r = X; g = 0; b = C; }
    else { r = C; g = 0; b = X; }
    return {
      r: Math.round((r + m) * 255),
      g: Math.round((g + m) * 255),
      b: Math.round((b + m) * 255)
    };
  }

  function rgbToHsv(r, g, b) {
    const R = r / 255, G = g / 255, B = b / 255;
    const max = Math.max(R, G, B);
    const min = Math.min(R, G, B);
    const d = max - min;
    let h = 0;
    if (d !== 0) {
      if (max === R) h = 60 * (((G - B) / d) % 6);
      else if (max === G) h = 60 * ((B - R) / d + 2);
      else h = 60 * ((R - G) / d + 4);
    }
    if (h < 0) h += 360;
    const s = max === 0 ? 0 : (d / max) * 100;
    const v = max * 100;
    return { h: Math.round(h), s: Math.round(s), v: Math.round(v) };
  }

  function hslToRgb(h, s, l) {
    const H = ((h % 360) + 360) % 360;
    const S = clamp(s, 0, 100) / 100;
    const L = clamp(l, 0, 100) / 100;
    const C = (1 - Math.abs(2 * L - 1)) * S;
    const X = C * (1 - Math.abs(((H / 60) % 2) - 1));
    const m = L - C / 2;
    let r = 0, g = 0, b = 0;
    if (H < 60) { r = C; g = X; }
    else if (H < 120) { r = X; g = C; }
    else if (H < 180) { g = C; b = X; }
    else if (H < 240) { g = X; b = C; }
    else if (H < 300) { r = X; b = C; }
    else { r = C; b = X; }
    return {
      r: Math.round((r + m) * 255),
      g: Math.round((g + m) * 255),
      b: Math.round((b + m) * 255)
    };
  }

  function srgbToLinear(c) {
    const v = c / 255;
    return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  }

  function linearToSrgb(v) {
    const c = clamp(v, 0, 1);
    const s = c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
    return Math.round(clamp(s, 0, 1) * 255);
  }

  // sRGB -> CIELAB (D65)
  function rgbToLab(rgb) {
    const r = srgbToLinear(rgb.r);
    const g = srgbToLinear(rgb.g);
    const b = srgbToLinear(rgb.b);
    let x = (r * 0.4124564 + g * 0.3575761 + b * 0.1804375) / 0.95047;
    let y = (r * 0.2126729 + g * 0.7151522 + b * 0.0721750) / 1.00000;
    let z = (r * 0.0193339 + g * 0.1191920 + b * 0.9503041) / 1.08883;
    const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
    x = f(x); y = f(y); z = f(z);
    return {
      L: 116 * y - 16,
      a: 500 * (x - y),
      b: 200 * (y - z)
    };
  }

  // Perceptual lightness (CIE L* in [0, 100]) — aligns with Munsell artist value scale
  function perceptualValue(rgb) {
    return clamp(rgbToLab(rgb).L, 0, 100);
  }

  // Convert perceptual CIE L* [0..100] back to neutral grayscale sRGB
  function valueToGrayRgb(L) {
    const yNorm = L > 8 ? Math.pow((L + 16) / 116, 3) : L / 903.3;
    const c = linearToSrgb(yNorm);
    return { r: c, g: c, b: c };
  }

  // Full CIEDE2000 perceptual color distance
  function deltaE2000(rgb1, rgb2) {
    const lab1 = rgbToLab(rgb1);
    const lab2 = rgbToLab(rgb2);
    const rad = Math.PI / 180;
    const deg = 180 / Math.PI;

    const avgL = (lab1.L + lab2.L) / 2;
    const C1 = Math.sqrt(lab1.a * lab1.a + lab1.b * lab1.b);
    const C2 = Math.sqrt(lab2.a * lab2.a + lab2.b * lab2.b);
    const avgC = (C1 + C2) / 2;
    const G = 0.5 * (1 - Math.sqrt(Math.pow(avgC, 7) / (Math.pow(avgC, 7) + Math.pow(25, 7))));

    const a1p = (1 + G) * lab1.a;
    const a2p = (1 + G) * lab2.a;
    const C1p = Math.sqrt(a1p * a1p + lab1.b * lab1.b);
    const C2p = Math.sqrt(a2p * a2p + lab2.b * lab2.b);
    const avgCp = (C1p + C2p) / 2;

    const h1p = C1p === 0 ? 0 : (Math.atan2(lab1.b, a1p) * deg + 360) % 360;
    const h2p = C2p === 0 ? 0 : (Math.atan2(lab2.b, a2p) * deg + 360) % 360;

    let dhp = 0;
    if (C1p * C2p !== 0) {
      if (Math.abs(h2p - h1p) <= 180) dhp = h2p - h1p;
      else if (h2p - h1p > 180) dhp = h2p - h1p - 360;
      else dhp = h2p - h1p + 360;
    }

    const dLp = lab2.L - lab1.L;
    const dCp = C2p - C1p;
    const dHp = 2 * Math.sqrt(C1p * C2p) * Math.sin((dhp / 2) * rad);

    let avgHp = h1p + h2p;
    if (C1p * C2p === 0) avgHp = h1p + h2p;
    else if (Math.abs(h1p - h2p) <= 180) avgHp = (h1p + h2p) / 2;
    else if (h1p + h2p < 360) avgHp = (h1p + h2p + 360) / 2;
    else avgHp = (h1p + h2p - 360) / 2;

    const T =
      1 -
      0.17 * Math.cos((avgHp - 30) * rad) +
      0.24 * Math.cos(2 * avgHp * rad) +
      0.32 * Math.cos((3 * avgHp + 6) * rad) -
      0.20 * Math.cos((4 * avgHp - 63) * rad);

    const dRo = 30 * Math.exp(-Math.pow((avgHp - 275) / 25, 2));
    const RC = 2 * Math.sqrt(Math.pow(avgCp, 7) / (Math.pow(avgCp, 7) + Math.pow(25, 7)));
    const SL = 1 + (0.015 * Math.pow(avgL - 50, 2)) / Math.sqrt(20 + Math.pow(avgL - 50, 2));
    const SC = 1 + 0.045 * avgCp;
    const SH = 1 + 0.015 * avgCp * T;
    const RT = -Math.sin(2 * dRo * rad) * RC;

    const kL = dLp / SL;
    const kC = dCp / SC;
    const kH = dHp / SH;
    return Math.sqrt(kL * kL + kC * kC + kH * kH + RT * kC * kH);
  }

  function perceptualMatchScore(rgb1, rgb2) {
    const de = deltaE2000(rgb1, rgb2);
    if (de < 0.35) return 100;
    const score = 100 * Math.exp(-Math.pow(de / 28, 1.35));
    return clamp(Math.round(score), 0, 100);
  }

  /* ========================================================================
     Artist's RYB Color Wheel (Red 0°, Orange 60°, Yellow 120°, Green 180°,
     Blue 240°, Violet 300°)
     ======================================================================== */
  const RYB_STOPS = [
    { ryb: 0, hsl: 0, s: 82, l: 49, name: 'Red' },
    { ryb: 30, hsl: 17, s: 88, l: 51, name: 'Red-Orange' },
    { ryb: 60, hsl: 32, s: 92, l: 52, name: 'Orange' },
    { ryb: 90, hsl: 44, s: 94, l: 53, name: 'Yellow-Orange' },
    { ryb: 120, hsl: 54, s: 93, l: 54, name: 'Yellow' },
    { ryb: 150, hsl: 84, s: 72, l: 47, name: 'Yellow-Green' },
    { ryb: 180, hsl: 132, s: 62, l: 40, name: 'Green' },
    { ryb: 210, hsl: 180, s: 68, l: 40, name: 'Blue-Green' },
    { ryb: 240, hsl: 220, s: 78, l: 48, name: 'Blue' },
    { ryb: 270, hsl: 254, s: 68, l: 50, name: 'Blue-Violet' },
    { ryb: 300, hsl: 282, s: 64, l: 47, name: 'Violet' },
    { ryb: 330, hsl: 325, s: 70, l: 46, name: 'Red-Violet' },
    { ryb: 360, hsl: 360, s: 82, l: 49, name: 'Red' }
  ];

  function rybAngleToRgb(deg, satScale, lightShift) {
    const a = ((deg % 360) + 360) % 360;
    const idx = Math.floor(a / 30);
    const s0 = RYB_STOPS[idx];
    const s1 = RYB_STOPS[idx + 1];
    const t = (a - s0.ryb) / 30;
    const h = s0.hsl + (s1.hsl - s0.hsl) * t;
    const s = clamp((s0.s + (s1.s - s0.s) * t) * (satScale == null ? 1 : satScale), 0, 100);
    const l = clamp((s0.l + (s1.l - s0.l) * t) + (lightShift == null ? 0 : lightShift), 8, 92);
    return hslToRgb(h, s, l);
  }

  function rybAngleName(deg) {
    const a = ((deg % 360) + 360) % 360;
    const idx = Math.round(a / 30) % 12;
    return RYB_STOPS[idx].name;
  }

  /* ========================================================================
     Kubelka-Munk 8-Band Spectral Subtractive Paint Mixing Engine
     Wavelength bands: 410, 450, 490, 530, 570, 610, 650, 690 nm
     ======================================================================== */
  const KM_X = [0.041, 0.258, 0.025, 0.139, 0.652, 0.879, 0.236, 0.025];
  const KM_Y = [0.001, 0.032, 0.175, 0.725, 0.816, 0.436, 0.089, 0.009];
  const KM_Z = [0.198, 1.384, 0.391, 0.035, 0.002, 0.000, 0.000, 0.000];
  // Normalize XYZ sums to exact D65 white point (0.95047, 1.00000, 1.08883)
  const SUM_X = KM_X.reduce((a, b) => a + b, 0);
  const SUM_Y = KM_Y.reduce((a, b) => a + b, 0);
  const SUM_Z = KM_Z.reduce((a, b) => a + b, 0);
  const NORM_X = KM_X.map((v) => (v / SUM_X) * 0.95047);
  const NORM_Y = KM_Y.map((v) => (v / SUM_Y) * 1.00000);
  const NORM_Z = KM_Z.map((v) => (v / SUM_Z) * 1.08883);

  function spectrumToRgb(spec) {
    let X = 0, Y = 0, Z = 0;
    for (let i = 0; i < 8; i++) {
      const r = clamp(spec[i], 0.002, 0.998);
      X += r * NORM_X[i];
      Y += r * NORM_Y[i];
      Z += r * NORM_Z[i];
    }
    const rl = 3.2404542 * X - 1.5371385 * Y - 0.4985314 * Z;
    const gl = -0.9692660 * X + 1.8760108 * Y + 0.0415560 * Z;
    const bl = 0.0556434 * X - 0.2040259 * Y + 1.0572252 * Z;
    return {
      r: linearToSrgb(rl),
      g: linearToSrgb(gl),
      b: linearToSrgb(bl)
    };
  }

  // Real artist paint tubes with physically plausible 8-band reflectance curves
  // [410nm Violet, 450nm Blue, 490nm Cyan, 530nm Green, 570nm Yellow, 610nm Orange, 650nm Red, 690nm Deep Red]
  const PAINT_TUBES = {
    titanium_white: {
      id: 'titanium_white',
      name: 'Titanium White',
      short: 'White',
      pigmentCode: 'PW6',
      strength: 0.72,
      spectrum: [0.94, 0.96, 0.97, 0.97, 0.97, 0.97, 0.97, 0.96]
    },
    ivory_black: {
      id: 'ivory_black',
      name: 'Ivory Black',
      short: 'Black',
      pigmentCode: 'PBk9',
      strength: 0.95,
      spectrum: [0.025, 0.026, 0.027, 0.027, 0.026, 0.025, 0.024, 0.024]
    },
    cadmium_yellow: {
      id: 'cadmium_yellow',
      name: 'Cadmium Yellow',
      short: 'Yellow',
      pigmentCode: 'PY35',
      strength: 0.85,
      spectrum: [0.03, 0.04, 0.12, 0.72, 0.94, 0.92, 0.89, 0.86]
    },
    yellow_ochre: {
      id: 'yellow_ochre',
      name: 'Yellow Ochre',
      short: 'Ochre',
      pigmentCode: 'PY43',
      strength: 0.78,
      spectrum: [0.05, 0.07, 0.12, 0.30, 0.56, 0.66, 0.62, 0.58]
    },
    cadmium_red: {
      id: 'cadmium_red',
      name: 'Cadmium Red',
      short: 'Cad Red',
      pigmentCode: 'PR108',
      strength: 0.96,
      spectrum: [0.14, 0.07, 0.03, 0.03, 0.09, 0.58, 0.86, 0.88]
    },
    alizarin_crimson: {
      id: 'alizarin_crimson',
      name: 'Alizarin Crimson',
      short: 'Crimson',
      pigmentCode: 'PR83',
      strength: 0.96,
      spectrum: [0.24, 0.14, 0.03, 0.02, 0.04, 0.24, 0.68, 0.82]
    },
    ultramarine: {
      id: 'ultramarine',
      name: 'Ultramarine Blue',
      short: 'Ultramarine',
      pigmentCode: 'PB29',
      strength: 0.98,
      spectrum: [0.64, 0.68, 0.30, 0.18, 0.04, 0.05, 0.12, 0.28]
    },
    phthalo_blue: {
      id: 'phthalo_blue',
      name: 'Phthalo Blue',
      short: 'Phthalo',
      pigmentCode: 'PB15',
      strength: 1.05,
      spectrum: [0.22, 0.54, 0.62, 0.28, 0.04, 0.02, 0.02, 0.03]
    },
    burnt_sienna: {
      id: 'burnt_sienna',
      name: 'Burnt Sienna',
      short: 'Sienna',
      pigmentCode: 'PBr7',
      strength: 0.9,
      spectrum: [0.04, 0.04, 0.05, 0.07, 0.14, 0.34, 0.44, 0.46]
    },
    viridian: {
      id: 'viridian',
      name: 'Viridian Green',
      short: 'Viridian',
      pigmentCode: 'PG18',
      strength: 0.92,
      spectrum: [0.07, 0.16, 0.36, 0.48, 0.18, 0.04, 0.03, 0.04]
    },
    // 7-Color Studio Mixlab Set: Red, Yellow, Blue, Cyan, Magenta, White, Black
    mix_red: {
      id: 'mix_red',
      name: 'Red',
      short: 'Red',
      pigmentCode: 'R',
      strength: 0.95,
      spectrum: [0.12, 0.06, 0.03, 0.03, 0.08, 0.56, 0.88, 0.90]
    },
    mix_yellow: {
      id: 'mix_yellow',
      name: 'Yellow',
      short: 'Yellow',
      pigmentCode: 'Y',
      strength: 0.85,
      spectrum: [0.03, 0.04, 0.14, 0.74, 0.95, 0.93, 0.89, 0.85]
    },
    mix_blue: {
      id: 'mix_blue',
      name: 'Blue',
      short: 'Blue',
      pigmentCode: 'B',
      strength: 0.95,
      spectrum: [0.64, 0.72, 0.34, 0.15, 0.04, 0.04, 0.10, 0.24]
    },
    mix_cyan: {
      id: 'mix_cyan',
      name: 'Cyan',
      short: 'Cyan',
      pigmentCode: 'C',
      strength: 0.90,
      spectrum: [0.36, 0.78, 0.90, 0.64, 0.16, 0.04, 0.03, 0.04]
    },
    mix_magenta: {
      id: 'mix_magenta',
      name: 'Magenta',
      short: 'Magenta',
      pigmentCode: 'M',
      strength: 0.92,
      spectrum: [0.66, 0.44, 0.08, 0.04, 0.08, 0.38, 0.84, 0.90]
    },
    mix_white: {
      id: 'mix_white',
      name: 'White',
      short: 'White',
      pigmentCode: 'W',
      strength: 0.72,
      spectrum: [0.95, 0.96, 0.97, 0.97, 0.97, 0.97, 0.97, 0.96]
    },
    mix_black: {
      id: 'mix_black',
      name: 'Black',
      short: 'Black',
      pigmentCode: 'K',
      strength: 0.95,
      spectrum: [0.025, 0.026, 0.027, 0.027, 0.026, 0.025, 0.024, 0.024]
    }
  };

  // Ordered 7-Color Studio Paint Bar for MIXLAB
  const MIXLAB_TUBES = [
    'mix_red',
    'mix_yellow',
    'mix_blue',
    'mix_cyan',
    'mix_magenta',
    'mix_white',
    'mix_black'
  ];

  // Precompute display RGB for each pure paint tube
  Object.keys(PAINT_TUBES).forEach((k) => {
    const t = PAINT_TUBES[k];
    t.rgb = spectrumToRgb(t.spectrum);
    t.hex = rgbToHex(t.rgb.r, t.rgb.g, t.rgb.b);
  });

  // Curated 5-tube studio palettes that rotate daily
  const STUDIO_PALETTES = [
    {
      name: 'Classic Primary Palette',
      note: 'Blue + Yellow reflect overlapping green wavelengths in Kubelka-Munk pigment physics — add White to lift value or Red to neutralize.',
      tubes: ['cadmium_red', 'cadmium_yellow', 'ultramarine', 'titanium_white', 'ivory_black']
    },
    {
      name: 'Impressionist Landscape Palette',
      note: 'Phthalo Blue and Cadmium Yellow mix luminous botanical greens; Burnt Sienna warms shadows and creates subtle atmospheric grays.',
      tubes: ['alizarin_crimson', 'cadmium_yellow', 'phthalo_blue', 'burnt_sienna', 'titanium_white']
    },
    {
      name: 'Extended Zorn Portrait Palette',
      note: 'Anders Zorn famously painted luminous skin tones and cool blues using Ivory Black as a muted blue paired with Yellow Ochre and Cadmium Red.',
      tubes: ['cadmium_red', 'yellow_ochre', 'ultramarine', 'titanium_white', 'ivory_black']
    },
    {
      name: 'Old Master Earth & Jewel Palette',
      note: 'Alizarin Crimson and Viridian are true artistic complements — mixing them together produces rich, velvety chromatic grays and umbers.',
      tubes: ['alizarin_crimson', 'yellow_ochre', 'viridian', 'burnt_sienna', 'titanium_white']
    },
    {
      name: 'Botanical Studio Palette',
      note: 'Balancing Viridian with Cadmium Yellow gives spring foliage, while a whisper of Cadmium Red tames overly synthetic greens.',
      tubes: ['cadmium_red', 'cadmium_yellow', 'viridian', 'phthalo_blue', 'titanium_white']
    }
  ];

  // Kubelka-Munk mix of { tubeId: count }
  function mixPigments(dropMap) {
    const entries = Object.keys(dropMap)
      .map((id) => ({ tube: PAINT_TUBES[id], count: dropMap[id] }))
      .filter((e) => e.tube && e.count > 0);
    if (!entries.length) return { r: 235, g: 235, b: 232, hex: '#EBEBE8' };

    let totalW = 0;
    for (let i = 0; i < entries.length; i++) {
      totalW += entries[i].count * entries[i].tube.strength;
    }

    const mixedSpec = new Array(8);
    for (let b = 0; b < 8; b++) {
      let ksSum = 0;
      for (let i = 0; i < entries.length; i++) {
        const w = (entries[i].count * entries[i].tube.strength) / totalW;
        const R = clamp(entries[i].tube.spectrum[b], 0.002, 0.998);
        const ks = ((1 - R) * (1 - R)) / (2 * R);
        ksSum += w * ks;
      }
      const rMix = 1 + ksSum - Math.sqrt(ksSum * ksSum + 2 * ksSum);
      mixedSpec[b] = clamp(rMix, 0.002, 0.998);
    }
    const rgb = spectrumToRgb(mixedSpec);
    return { r: rgb.r, g: rgb.g, b: rgb.b, hex: rgbToHex(rgb.r, rgb.g, rgb.b) };
  }

  /* ========================================================================
     Curated Library of 64 Authentic Historical & Artist Pigments for SWATCH
     ======================================================================== */
  const ARCHIVAL_PIGMENTS = [
    { name: 'Ultramarine Deep', hex: '#1F3A93', note: 'Historically ground from Afghan lapis lazuli; treasured above gold in Renaissance workshops.' },
    { name: 'Prussian Blue', hex: '#14385A', note: 'The first modern synthetic pigment (1704), prized by Hokusai for The Great Wave.' },
    { name: 'Cerulean Blue', hex: '#2B79A8', note: 'Cobalt stannate sky blue; cool, semi-opaque, and beloved by plein-air landscapists.' },
    { name: 'Cobalt Teal', hex: '#2EA39D', note: 'Luminous mineral turquoise with extraordinary lightfastness and clean granulation.' },
    { name: 'Indigo Wash', hex: '#283655', note: 'Plant-derived deep blue-violet used for centuries in sumi-e tints and architectural washes.' },
    { name: 'Smalt Blue', hex: '#526D96', note: 'Finely crushed cobalt glass used by 17th-century Dutch masters like Rembrandt and Vermeer.' },
    { name: 'Egyptian Blue', hex: '#29578F', note: 'Humanity’s first artificial pigment, synthesized along the Nile over 4,500 years ago.' },
    { name: 'Payne’s Grey', hex: '#4B5764', note: 'A cool blue-black convenience grey named after 18th-century watercolorist William Payne.' },
    { name: 'Viridian', hex: '#2E7D64', note: 'Transparent hydrated chromium oxide green; cool and indispensable for glazing shadows.' },
    { name: 'Terre Verte', hex: '#6F8267', note: 'Green earth clay used as an underpainting layer for flesh tones in Italian Renaissance frescoes.' },
    { name: 'Sap Green', hex: '#4B6B32', note: 'Traditionally extracted from buckthorn berries; warm botanical olive for foliage studies.' },
    { name: 'Malachite', hex: '#398A67', note: 'Ground copper carbonate mineral yielding a vibrant, granular spring green.' },
    { name: 'Celadon Glaze', hex: '#8DA392', note: 'Muted jade-green inspired by Song Dynasty iron-rich stoneware glazes.' },
    { name: 'Hooker’s Green', hex: '#375A3C', note: 'Deep forest green formulated by botanical illustrator William Hooker from Prussian blue and gamboge.' },
    { name: 'Chromium Oxide', hex: '#55714A', note: 'Dense, opaque, matte sage green favored for architectural shadows and muted meadows.' },
    { name: 'Chartreuse Tint', hex: '#A5B84B', note: 'High-value yellow-green sitting right at the peak of human daytime visual sensitivity.' },
    { name: 'Cadmium Lemon', hex: '#E6D638', note: 'A cool, crisp, acid-leaning primary yellow ideal for mixing electric greens.' },
    { name: 'Naples Yellow', hex: '#E5C67E', note: 'Warm, opaque butter yellow historically made from lead antimonate; staple of Venetian skies.' },
    { name: 'Yellow Ochre', hex: '#C7963A', note: 'Iron-oxide earth pigment found in prehistoric cave paintings from Lascaux to Altamira.' },
    { name: 'Indian Yellow', hex: '#D99B26', note: 'Famously glowing golden-amber glaze used extensively in Mughal miniatures and Turner sunsets.' },
    { name: 'Gamboge', hex: '#D49A2A', note: 'Transparent resin pigment harvested from Southeast Asian Garcinia trees.' },
    { name: 'Raw Sienna', hex: '#B47E3C', note: 'Translucent golden-brown Tuscan earth; warms shadows without muddying underlying layers.' },
    { name: 'Burnt Sienna', hex: '#9D4B2B', note: 'Calcined Raw Sienna — roasting turns its iron oxide into a fiery, transparent russet-orange.' },
    { name: 'Raw Umber', hex: '#6C5943', note: 'Cool manganese-rich earth pigment; the fastest-drying oil paint for initial grisaille underpaintings.' },
    { name: 'Burnt Umber', hex: '#523829', note: 'Deep roasted chocolate-brown prized for dark glazing and warm chiaroscuro shadows.' },
    { name: 'Sepia Ink', hex: '#5A4638', note: 'Originally prepared from cuttlefish ink sacs; defined 19th-century travel sketchbooks.' },
    { name: 'Van Dyke Brown', hex: '#44342D', note: 'Rich peat-derived dark brown immortalized in Baroque portraiture.' },
    { name: 'Vermilion', hex: '#C93B2B', note: 'Historic cinnabar orange-red; vibrant, dense, and iconic in lacquerware and manuscript illumination.' },
    { name: 'Cadmium Red Light', hex: '#D43E2D', note: 'Opaque, high-chroma warm red that replaced toxic vermilion in 20th-century paint boxes.' },
    { name: 'Venetian Red', hex: '#A84234', note: 'Warm opaque iron-oxide terracotta red essential for classic figurative underpainting.' },
    { name: 'Alizarin Crimson', hex: '#8F1D32', note: 'Deep, cool, jewel-like transparent red glaze; leans toward violet when tinted with white.' },
    { name: 'Rose Madder', hex: '#B94E66', note: 'Delicate cool pink-red originally extracted from madder root; luminous in watercolor glazes.' },
    { name: 'Carmine Lake', hex: '#A4233E', note: 'Intense crimson dye lake originally derived from cochineal; unmatched for rich velvet draperies.' },
    { name: 'Caput Mortuum', hex: '#5D353C', note: 'Literally "dead head" in Latin — a somber violet-brown iron oxide favored for dramatic shadow folds.' },
    { name: 'Pompeian Red', hex: '#963A32', note: 'Deep mineral fresco red preserved across ancient Roman villa walls.' },
    { name: 'Terracotta Clay', hex: '#B96446', note: 'Baked earthenware orange-red sitting at a warm mid-value.' },
    { name: 'Coral Gouache', hex: '#DE6E5B', note: 'Luminous mid-value salmon-red popular in mid-century editorial illustration.' },
    { name: 'Cadmium Orange', hex: '#DF6E24', note: 'Blazing high-chroma warm orange that turns into refined taupe when touched with ultramarine.' },
    { name: 'Persimmon', hex: '#D15931', note: 'Rich autumn red-orange common in traditional Japanese woodblock color palettes.' },
    { name: 'Apricot Tint', hex: '#E3A479', note: 'High-value muted orange essential for sunlit highlights in portrait painting.' },
    { name: 'Manganese Violet', hex: '#6F4978', note: 'Granulating dusty mineral purple prized in landscape clouds and shadow passages.' },
    { name: 'Dioxazine Purple', hex: '#482B66', note: 'Intense, cool dark violet with massive tinting strength; cools shadows cleanly.' },
    { name: 'Cobalt Violet', hex: '#8B598A', note: 'Semi-transparent pastel-leaning violet used by Monet for atmospheric shadows on snow.' },
    { name: 'Tyrian Purple', hex: '#63294B', note: 'Ancient Mediterranean royal crimson-purple once extracted from murex sea snails.' },
    { name: 'Mauveine', hex: '#8A5C7E', note: 'William Perkin’s 1856 accidental discovery that launched the era of synthetic organic colors.' },
    { name: 'Lavender Mist', hex: '#A398BA', note: 'Cool, high-value atmospheric violet ideal for distant mountain ridges (aerial perspective).' },
    { name: 'Quinacridone Magenta', hex: '#A72B63', note: 'Modern transparent process primary magenta; mixes remarkably clean violets and oranges.' },
    { name: 'Potter’s Pink', hex: '#BF817C', note: 'Granulating dusty mineral rose created by ceramicists in 18th-century Staffordshire.' },
    { name: 'Dusty Rose', hex: '#B47980', note: 'Low-chroma cool pink demonstrating how slight neutralization creates sophistication.' },
    { name: 'Jaune Brillant', hex: '#E4B89B', note: 'Classic French oil-paint peach tint pre-mixed for luminous skin highlights.' },
    { name: 'Warm Buff Titanium', hex: '#D3C5AE', note: 'Unbleached titanium pigment mimicking raw stone, parchment, and linen canvas.' },
    { name: 'Davy’s Grey', hex: '#73776F', note: 'Quiet green-leaning stone grey traditionally ground from natural slate.' },
    { name: 'Slate Blue', hex: '#546878', note: 'Muted cool mid-value blue demonstrating low chroma in overcast atmospheric light.' },
    { name: 'Aegean Teal', hex: '#2E6D75', note: 'Deep maritime blue-green balancing cool value with rich mineral saturation.' },
    { name: 'Verdigris', hex: '#489382', note: 'Patina green formed on weathered copper; luminous blue-green accent in medieval art.' },
    { name: 'Olive Drab', hex: '#6A6B3F', note: 'Classic chromatic neutral mixed from Ivory Black and Cadmium Yellow.' },
    { name: 'Moss Umber', hex: '#59633B', note: 'Deep woodland yellow-green sitting firmly in the dark-mid value range.' },
    { name: 'Mustard Ochre', hex: '#B9922F', note: 'Earthy golden yellow that anchors warm autumn compositions.' },
    { name: 'Amber Resin', hex: '#B86E28', note: 'Rich translucent golden-orange glaze recalling Baroque varnishes.' },
    { name: 'Cinnamon Earth', hex: '#94573E', note: 'Warm terracotta-umber hybrid useful for brick, bark, and warm shadow reflections.' },
    { name: 'Bordeaux Glaze', hex: '#6B2433', note: 'Low-value cool red showing how deep reds drop rapidly in perceptual luminance.' },
    { name: 'Periwinkle', hex: '#7989C4', note: 'High-value cool blue-violet typical of Impressionist morning light.' },
    { name: 'Steel Cerulean', hex: '#6388A3', note: 'Desaturated atmospheric sky blue used for soft horizon gradients.' },
    { name: 'Sage Chalk', hex: '#8FA18C', note: 'Matte pastel green recalling dry chalk pastel sticks on toned Ingres paper.' }
  ];

  Atelier.color = {
    clamp: clamp,
    rgbToHex: rgbToHex,
    hexToRgb: hexToRgb,
    hsvToRgb: hsvToRgb,
    rgbToHsv: rgbToHsv,
    hslToRgb: hslToRgb,
    rgbToLab: rgbToLab,
    perceptualValue: perceptualValue,
    valueToGrayRgb: valueToGrayRgb,
    deltaE2000: deltaE2000,
    perceptualMatchScore: perceptualMatchScore,
    rybAngleToRgb: rybAngleToRgb,
    rybAngleName: rybAngleName,
    PAINT_TUBES: PAINT_TUBES,
    MIXLAB_TUBES: MIXLAB_TUBES,
    STUDIO_PALETTES: STUDIO_PALETTES,
    mixPigments: mixPigments,
    ARCHIVAL_PIGMENTS: ARCHIVAL_PIGMENTS,
    labToRgb: function (L, a, b) {
      const fy = (L + 16) / 116;
      const fx = a / 500 + fy;
      const fz = fy - b / 200;
      const inv = (t) => (t > 0.206893 ? t * t * t : (t - 16 / 116) / 7.787);
      const X = 0.95047 * inv(fx);
      const Y = 1.00000 * inv(fy);
      const Z = 1.08883 * inv(fz);
      const rl = 3.2404542 * X - 1.5371385 * Y - 0.4985314 * Z;
      const gl = -0.9692660 * X + 1.8760108 * Y + 0.0415560 * Z;
      const bl = 0.0556434 * X - 0.2040259 * Y + 1.0572252 * Z;
      return { r: linearToSrgb(rl), g: linearToSrgb(gl), b: linearToSrgb(bl) };
    }
  };
})(window);
