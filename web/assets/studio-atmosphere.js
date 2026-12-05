/* ==========================================================================
 * Pelican × KuroCat Interactive 2.5D Puppet, Foreground Desk & Atmosphere Engine
 * - 240Hz sub-stepped harmonic springs (body lean, head bob, pouch bounce, wing IK)
 * - Foreground desk & stitched desk-mat naturally occluding lower torso (zero floating cut!)
 * - Real-time 65% mechanical keyboard keycap depression + live 2D mouse pad gliding
 * - Pixel-calibrated B01 painterly bone-locked accessories (crown, hat, glasses, etc.)
 * ========================================================================== */
(function () {
  'use strict';

  const PET_LINES = [
    '🐦 咕咕～摸摸头毛，今天灵感爆棚、代码零 Bug！',
    '🪶 大喉囊里藏了两条银羽小鱼干，分你一半～',
    '✨ 羽毛顺滑度 +100！敲键盘的时候我会跟着你的手指一起动哦！',
    '☕ 累了就看一眼窗外的海湾光影，伸个懒腰深呼吸～',
    '🎣 再敲几百下键盘，咱们就能出海钓黄金锦鲤啦！',
  ];

  /* 240Hz sub-stepped second-order damped harmonic spring (ported from KuroCat) */
  class Spring {
    constructor(initial = 0, hz = 3.2, damping = 0.68) {
      this.x = initial;
      this.v = 0;
      this.hz = hz;
      this.damping = damping;
    }
    step(target, dt) {
      const clampedDt = Math.min(0.05, Math.max(0.001, dt));
      const w = 2 * Math.PI * this.hz;
      const n = Math.max(1, Math.ceil(clampedDt * 240));
      const h = clampedDt / n;
      for (let i = 0; i < n; i++) {
        this.v += (w * w * (target - this.x) - 2 * this.damping * w * this.v) * h;
        this.x += this.v * h;
      }
      return this.x;
    }
    kick(dv) {
      this.v += dv;
    }
  }

  /* Exact PIL-measured normalized [0..1] anatomical landmarks for every Pelican sprite */
  const SPRITE_META = {
    classic_idle: {
      url: '/assets/illustrations/kuro-pelican-idle.webp',
      blinkUrl: '/assets/illustrations/kuro-pelican-blink.webp',
      aspect: 512 / 640,
      scale: 1.0,
      sinkRatio: 0.14,
      dome: [0.512, 0.132],
      lEye: [0.373, 0.298],
      rEye: [0.566, 0.299],
      neck: [0.495, 0.605],
      brooch: [0.575, 0.765],
      lShoulder: [0.33, 0.73],
      rShoulder: [0.69, 0.73],
      sleeve: '#2d56a2',
      sleeveL: '#244991',
      sleeveDark: '#162f5c',
      cuff: '#3464b0',
      armless: true,
    },
    classic_happy: {
      url: '/assets/illustrations/kuro-pelican-happy.webp',
      aspect: 512 / 640,
      scale: 1.04,
      sinkRatio: 0.13,
      dome: [0.530, 0.236],
      lEye: [0.422, 0.355],
      rEye: [0.562, 0.357],
      neck: [0.500, 0.610],
      brooch: [0.565, 0.745],
      lShoulder: [0.30, 0.72],
      rShoulder: [0.70, 0.72],
      sleeve: '#234a8a',
      sleeveDark: '#162f5c',
      cuff: '#3464b0',
      armless: false,
    },
    classic_privacy: {
      url: '/assets/illustrations/kuro-pelican-privacy.webp',
      aspect: 512 / 640,
      scale: 1.0,
      sinkRatio: 0.13,
      dome: [0.520, 0.145],
      lEye: [0.39, 0.31],
      rEye: [0.56, 0.31],
      neck: [0.50, 0.61],
      brooch: [0.57, 0.76],
      lShoulder: [0.30, 0.72],
      rShoulder: [0.70, 0.72],
      sleeve: '#234a8a',
      sleeveDark: '#162f5c',
      cuff: '#3464b0',
      armless: false,
    },
    classic_slacking: {
      url: '/assets/illustrations/pelican-slacking-boba.webp',
      aspect: 1.0,
      scale: 1.18,
      sinkRatio: 0.13,
      dome: [0.525, 0.165],
      lEye: [0.420, 0.312],
      rEye: [0.553, 0.314],
      neck: [0.505, 0.575],
      brooch: [0.575, 0.720],
      lShoulder: [0.34, 0.68],
      rShoulder: [0.68, 0.68],
      sleeve: '#234a8a',
      sleeveDark: '#162f5c',
      cuff: '#3464b0',
      armless: false,
    },
    classic_resting: {
      url: '/assets/illustrations/kuro-pelican-blink.webp',
      aspect: 512 / 640,
      scale: 0.97,
      sinkRatio: 0.17,
      dome: [0.512, 0.132],
      lEye: [0.373, 0.298],
      rEye: [0.566, 0.299],
      neck: [0.495, 0.605],
      brooch: [0.575, 0.765],
      lShoulder: [0.33, 0.74],
      rShoulder: [0.69, 0.74],
      sleeve: '#2d56a2',
      sleeveL: '#244991',
      sleeveDark: '#162f5c',
      cuff: '#3464b0',
      armless: true,
    },
    captain_pelican: {
      url: '/assets/illustrations/pelican-skin-captain.webp',
      aspect: 1.0,
      scale: 1.16,
      sinkRatio: 0.13,
      dome: [0.495, 0.145],
      lEye: [0.391, 0.339],
      rEye: [0.513, 0.337],
      neck: [0.475, 0.595],
      brooch: [0.545, 0.735],
      lShoulder: [0.33, 0.71],
      rShoulder: [0.64, 0.71],
      sleeve: '#1e3a6e',
      sleeveL: '#2d446e',
      sleeveDark: '#13264a',
      cuff: '#294d8c',
      armless: true,
      hasHat: true,
    },
    starlight_pelican: {
      url: '/assets/illustrations/pelican-skin-starlight.webp',
      aspect: 1.0,
      scale: 1.16,
      sinkRatio: 0.13,
      dome: [0.498, 0.205],
      lEye: [0.377, 0.313],
      rEye: [0.538, 0.322],
      neck: [0.475, 0.610],
      brooch: [0.545, 0.755],
      lShoulder: [0.32, 0.73],
      rShoulder: [0.65, 0.73],
      sleeve: '#362759',
      sleeveL: '#4a3c6e',
      sleeveDark: '#1e1b4b',
      cuff: '#4338ca',
      armless: true,
      hasGlasses: true,
    },
    scholar_pelican: {
      url: '/assets/illustrations/pelican-skin-scholar.webp',
      aspect: 1.0,
      scale: 1.16,
      sinkRatio: 0.13,
      dome: [0.502, 0.198],
      lEye: [0.386, 0.297],
      rEye: [0.535, 0.311],
      neck: [0.465, 0.585],
      brooch: [0.545, 0.725],
      lShoulder: [0.33, 0.70],
      rShoulder: [0.64, 0.70],
      sleeve: '#9a5b29',
      sleeveL: '#c28647',
      sleeveDark: '#6b401d',
      cuff: '#b57842',
      armless: false,
      hasGlasses: true,
    },
    coffee_pelican: {
      url: '/assets/illustrations/pelican-skin-coffee.webp',
      aspect: 1.0,
      scale: 1.15,
      sinkRatio: 0.13,
      dome: [0.520, 0.135],
      lEye: [0.417, 0.317],
      rEye: [0.550, 0.320],
      neck: [0.525, 0.565],
      brooch: [0.585, 0.705],
      lShoulder: [0.35, 0.68],
      rShoulder: [0.67, 0.68],
      sleeve: '#e8dcc8',
      sleeveDark: '#b8a489',
      cuff: '#d8c5a8',
      armless: false,
      hasHat: true,
    },
    explorer_pelican: {
      url: '/assets/illustrations/pelican-skin-explorer.webp',
      aspect: 1.0,
      scale: 1.15,
      sinkRatio: 0.13,
      dome: [0.542, 0.168],
      lEye: [0.444, 0.316],
      rEye: [0.564, 0.323],
      neck: [0.535, 0.585],
      brooch: [0.595, 0.735],
      lShoulder: [0.40, 0.72],
      rShoulder: [0.68, 0.72],
      sleeve: '#9b8159',
      sleeveL: '#8f6f4b',
      sleeveDark: '#6c5b41',
      cuff: '#b29c78',
      armless: false,
    },
    raincoat_pelican: {
      url: '/assets/illustrations/pelican-skin-raincoat.webp',
      aspect: 1.0,
      scale: 1.15,
      sinkRatio: 0.13,
      dome: [0.555, 0.145],
      lEye: [0.435, 0.301],
      rEye: [0.606, 0.313],
      neck: [0.560, 0.625],
      brooch: [0.640, 0.785],
      lShoulder: [0.38, 0.74],
      rShoulder: [0.71, 0.74],
      sleeve: '#c97c24',
      sleeveL: '#e59e36',
      sleeveDark: '#9e6311',
      cuff: '#eab044',
      armless: false,
      hasHat: true,
      hasScarf: true,
      closedSmileEyes: true,
    },
    champion_pelican: {
      url: '/assets/illustrations/pelican-skin-champion.webp',
      aspect: 1.0,
      scale: 1.18,
      sinkRatio: 0.12,
      dome: [0.515, 0.185],
      lEye: [0.396, 0.344],
      rEye: [0.533, 0.347],
      neck: [0.490, 0.625],
      brooch: [0.565, 0.765],
      lShoulder: [0.31, 0.72],
      rShoulder: [0.68, 0.72],
      sleeve: '#1d4ed8',
      sleeveDark: '#1e3a8a',
      cuff: '#fbbf24',
      armless: false,
      hasCrown: true,
    },
  };

  /* Build 65% Mechanical Keyboard Keycap Grid (normalized [0..1] in keyboard surface space) */
  function build65KeyboardLayout() {
    const rows = [
      [
        { id: 'esc', w: 1.0, accent: 'coral', label: 'ESC' },
        ...Array.from({ length: 12 }, (_, i) => ({ id: `k${i}`, w: 1.0 })),
        { id: 'backspace', w: 1.8, accent: 'mod', label: '⌫' },
        { id: 'del', w: 1.0, accent: 'mod' },
      ],
      [
        { id: 'tab', w: 1.4, accent: 'mod', label: 'TAB' },
        ...Array.from({ length: 12 }, (_, i) => ({ id: `k${(i + 5) % 26}`, w: 1.0 })),
        { id: 'k24', w: 1.4 },
        { id: 'k25', w: 1.0, accent: 'mod' },
      ],
      [
        { id: 'caps', w: 1.65, accent: 'mod' },
        ...Array.from({ length: 11 }, (_, i) => ({ id: `k${(i + 12) % 26}`, w: 1.0 })),
        { id: 'enter', w: 2.15, accent: 'navy', label: '⏎' },
        { id: 'k23', w: 1.0, accent: 'mod' },
      ],
      [
        { id: 'shift_l', w: 2.1, accent: 'mod', label: '⇧' },
        ...Array.from({ length: 10 }, (_, i) => ({ id: `k${(i + 18) % 26}`, w: 1.0 })),
        { id: 'shift_r', w: 1.7, accent: 'mod' },
        { id: 'up', w: 1.0, accent: 'mod', label: '▲' },
        { id: 'k22', w: 1.0, accent: 'mod' },
      ],
      [
        { id: 'ctrl_l', w: 1.25, accent: 'mod' },
        { id: 'alt_l', w: 1.25, accent: 'mod' },
        { id: 'k21', w: 1.25, accent: 'mod' },
        { id: 'space', w: 6.25, accent: 'navy', label: '━━━' },
        { id: 'k20', w: 1.1, accent: 'mod' },
        { id: 'k19', w: 1.1, accent: 'mod' },
        { id: 'left', w: 1.0, accent: 'mod', label: '◀' },
        { id: 'down', w: 1.0, accent: 'mod', label: '▼' },
        { id: 'right', w: 1.0, accent: 'mod', label: '▶' },
      ],
    ];
    const keys = [];
    const byId = new Map();
    rows.forEach((row, rIdx) => {
      const totalU = row.reduce((s, k) => s + k.w, 0);
      let cursorU = 0;
      row.forEach((spec) => {
        const u0 = cursorU / totalU;
        const uw = spec.w / totalU;
        const v0 = rIdx / rows.length;
        const vh = 1 / rows.length;
        const item = {
          id: spec.id,
          row: rIdx,
          u0,
          uw,
          v0,
          vh,
          cx: u0 + uw * 0.5,
          cy: v0 + vh * 0.5,
          accent: spec.accent || 'alpha',
          label: spec.label || '',
          pressed: false,
          pressAmt: 0,
          lastHitAt: -10000,
        };
        keys.push(item);
        if (!byId.has(spec.id)) byId.set(spec.id, item);
        cursorU += spec.w;
      });
    });
    return { keys, byId };
  }

  function createEngine(sceneEl) {
    if (!sceneEl || sceneEl.dataset.atmoMounted === '1') return null;
    sceneEl.dataset.atmoMounted = '1';

    const isMini = document.body && (sceneEl.classList.contains('mini-shell') || location.pathname.includes('mini'));
    const isLite = !isMini && Boolean(document.getElementById('deskMonitor') || location.pathname.includes('lite'));
    const reducedMotion = Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

    sceneEl.classList.add('kuro-stage-active');
    if (isMini) sceneEl.classList.add('kuro-stage-mini');
    else if (isLite) sceneEl.classList.add('kuro-stage-lite');
    else sceneEl.classList.add('kuro-stage-workbench');

    // Back atmospheric canvas (dust motes, sunbeams, rain/snow) + Interactive KuroCat Stage Canvas (character + foreground desk + wings + FX)
    const backCanvas = document.createElement('canvas');
    backCanvas.className = 'atmo-canvas-back';
    backCanvas.setAttribute('aria-hidden', 'true');

    const stageCanvas = document.createElement('canvas');
    stageCanvas.className = 'kuro-rig-canvas';
    stageCanvas.setAttribute('aria-hidden', 'true');

    const frontCanvas = document.createElement('canvas');
    frontCanvas.className = 'atmo-canvas-front';
    frontCanvas.setAttribute('aria-hidden', 'true');

    const hitZone = document.createElement('div');
    hitZone.className = 'pelican-hit-zone';
    hitZone.title = '摸摸小鹈鹕 ✨（敲击键盘与移动鼠标会实时联动哦）';

    sceneEl.appendChild(backCanvas);
    sceneEl.appendChild(stageCanvas);
    sceneEl.appendChild(frontCanvas);
    sceneEl.appendChild(hitZone);

    // Preload sprites cleanly on demand
    const imageCache = new Map();
    function getSpriteImage(url) {
      if (!url) return null;
      if (imageCache.has(url)) return imageCache.get(url);
      const img = new Image();
      img.decoding = 'async';
      img.src = url;
      imageCache.set(url, img);
      return img;
    }
    getSpriteImage(SPRITE_META.classic_idle.url);
    getSpriteImage(SPRITE_META.classic_idle.blinkUrl);
    getSpriteImage(SPRITE_META.classic_happy.url);
    getSpriteImage(SPRITE_META.classic_privacy.url);

    const bCtx = backCanvas.getContext('2d', { alpha: true });
    const sCtx = stageCanvas.getContext('2d', { alpha: true });
    const fCtx = frontCanvas.getContext('2d', { alpha: true });

    let width = 1;
    let height = 1;
    let dpr = 1;
    let drawSingleFrame = null;

    function resize() {
      const r = sceneEl.getBoundingClientRect();
      const nextW = Math.max(1, Math.round(r.width));
      const nextH = Math.max(1, Math.round(r.height));
      const nextDpr = Math.min(2.0, window.devicePixelRatio || 1);
      const targetCW = Math.round(nextW * nextDpr);
      const targetCH = Math.round(nextH * nextDpr);
      if (
        nextW === width &&
        nextH === height &&
        nextDpr === dpr &&
        stageCanvas.width === targetCW &&
        stageCanvas.height === targetCH
      ) {
        return;
      }
      width = nextW;
      height = nextH;
      dpr = nextDpr;
      [backCanvas, stageCanvas, frontCanvas].forEach((c) => {
        c.width = targetCW;
        c.height = targetCH;
      });
      bCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      sCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      fCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (typeof drawSingleFrame === 'function') {
        drawSingleFrame(performance.now());
      }
    }
    resize();
    if (typeof ResizeObserver !== 'undefined') {
      new ResizeObserver(resize).observe(sceneEl);
    } else {
      window.addEventListener('resize', resize);
    }

    // Rig & Peripheral State
    const kb = build65KeyboardLayout();
    const bodyShiftX = new Spring(0, 3.4, 0.68);
    const bodyDiveY = new Spring(0, 4.6, 0.62);
    const bodyTilt = new Spring(0, 3.2, 0.66);
    const bodySquash = new Spring(0, 6.2, 0.52);
    const leftWingX = new Spring(0, 7.5, 0.66);
    const leftWingY = new Spring(0, 7.5, 0.66);
    const rightWingX = new Spring(0, 7.5, 0.66);
    const rightWingY = new Spring(0, 7.5, 0.66);
    const mousePadNX = new Spring(0, 5.2, 0.78);
    const mousePadNY = new Spring(0, 5.2, 0.78);
    const scarfSwing = new Spring(0, 2.6, 0.54);

    let wingsInitialized = false;
    let leftSquash = 0;
    let rightSquash = 0;
    let leftSmear = null;
    let rightSmear = null;
    let leftLastKeyAt = -10000;
    let rightLastKeyAt = -10000;
    let leftTargetKey = null;
    let rightTargetKey = null;

    let lastKeyAt = -10000;
    let lastMouseMoveAt = -10000;
    let targetMouseNX = 0.08;
    let targetMouseNY = 0.05;
    let mouseLeftDown = false;
    let mouseRightDown = false;
    let mouseWheelBoost = 0;
    let privacyActive = false;

    let equippedAccessory = null;
    let blinkUntil = 0;
    let nextBlinkAt = performance.now() + 2600 + Math.random() * 2800;
    let petHappyUntil = 0;
    let showKeyBubbles = isMini;
    try {
      const savedBubbles = localStorage.getItem('pelican.keyBubbles');
      if (savedBubbles === '1') showKeyBubbles = true;
      else if (savedBubbles === '0') showKeyBubbles = false;
    } catch (_) {}

    const keyBubbles = [];
    const bursts = [];
    const zzzNotes = [];

    // Atmospheric background particles
    const motes = Array.from({ length: 34 }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      r: 1.0 + (i % 4) * 0.6,
      vx: (Math.random() - 0.45) * 0.00028,
      vy: -(0.0002 + Math.random() * 0.00036),
      phase: Math.random() * Math.PI * 2,
    }));
    const raindrops = Array.from({ length: 24 }, () => ({
      x: 0.14 + Math.random() * 0.66,
      y: Math.random() * 0.66,
      len: 12 + Math.random() * 14,
      speed: 0.008 + Math.random() * 0.006,
    }));
    const snowflakes = Array.from({ length: 26 }, () => ({
      x: 0.12 + Math.random() * 0.72,
      y: Math.random() * 0.68,
      r: 1.6 + Math.random() * 2.2,
      speed: 0.0014 + Math.random() * 0.0018,
      sway: Math.random() * Math.PI * 2,
    }));

    const DESK_ANGLE_STUDIO = -0.102; // -5.85 deg: matches exact vanishing slope of B01 wooden desktop!
    const DESK_FORESHORTEN_Y = 0.70;  // 3D tabletop foreshortening so mat/keyboard lie flat on wood!

    function localDeskToWorld(m, lx, ly) {
      if (isMini) {
        return { x: m.matOriginX + lx, y: m.matOriginY + ly };
      }
      const sy = ly * DESK_FORESHORTEN_Y;
      const ca = Math.cos(DESK_ANGLE_STUDIO);
      const sa = Math.sin(DESK_ANGLE_STUDIO);
      return {
        x: m.matOriginX + lx * ca - sy * sa,
        y: m.matOriginY + lx * sa + sy * ca,
      };
    }

    function computeStageMetrics() {
      if (isMini) {
        const deskY = height * 0.668;
        const pelicanW = Math.min(width * 0.45, height * 0.50);
        return {
          cx: width * 0.49,
          deskY,
          pelicanW,
          matOriginX: 0,
          matOriginY: deskY,
          kbLocalX: width * 0.055,
          kbLocalY: height * 0.024,
          kbW: width * 0.585,
          kbH: height * 0.202,
          padLocalX: width * 0.675,
          padLocalY: height * 0.030,
          padW: width * 0.255,
          padH: height * 0.190,
          mugLocalX: 0,
          mugLocalY: 0,
          showMug: false,
        };
      }
      if (isLite) {
        const deskY = height * 0.790;
        const pelicanW = Math.min(width * 0.285, height * 0.475);
        const kbW = width * 0.235;
        const kbH = height * 0.165;
        const padW = width * 0.092;
        const padH = height * 0.155;
        return {
          cx: width * 0.285,
          deskY,
          pelicanW,
          matOriginX: width * 0.125,
          matOriginY: height * 0.812,
          kbLocalX: width * 0.018,
          kbLocalY: height * 0.018,
          kbW,
          kbH,
          padLocalX: width * 0.018 + kbW + width * 0.014,
          padLocalY: height * 0.022,
          padW,
          padH,
          mugLocalX: -width * 0.026,
          mugLocalY: height * 0.078,
          showMug: false,
        };
      }
      // Full Workbench Hero Scene
      const deskY = height * 0.772;
      const pelicanW = Math.min(width * 0.30, height * 0.50);
      const kbW = width * 0.250;
      const kbH = height * 0.175;
      const padW = width * 0.098;
      const padH = height * 0.165;
      return {
        cx: width * 0.375,
        deskY,
        pelicanW,
        matOriginX: width * 0.205,
        matOriginY: height * 0.796,
        kbLocalX: width * 0.018,
        kbLocalY: height * 0.018,
        kbW,
        kbH,
        padLocalX: width * 0.018 + kbW + width * 0.015,
        padLocalY: height * 0.022,
        padW,
        padH,
        mugLocalX: width * 0.018 + kbW + padW + width * 0.052,
        mugLocalY: height * 0.068,
        showMug: true,
      };
    }

    function updateHitZone(m) {
      hitZone.style.left = `${Math.round(m.cx - m.pelicanW * 0.42)}px`;
      hitZone.style.top = `${Math.round(m.deskY - m.pelicanW * 0.95)}px`;
      hitZone.style.width = `${Math.round(m.pelicanW * 0.84)}px`;
      hitZone.style.height = `${Math.round(m.pelicanW * 0.96)}px`;
    }

    // Petting interaction
    let petLineIdx = 0;
    hitZone.addEventListener('click', (ev) => {
      const rect = sceneEl.getBoundingClientRect();
      const nx = (ev.clientX - rect.left) / Math.max(1, rect.width);
      const ny = (ev.clientY - rect.top) / Math.max(1, rect.height);
      burst('pet', nx, ny);
      petHappyUntil = performance.now() + 1800;
      bodySquash.kick(2.6);
      bodyDiveY.kick(-95);
      const petLine = PET_LINES[petLineIdx % PET_LINES.length];
      petLineIdx += 1;
      if (typeof window.showStudioBubble === 'function') {
        window.showStudioBubble(petLine, 4200);
      } else {
        const bubble = document.getElementById('sceneBubble');
        if (bubble && !sceneEl.classList.contains('reminder-alert')) {
          bubble.textContent = petLine;
        }
      }
      if (typeof window.playStudioChirp === 'function') {
        window.playStudioChirp();
      }
    });

    // Local pointer fallback so moving mouse inside the window ALSO drives smooth gaze/pad immediately
    window.addEventListener('pointermove', (e) => {
      const now = performance.now();
      if (now - lastMouseMoveAt > 90) {
        targetMouseNX = Math.max(-1, Math.min(1, (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1));
        targetMouseNY = Math.max(-1, Math.min(1, (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1));
        lastMouseMoveAt = now;
      }
    }, { passive: true });

    function triggerKeySlot(slotId, isDown) {
      const now = performance.now();
      const keyObj = kb.byId.get(slotId) || kb.byId.get('k8') || kb.keys[18];
      if (!keyObj) return;
      if (!isDown) {
        keyObj.pressed = false;
        return;
      }
      keyObj.pressed = true;
      keyObj.pressAmt = 1.0;
      keyObj.lastHitAt = now;
      lastKeyAt = now;

      const m = computeStageMetrics();
      const kwPt = localDeskToWorld(
        m,
        m.kbLocalX + keyObj.cx * m.kbW,
        m.kbLocalY + keyObj.cy * m.kbH
      );
      const kx = kwPt.x;
      const ky = kwPt.y;

      const mouseBusy = mouseLeftDown || mouseRightDown || (now - lastMouseMoveAt < 680);
      let useLeft = true;
      if (mouseBusy) {
        useLeft = true;
      } else if (keyObj.cx > 0.54) {
        useLeft = false;
      } else if (keyObj.cx < 0.44) {
        useLeft = true;
      } else {
        useLeft = leftLastKeyAt <= rightLastKeyAt;
      }

      if (useLeft) {
        leftSmear = { x0: leftWingX.x, y0: leftWingY.x, x1: kx, y1: ky, alpha: 0.48 };
        leftTargetKey = { x: kx, y: ky };
        leftLastKeyAt = now;
        leftSquash = 1.0;
        leftWingY.kick(65);
      } else {
        rightSmear = { x0: rightWingX.x, y0: rightWingY.x, x1: kx, y1: ky, alpha: 0.48 };
        rightTargetKey = { x: kx, y: ky };
        rightLastKeyAt = now;
        rightSquash = 1.0;
        rightWingY.kick(65);
      }

      bodyDiveY.kick(38);
      bodySquash.kick(0.75);
      scarfSwing.kick((keyObj.cx - 0.5) * 3.2);

      if (showKeyBubbles && keyBubbles.length < 10) {
        const label = keyObj.label || '✦';
        keyBubbles.push({
          x: kx,
          y: ky - 8,
          vy: -36 - Math.random() * 14,
          rot: (Math.random() - 0.5) * 0.22,
          label,
          life: 1.0,
        });
      }
    }

    function handleLiveInput(evt) {
      if (!evt || typeof evt !== 'object') return;
      const now = performance.now();
      if (evt.kind === 'privacy_key') {
        privacyActive = true;
        bodyDiveY.kick(28);
        return;
      }
      if (evt.kind === 'key_down') {
        privacyActive = false;
        triggerKeySlot(evt.slot || 'k8', true);
      } else if (evt.kind === 'key_up') {
        triggerKeySlot(evt.slot || 'k8', false);
      } else if (evt.kind === 'mouse_move') {
        targetMouseNX = Math.max(-1, Math.min(1, Number(evt.nx) || 0));
        targetMouseNY = Math.max(-1, Math.min(1, Number(evt.ny) || 0));
        lastMouseMoveAt = now;
      } else if (evt.kind === 'mouse_btn') {
        if (evt.button === 'left') mouseLeftDown = Boolean(evt.pressed);
        if (evt.button === 'right') mouseRightDown = Boolean(evt.pressed);
        lastMouseMoveAt = now;
        if (evt.pressed) {
          rightSquash = Math.max(rightSquash, 0.72);
          bodyDiveY.kick(20);
        }
      } else if (evt.kind === 'wheel') {
        mouseWheelBoost = 1.0;
        lastMouseMoveAt = now;
      }
    }

    // Share one single backend SSE `/api/events` stream across the entire window (cuts fanout & sockets in half!)
    function getSharedEventSource() {
      if (typeof EventSource === 'undefined' || location.search.includes('nosse=1')) return null;
      if (!window.__pelicanEventSource) {
        try {
          window.__pelicanEventSource = new EventSource('/api/events');
        } catch (_) {
          return null;
        }
      }
      return window.__pelicanEventSource;
    }
    window.__pelicanGetEventSource = getSharedEventSource;

    const sharedEs = getSharedEventSource();
    if (sharedEs) {
      sharedEs.addEventListener('live_input', (e) => {
        try {
          const env = JSON.parse(e.data);
          handleLiveInput(env.data || env);
        } catch (_) {}
      });
    }

    function burst(kind, nx = 0.36, ny = 0.45) {
      const count = kind === 'celebrate' ? 20 : kind === 'pet' ? 12 : 8;
      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
        const spd = (kind === 'celebrate' ? 2.4 : 1.5) + Math.random() * 1.8;
        bursts.push({
          x: nx * width,
          y: ny * height,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 1.3,
          life: 1.0,
          decay: 0.02 + Math.random() * 0.014,
          size: 4.5 + Math.random() * 3.5,
          kind: kind === 'pet' && i % 2 === 0 ? 'heart' : 'star',
          color: ['#fbbf24', '#fb7185', '#38bdf8', '#34d399', '#fde047'][i % 5],
        });
      }
    }

    function notifyTyping(deltaKeys = 1) {
      const shots = Math.min(4, Math.max(1, Number(deltaKeys) || 1));
      for (let i = 0; i < shots; i++) {
        setTimeout(() => {
          const rSlot = `k${Math.floor(Math.random() * 26)}`;
          triggerKeySlot(rSlot, true);
          setTimeout(() => triggerKeySlot(rSlot, false), 95);
        }, i * 55);
      }
    }

    function syncWearableAccessory(accId) {
      equippedAccessory = accId || null;
    }

    function resolveActiveSpriteSpec(now) {
      const skin = sceneEl.dataset.pelicanSkin || 'classic';
      const isAlert = sceneEl.classList.contains('reminder-alert');
      const isCelebrate = isAlert || sceneEl.classList.contains('celebrating') || sceneEl.classList.contains('happy') || now < petHappyUntil;
      const isResting = sceneEl.classList.contains('resting') || sceneEl.classList.contains('sleepy');
      const isSlacking = sceneEl.classList.contains('slacking');

      if (privacyActive) return SPRITE_META.classic_privacy;
      if (skin && skin !== 'classic' && SPRITE_META[skin]) {
        return SPRITE_META[skin];
      }
      if (isCelebrate) return SPRITE_META.classic_happy;
      if (isResting) return SPRITE_META.classic_resting;
      if (isSlacking && (now - lastKeyAt > 2200)) return SPRITE_META.classic_slacking;
      return SPRITE_META.classic_idle;
    }

    /* B01 Painterly Head-Locked & Body-Locked Wearable Accessories */
    function drawB01Accessories(ctx, spec, sx, sy, sw, sh, now) {
      if (!equippedAccessory || privacyActive) return;
      const acc = equippedAccessory;
      const domeX = sx + spec.dome[0] * sw;
      const domeY = sy + spec.dome[1] * sh;
      const lx = sx + spec.lEye[0] * sw;
      const ly = sy + spec.lEye[1] * sh;
      const rx = sx + spec.rEye[0] * sw;
      const ry = sy + spec.rEye[1] * sh;
      const eyeDist = Math.max(18, Math.hypot(rx - lx, ry - ly));
      const neckX = sx + spec.neck[0] * sw;
      const neckY = sy + spec.neck[1] * sh;
      const broochX = sx + spec.brooch[0] * sw;
      const broochY = sy + spec.brooch[1] * sh;

      // 1. Warm Striped Knit Scarf (hugs collar snugly + spring tail)
      if (acc === 'warm_scarf' && !spec.hasScarf) {
        const scW = sw * 0.34;
        const scH = sw * 0.082;
        ctx.save();
        ctx.translate(neckX, neckY);
        ctx.rotate(-0.04);
        // Soft cast shadow onto hoodie chest
        ctx.fillStyle = 'rgba(28, 36, 56, 0.24)';
        ctx.beginPath();
        ctx.ellipse(0, scH * 0.52, scW * 0.52, scH * 0.45, 0, 0, Math.PI * 2);
        ctx.fill();
        // Painterly terracotta-orange knit wrap
        const sg = ctx.createLinearGradient(-scW * 0.5, -scH * 0.5, scW * 0.5, scH * 0.5);
        sg.addColorStop(0, '#f97316');
        sg.addColorStop(0.55, '#ea580c');
        sg.addColorStop(1, '#9a3412');
        ctx.fillStyle = sg;
        ctx.strokeStyle = '#7c2d12';
        ctx.lineWidth = Math.max(1.6, sw * 0.0075);
        ctx.beginPath();
        ctx.roundRect(-scW * 0.5, -scH * 0.5, scW, scH, scH * 0.46);
        ctx.fill();
        ctx.stroke();
        // Cream knit stripes
        ctx.fillStyle = '#fef3c7';
        for (const frac of [-0.28, 0.0, 0.26]) {
          ctx.beginPath();
          ctx.roundRect(scW * frac - scW * 0.045, -scH * 0.46, scW * 0.09, scH * 0.92, 3);
          ctx.fill();
        }
        // Dangling tasseled scarf tail with spring physics
        ctx.save();
        ctx.translate(scW * 0.14, scH * 0.34);
        ctx.rotate(scarfSwing.x * 0.08);
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.roundRect(-scW * 0.09, 0, scW * 0.19, scH * 1.55, 6);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fef3c7';
        ctx.fillRect(-scW * 0.085, scH * 0.55, scW * 0.18, scH * 0.28);
        ctx.restore();
        ctx.restore();
      }

      // 2. Cushioned Studio Headphones (3/4 perspective matching B01 head)
      if (acc === 'headphones') {
        const earR = eyeDist * 0.62;
        const headSpan = eyeDist * 1.68;
        const midX = (lx + rx) * 0.5 + eyeDist * 0.32;
        const midY = (ly + ry) * 0.5;
        ctx.save();
        // Far-side earcup peeking behind left cheek
        ctx.fillStyle = '#1e293b';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(lx - eyeDist * 0.32, ly + 2, earR * 0.38, earR * 0.72, -0.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Arching padded headband over skull dome
        ctx.strokeStyle = '#1e3a5f';
        ctx.lineWidth = Math.max(5, sw * 0.028);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(lx - eyeDist * 0.24, ly - earR * 0.35);
        ctx.quadraticCurveTo(domeX + eyeDist * 0.15, domeY - earR * 0.55, rx + eyeDist * 0.78, ry + earR * 0.05);
        ctx.stroke();
        // Inner headband highlight
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
        ctx.lineWidth = Math.max(1.8, sw * 0.008);
        ctx.stroke();
        // Near-side 3D cushioned earcup hugging right cheek/ear
        const cxCup = rx + eyeDist * 0.76;
        const cyCup = ry + earR * 0.18;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.26)';
        ctx.beginPath();
        ctx.ellipse(cxCup - 3, cyCup + 4, earR * 0.58, earR * 0.86, 0.12, 0, Math.PI * 2);
        ctx.fill();
        const cupGrad = ctx.createLinearGradient(cxCup - earR, cyCup - earR, cxCup + earR, cyCup + earR);
        cupGrad.addColorStop(0, '#334155');
        cupGrad.addColorStop(0.55, '#1e293b');
        cupGrad.addColorStop(1, '#0f172a');
        ctx.fillStyle = cupGrad;
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.ellipse(cxCup, cyCup, earR * 0.54, earR * 0.84, 0.12, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Soft cyan accent ring on outer shell
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(cxCup + 2, cyCup, earR * 0.32, earR * 0.56, 0.12, 0, Math.PI * 2);
        ctx.stroke();
        void headSpan;
        void midX;
        void midY;
        ctx.restore();
      }

      // 3. Gold-Rimmed Round Glasses (centered pixel-accurately on L_eye & R_eye!)
      if (acc === 'aviator_glasses' && !spec.hasGlasses) {
        const rL = eyeDist * 0.44;
        const rR = eyeDist * 0.52;
        const ang = Math.atan2(ry - ly, rx - lx);
        ctx.save();
        // Soft shadow on beak bridge
        ctx.strokeStyle = 'rgba(120, 53, 15, 0.28)';
        ctx.lineWidth = Math.max(2.2, sw * 0.011);
        ctx.beginPath();
        ctx.arc(lx, ly + 2.5, rL, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(rx, ry + 2.5, rR, 0, Math.PI * 2);
        ctx.stroke();
        // Lens sky tint + specular reflection
        for (const [ex, ey, rad] of [[lx, ly, rL], [rx, ry, rR]]) {
          ctx.fillStyle = 'rgba(254, 249, 195, 0.13)';
          ctx.beginPath();
          ctx.arc(ex, ey, rad, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.62)';
          ctx.lineWidth = Math.max(1.6, rad * 0.14);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.arc(ex, ey, rad * 0.68, -Math.PI * 0.78, -Math.PI * 0.42);
          ctx.stroke();
        }
        // Warm brushed-gold frames & nose bridge & temple arm
        const frameGrad = ctx.createLinearGradient(lx - rL, ly - rL, rx + rR, ry + rR);
        frameGrad.addColorStop(0, '#fde047');
        frameGrad.addColorStop(0.5, '#d97706');
        frameGrad.addColorStop(1, '#92400e');
        ctx.strokeStyle = frameGrad;
        ctx.lineWidth = Math.max(2.2, sw * 0.0115);
        ctx.beginPath();
        ctx.arc(lx, ly, rL, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(rx, ry, rR, 0, Math.PI * 2);
        ctx.stroke();
        // Curved bridge over beak root
        const bx0 = lx + Math.cos(ang) * rL;
        const by0 = ly + Math.sin(ang) * rL;
        const bx1 = rx - Math.cos(ang) * rR;
        const by1 = ry - Math.sin(ang) * rR;
        ctx.beginPath();
        ctx.moveTo(bx0, by0);
        ctx.quadraticCurveTo((bx0 + bx1) * 0.5, (by0 + by1) * 0.5 - rL * 0.28, bx1, by1);
        ctx.stroke();
        // Temple arm extending back toward right ear
        ctx.beginPath();
        ctx.moveTo(rx + rR * 0.96, ry - rR * 0.08);
        ctx.quadraticCurveTo(rx + rR * 2.05, ry - rR * 0.16, rx + rR * 2.32, ry + rR * 0.28);
        ctx.stroke();
        ctx.restore();
      }

      // 4. Nautical Sailor Captain Hat (snugly seated on skull dome!)
      if (acc === 'sailor_hat' && !spec.hasHat && !spec.hasCrown) {
        const hw = eyeDist * 1.48;
        ctx.save();
        ctx.translate(domeX - eyeDist * 0.06, domeY + eyeDist * 0.22);
        ctx.rotate(0.08);
        // Forehead cast shadow
        ctx.fillStyle = 'rgba(23, 37, 84, 0.24)';
        ctx.beginPath();
        ctx.ellipse(0, 7, hw * 0.78, hw * 0.18, 0, 0, Math.PI * 2);
        ctx.fill();
        // Puffed white naval cap crown
        const capGrad = ctx.createLinearGradient(0, -hw * 0.62, 0, 4);
        capGrad.addColorStop(0, '#ffffff');
        capGrad.addColorStop(0.72, '#f1f5f9');
        capGrad.addColorStop(1, '#cbd5e1');
        ctx.fillStyle = capGrad;
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.moveTo(-hw * 0.68, -2);
        ctx.bezierCurveTo(-hw * 0.86, -hw * 0.55, hw * 0.86, -hw * 0.58, hw * 0.68, -2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Royal navy band
        ctx.fillStyle = '#1e3a8a';
        ctx.beginPath();
        ctx.roundRect(-hw * 0.68, -hw * 0.16, hw * 1.36, hw * 0.18, 4);
        ctx.fill();
        // Gold cord & anchor medallion
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(-hw * 0.66, -hw * 0.05);
        ctx.quadraticCurveTo(0, hw * 0.04, hw * 0.66, -hw * 0.05);
        ctx.stroke();
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.arc(-hw * 0.06, -hw * 0.10, hw * 0.09, 0, Math.PI * 2);
        ctx.fill();
        // Curved navy visor facing 3/4 left
        ctx.fillStyle = '#172554';
        ctx.beginPath();
        ctx.moveTo(-hw * 0.76, -1);
        ctx.quadraticCurveTo(-hw * 0.18, hw * 0.24, hw * 0.52, 2);
        ctx.quadraticCurveTo(0, -4, -hw * 0.76, -1);
        ctx.fill();
        ctx.restore();
      }

      // 5. Royal Angler Golden Crown (B01 painterly gold, curved onto skull dome — ZERO air gap!)
      if (acc === 'golden_crown') {
        if (spec.hasCrown) {
          // Champion skin already wears a painted golden crown: add animated starlight shimmer on its peak!
          const twinkle = 0.55 + 0.45 * Math.sin(now * 0.0045);
          ctx.save();
          ctx.translate(domeX + eyeDist * 0.18, domeY - eyeDist * 0.18);
          ctx.globalAlpha = twinkle;
          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          for (let i = 0; i < 8; i++) {
            const a = (i * Math.PI) / 4;
            const r = i % 2 === 0 ? 7 : 2;
            if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
            else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
          }
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        } else {
          const cw = eyeDist * 1.18;
          const ch = cw * 0.68;
          ctx.save();
          // Seat directly on the forehead skull dome (tilted +9deg matching 3/4-left head)
          ctx.translate(domeX + eyeDist * 0.04, domeY + eyeDist * 0.28);
          ctx.rotate(0.14);

          // Warm golden aura
          const shimmer = 0.22 + 0.10 * Math.sin(now * 0.0034);
          const aura = ctx.createRadialGradient(0, -ch * 0.45, 3, 0, -ch * 0.45, cw * 0.95);
          aura.addColorStop(0, `rgba(253, 224, 71, ${shimmer.toFixed(2)})`);
          aura.addColorStop(1, 'rgba(253, 224, 71, 0)');
          ctx.fillStyle = aura;
          ctx.beginPath();
          ctx.arc(0, -ch * 0.45, cw * 0.95, 0, Math.PI * 2);
          ctx.fill();

          // Soft warm forehead contact shadow right on the white feathers (grounds the crown!)
          ctx.fillStyle = 'rgba(120, 62, 16, 0.26)';
          ctx.beginPath();
          ctx.ellipse(0, 4.5, cw * 0.54, cw * 0.12, 0, 0, Math.PI * 2);
          ctx.fill();

          // Crimson velvet inner cap
          ctx.fillStyle = '#991b1b';
          ctx.beginPath();
          ctx.ellipse(0, -ch * 0.16, cw * 0.46, cw * 0.13, 0, 0, Math.PI * 2);
          ctx.fill();

          // Sculpted B01 honey-gold 5-spire crown body
          const goldGrad = ctx.createLinearGradient(-cw * 0.55, -ch, cw * 0.55, 6);
          goldGrad.addColorStop(0, '#fef08a');
          goldGrad.addColorStop(0.38, '#fbbf24');
          goldGrad.addColorStop(0.75, '#d97706');
          goldGrad.addColorStop(1, '#92400e');
          ctx.fillStyle = goldGrad;
          ctx.strokeStyle = '#78350f';
          ctx.lineWidth = Math.max(1.8, sw * 0.008);
          ctx.lineJoin = 'round';

          ctx.beginPath();
          ctx.moveTo(-cw * 0.48, 1);
          ctx.lineTo(-cw * 0.56, -ch * 0.68);
          ctx.lineTo(-cw * 0.28, -ch * 0.34);
          ctx.lineTo(-cw * 0.21, -ch * 0.86);
          ctx.lineTo(-cw * 0.07, -ch * 0.42);
          ctx.lineTo(0, -ch * 1.04);
          ctx.lineTo(cw * 0.07, -ch * 0.42);
          ctx.lineTo(cw * 0.21, -ch * 0.86);
          ctx.lineTo(cw * 0.28, -ch * 0.34);
          ctx.lineTo(cw * 0.56, -ch * 0.68);
          ctx.lineTo(cw * 0.48, 1);
          // Curved forehead-hugging lower rim
          ctx.quadraticCurveTo(0, cw * 0.16, -cw * 0.48, 1);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Specular highlight band along curved base
          ctx.strokeStyle = 'rgba(254, 249, 195, 0.82)';
          ctx.lineWidth = Math.max(1.6, sw * 0.007);
          ctx.beginPath();
          ctx.moveTo(-cw * 0.43, -2.5);
          ctx.quadraticCurveTo(0, cw * 0.10, cw * 0.43, -2.5);
          ctx.stroke();

          // Pearl spire tips
          const tips = [
            [-cw * 0.56, -ch * 0.70],
            [-cw * 0.21, -ch * 0.88],
            [0, -ch * 1.07],
            [cw * 0.21, -ch * 0.88],
            [cw * 0.56, -ch * 0.70],
          ];
          for (const [tx, ty] of tips) {
            ctx.fillStyle = '#fef9c3';
            ctx.strokeStyle = '#854d0e';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.arc(tx, ty, Math.max(2.4, cw * 0.055), 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }

          // Faceted Ruby, Sapphire & Emerald cabochons
          for (const [jx, jy, col, jr] of [
            [0, -ch * 0.20, '#ef4444', cw * 0.075],
            [-cw * 0.25, -ch * 0.16, '#38bdf8', cw * 0.058],
            [cw * 0.25, -ch * 0.16, '#34d399', cw * 0.058],
          ]) {
            ctx.fillStyle = col;
            ctx.strokeStyle = '#78350f';
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            ctx.arc(jx, jy, Math.max(2.2, jr), 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = 'rgba(255,255,255,0.75)';
            ctx.beginPath();
            ctx.arc(jx - jr * 0.28, jy - jr * 0.28, Math.max(0.9, jr * 0.32), 0, Math.PI * 2);
            ctx.fill();
          }

          // Starlight twinkle on center peak
          const glint = 0.5 + 0.5 * Math.sin(now * 0.0042);
          ctx.save();
          ctx.translate(cw * 0.12, -ch * 0.92);
          ctx.globalAlpha = glint;
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          for (let i = 0; i < 8; i++) {
            const a = (i * Math.PI) / 4;
            const r = i % 2 === 0 ? Math.max(4.2, cw * 0.10) : 1.4;
            if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
            else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
          }
          ctx.closePath();
          ctx.fill();
          ctx.restore();
          ctx.restore();
        }
      }

      // 6. Silver Feather Navigator Brooch (pinned snugly on outfit chest)
      if (acc === 'feather_brooch') {
        const br = Math.max(8, sw * 0.048);
        ctx.save();
        ctx.translate(broochX, broochY);
        ctx.rotate(-0.32);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
        ctx.beginPath();
        ctx.ellipse(1, 2.5, br * 1.15, br * 0.52, 0, 0, Math.PI * 2);
        ctx.fill();
        const bg = ctx.createLinearGradient(-br, -br * 0.5, br, br * 0.5);
        bg.addColorStop(0, '#ffffff');
        bg.addColorStop(0.6, '#e2e8f0');
        bg.addColorStop(1, '#94a3b8');
        ctx.fillStyle = bg;
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-br * 1.1, 0);
        ctx.quadraticCurveTo(-br * 0.2, -br * 0.68, br * 1.15, -br * 0.12);
        ctx.quadraticCurveTo(0, br * 0.62, -br * 1.1, 0);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.arc(-br * 0.62, 0, br * 0.26, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    /* Draw Foreground Studio Desk Surface + Stitched Desk Mat + Tactile 65% Keyboard + Mousepad & Mouse */
    function drawForegroundDeskAndPeripherals(ctx, m, timePhase, now) {
      const isNight = timePhase === 'night';
      const isDusk = timePhase === 'dusk';

      ctx.save();
      if (isMini) {
        // KuroCat-style sleek floating angled desk coaster in Mini Desktop Pet mode
        const deckTop = m.deskY - 4;
        const deckGrad = ctx.createLinearGradient(0, deckTop, 0, height);
        if (isNight) {
          deckGrad.addColorStop(0, '#1e293b');
          deckGrad.addColorStop(0.14, '#172033');
          deckGrad.addColorStop(1, '#0f172a');
        } else if (isDusk) {
          deckGrad.addColorStop(0, '#7c4a2d');
          deckGrad.addColorStop(0.16, '#5c3520');
          deckGrad.addColorStop(1, '#3b2114');
        } else {
          deckGrad.addColorStop(0, '#d4a373');
          deckGrad.addColorStop(0.14, '#bc8a5f');
          deckGrad.addColorStop(1, '#8b5e34');
        }
        ctx.fillStyle = deckGrad;
        ctx.beginPath();
        ctx.moveTo(0, deckTop + 6);
        ctx.quadraticCurveTo(width * 0.5, deckTop - 4, width, deckTop + 6);
        ctx.lineTo(width, height);
        ctx.lineTo(0, height);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = isNight ? 'rgba(148, 163, 184, 0.28)' : 'rgba(255, 248, 235, 0.55)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, deckTop + 6);
        ctx.quadraticCurveTo(width * 0.5, deckTop - 4, width, deckTop + 6);
        ctx.stroke();

        ctx.translate(m.matOriginX, m.matOriginY);
      } else {
        // Windowed Studio: Enter exact 3D perspective plane of the painted wooden desktop!
        ctx.translate(m.matOriginX, m.matOriginY);
        ctx.rotate(DESK_ANGLE_STUDIO);
        ctx.scale(1, DESK_FORESHORTEN_Y);

        const matW = m.padLocalX + m.padW + width * 0.022;
        const matH = m.kbLocalY + m.kbH + height * 0.028;

        // Soft cast shadow on real painted wood grain
        ctx.fillStyle = 'rgba(28, 16, 8, 0.28)';
        ctx.beginPath();
        ctx.roundRect(-4, 4, matW + 10, matH + 6, 14);
        ctx.fill();

        // Warm saddle-stitched leather desk mat lying flat on the wood
        const matGrad = ctx.createLinearGradient(0, 0, matW, matH);
        matGrad.addColorStop(0, isNight ? '#1e293b' : '#2c3e50');
        matGrad.addColorStop(1, isNight ? '#0f172a' : '#1d2b3a');
        ctx.fillStyle = matGrad;
        ctx.strokeStyle = isNight ? 'rgba(56, 189, 248, 0.24)' : 'rgba(60, 42, 26, 0.55)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.roundRect(0, 0, matW, matH, 12);
        ctx.fill();
        ctx.stroke();

        // Fine saddle stitching inset
        ctx.strokeStyle = isNight ? 'rgba(148, 163, 184, 0.22)' : 'rgba(251, 191, 36, 0.28)';
        ctx.setLineDash([4, 3]);
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.roundRect(5, 5, matW - 10, matH - 10, 9);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Soft ambient occlusion shadow where Pelican's chest meets the desk mat
      const relPelX = m.cx - m.matOriginX;
      const aoGrad = ctx.createRadialGradient(relPelX, 6, 4, relPelX, 6, m.pelicanW * 0.42);
      aoGrad.addColorStop(0, 'rgba(15, 23, 42, 0.40)');
      aoGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
      ctx.fillStyle = aoGrad;
      ctx.beginPath();
      ctx.ellipse(relPelX, 6, m.pelicanW * 0.42, m.kbH * 0.20, 0, 0, Math.PI * 2);
      ctx.fill();

      // 2. Tactile 65% Mechanical Keyboard
      const kx = m.kbLocalX;
      const ky = m.kbLocalY;
      const kw = m.kbW;
      const kh = m.kbH;
      const casePad = Math.max(4, kw * 0.026);

      ctx.fillStyle = 'rgba(15, 23, 42, 0.36)';
      ctx.beginPath();
      ctx.roundRect(kx - casePad, ky - casePad + 5, kw + casePad * 2, kh + casePad * 2 + 3, 8);
      ctx.fill();

      const caseGrad = ctx.createLinearGradient(kx, ky - casePad, kx, ky + kh + casePad);
      caseGrad.addColorStop(0, isNight ? '#475569' : '#ebe3d5');
      caseGrad.addColorStop(1, isNight ? '#1e293b' : '#bfb19d');
      ctx.fillStyle = caseGrad;
      ctx.strokeStyle = isNight ? '#0f172a' : '#786c5e';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(kx - casePad, ky - casePad, kw + casePad * 2, kh + casePad * 2, 7);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = isNight ? '#0f172a' : '#4a453e';
      ctx.beginPath();
      ctx.roundRect(kx - 1.5, ky - 1.5, kw + 3, kh + 3, 4.5);
      ctx.fill();

      for (const k of kb.keys) {
        const rx = kx + k.u0 * kw + 1.0;
        const ry = ky + k.v0 * kh + 1.0;
        const rw = Math.max(3, k.uw * kw - 2.0);
        const rh = Math.max(3, k.vh * kh - 2.2);
        const sink = k.pressAmt * Math.min(3.2, rh * 0.32);

        let topCol = isNight ? '#cbd5e1' : '#fcf9f2';
        let sideCol = isNight ? '#64748b' : '#cfc4b2';
        let txtCol = '#334155';
        if (k.accent === 'coral') {
          topCol = '#fb7185';
          sideCol = '#be123c';
          txtCol = '#ffffff';
        } else if (k.accent === 'navy') {
          topCol = '#3b82f6';
          sideCol = '#1d4ed8';
          txtCol = '#ffffff';
        } else if (k.accent === 'mod') {
          topCol = isNight ? '#94a3b8' : '#e2d9ca';
          sideCol = isNight ? '#475569' : '#b3a693';
        }

        if (k.pressAmt > 0.06) {
          ctx.fillStyle = `rgba(56, 189, 248, ${(0.45 * k.pressAmt).toFixed(2)})`;
          ctx.beginPath();
          ctx.roundRect(rx - 1.5, ry - 1, rw + 3, rh + 3, 3.5);
          ctx.fill();
          topCol = '#fde047';
          sideCol = '#ca8a04';
          txtCol = '#713f12';
        }

        ctx.fillStyle = sideCol;
        ctx.beginPath();
        ctx.roundRect(rx, ry + 1.8, rw, rh, 2.4);
        ctx.fill();

        ctx.fillStyle = topCol;
        ctx.beginPath();
        ctx.roundRect(rx, ry + sink, rw, Math.max(2, rh - 1.2), 2.2);
        ctx.fill();

        if (isMini && k.label && rh >= 9) {
          ctx.fillStyle = txtCol;
          ctx.font = `700 ${Math.max(6.5, Math.min(8.5, rh * 0.45))}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(k.label, rx + rw * 0.5, ry + sink + (rh - 1.2) * 0.52);
        }
      }

      // 3. Right Mousepad Zone & Live Gliding Wireless Mouse
      const px = m.padLocalX;
      const py = m.padLocalY;
      const pw = m.padW;
      const ph = m.padH;

      ctx.fillStyle = isNight ? 'rgba(15, 23, 42, 0.58)' : 'rgba(18, 30, 44, 0.44)';
      ctx.strokeStyle = isNight ? 'rgba(56, 189, 248, 0.22)' : 'rgba(255, 255, 255, 0.16)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.roundRect(px, py, pw, ph, 6);
      ctx.fill();
      ctx.stroke();

      const mw = Math.max(18, pw * 0.40);
      const mh = Math.max(24, ph * 0.56);
      const localMx = px + pw * 0.5 + mousePadNX.x * (pw * 0.26);
      const localMy = py + ph * 0.52 + mousePadNY.x * (ph * 0.20);

      ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
      ctx.beginPath();
      ctx.ellipse(localMx, localMy + 3, mw * 0.54, mh * 0.48, 0, 0, Math.PI * 2);
      ctx.fill();

      const mGrad = ctx.createLinearGradient(localMx - mw * 0.5, localMy - mh * 0.5, localMx + mw * 0.5, localMy + mh * 0.5);
      mGrad.addColorStop(0, '#ffffff');
      mGrad.addColorStop(0.7, '#e2e8f0');
      mGrad.addColorStop(1, '#94a3b8');
      ctx.fillStyle = mGrad;
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(localMx, localMy, mw * 0.48, mh * 0.48, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      if (mouseLeftDown) {
        ctx.fillStyle = 'rgba(56, 189, 248, 0.78)';
        ctx.beginPath();
        ctx.arc(localMx - mw * 0.18, localMy - mh * 0.18, mw * 0.20, 0, Math.PI * 2);
        ctx.fill();
      }
      if (mouseRightDown) {
        ctx.fillStyle = 'rgba(251, 191, 36, 0.82)';
        ctx.beginPath();
        ctx.arc(localMx + mw * 0.18, localMy - mh * 0.18, mw * 0.20, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(localMx, localMy - mh * 0.46);
      ctx.lineTo(localMx, localMy - mh * 0.02);
      ctx.stroke();
      ctx.fillStyle = mouseWheelBoost > 0.1 ? '#38bdf8' : '#334155';
      ctx.beginPath();
      ctx.roundRect(localMx - 2, localMy - mh * 0.30, 4, mh * 0.20, 2);
      ctx.fill();

      ctx.restore();

      // 4. Upright Ceramic Mug on Desk (drawn in world upright space so it never skews!)
      if (m.showMug) {
        const mugWorld = localDeskToWorld(m, m.mugLocalX, m.mugLocalY);
        const cupR = Math.max(10, m.pelicanW * 0.052);
        ctx.save();
        ctx.translate(mugWorld.x, mugWorld.y);
        ctx.fillStyle = 'rgba(24, 16, 10, 0.26)';
        ctx.beginPath();
        ctx.ellipse(0, cupR * 0.72, cupR * 1.08, cupR * 0.34, DESK_ANGLE_STUDIO, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#f8fafc';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.arc(cupR * 0.76, cupR * 0.05, cupR * 0.36, -Math.PI * 0.45, Math.PI * 0.45);
        ctx.stroke();
        const cupG = ctx.createLinearGradient(-cupR, 0, cupR, 0);
        cupG.addColorStop(0, '#ffffff');
        cupG.addColorStop(0.7, '#f1f5f9');
        cupG.addColorStop(1, '#cbd5e1');
        ctx.fillStyle = cupG;
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(-cupR * 0.76, -cupR * 0.62, cupR * 1.52, cupR * 1.30, [3, 3, 7, 7]);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#78350f';
        ctx.beginPath();
        ctx.ellipse(0, -cupR * 0.56, cupR * 0.62, cupR * 0.18, 0, 0, Math.PI * 2);
        ctx.fill();
        for (let s = 0; s < 2; s++) {
          const ph = ((now * 0.0008 + s * 0.5) % 1);
          const syOff = -cupR * 0.8 - ph * cupR * 1.4;
          const sxOff = Math.sin(now * 0.003 + s * 2) * 3 + (s - 0.5) * 4;
          ctx.strokeStyle = `rgba(255, 255, 255, ${(Math.sin(ph * Math.PI) * 0.40).toFixed(2)})`;
          ctx.lineWidth = 1.6;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(sxOff, syOff + 5);
          ctx.quadraticCurveTo(sxOff + 2.5, syOff + 1.5, sxOff - 2, syOff - 4);
          ctx.stroke();
        }
        ctx.restore();
      }

      const worldMouse = localDeskToWorld(m, localMx, localMy - mh * 0.08);
      return { mouseX: worldMouse.x, mouseY: worldMouse.y };
    }

    /* Draw B01 Painterly Sleeved Feathered Wing (Reaches OVER the foreground desk onto keyboard & mouse!) */
    function drawPelicanWingArm(ctx, shoulderX, shoulderY, handX, handY, squash, isLeft, spec, smear) {
      ctx.save();
      const dir = isLeft ? -1 : 1;
      const midX = (shoulderX + handX) * 0.5 + dir * 18;
      const midY = (shoulderY + handY) * 0.5 - 6;

      // Subtle motion smear arc during fast key strikes
      if (smear && smear.alpha > 0.04) {
        ctx.save();
        ctx.strokeStyle = `rgba(255, 255, 255, ${(smear.alpha * 0.45).toFixed(2)})`;
        ctx.lineWidth = 10;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(smear.x0, smear.y0);
        ctx.quadraticCurveTo((smear.x0 + smear.x1) * 0.5, Math.min(smear.y0, smear.y1) - 18, smear.x1, smear.y1);
        ctx.stroke();
        ctx.restore();
      }

      const armW = Math.max(15, Math.min(26, Math.hypot(handX - shoulderX, handY - shoulderY) * 0.24));

      // Soft shadow cast by wing onto desk/keyboard
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.22)';
      ctx.lineWidth = armW;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(shoulderX, shoulderY + 5);
      ctx.quadraticCurveTo(midX, midY + 7, handX, handY + 5);
      ctx.stroke();

      // Outfit sleeve outer border + seamless shoulder-blended fabric fill
      const sleeveCol = (isLeft && spec.sleeveL) ? spec.sleeveL : spec.sleeve;
      ctx.strokeStyle = spec.sleeveDark;
      ctx.lineWidth = armW + 2.8;
      ctx.beginPath();
      ctx.moveTo(shoulderX, shoulderY);
      ctx.quadraticCurveTo(midX, midY, handX, handY - 3);
      ctx.stroke();

      ctx.strokeStyle = sleeveCol;
      ctx.lineWidth = armW;
      ctx.beginPath();
      ctx.moveTo(shoulderX, shoulderY);
      ctx.quadraticCurveTo(midX, midY, handX, handY - 3);
      ctx.stroke();

      // Seamless shoulder root weld: erase inward dark round-cap ring so sleeve grows straight out of the hoodie/coat!
      ctx.fillStyle = sleeveCol;
      ctx.beginPath();
      ctx.arc(shoulderX, shoulderY, armW * 0.58, 0, Math.PI * 2);
      ctx.fill();

      // Subtle B01 painterly top-edge fabric highlight along forearm
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.13)';
      ctx.lineWidth = Math.max(2, armW * 0.22);
      ctx.beginPath();
      ctx.moveTo(shoulderX + (midX - shoulderX) * 0.25, shoulderY + (midY - shoulderY) * 0.25 - armW * 0.18);
      ctx.quadraticCurveTo(midX, midY - armW * 0.20, handX - (handX - midX) * 0.18, handY - 5 - armW * 0.14);
      ctx.stroke();

      // Ribbed sleeve cuff
      const ang = Math.atan2(handY - midY, handX - midX);
      ctx.save();
      ctx.translate(handX, handY);
      ctx.rotate(ang);
      ctx.fillStyle = spec.cuff;
      ctx.strokeStyle = spec.sleeveDark;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(-8, -armW * 0.54, 9, armW * 1.08, 4);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Seamless B01 Painterly White Feathered Wing-Tip (smooth unified silhouette + subtle feather-vane strokes!)
      ctx.save();
      ctx.translate(handX, handY);
      const sx = 1 + squash * 0.20;
      const sy = 1 - squash * 0.18;
      ctx.scale(sx, sy);
      ctx.rotate(isLeft ? 0.16 : -0.16);

      const wr = Math.max(11, armW * 0.68);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
      ctx.beginPath();
      ctx.ellipse(0, 4.5, wr * 1.04, wr * 0.60, 0, 0, Math.PI * 2);
      ctx.fill();

      const wGrad = ctx.createRadialGradient(-2, -3, 2, 0, 2, wr * 1.25);
      wGrad.addColorStop(0, '#ffffff');
      wGrad.addColorStop(0.75, '#f6f0e6');
      wGrad.addColorStop(1, '#dfd6c7');
      ctx.fillStyle = wGrad;
      ctx.strokeStyle = '#9c8d7b';
      ctx.lineWidth = 1.5;

      // Single unified scalloped pelican wing-feather contour (never separate circles!)
      ctx.beginPath();
      ctx.moveTo(-wr * 0.92, -wr * 0.12);
      ctx.quadraticCurveTo(0, -wr * 0.72, wr * 0.92, -wr * 0.12);
      ctx.quadraticCurveTo(wr * 1.05, wr * 0.42, wr * 0.56, wr * 0.56);
      ctx.quadraticCurveTo(wr * 0.28, wr * 0.78, 0, wr * 0.66);
      ctx.quadraticCurveTo(-wr * 0.28, wr * 0.78, -wr * 0.56, wr * 0.56);
      ctx.quadraticCurveTo(-wr * 1.05, wr * 0.42, -wr * 0.92, -wr * 0.12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Subtle warm feather-vane creases
      ctx.strokeStyle = 'rgba(140, 122, 102, 0.42)';
      ctx.lineWidth = 1.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-wr * 0.30, wr * 0.08);
      ctx.lineTo(-wr * 0.36, wr * 0.46);
      ctx.moveTo(wr * 0.30, wr * 0.08);
      ctx.lineTo(wr * 0.36, wr * 0.46);
      ctx.stroke();
      ctx.restore();
      ctx.restore();
    }

    let prevNow = performance.now();

    function renderFrame(now) {
      drawSingleFrame(now);
      requestAnimationFrame(renderFrame);
    }
    drawSingleFrame = function (now) {
      if (!document.hidden) {
        const dt = Math.min(0.05, Math.max(0.001, (now - prevNow) / 1000));
        prevNow = now;

        const timePhase = sceneEl.dataset.time || 'day';
        const weather = sceneEl.dataset.weather || 'clear';
        const isResting = sceneEl.classList.contains('resting') || sceneEl.classList.contains('sleepy');
        const isAlert = sceneEl.classList.contains('reminder-alert');
        const isSlacking = sceneEl.classList.contains('slacking');
        const typingLive = (now - lastKeyAt) < 1600;
        const mouseLive = mouseLeftDown || mouseRightDown || (now - lastMouseMoveAt) < 1200;

        // Blink scheduler
        if (now >= nextBlinkAt) {
          blinkUntil = now + 135;
          nextBlinkAt = now + 2800 + Math.random() * 3200;
        }
        const isBlinking = now < blinkUntil || isResting;

        const m = computeStageMetrics();
        updateHitZone(m);
        const spec = resolveActiveSpriteSpec(now);

        // Step keyboard keycap return springs
        for (const k of kb.keys) {
          const target = k.pressed && (now - k.lastHitAt < 450) ? 1.0 : 0.0;
          if (!k.pressed || (now - k.lastHitAt >= 450)) k.pressed = false;
          k.pressAmt += (target - k.pressAmt) * (1 - Math.exp(-dt * 24));
        }
        mouseWheelBoost = Math.max(0, mouseWheelBoost - dt * 4.5);
        leftSquash = Math.max(0, leftSquash - dt * 8.5);
        rightSquash = Math.max(0, rightSquash - dt * 8.5);
        if (leftSmear) {
          leftSmear.alpha -= dt * 3.8;
          if (leftSmear.alpha <= 0) leftSmear = null;
        }
        if (rightSmear) {
          rightSmear.alpha -= dt * 3.8;
          if (rightSmear.alpha <= 0) rightSmear = null;
        }

        // Step mouse pad position
        mousePadNX.step(isResting ? 0 : targetMouseNX, dt);
        mousePadNY.step(isResting ? 0 : targetMouseNY, dt);

        // Step 240Hz body lean, tilt, breathing & hop springs
        let shiftTarget = 0;
        let tiltTarget = 0;
        if (isAlert) {
          shiftTarget = Math.sin(now * 0.010) * 8;
          tiltTarget = Math.sin(now * 0.012) * 0.09;
        } else if (typingLive && leftTargetKey) {
          const avgKeyX = ((leftTargetKey?.x || m.cx) - (m.kbX + m.kbW * 0.5)) / Math.max(40, m.kbW * 0.5);
          shiftTarget = avgKeyX * (isMini ? 14 : 9);
          tiltTarget = avgKeyX * 0.055;
        } else if (mouseLive && !isResting) {
          shiftTarget = mousePadNX.x * (isMini ? 12 : 7);
          tiltTarget = mousePadNX.x * 0.045;
        } else if (isSlacking) {
          shiftTarget = Math.sin(now * 0.0018) * 5;
          tiltTarget = Math.sin(now * 0.0021) * 0.04;
        } else if (isResting) {
          tiltTarget = 0.045;
        }

        const shiftX = reducedMotion ? 0 : bodyShiftX.step(shiftTarget, dt);
        const tilt = reducedMotion ? 0 : bodyTilt.step(tiltTarget, dt);
        const diveY = reducedMotion ? 0 : bodyDiveY.step(isResting ? 7 : 0, dt);
        const squash = reducedMotion ? 0 : bodySquash.step(0, dt);
        scarfSwing.step(-tilt * 4.0, dt);

        const breathPhase = reducedMotion ? 0 : Math.sin(now * (isResting ? 0.0019 : 0.0031));
        const alertHop = (!reducedMotion && isAlert) ? -Math.abs(Math.sin(now * 0.0095)) * 16 : 0;

        // ------------------------------------------------------------------
        // A. Clear all 3 canvases
        // ------------------------------------------------------------------
        bCtx.clearRect(0, 0, width, height);
        sCtx.clearRect(0, 0, width, height);
        fCtx.clearRect(0, 0, width, height);

        // ------------------------------------------------------------------
        // B. Back Atmospheric Canvas (sunbeams, motes, window rain/snow)
        // ------------------------------------------------------------------
        if (!isMini) {
          if (timePhase === 'day' || timePhase === 'dusk') {
            const beamGrad = bCtx.createLinearGradient(width * 0.16, 0, width * 0.62, height * 0.85);
            beamGrad.addColorStop(0, timePhase === 'dusk' ? 'rgba(251, 146, 60, 0.16)' : 'rgba(255, 244, 208, 0.16)');
            beamGrad.addColorStop(1, 'rgba(255, 244, 208, 0)');
            bCtx.fillStyle = beamGrad;
            bCtx.beginPath();
            bCtx.moveTo(width * 0.12, 0);
            bCtx.lineTo(width * 0.56, 0);
            bCtx.lineTo(width * 0.78, height);
            bCtx.lineTo(width * 0.24, height);
            bCtx.closePath();
            bCtx.fill();
          }
          if (weather === 'rain') {
            bCtx.strokeStyle = 'rgba(186, 230, 253, 0.42)';
            bCtx.lineWidth = 1.2;
            for (const r of raindrops) {
              if (!reducedMotion) {
                r.y += r.speed;
                r.x -= r.speed * 0.18;
                if (r.y > 0.68) { r.y = -0.04; r.x = 0.14 + Math.random() * 0.66; }
              }
              bCtx.beginPath();
              bCtx.moveTo(r.x * width, r.y * height);
              bCtx.lineTo(r.x * width - 3, r.y * height + r.len);
              bCtx.stroke();
            }
          } else if (weather === 'snow') {
            bCtx.fillStyle = 'rgba(255, 255, 255, 0.78)';
            for (const s of snowflakes) {
              if (!reducedMotion) {
                s.y += s.speed;
                s.x += Math.sin(now * 0.0014 + s.sway) * 0.0004;
                if (s.y > 0.70) { s.y = -0.03; s.x = 0.12 + Math.random() * 0.72; }
              }
              bCtx.beginPath();
              bCtx.arc(s.x * width, s.y * height, s.r, 0, Math.PI * 2);
              bCtx.fill();
            }
          }
        }

        // ------------------------------------------------------------------
        // C. Stage Layer 1: Ergonomic Chair Backrest + Rigged Pelican Body + Bone-Locked Gear
        //    Clipped cleanly along the angled desk-mat top edge so ZERO bottom sprite cut ever shows
        //    AND 100% of the real painted wooden desktop grain shows around the mat!
        // ------------------------------------------------------------------
        const drawW = m.pelicanW * (spec.scale || 1.0);
        const drawH = drawW / (spec.aspect || 1.0);
        const basePivotX = m.cx + shiftX;
        const deskAtPelicanY = isMini
          ? m.deskY
          : m.matOriginY + (m.cx - m.matOriginX) * Math.tan(DESK_ANGLE_STUDIO) + 4;
        const basePivotY = deskAtPelicanY + drawH * (spec.sinkRatio || 0.14) + diveY + alertHop;

        sCtx.save();
        if (!isMini) {
          const clipLeftY = m.matOriginY + (0 - m.matOriginX) * Math.tan(DESK_ANGLE_STUDIO) + 5;
          const clipRightY = m.matOriginY + (width - m.matOriginX) * Math.tan(DESK_ANGLE_STUDIO) + 5;
          sCtx.beginPath();
          sCtx.moveTo(0, 0);
          sCtx.lineTo(width, 0);
          sCtx.lineTo(width, clipRightY);
          sCtx.lineTo(0, clipLeftY);
          sCtx.closePath();
          sCtx.clip();
        }

        // Cozy studio task-chair backrest behind Pelican (anchors Pelican into the room!)
        sCtx.save();
        const chairW = m.pelicanW * 0.64;
        const chairH = m.pelicanW * 0.54;
        const chairX = m.cx + shiftX * 0.35;
        const chairY = deskAtPelicanY - chairH * 0.56;
        const chairGrad = sCtx.createLinearGradient(chairX, chairY - chairH * 0.5, chairX, deskAtPelicanY);
        chairGrad.addColorStop(0, timePhase === 'night' ? '#1e293b' : '#334155');
        chairGrad.addColorStop(1, timePhase === 'night' ? '#0f172a' : '#1e293b');
        sCtx.fillStyle = chairGrad;
        sCtx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
        sCtx.lineWidth = 1.6;
        sCtx.beginPath();
        sCtx.roundRect(chairX - chairW * 0.5, chairY - chairH * 0.35, chairW, chairH * 0.98, 22);
        sCtx.fill();
        sCtx.stroke();
        sCtx.restore();

        // Choose active sprite image (supports clean blink swap on classic!)
        const useBlinkImg = spec.blinkUrl && isBlinking;
        const activeUrl = useBlinkImg ? spec.blinkUrl : spec.url;
        const img = getSpriteImage(activeUrl) || getSpriteImage(SPRITE_META.classic_idle.url);

        const breathScaleX = 1 - breathPhase * 0.008 + squash * 0.045;
        const breathScaleY = 1 + breathPhase * 0.012 - squash * 0.045;

        const sx = -drawW * 0.5;
        const sy = -drawH;

        sCtx.save();
        sCtx.translate(basePivotX, basePivotY);
        sCtx.rotate(tilt);
        sCtx.scale(breathScaleX, breathScaleY);

        // Ambient rim glow for equipped Effect (aurora / sunbeams / sparkles)
        const activeFx = sceneEl.dataset.effect || '';
        if (activeFx === 'aurora_glow' || activeFx === 'focus_sparkles') {
          const glowA = 0.20 + 0.08 * Math.sin(now * 0.003);
          const halo = sCtx.createRadialGradient(0, -drawH * 0.58, 12, 0, -drawH * 0.58, drawW * 0.54);
          halo.addColorStop(0, activeFx === 'aurora_glow' ? `rgba(52, 211, 153, ${glowA.toFixed(2)})` : `rgba(251, 191, 36, ${glowA.toFixed(2)})`);
          halo.addColorStop(1, 'rgba(56, 189, 248, 0)');
          sCtx.fillStyle = halo;
          sCtx.beginPath();
          sCtx.arc(0, -drawH * 0.58, drawW * 0.54, 0, Math.PI * 2);
          sCtx.fill();
        }

        // Apply environmental time-of-day lighting harmonization so Pelican blends naturally into dusk/night scenes!
        if (timePhase === 'night' && !isMini) {
          sCtx.filter = 'brightness(0.88) contrast(1.03) saturate(0.95)';
        } else if (timePhase === 'dusk' && !isMini) {
          sCtx.filter = 'sepia(0.10) saturate(1.06) brightness(0.97)';
        }

        if (img && img.complete && img.naturalWidth > 0) {
          sCtx.drawImage(img, sx, sy, drawW, drawH);
        }
        sCtx.filter = 'none';

        // Curved painterly blink eyelids for skins without a separate blink sprite
        if (isBlinking && !spec.blinkUrl && !spec.closedSmileEyes && !privacyActive) {
          for (const [exN, eyN, radF] of [[spec.lEye[0], spec.lEye[1], 0.028], [spec.rEye[0], spec.rEye[1], 0.036]]) {
            const ex = sx + exN * drawW;
            const ey = sy + eyN * drawH;
            const er = drawW * radF;
            sCtx.fillStyle = '#f6efe4';
            sCtx.beginPath();
            sCtx.ellipse(ex, ey, er, er * 1.06, 0, 0, Math.PI * 2);
            sCtx.fill();
            sCtx.strokeStyle = '#5a3825';
            sCtx.lineWidth = Math.max(2.2, drawW * 0.008);
            sCtx.lineCap = 'round';
            sCtx.beginPath();
            sCtx.moveTo(ex - er * 0.88, ey + 1);
            sCtx.quadraticCurveTo(ex, ey + er * 0.55, ex + er * 0.88, ey + 1);
            sCtx.stroke();
          }
        } else if (!isBlinking && !spec.closedSmileEyes && !privacyActive) {
          // Subtle live 2D eye catchlight following cursor / active key!
          const gx = mousePadNX.x * 2.4;
          const gy = (typingLive ? 2.2 : mousePadNY.x * 2.0);
          for (const [exN, eyN, cr] of [[spec.lEye[0], spec.lEye[1], 2.0], [spec.rEye[0], spec.rEye[1], 2.6]]) {
            const ex = sx + exN * drawW + gx;
            const ey = sy + eyN * drawH + gy;
            sCtx.fillStyle = 'rgba(255, 255, 255, 0.90)';
            sCtx.beginPath();
            sCtx.arc(ex + 2.2, ey - 2.8, cr, 0, Math.PI * 2);
            sCtx.fill();
          }
        }

        // Draw B01 Bone-Locked Wearable Accessories inside exact head/body transform!
        drawB01Accessories(sCtx, spec, sx, sy, drawW, drawH, now);
        sCtx.restore();
        sCtx.restore(); // End desk-line clip!

        // Compute world-space shoulder anchors for over-desk wings
        const lShWorldX = basePivotX + (spec.lShoulder[0] - 0.5) * drawW;
        const lShWorldY = basePivotY - (1 - spec.lShoulder[1]) * drawH;
        const rShWorldX = basePivotX + (spec.rShoulder[0] - 0.5) * drawW;
        const rShWorldY = basePivotY - (1 - spec.rShoulder[1]) * drawH;

        // ------------------------------------------------------------------
        // D. Stage Layer 2: Foreground Desk + Stitched Mat + 65% Keyboard + Mousepad & Mouse
        //    (Naturally occludes bottom of Pelican torso — ZERO floating cut!)
        // ------------------------------------------------------------------
        const mousePos = drawForegroundDeskAndPeripherals(sCtx, m, timePhase, now);

        // ------------------------------------------------------------------
        // E. Stage Layer 3: Over-Desk KuroCat Spring-Physics Sleeved Feathered Wings!
        // ------------------------------------------------------------------
        const homeLeft = localDeskToWorld(m, m.kbLocalX + m.kbW * 0.30, m.kbLocalY + m.kbH * 0.56);
        const homeRight = localDeskToWorld(m, m.kbLocalX + m.kbW * 0.68, m.kbLocalY + m.kbH * 0.56);

        let targetLX = homeLeft.x;
        let targetLY = homeLeft.y;
        let targetRX = homeRight.x;
        let targetRY = homeRight.y;

        if (isResting) {
          const restL = localDeskToWorld(m, m.kbLocalX + m.kbW * 0.36, m.kbLocalY + m.kbH * 0.24);
          const restR = localDeskToWorld(m, m.kbLocalX + m.kbW * 0.64, m.kbLocalY + m.kbH * 0.24);
          targetLX = restL.x;
          targetLY = restL.y;
          targetRX = restR.x;
          targetRY = restR.y;
        } else {
          if (leftTargetKey && (now - leftLastKeyAt) < 220) {
            targetLX = leftTargetKey.x;
            targetLY = leftTargetKey.y;
          }
          if (rightTargetKey && (now - rightLastKeyAt) < 190) {
            targetRX = rightTargetKey.x;
            targetRY = rightTargetKey.y;
          } else if (mouseLive || !typingLive) {
            // Right wing rests naturally on the live wireless mouse!
            targetRX = mousePos.mouseX;
            targetRY = mousePos.mouseY;
          }
        }

        if (!wingsInitialized) {
          leftWingX.x = targetLX;
          leftWingY.x = targetLY;
          rightWingX.x = targetRX;
          rightWingY.x = targetRY;
          wingsInitialized = true;
        } else {
          leftWingX.step(targetLX, dt);
          leftWingY.step(targetLY, dt);
          rightWingX.step(targetRX, dt);
          rightWingY.step(targetRY, dt);
        }

        if (spec.armless && !privacyActive) {
          drawPelicanWingArm(sCtx, lShWorldX, lShWorldY, leftWingX.x, leftWingY.x, leftSquash, true, spec, leftSmear);
          drawPelicanWingArm(sCtx, rShWorldX, rShWorldY, rightWingX.x, rightWingY.x, rightSquash, false, spec, rightSmear);
        }

        // ------------------------------------------------------------------
        // F. Front FX Canvas: KuroCat Keycap Bubbles, Sleeping Zzz, Petting Hearts & Dust Motes
        // ------------------------------------------------------------------
        for (const pt of motes) {
          if (!reducedMotion) {
            pt.x += pt.vx;
            pt.y += pt.vy;
            if (pt.y < -0.03) pt.y = 1.03;
            if (pt.x < -0.03) pt.x = 1.03;
            if (pt.x > 1.03) pt.x = -0.03;
          }
          const alpha = 0.12 + 0.12 * Math.sin(now * 0.002 + pt.phase);
          fCtx.fillStyle = `rgba(255, 248, 220, ${alpha.toFixed(2)})`;
          fCtx.beginPath();
          fCtx.arc(pt.x * width, pt.y * height, pt.r, 0, Math.PI * 2);
          fCtx.fill();
        }

        // Sleeping Zzz bubbles
        if (isResting && !reducedMotion && Math.random() < dt * 1.1 && zzzNotes.length < 4) {
          zzzNotes.push({
            x: basePivotX + drawW * 0.16,
            y: basePivotY - drawH * 0.78,
            vy: -16,
            vx: 7,
            life: 1.0,
          });
        }
        for (let i = zzzNotes.length - 1; i >= 0; i--) {
          const z = zzzNotes[i];
          z.x += z.vx * dt;
          z.y += z.vy * dt;
          z.life -= dt * 0.45;
          if (z.life <= 0) {
            zzzNotes.splice(i, 1);
            continue;
          }
          fCtx.save();
          fCtx.globalAlpha = Math.sin(z.life * Math.PI) * 0.85;
          fCtx.fillStyle = '#bae6fd';
          fCtx.font = '700 13px sans-serif';
          fCtx.fillText('Zzz', z.x, z.y);
          fCtx.restore();
        }

        // KuroCat floating keycap bubbles
        for (let i = keyBubbles.length - 1; i >= 0; i--) {
          const kbub = keyBubbles[i];
          kbub.y += kbub.vy * dt;
          kbub.life -= dt * 1.65;
          if (kbub.life <= 0) {
            keyBubbles.splice(i, 1);
            continue;
          }
          fCtx.save();
          fCtx.translate(kbub.x, kbub.y);
          fCtx.rotate(kbub.rot);
          fCtx.globalAlpha = Math.max(0, Math.min(1, kbub.life * 1.2));
          fCtx.fillStyle = 'rgba(255, 255, 255, 0.92)';
          fCtx.strokeStyle = 'rgba(56, 189, 248, 0.75)';
          fCtx.lineWidth = 1.3;
          fCtx.beginPath();
          fCtx.roundRect(-13, -10, 26, 19, 6);
          fCtx.fill();
          fCtx.stroke();
          fCtx.fillStyle = '#0f172a';
          fCtx.font = '700 9.5px sans-serif';
          fCtx.textAlign = 'center';
          fCtx.textBaseline = 'middle';
          fCtx.fillText(kbub.label, 0, 0);
          fCtx.restore();
        }

        // Petting & celebration bursts
        for (let i = bursts.length - 1; i >= 0; i--) {
          const b = bursts[i];
          b.x += b.vx;
          b.y += b.vy;
          b.vy += 0.045;
          b.life -= b.decay;
          if (b.life <= 0) {
            bursts.splice(i, 1);
            continue;
          }
          fCtx.save();
          fCtx.globalAlpha = Math.max(0, b.life);
          fCtx.fillStyle = b.color;
          if (b.kind === 'heart') {
            fCtx.font = `${Math.round(b.size * 2.4)}px sans-serif`;
            fCtx.fillText('❤', b.x, b.y);
          } else {
            fCtx.beginPath();
            fCtx.arc(b.x, b.y, b.size * 0.55, 0, Math.PI * 2);
            fCtx.fill();
          }
          fCtx.restore();
        }
      }
    };
    drawSingleFrame(performance.now());
    requestAnimationFrame(renderFrame);

    return {
      burst,
      syncWearableAccessory,
      notifyTyping,
      setKeyBubbles(enabled) {
        showKeyBubbles = Boolean(enabled);
        try { localStorage.setItem('pelican.keyBubbles', showKeyBubbles ? '1' : '0'); } catch (_) {}
        return showKeyBubbles;
      },
      getKeyBubbles() {
        return showKeyBubbles;
      },
      getEventSource: getSharedEventSource,
    };
  }

  function boot() {
    const scene = document.getElementById('scene');
    if (scene) {
      window.PelicanAtmosphere = createEngine(scene);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
