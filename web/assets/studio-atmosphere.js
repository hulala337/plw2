/* ==========================================================================
 * Pelican Studio Atmosphere & Real-Time Volumetric Lighting / VFX Engine
 * 60fps DPR-aware HTML5 Canvas shader-style renderer + 2.5D Diorama Rig
 * Zero external dependencies · Auto-pauses when hidden or prefers-reduced-motion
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

  const ACCESSORY_ART = {
    aviator_glasses: '/assets/ui-art/acc-aviator_glasses.webp',
    headphones: '/assets/ui-art/acc-headphones.webp',
    warm_scarf: '/assets/ui-art/acc-warm_scarf.webp',
    sailor_hat: '/assets/ui-art/acc-sailor_hat.webp',
    golden_crown: '/assets/ui-art/acc-golden_crown.webp',
    feather_brooch: '/assets/ui-art/acc-feather_brooch.webp',
  };

  function createEngine(sceneEl) {
    if (!sceneEl || sceneEl.dataset.atmoMounted === '1') return null;
    sceneEl.dataset.atmoMounted = '1';

    const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // 1. Inject layered canvases, contact shadows, film grain & petting zone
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

    const pelicanEl = sceneEl.querySelector('#pelican, .pelican');
    let wearableBadge = null;
    let wearableImg = null;
    if (pelicanEl) {
      wearableBadge = document.createElement('div');
      wearableBadge.className = 'pelican-wearable-badge';
      wearableImg = document.createElement('img');
      wearableImg.alt = '';
      wearableImg.draggable = false;
      wearableBadge.appendChild(wearableImg);
      pelicanEl.appendChild(wearableBadge);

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
      dpr = Math.min(2, window.devicePixelRatio || 1);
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

    // 2. Smooth 2.5D Mouse Parallax Tracking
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

    // 3. Persistent Particle Pools
    const motes = Array.from({ length: 44 }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      r: 1.0 + (i % 4) * 0.65,
      vx: (Math.random() - 0.42) * 0.00018,
      vy: -(0.00012 + Math.random() * 0.00024),
      phase: Math.random() * Math.PI * 2,
    }));

    const raindrops = Array.from({ length: 26 }, () => ({
      x: 0.16 + Math.random() * 0.64,
      y: Math.random() * 0.68,
      r: 1.8 + Math.random() * 2.3,
      vy: 0.00035 + Math.random() * 0.0011,
      slip: Math.random() * 10,
    }));

    const rainStreaks = Array.from({ length: 58 }, () => ({
      x: Math.random() * 1.15,
      y: Math.random(),
      len: 16 + Math.random() * 22,
      speed: 0.014 + Math.random() * 0.012,
      alpha: 0.14 + Math.random() * 0.22,
    }));

    const snowflakes = Array.from({ length: 54 }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      depth: i < 12 ? 2 : i < 34 ? 1 : 0, // 2 = foreground bokeh, 1 = mid, 0 = far
      phase: Math.random() * Math.PI * 2,
      speed: 0.0006 + Math.random() * 0.0011,
    }));

    const steamPuffs = Array.from({ length: 14 }, (_, i) => ({
      age: (i / 14) * 1.0,
      drift: (Math.random() - 0.5) * 14,
      source: i % 2, // 0 = desk mug, 1 = secondary/pelican mug
    }));

    const bursts = [];

    function burst(kind, nx = 0.26, ny = 0.45) {
      if (reducedMotion) return;
      const count = kind === 'pet' ? 14 : kind === 'rare_catch' ? 32 : kind === 'sticker' ? 16 : 7;
      for (let i = 0; i < count; i += 1) {
        const angle = -Math.PI / 2 + (Math.random() - 0.5) * (kind === 'keystroke' ? 1.5 : Math.PI * 1.6);
        const spd = (kind === 'keystroke' ? 1.2 : 1.8) + Math.random() * (kind === 'rare_catch' ? 4.2 : 2.6);
        bursts.push({
          kind,
          x: nx * width,
          y: ny * height,
          vx: Math.cos(angle) * spd,
          vy: Math.sin(angle) * spd - (kind === 'pet' ? 1.1 : 0.6),
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 0.14,
          life: 1.0,
          decay: kind === 'keystroke' ? 0.038 : 0.017 + Math.random() * 0.01,
          size: kind === 'keystroke' ? 3.5 : 7 + Math.random() * 6,
          hue: ['#fbbf24', '#38bdf8', '#fb7185', '#34d399', '#f472b6', '#ffffff'][i % 6],
        });
      }
    }

    function syncWearableAccessory(accId) {
      if (!wearableBadge || !wearableImg) return;
      const art = accId ? ACCESSORY_ART[accId] : null;
      if (art) {
        if (wearableImg.getAttribute('src') !== art) wearableImg.src = art;
        wearableBadge.classList.add('visible');
      } else {
        wearableBadge.classList.remove('visible');
      }
    }

    // 4. Volumetric Back-Layer Renderer (God-rays, Aurora, Window Raindrops)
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

      // A. Flowing Aurora Borealis Ribbons in Night Sky Window
      if (isAurora || (isNight && weather === 'clear')) {
        const intensity = isAurora ? 0.34 : 0.11;
        bCtx.save();
        bCtx.globalCompositeOperation = 'screen';
        for (let band = 0; band < 3; band += 1) {
          const grad = bCtx.createLinearGradient(width * 0.12, height * 0.04, width * 0.76, height * 0.48);
          if (band === 0) {
            grad.addColorStop(0, `rgba(52, 211, 153, 0)`);
            grad.addColorStop(0.45, `rgba(52, 211, 153, ${intensity})`);
            grad.addColorStop(1, `rgba(56, 189, 248, 0)`);
          } else if (band === 1) {
            grad.addColorStop(0, `rgba(56, 189, 248, 0)`);
            grad.addColorStop(0.5, `rgba(129, 140, 248, ${intensity * 0.85})`);
            grad.addColorStop(1, `rgba(244, 114, 182, 0)`);
          } else {
            grad.addColorStop(0, `rgba(16, 185, 129, 0)`);
            grad.addColorStop(0.5, `rgba(45, 212, 191, ${intensity * 0.7})`);
            grad.addColorStop(1, `rgba(99, 102, 241, 0)`);
          }
          bCtx.fillStyle = grad;
          bCtx.beginPath();
          const baseY = height * (0.11 + band * 0.07);
          bCtx.moveTo(width * 0.08, baseY + 40);
          for (let x = 0.08; x <= 0.82; x += 0.06) {
            const wave = Math.sin(x * 9 + t * (0.65 + band * 0.18) + band * 1.7) * 22 +
                         Math.cos(x * 15 - t * 0.42) * 9;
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

      // B. Volumetric Diagonal God-Rays (Tyndall Sunbeams / Moonbeams)
      if (!isRain || effect === 'warm_sunbeams') {
        bCtx.save();
        bCtx.globalCompositeOperation = 'screen';
        const boost = effect === 'warm_sunbeams' ? 1.68 : 1.0;
        const rayColor = isSunset
          ? [255, 178, 96, 0.14 * boost]
          : isNight
          ? [147, 197, 253, 0.065 * boost]
          : [255, 246, 210, 0.125 * boost];

        const shafts = [
          [0.20, 0.31, 0.44, 0.66],
          [0.34, 0.47, 0.58, 0.84],
          [0.51, 0.61, 0.74, 0.94],
        ];
        shafts.forEach(([x0, x1, bx0, bx1], idx) => {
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

      // C. Realistic Rain Streaks + Window-Glass Trickling Water Droplets
      if (isRain) {
        bCtx.save();
        bCtx.strokeStyle = 'rgba(186, 230, 253, 0.28)';
        bCtx.lineWidth = 1.15;
        rainStreaks.forEach((s) => {
          s.y += s.speed;
          s.x -= s.speed * 0.24;
          if (s.y > 0.78) {
            s.y = -0.06;
            s.x = 0.12 + Math.random() * 0.78;
          }
          const px = s.x * width;
          const py = s.y * height;
          bCtx.globalAlpha = s.alpha;
          bCtx.beginPath();
          bCtx.moveTo(px, py);
          bCtx.lineTo(px - s.len * 0.24, py + s.len);
          bCtx.stroke();
        });

        // Condensation droplets on the window glass
        raindrops.forEach((d) => {
          const surge = Math.sin(t * 1.9 + d.slip) > 0.72 ? 3.2 : 0.25;
          d.y += d.vy * surge;
          d.x += Math.sin(t * 2.4 + d.slip) * 0.00018;
          if (d.y > 0.70) {
            d.y = 0.04 + Math.random() * 0.12;
            d.x = 0.15 + Math.random() * 0.65;
          }
          const dx = d.x * width;
          const dy = d.y * height;
          bCtx.globalAlpha = 0.42;
          bCtx.fillStyle = 'rgba(224, 242, 254, 0.55)';
          bCtx.beginPath();
          bCtx.ellipse(dx, dy, d.r * 0.78, d.r * 1.25, 0, 0, Math.PI * 2);
          bCtx.fill();
          // Tiny bright specular highlight inside droplet
          bCtx.globalAlpha = 0.82;
          bCtx.fillStyle = '#ffffff';
          bCtx.beginPath();
          bCtx.arc(dx - d.r * 0.22, dy - d.r * 0.32, d.r * 0.28, 0, Math.PI * 2);
          bCtx.fill();
        });
        bCtx.restore();
      }
    }

    // 5. Front Studio Point-Lights, Steam, Ambient Particles & Interactive Bursts
    function drawFrontEffects(t) {
      fCtx.clearRect(0, 0, width, height);
      const timePhase = sceneEl.dataset.time || 'day';
      const worldScene = sceneEl.dataset.worldScene || 'office';
      const weather = sceneEl.dataset.weather || 'clear';
      const effect = sceneEl.dataset.effect || '';

      const isSnow = weather === 'snow' || worldScene === 'snowy_chalet_office' || effect === 'snow_flurry';
      const isNightOrDusk = timePhase === 'night' || timePhase === 'dusk' || worldScene === 'aurora_night_office' || worldScene === 'sunset_office';
      const lampEquipped = Boolean(sceneEl.querySelector('.decor-lamp.is-equipped'));

      // Update monitor bounce glow CSS variable dynamically
      if (sceneEl.classList.contains('reminder-alert')) {
        sceneEl.style.setProperty('--mon-glow', 'rgba(251, 191, 36, 0.42)');
      } else if (sceneEl.classList.contains('slacking')) {
        sceneEl.style.setProperty('--mon-glow', 'rgba(251, 191, 36, 0.24)');
      } else if (sceneEl.classList.contains('resting')) {
        sceneEl.style.setProperty('--mon-glow', 'rgba(148, 163, 184, 0.10)');
      } else {
        sceneEl.style.setProperty('--mon-glow', 'rgba(56, 189, 248, 0.25)');
      }

      // A. Warm Desk Lamp Cone & Snowy Chalet Fireplace Hearth Flicker
      fCtx.save();
      fCtx.globalCompositeOperation = 'screen';
      if (lampEquipped || isNightOrDusk) {
        const lampAlpha = isNightOrDusk ? 0.26 : 0.15;
        const lg = fCtx.createRadialGradient(width * 0.13, height * 0.56, 6, width * 0.16, height * 0.68, width * 0.28);
        lg.addColorStop(0, `rgba(255, 214, 138, ${lampAlpha})`);
        lg.addColorStop(0.55, `rgba(251, 176, 82, ${lampAlpha * 0.42})`);
        lg.addColorStop(1, 'rgba(251, 146, 60, 0)');
        fCtx.fillStyle = lg;
        fCtx.fillRect(0, height * 0.25, width * 0.46, height * 0.75);
      }

      if (worldScene === 'snowy_chalet_office') {
        const flicker = 0.22 + 0.06 * Math.sin(t * 7.3) + 0.04 * Math.cos(t * 13.1);
        const fg = fCtx.createRadialGradient(width * 0.96, height * 0.66, 10, width * 0.88, height * 0.68, width * 0.34);
        fg.addColorStop(0, `rgba(255, 168, 76, ${flicker.toFixed(3)})`);
        fg.addColorStop(0.5, `rgba(249, 115, 22, ${(flicker * 0.45).toFixed(3)})`);
        fg.addColorStop(1, 'rgba(234, 88, 12, 0)');
        fCtx.fillStyle = fg;
        fCtx.fillRect(width * 0.52, height * 0.28, width * 0.48, height * 0.72);
      }
      fCtx.restore();

      // B. Rising Volumetric Coffee & Pourover Steam Wisps
      const showPelicanCup = sceneEl.classList.contains('slacking') || sceneEl.dataset.pelicanSkin === 'coffee_pelican';
      fCtx.save();
      steamPuffs.forEach((p) => {
        p.age += 0.0045;
        if (p.age >= 1) p.age -= 1;
        if (p.source === 1 && !showPelicanCup) return;
        const originX = p.source === 0 ? width * 0.858 : width * 0.245;
        const originY = p.source === 0 ? height * 0.76 : height * 0.58;
        const rise = p.age * 46;
        const sway = Math.sin(p.age * 5.2 + t * 1.6 + p.drift) * 7;
        const alpha = Math.sin(p.age * Math.PI) * 0.22;
        const radius = 4 + p.age * 11;
        const sg = fCtx.createRadialGradient(originX + sway, originY - rise, 0.5, originX + sway, originY - rise, radius);
        sg.addColorStop(0, `rgba(255, 252, 245, ${alpha.toFixed(3)})`);
        sg.addColorStop(1, 'rgba(255, 252, 245, 0)');
        fCtx.fillStyle = sg;
        fCtx.beginPath();
        fCtx.arc(originX + sway, originY - rise, radius, 0, Math.PI * 2);
        fCtx.fill();
      });
      fCtx.restore();

      // C. Tyndall Dust Motes & Focus Sparkles
      const moteLimit = effect === 'warm_sunbeams' ? 44 : effect === 'focus_sparkles' ? 36 : 16;
      fCtx.save();
      for (let i = 0; i < moteLimit; i += 1) {
        const m = motes[i];
        m.x += m.vx + Math.sin(t * 0.7 + m.phase) * 0.00012;
        m.y += m.vy;
        if (m.y < 0.04) { m.y = 0.92; m.x = 0.12 + Math.random() * 0.76; }
        if (m.x > 0.96) m.x = 0.08;
        if (m.x < 0.04) m.x = 0.92;

        const mx = m.x * width;
        const my = m.y * height;
        const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(t * 1.8 + m.phase));

        if (effect === 'focus_sparkles' && i % 2 === 0) {
          // 4-point starlight sparkle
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

      // D. 3-Layer Depth-of-Field Snow Bokeh
      if (isSnow) {
        fCtx.save();
        snowflakes.forEach((sf) => {
          const mult = sf.depth === 2 ? 1.55 : sf.depth === 1 ? 1.0 : 0.65;
          sf.y += sf.speed * mult;
          sf.x += Math.sin(t * 0.9 + sf.phase) * 0.00045 * mult;
          if (sf.y > 1.03) { sf.y = -0.03; sf.x = Math.random(); }
          const sx = sf.x * width;
          const sy = sf.y * height;
          const rad = sf.depth === 2 ? 5.2 : sf.depth === 1 ? 2.6 : 1.5;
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

      // E. Sea-Breeze Iridescent Bubbles & Lo-Fi Floating Acoustic Notes
      if (effect === 'sea_breeze_bubbles') {
        fCtx.save();
        for (let i = 0; i < 16; i += 1) {
          const m = motes[i];
          const bx = m.x * width;
          const by = m.y * height;
          const br = 5 + (i % 5) * 2.8;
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
        for (let i = 0; i < 10; i += 1) {
          const m = motes[i * 2];
          const nx = m.x * width;
          const ny = m.y * height;
          fCtx.fillStyle = i % 2 === 0 ? 'rgba(251, 191, 36, 0.68)' : 'rgba(125, 211, 252, 0.62)';
          fCtx.fillText(i % 2 === 0 ? '♪' : '♫', nx, ny);
        }
        fCtx.restore();
      }

      // F. Interactive Burst Particles (Feathers, Hearts, Keystroke Sparks, Confetti)
      for (let i = bursts.length - 1; i >= 0; i -= 1) {
        const p = bursts[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += p.kind === 'pet' ? 0.035 : 0.09;
        p.vx *= 0.985;
        p.rot += p.vrot;
        p.life -= p.decay;
        if (p.life <= 0) {
          bursts.splice(i, 1);
          continue;
        }
        fCtx.save();
        fCtx.translate(p.x, p.y);
        fCtx.rotate(p.rot);
        fCtx.globalAlpha = Math.max(0, Math.min(1, p.life));

        if (p.kind === 'pet' && i % 2 === 0) {
          // Coral heart
          fCtx.fillStyle = '#fb7185';
          const s = p.size * 0.52;
          fCtx.beginPath();
          fCtx.moveTo(0, s * 0.4);
          fCtx.bezierCurveTo(-s, -s * 0.5, -s * 1.4, s * 0.6, 0, s * 1.4);
          fCtx.bezierCurveTo(s * 1.4, s * 0.6, s, -s * 0.5, 0, s * 0.4);
          fCtx.fill();
        } else if (p.kind === 'pet') {
          // Soft white pelican down-feather
          fCtx.fillStyle = '#fffbeb';
          fCtx.beginPath();
          fCtx.ellipse(0, 0, p.size * 0.72, p.size * 0.28, 0, 0, Math.PI * 2);
          fCtx.fill();
        } else {
          // Star / Golden Spark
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

    // 6. Main Animation Loop
    let startTs = performance.now();
    function tick(now) {
      if (!document.hidden && !reducedMotion) {
        const t = (now - startTs) * 0.001;
        curPx += (targetPx - curPx) * 0.075;
        curPy += (targetPy - curPy) * 0.075;
        sceneEl.style.setProperty('--px', curPx.toFixed(3));
        sceneEl.style.setProperty('--py', curPy.toFixed(3));
        drawBackAtmosphere(t);
        drawFrontEffects(t);
      }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);

    return { burst, syncWearableAccessory, resize };
  }

  function boot() {
    const sceneEl = document.getElementById('scene');
    if (!sceneEl) return;
    const api = createEngine(sceneEl);
    if (api) {
      window.PelicanAtmosphere = api;
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
