/* ==========================================================================
 * Pelican Studio Atmosphere, Multi-Frame Character Sequencer & Worn Gear
 * Adaptive 30fps power-saving Canvas renderer (auto-throttles on rest/battery)
 * ========================================================================== */
(function () {
  'use strict';

  const PET_LINES = [
    '🐦 咕咕～摸摸毛，今天灵感爆棚、代码零 Bug！',
    '🪶 大喉囊里刚存了两条银羽小鱼干，分你一半～',
    '✨ 羽毛顺滑度 +100！有我陪着你，慢慢来也超棒！',
    '☕ 累了就看一眼窗外的海湾光影，深呼吸一下吧～',
    '🎣 再敲几百下键盘，咱们就能出海钓黄金锦鲤啦！',
  ];

  // Calibrated anatomical anchors (left%, top%, width%, rotationDeg) on the 900x900 Pelican stage!
  const ACCESSORY_ANCHORS = {
    golden_crown:    { src: '/assets/ui-art/acc-golden_crown.webp',    x: 53.5, y: 17.5, w: 23.0, rot: 4 },
    sailor_hat:      { src: '/assets/ui-art/acc-sailor_hat.webp',      x: 52.5, y: 17.0, w: 26.5, rot: 3 },
    aviator_glasses: { src: '/assets/ui-art/acc-aviator_glasses.webp', x: 46.8, y: 33.2, w: 23.0, rot: -2 },
    headphones:      { src: '/assets/ui-art/acc-headphones.webp',      x: 53.5, y: 25.5, w: 29.5, rot: 3 },
    warm_scarf:      { src: '/assets/ui-art/acc-warm_scarf.webp',      x: 52.0, y: 55.5, w: 27.5, rot: -2 },
    feather_brooch:  { src: '/assets/ui-art/acc-feather_brooch.webp',  x: 55.5, y: 67.0, w: 12.5, rot: -6 },
  };

  function createEngine(sceneEl) {
    if (!sceneEl || sceneEl.dataset.atmoMounted === '1') return null;
    sceneEl.dataset.atmoMounted = '1';

    const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let onBattery = false;
    if (navigator.getBattery) {
      navigator.getBattery().then((bat) => {
        const syncBat = () => { onBattery = !bat.charging; };
        syncBat();
        bat.addEventListener('chargingchange', syncBat);
      }).catch(() => {});
    }

    // 1. Inject layered canvases, contact shadows, film grain
    const backCanvas = document.createElement('canvas');
    backCanvas.className = 'atmo-canvas-back';
    backCanvas.setAttribute('aria-hidden', 'true');

    const frontCanvas = document.createElement('canvas');
    frontCanvas.className = 'atmo-canvas-front';
    frontCanvas.setAttribute('aria-hidden', 'true');

    const grain = document.createElement('div');
    grain.className = 'studio-film-grain';
    grain.setAttribute('aria-hidden', 'true');

    const contactShadow = document.createElement('div');
    contactShadow.className = 'pelican-contact-shadow';
    contactShadow.setAttribute('aria-hidden', 'true');

    const monGlow = document.createElement('div');
    monGlow.className = 'monitor-desk-glow';
    monGlow.setAttribute('aria-hidden', 'true');

    sceneEl.appendChild(backCanvas);
    sceneEl.appendChild(contactShadow);
    sceneEl.appendChild(monGlow);
    sceneEl.appendChild(frontCanvas);
    sceneEl.appendChild(grain);

    // 2. Multi-Frame Character Sequencer & Body-Anchored Wearable Gear
    const pelicanEl = sceneEl.querySelector('#pelican, .pelican');
    let wornAccEl = null;
    let wornAccImg = null;
    let workTapFrame = null;
    let slackSipFrame = null;
    let eyelidSvg = null;
    let typingBoostUntil = 0;

    if (pelicanEl) {
      // Frame 2 overlays for multi-frame typing & boba-sipping animation
      workTapFrame = document.createElement('img');
      workTapFrame.className = 'pelican-seq-frame pelican-seq-work-tap';
      workTapFrame.src = '/assets/illustrations/pelican-working-tap.webp';
      workTapFrame.alt = '';
      workTapFrame.draggable = false;

      slackSipFrame = document.createElement('img');
      slackSipFrame.className = 'pelican-seq-frame pelican-seq-slack-sip';
      slackSipFrame.src = '/assets/illustrations/pelican-slacking-sip.webp';
      slackSipFrame.alt = '';
      slackSipFrame.draggable = false;

      // Crisp warm-cream curved eyelid blink SVG overlay with pose-aware eye coordinates
      eyelidSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      eyelidSvg.setAttribute('viewBox', '0 0 900 900');
      eyelidSvg.setAttribute('class', 'pelican-eyelid-overlay');
      const setBlinkCoords = (lx, ly, rx, ry) => {
        eyelidSvg.innerHTML =
          `<ellipse cx="${lx}" cy="${ly}" rx="23" ry="29" fill="#f7f2e7"/>` +
          `<path d="M${lx - 21} ${ly + 4} Q${lx} ${ly + 18} ${lx + 21} ${ly + 2}" stroke="#5a3825" stroke-width="5.5" stroke-linecap="round" fill="none"/>` +
          `<ellipse cx="${rx}" cy="${ry}" rx="34" ry="35" fill="#f7f2e7"/>` +
          `<path d="M${rx - 31} ${ry + 4} Q${rx} ${ry + 21} ${rx + 31} ${ry + 2}" stroke="#5a3825" stroke-width="6" stroke-linecap="round" fill="none"/>`;
      };
      setBlinkCoords(408, 267, 533, 281);

      // Body-anchored wearable accessory overlay
      wornAccEl = document.createElement('div');
      wornAccEl.className = 'pelican-worn-accessory';
      wornAccImg = document.createElement('img');
      wornAccImg.alt = '';
      wornAccImg.draggable = false;
      wornAccEl.appendChild(wornAccImg);

      pelicanEl.appendChild(workTapFrame);
      pelicanEl.appendChild(slackSipFrame);
      pelicanEl.appendChild(eyelidSvg);
      pelicanEl.appendChild(wornAccEl);

      // Petting Hit-Zone
      const hitZone = document.createElement('div');
      hitZone.className = 'pelican-hit-zone';
      hitZone.title = '摸摸小鹈鹕 ✨';
      sceneEl.appendChild(hitZone);

      let petIdx = 0;
      hitZone.addEventListener('pointerenter', () => sceneEl.classList.add('pelican-hovered'));
      hitZone.addEventListener('pointerleave', () => sceneEl.classList.remove('pelican-hovered'));
      hitZone.addEventListener('click', (ev) => {
        const rect = sceneEl.getBoundingClientRect();
        const nx = (ev.clientX - rect.left) / Math.max(1, rect.width);
        const ny = (ev.clientY - rect.top) / Math.max(1, rect.height);
        burst('pet', nx, ny);
        pelicanEl.classList.remove('pet-boing');
        void pelicanEl.offsetWidth;
        pelicanEl.classList.add('pet-boing');
        setTimeout(() => pelicanEl.classList.remove('pet-boing'), 660);

        const bubble = document.getElementById('sceneBubble');
        if (bubble && !sceneEl.classList.contains('reminder-alert')) {
          bubble.textContent = PET_LINES[petIdx % PET_LINES.length];
          petIdx += 1;
        }
        if (typeof window.playStudioChirp === 'function') {
          window.playStudioChirp();
        }
      });

      // Per-skin calibrated eye coordinates for crisp curved eyelid blink across all 8 costumes
      const SKIN_BLINK_COORDS = {
        classic_work: [408, 267, 533, 281],
        classic_idle: [386, 282, 501, 284],
        coffee_pelican: [392, 276, 508, 282],
        explorer_pelican: [390, 278, 506, 282],
        scholar_pelican: [388, 280, 504, 284],
        captain_pelican: [394, 276, 510, 280],
        starlight_pelican: [390, 278, 506, 282],
        champion_pelican: [396, 268, 512, 274],
      };

      // Periodic Natural Blink & Universal Multi-Frame Action Sequencer (works across ALL 8 skins & 10 states!)
      let stepTick = 0;
      setInterval(() => {
        if (document.hidden || reducedMotion) return;
        stepTick += 1;
        const skin = sceneEl.dataset.pelicanSkin || 'classic';
        const isClassic = skin === 'classic';
        const isAlert = sceneEl.classList.contains('reminder-alert');
        const isWorking = (sceneEl.classList.contains('working') || sceneEl.classList.contains('focused')) && !isAlert;
        const isSlacking = (sceneEl.classList.contains('slacking') || sceneEl.classList.contains('coffee')) && !isAlert;
        const isThinking = sceneEl.classList.contains('thinking') && !isAlert;
        const isCheerful = (sceneEl.classList.contains('greeting') || sceneEl.classList.contains('happy') || sceneEl.classList.contains('celebrating')) && !isAlert;

        const fastTyping = performance.now() < typingBoostUntil;
        const tapBeat = isWorking && (fastTyping ? stepTick % 2 === 0 : stepTick % 4 === 0);
        const sipBeat = isSlacking && (Math.floor(stepTick / 3) % 2 === 1);

        // Classic 2-frame sprite alternation + universal multi-frame rig classes for all costumes
        if (workTapFrame) {
          workTapFrame.classList.toggle('seq-visible', isClassic && sceneEl.classList.contains('working') && tapBeat);
        }
        if (slackSipFrame) {
          slackSipFrame.classList.toggle('seq-visible', isClassic && sceneEl.classList.contains('slacking') && sipBeat);
        }
        pelicanEl.classList.toggle('seq-tap-step', !isClassic && tapBeat);
        pelicanEl.classList.toggle('seq-sip-step', !isClassic && sipBeat);
        pelicanEl.classList.toggle('seq-think-step', isThinking && (Math.floor(stepTick / 4) % 2 === 1));
        pelicanEl.classList.toggle('seq-cheer-step', isCheerful && (stepTick % 3 === 0));
      }, 280);

      // Organic Eyelid Blink Scheduler (single & occasional double-blink across all open-eyed skins)
      const scheduleBlink = () => {
        const delay = 3200 + Math.random() * 3400;
        setTimeout(() => {
          if (!document.hidden && !reducedMotion && eyelidSvg) {
            const resting = sceneEl.classList.contains('resting') || sceneEl.classList.contains('sleepy');
            const skin = sceneEl.dataset.pelicanSkin || 'classic';
            // Raincoat skin already has happy closed-smile eyes
            if (!resting && skin !== 'raincoat_pelican') {
              const coordKey = skin === 'classic'
                ? (sceneEl.classList.contains('working') ? 'classic_work' : 'classic_idle')
                : skin;
              const coords = SKIN_BLINK_COORDS[coordKey] || SKIN_BLINK_COORDS.classic_idle;
              setBlinkCoords(coords[0], coords[1], coords[2], coords[3]);
              eyelidSvg.classList.add('blinking');
              setTimeout(() => {
                eyelidSvg.classList.remove('blinking');
                // 22% chance of a cute rapid second blink!
                if (Math.random() < 0.22) {
                  setTimeout(() => {
                    eyelidSvg.classList.add('blinking');
                    setTimeout(() => eyelidSvg.classList.remove('blinking'), 115);
                  }, 110);
                }
              }, 130);
            }
          }
          scheduleBlink();
        }, delay);
      };
      scheduleBlink();
    }

    function syncWearableAccessory(accId) {
      if (!wornAccEl || !wornAccImg) return;
      const spec = accId ? ACCESSORY_ANCHORS[accId] : null;
      if (!spec) {
        wornAccEl.classList.remove('visible');
        return;
      }
      // Adjust vertical anchor slightly when arms-raised celebratory/champion pose is active
      const skin = sceneEl.dataset.pelicanSkin || 'classic';
      let ay = spec.y;
      if (skin === 'champion_pelican' && (accId === 'golden_crown' || accId === 'sailor_hat')) {
        // Champion skin already wears its royal crown; shift or hide duplicate crown cleanly
        if (accId === 'golden_crown') {
          wornAccEl.classList.remove('visible');
          return;
        }
        ay += 4.0;
      }
      if (wornAccImg.getAttribute('src') !== spec.src) {
        wornAccImg.src = spec.src;
      }
      wornAccEl.style.left = `${spec.x}%`;
      wornAccEl.style.top = `${ay}%`;
      wornAccEl.style.width = `${spec.w}%`;
      wornAccEl.style.setProperty('--acc-rot', `${spec.rot}deg`);
      wornAccEl.classList.add('visible');
    }

    const bCtx = backCanvas.getContext('2d', { alpha: true });
    const fCtx = frontCanvas.getContext('2d', { alpha: true });

    let width = 1;
    let height = 1;
    let dpr = 1;

    function resize() {
      const r = sceneEl.getBoundingClientRect();
      width = Math.max(1, Math.round(r.width));
      height = Math.max(1, Math.round(r.height));
      dpr = Math.min(1.75, window.devicePixelRatio || 1);
      [backCanvas, frontCanvas].forEach((c) => {
        c.width = Math.round(width * dpr);
        c.height = Math.round(height * dpr);
      });
      bCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      fCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    if (typeof ResizeObserver !== 'undefined') {
      new ResizeObserver(resize).observe(sceneEl);
    } else {
      window.addEventListener('resize', resize);
    }

    // Smooth 2.5D Mouse Parallax Tracking
    let targetPx = 0;
    let targetPy = 0;
    let curPx = 0;
    let curPy = 0;
    sceneEl.addEventListener('pointermove', (e) => {
      const r = sceneEl.getBoundingClientRect();
      targetPx = ((e.clientX - r.left) / Math.max(1, r.width) - 0.5) * 2;
      targetPy = ((e.clientY - r.top) / Math.max(1, r.height) - 0.5) * 2;
    });
    sceneEl.addEventListener('pointerleave', () => {
      targetPx = 0;
      targetPy = 0;
    });

    // Particle Pools
    const motes = Array.from({ length: 40 }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      r: 1.0 + (i % 4) * 0.65,
      vx: (Math.random() - 0.42) * 0.00032,
      vy: -(0.00022 + Math.random() * 0.00042),
      phase: Math.random() * Math.PI * 2,
    }));

    const raindrops = Array.from({ length: 24 }, () => ({
      x: 0.16 + Math.random() * 0.64,
      y: Math.random() * 0.68,
      r: 1.8 + Math.random() * 2.2,
      vy: 0.0006 + Math.random() * 0.0018,
      slip: Math.random() * 10,
    }));

    const rainStreaks = Array.from({ length: 50 }, () => ({
      x: Math.random() * 1.15,
      y: Math.random(),
      len: 16 + Math.random() * 22,
      speed: 0.024 + Math.random() * 0.018,
      alpha: 0.14 + Math.random() * 0.22,
    }));

    const snowflakes = Array.from({ length: 48 }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      depth: i < 10 ? 2 : i < 30 ? 1 : 0,
      phase: Math.random() * Math.PI * 2,
      speed: 0.0011 + Math.random() * 0.0018,
    }));

    const steamPuffs = Array.from({ length: 12 }, (_, i) => ({
      age: i / 12,
      drift: (Math.random() - 0.5) * 14,
      source: i % 2,
    }));

    const bursts = [];

    function burst(kind, nx = 0.26, ny = 0.45) {
      if (kind === 'keystroke') typingBoostUntil = performance.now() + 1800;
      if (reducedMotion) return;
      const count = kind === 'pet' ? 14 : kind === 'rare_catch' ? 30 : kind === 'sticker' ? 15 : 6;
      for (let i = 0; i < count; i += 1) {
        const angle = -Math.PI / 2 + (Math.random() - 0.5) * (kind === 'keystroke' ? 1.5 : Math.PI * 1.6);
        const spd = (kind === 'keystroke' ? 1.5 : 2.2) + Math.random() * (kind === 'rare_catch' ? 4.8 : 2.8);
        bursts.push({
          kind,
          x: nx * width,
          y: ny * height,
          vx: Math.cos(angle) * spd,
          vy: Math.sin(angle) * spd - (kind === 'pet' ? 1.3 : 0.8),
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 0.18,
          life: 1.0,
          decay: kind === 'keystroke' ? 0.065 : 0.032 + Math.random() * 0.018,
          size: kind === 'keystroke' ? 3.8 : 7 + Math.random() * 6,
          hue: ['#fbbf24', '#38bdf8', '#fb7185', '#34d399', '#f472b6', '#ffffff'][i % 6],
        });
      }
    }

    function drawBackAtmosphere(t) {
      bCtx.clearRect(0, 0, width, height);
      const timePhase = sceneEl.dataset.time || 'day';
      const worldScene = sceneEl.dataset.worldScene || 'office';
      const weather = sceneEl.dataset.weather || 'clear';
      const effect = sceneEl.dataset.effect || '';

      const isAurora = worldScene === 'aurora_night_office' || effect === 'aurora_glow';
      const isRain = weather === 'rain' || worldScene === 'rainy_cafe_office';
      const isSunset = timePhase === 'dusk' || worldScene === 'sunset_office' || sceneEl.classList.contains('scene-sunset');
      const isNight = (timePhase === 'night' || worldScene === 'aurora_night_office') && !isSunset;

      if (isAurora || (isNight && weather === 'clear')) {
        const intensity = isAurora ? 0.34 : 0.11;
        bCtx.save();
        bCtx.globalCompositeOperation = 'screen';
        for (let band = 0; band < 3; band += 1) {
          const grad = bCtx.createLinearGradient(width * 0.12, height * 0.04, width * 0.76, height * 0.48);
          if (band === 0) {
            grad.addColorStop(0, 'rgba(52, 211, 153, 0)');
            grad.addColorStop(0.45, `rgba(52, 211, 153, ${intensity})`);
            grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
          } else if (band === 1) {
            grad.addColorStop(0, 'rgba(56, 189, 248, 0)');
            grad.addColorStop(0.5, `rgba(129, 140, 248, ${intensity * 0.85})`);
            grad.addColorStop(1, 'rgba(244, 114, 182, 0)');
          } else {
            grad.addColorStop(0, 'rgba(16, 185, 129, 0)');
            grad.addColorStop(0.5, `rgba(45, 212, 191, ${intensity * 0.7})`);
            grad.addColorStop(1, 'rgba(99, 102, 241, 0)');
          }
          bCtx.fillStyle = grad;
          bCtx.beginPath();
          const baseY = height * (0.11 + band * 0.07);
          bCtx.moveTo(width * 0.08, baseY + 40);
          for (let x = 0.08; x <= 0.82; x += 0.06) {
            const wave = Math.sin(x * 9 + t * (0.65 + band * 0.18) + band * 1.7) * 22 + Math.cos(x * 15 - t * 0.42) * 9;
            bCtx.lineTo(width * x, baseY + wave);
          }
          for (let x = 0.82; x >= 0.08; x -= 0.06) {
            const wave = Math.sin(x * 9 + t * (0.65 + band * 0.18) + band * 1.7) * 22 + 54;
            bCtx.lineTo(width * x, baseY + wave);
          }
          bCtx.closePath();
          bCtx.fill();
        }
        bCtx.restore();
      }

      if (!isRain || effect === 'warm_sunbeams') {
        bCtx.save();
        bCtx.globalCompositeOperation = 'screen';
        const boost = effect === 'warm_sunbeams' ? 1.68 : 1.0;
        const rayColor = isSunset
          ? [255, 178, 96, 0.14 * boost]
          : isNight
          ? [147, 197, 253, 0.065 * boost]
          : [255, 246, 210, 0.125 * boost];

        [
          [0.20, 0.31, 0.44, 0.66],
          [0.34, 0.47, 0.58, 0.84],
          [0.51, 0.61, 0.74, 0.94],
        ].forEach(([x0, x1, bx0, bx1], idx) => {
          const breathe = 0.78 + 0.22 * Math.sin(t * 0.55 + idx * 1.4);
          const g = bCtx.createLinearGradient(width * x0, 0, width * bx0, height * 0.92);
          g.addColorStop(0, `rgba(${rayColor[0]}, ${rayColor[1]}, ${rayColor[2]}, ${(rayColor[3] * breathe).toFixed(3)})`);
          g.addColorStop(0.62, `rgba(${rayColor[0]}, ${rayColor[1]}, ${rayColor[2]}, ${(rayColor[3] * 0.45 * breathe).toFixed(3)})`);
          g.addColorStop(1, `rgba(${rayColor[0]}, ${rayColor[1]}, ${rayColor[2]}, 0)`);
          bCtx.fillStyle = g;
          bCtx.beginPath();
          bCtx.moveTo(width * x0, 0);
          bCtx.lineTo(width * x1, 0);
          bCtx.lineTo(width * bx1, height * 0.95);
          bCtx.lineTo(width * bx0, height * 0.95);
          bCtx.closePath();
          bCtx.fill();
        });
        bCtx.restore();
      }

      if (isRain) {
        bCtx.save();
        bCtx.strokeStyle = 'rgba(186, 230, 253, 0.28)';
        bCtx.lineWidth = 1.15;
        rainStreaks.forEach((s) => {
          s.y += s.speed;
          s.x -= s.speed * 0.24;
          if (s.y > 0.78) { s.y = -0.06; s.x = 0.12 + Math.random() * 0.78; }
          const px = s.x * width;
          const py = s.y * height;
          bCtx.globalAlpha = s.alpha;
          bCtx.beginPath();
          bCtx.moveTo(px, py);
          bCtx.lineTo(px - s.len * 0.24, py + s.len);
          bCtx.stroke();
        });

        raindrops.forEach((d) => {
          const surge = Math.sin(t * 1.9 + d.slip) > 0.72 ? 3.2 : 0.25;
          d.y += d.vy * surge;
          d.x += Math.sin(t * 2.4 + d.slip) * 0.00025;
          if (d.y > 0.70) { d.y = 0.04 + Math.random() * 0.12; d.x = 0.15 + Math.random() * 0.65; }
          const dx = d.x * width;
          const dy = d.y * height;
          bCtx.globalAlpha = 0.42;
          bCtx.fillStyle = 'rgba(224, 242, 254, 0.55)';
          bCtx.beginPath();
          bCtx.ellipse(dx, dy, d.r * 0.78, d.r * 1.25, 0, 0, Math.PI * 2);
          bCtx.fill();
          bCtx.globalAlpha = 0.82;
          bCtx.fillStyle = '#ffffff';
          bCtx.beginPath();
          bCtx.arc(dx - d.r * 0.22, dy - d.r * 0.32, d.r * 0.28, 0, Math.PI * 2);
          bCtx.fill();
        });
        bCtx.restore();
      }
    }

    function drawFrontEffects(t) {
      fCtx.clearRect(0, 0, width, height);
      const timePhase = sceneEl.dataset.time || 'day';
      const worldScene = sceneEl.dataset.worldScene || 'office';
      const weather = sceneEl.dataset.weather || 'clear';
      const effect = sceneEl.dataset.effect || '';

      const isSnow = weather === 'snow' || worldScene === 'snowy_chalet_office' || effect === 'snow_flurry';
      const isNightOrDusk = timePhase === 'night' || timePhase === 'dusk' || worldScene === 'aurora_night_office' || worldScene === 'sunset_office';
      const lampEquipped = Boolean(sceneEl.querySelector('.decor-lamp.is-equipped'));

      if (sceneEl.classList.contains('reminder-alert')) {
        sceneEl.style.setProperty('--mon-glow', 'rgba(251, 191, 36, 0.42)');
      } else if (sceneEl.classList.contains('slacking')) {
        sceneEl.style.setProperty('--mon-glow', 'rgba(251, 191, 36, 0.24)');
      } else if (sceneEl.classList.contains('resting')) {
        sceneEl.style.setProperty('--mon-glow', 'rgba(148, 163, 184, 0.10)');
      } else {
        sceneEl.style.setProperty('--mon-glow', 'rgba(56, 189, 248, 0.25)');
      }

      fCtx.save();
      fCtx.globalCompositeOperation = 'screen';
      if (lampEquipped || isNightOrDusk) {
        const lampAlpha = isNightOrDusk ? 0.25 : 0.14;
        const lg = fCtx.createRadialGradient(width * 0.13, height * 0.56, 6, width * 0.16, height * 0.68, width * 0.28);
        lg.addColorStop(0, `rgba(255, 214, 138, ${lampAlpha})`);
        lg.addColorStop(0.55, `rgba(251, 176, 82, ${lampAlpha * 0.42})`);
        lg.addColorStop(1, 'rgba(251, 146, 60, 0)');
        fCtx.fillStyle = lg;
        fCtx.fillRect(0, height * 0.25, width * 0.46, height * 0.75);
      }

      if (worldScene === 'snowy_chalet_office') {
        const flicker = 0.21 + 0.05 * Math.sin(t * 6.8) + 0.04 * Math.cos(t * 11.4);
        const fg = fCtx.createRadialGradient(width * 0.90, height * 0.66, 10, width * 0.86, height * 0.68, width * 0.30);
        fg.addColorStop(0, `rgba(255, 168, 76, ${flicker.toFixed(3)})`);
        fg.addColorStop(0.5, `rgba(249, 115, 22, ${(flicker * 0.45).toFixed(3)})`);
        fg.addColorStop(1, 'rgba(234, 88, 12, 0)');
        fCtx.fillStyle = fg;
        fCtx.fillRect(width * 0.52, height * 0.28, width * 0.48, height * 0.72);
      }
      fCtx.restore();

      // Rising Steam Wisps
      const showBaristaCup = sceneEl.dataset.pelicanSkin === 'coffee_pelican';
      fCtx.save();
      steamPuffs.forEach((p) => {
        p.age += 0.008;
        if (p.age >= 1) p.age -= 1;
        if (p.source === 1 && !showBaristaCup) return;
        const originX = p.source === 0 ? width * 0.835 : width * 0.235;
        const originY = p.source === 0 ? height * 0.76 : height * 0.58;
        const rise = p.age * 44;
        const sway = Math.sin(p.age * 5.2 + t * 1.6 + p.drift) * 7;
        const alpha = Math.sin(p.age * Math.PI) * 0.21;
        const radius = 4 + p.age * 10;
        const sg = fCtx.createRadialGradient(originX + sway, originY - rise, 0.5, originX + sway, originY - rise, radius);
        sg.addColorStop(0, `rgba(255, 252, 245, ${alpha.toFixed(3)})`);
        sg.addColorStop(1, 'rgba(255, 252, 245, 0)');
        fCtx.fillStyle = sg;
        fCtx.beginPath();
        fCtx.arc(originX + sway, originY - rise, radius, 0, Math.PI * 2);
        fCtx.fill();
      });
      fCtx.restore();

      // Motes & Sparkles
      const moteLimit = onBattery ? 12 : effect === 'warm_sunbeams' ? 38 : effect === 'focus_sparkles' ? 32 : 14;
      fCtx.save();
      for (let i = 0; i < moteLimit; i += 1) {
        const m = motes[i];
        m.x += m.vx + Math.sin(t * 0.7 + m.phase) * 0.00018;
        m.y += m.vy;
        if (m.y < 0.04) { m.y = 0.92; m.x = 0.12 + Math.random() * 0.76; }
        if (m.x > 0.96) m.x = 0.08;
        if (m.x < 0.04) m.x = 0.92;

        const mx = m.x * width;
        const my = m.y * height;
        const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(t * 1.8 + m.phase));

        if (effect === 'focus_sparkles' && i % 2 === 0) {
          const r = (m.r + 2.2) * (0.7 + 0.5 * twinkle);
          fCtx.fillStyle = i % 4 === 0 ? `rgba(125, 211, 252, ${twinkle * 0.85})` : `rgba(253, 224, 71, ${twinkle * 0.9})`;
          fCtx.beginPath();
          fCtx.moveTo(mx, my - r);
          fCtx.quadraticCurveTo(mx, my, mx + r, my);
          fCtx.quadraticCurveTo(mx, my, mx, my + r);
          fCtx.quadraticCurveTo(mx, my, mx - r, my);
          fCtx.quadraticCurveTo(mx, my, mx, my - r);
          fCtx.fill();
        } else {
          fCtx.fillStyle = `rgba(255, 243, 199, ${(twinkle * 0.42).toFixed(3)})`;
          fCtx.beginPath();
          fCtx.arc(mx, my, m.r, 0, Math.PI * 2);
          fCtx.fill();
        }
      }
      fCtx.restore();

      if (isSnow) {
        fCtx.save();
        snowflakes.forEach((sf) => {
          const mult = sf.depth === 2 ? 1.55 : sf.depth === 1 ? 1.0 : 0.65;
          sf.y += sf.speed * mult;
          sf.x += Math.sin(t * 0.9 + sf.phase) * 0.00075 * mult;
          if (sf.y > 1.03) { sf.y = -0.03; sf.x = Math.random(); }
          const sx = sf.x * width;
          const sy = sf.y * height;
          const rad = sf.depth === 2 ? 5.0 : sf.depth === 1 ? 2.5 : 1.4;
          if (sf.depth === 2) {
            const bg = fCtx.createRadialGradient(sx, sy, 0.5, sx, sy, rad);
            bg.addColorStop(0, 'rgba(255, 255, 255, 0.52)');
            bg.addColorStop(1, 'rgba(255, 255, 255, 0)');
            fCtx.fillStyle = bg;
          } else {
            fCtx.fillStyle = sf.depth === 1 ? 'rgba(255, 255, 255, 0.78)' : 'rgba(226, 232, 240, 0.55)';
          }
          fCtx.beginPath();
          fCtx.arc(sx, sy, rad, 0, Math.PI * 2);
          fCtx.fill();
        });
        fCtx.restore();
      }

      if (effect === 'sea_breeze_bubbles') {
        fCtx.save();
        for (let i = 0; i < 14; i += 1) {
          const m = motes[i];
          const bx = m.x * width;
          const by = m.y * height;
          const br = 5 + (i % 5) * 2.6;
          fCtx.strokeStyle = i % 2 === 0 ? 'rgba(125, 211, 252, 0.62)' : 'rgba(244, 114, 182, 0.45)';
          fCtx.lineWidth = 1.2;
          fCtx.beginPath();
          fCtx.arc(bx, by, br, 0, Math.PI * 2);
          fCtx.stroke();
          fCtx.fillStyle = 'rgba(255, 255, 255, 0.72)';
          fCtx.beginPath();
          fCtx.arc(bx - br * 0.32, by - br * 0.32, br * 0.22, 0, Math.PI * 2);
          fCtx.fill();
        }
        fCtx.restore();
      } else if (effect === 'lofi_notes') {
        fCtx.save();
        fCtx.font = '600 14px system-ui, sans-serif';
        for (let i = 0; i < 9; i += 1) {
          const m = motes[i * 2];
          fCtx.fillStyle = i % 2 === 0 ? 'rgba(251, 191, 36, 0.68)' : 'rgba(125, 211, 252, 0.62)';
          fCtx.fillText(i % 2 === 0 ? '♪' : '♫', m.x * width, m.y * height);
        }
        fCtx.restore();
      }

      for (let i = bursts.length - 1; i >= 0; i -= 1) {
        const p = bursts[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += p.kind === 'pet' ? 0.06 : 0.14;
        p.vx *= 0.975;
        p.rot += p.vrot;
        p.life -= p.decay;
        if (p.life <= 0) { bursts.splice(i, 1); continue; }
        fCtx.save();
        fCtx.translate(p.x, p.y);
        fCtx.rotate(p.rot);
        fCtx.globalAlpha = Math.max(0, Math.min(1, p.life));
        if (p.kind === 'pet' && i % 2 === 0) {
          fCtx.fillStyle = '#fb7185';
          const s = p.size * 0.52;
          fCtx.beginPath();
          fCtx.moveTo(0, s * 0.4);
          fCtx.bezierCurveTo(-s, -s * 0.5, -s * 1.4, s * 0.6, 0, s * 1.4);
          fCtx.bezierCurveTo(s * 1.4, s * 0.6, s, -s * 0.5, 0, s * 0.4);
          fCtx.fill();
        } else if (p.kind === 'pet') {
          fCtx.fillStyle = '#fffbeb';
          fCtx.beginPath();
          fCtx.ellipse(0, 0, p.size * 0.72, p.size * 0.28, 0, 0, Math.PI * 2);
          fCtx.fill();
        } else {
          fCtx.fillStyle = p.hue;
          const r = p.size * 0.65;
          fCtx.beginPath();
          fCtx.moveTo(0, -r);
          fCtx.lineTo(r * 0.35, -r * 0.35);
          fCtx.lineTo(r, 0);
          fCtx.lineTo(r * 0.35, r * 0.35);
          fCtx.lineTo(0, r);
          fCtx.lineTo(-r * 0.35, r * 0.35);
          fCtx.lineTo(-r, 0);
          fCtx.lineTo(-r * 0.35, -r * 0.35);
          fCtx.closePath();
          fCtx.fill();
        }
        fCtx.restore();
      }
    }

    // Adaptive Frame Pacer:
    // - 28fps (~35ms) when active or bursts playing
    // - 15fps (~66ms) on battery power
    // - 6fps (~165ms) when resting with zero bursts (ultra-low CPU idle companion!)
    let startTs = performance.now();
    let lastDrawTs = 0;

    function tick(now) {
      if (!document.hidden && !reducedMotion) {
        const isResting = sceneEl.classList.contains('resting') && bursts.length === 0;
        const minInterval = isResting ? 165 : onBattery ? 66 : 35;
        if (now - lastDrawTs >= minInterval) {
          lastDrawTs = now;
          const t = (now - startTs) * 0.001;
          curPx += (targetPx - curPx) * 0.12;
          curPy += (targetPy - curPy) * 0.12;
          sceneEl.style.setProperty('--px', curPx.toFixed(3));
          sceneEl.style.setProperty('--py', curPy.toFixed(3));
          drawBackAtmosphere(t);
          drawFrontEffects(t);
        }
      }
      requestAnimationFrame(tick);
    }

    // Draw initial frame synchronously so headless browser screenshots capture full volumetric lighting!
    drawBackAtmosphere(1.2);
    drawFrontEffects(1.2);
    requestAnimationFrame(tick);

    return { burst, syncWearableAccessory, resize };
  }

  function boot() {
    if (location.search.includes('nosse=1')) {
      document.body.classList.add('instant-render');
    }
    const sceneEl = document.getElementById('scene');
    if (!sceneEl) return;
    const api = createEngine(sceneEl);
    if (api) window.PelicanAtmosphere = api;
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
