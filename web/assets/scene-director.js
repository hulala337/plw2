/* Unified Low-Footprint Scene & Storybook Replay Director
 * Consolidates observers into 1 observer + visibility-aware ambient micro-motion,
 * and maps all 9 work categories + 3 day/dusk/night phases in One-Day Replay.
 */
(() => {
  const scene = document.getElementById('scene');
  if (!scene) return;
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  const syncVisibility = () => {
    document.body.classList.toggle('page-hidden', document.hidden);
  };
  document.addEventListener('visibilitychange', syncVisibility);
  syncVisibility();

  const syncScene = () => {
    const c = scene.classList;
    const count = Math.min(3, Math.max(1, Number(scene.dataset.monitors || 1)));
    scene.dataset.displayCount = String(count);
    c.toggle('single-monitor', count === 1);
    c.toggle('dual-monitor', count === 2);
    c.toggle('triple-monitor', count === 3);

    const artState = c.contains('celebrating')
      ? 'celebrating'
      : c.contains('coffee')
        ? 'coffee'
        : c.contains('thinking')
          ? 'thinking'
          : c.contains('resting') || c.contains('rest-mode')
            ? 'resting'
            : c.contains('tired')
              ? 'tired'
              : c.contains('high-intensity')
                ? 'busy'
                : c.contains('focus-mode') || c.contains('focused')
                  ? 'focus'
                  : c.contains('working')
                    ? 'working'
                    : 'idle';
    scene.dataset.artState = artState;
    scene.dataset.artEnvironment =
      artState === 'resting'
        ? 'rest'
        : artState === 'busy'
          ? 'active'
          : artState === 'working'
            ? 'work'
            : artState;
  };

  syncScene();
  new MutationObserver(syncScene).observe(scene, {
    attributes: true,
    attributeFilter: ['class', 'data-time', 'data-weather', 'data-monitors', 'data-world-scene'],
  });

  // Storybook Replay synchronization across all 9 activity categories & 3 time phases
  const replay = document.getElementById('replayScene');
  if (replay) {
    const bird = replay.querySelector('.replay-pelican img');
    const art = replay.querySelector('.replay-office-art');
    const timeEl = document.getElementById('replayTime');
    const catEl = document.getElementById('replayCategory');
    const updateReplay = () => {
      const tm = timeEl?.textContent || '00:00';
      const h = Number((tm.match(/\d{1,2}/) || ['0'])[0]);
      const phase = h >= 19 || h < 5 ? 'night' : h >= 17 ? 'dusk' : 'day';
      replay.dataset.artPhase = phase;
      if (art) {
        art.src =
          phase === 'night'
            ? '/assets/illustrations/office-night.webp'
            : phase === 'dusk'
              ? '/assets/illustrations/office-evening.webp'
              : '/assets/illustrations/office-day.webp';
      }
      const cls = replay.className || '';
      const c = (catEl?.textContent || '').toLowerCase();
      if (bird) {
        if (cls.includes('document') || /文档/.test(c)) {
          bird.src = '/assets/illustrations/state-document.webp';
        } else if (cls.includes('web') || /网页|检索/.test(c)) {
          bird.src = '/assets/illustrations/state-web.webp';
        } else if (cls.includes('excel') || cls.includes('ppt') || /excel|ppt/.test(c)) {
          bird.src = '/assets/illustrations/state-data.webp';
        } else if (cls.includes('wechat') || cls.includes('meeting') || /微信|会议/.test(c)) {
          bird.src = '/assets/illustrations/state-chat.webp';
        } else if (cls.includes('ai_coding') || /ai/.test(c)) {
          bird.src = '/assets/illustrations/state-deep-focus.webp';
        } else if (cls.includes('idle') || /休息|idle|待机|发呆|离开/.test(c)) {
          bird.src = '/assets/illustrations/pelican-resting.webp';
        } else {
          bird.src = '/assets/illustrations/state-productive.webp';
        }
      }
    };
    updateReplay();
    new MutationObserver(updateReplay).observe(replay, {
      attributes: true,
      attributeFilter: ['class'],
      subtree: true,
      childList: true,
      characterData: true,
    });
  }

  if (reduced) return;

  const t0 = performance.now();
  const ambientStep = () => {
    if (document.hidden) return;
    const t = (performance.now() - t0) / 1000;
    scene.style.setProperty('--v36d-cup', `${(Math.sin(t * 0.35 + 1.1) * 0.14).toFixed(2)}deg`);
    scene.style.setProperty('--v36d-cup-y', `${(-Math.max(0, Math.sin(t * 0.35 + 1.1)) * 0.25).toFixed(2)}px`);
  };

  window.setInterval(ambientStep, 180);
})();
