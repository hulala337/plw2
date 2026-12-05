(function () {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const MOODS = ['auto', 'working', 'slacking', 'resting'];
  let curMood = 'auto';
  let activeRemId = null;
  let lastKeysCount = null;
  let miniPinned = true;

  const fmtSec = (s) => {
    s = Math.max(0, Math.round(Number(s) || 0));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    return h ? `${h}h${String(m).padStart(2, '0')}m` : `${m}m`;
  };

  async function switchMode(mode) {
    try {
      const r = await fetch('/api/window/mode', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode }),
      });
      if (r.ok) {
        const d = await r.json();
        location.href = d.url || ('/' + mode);
        return;
      }
    } catch (_) {}
    location.href = mode === 'lite' ? '/lite' : '/workbench';
  }

  async function refreshMini() {
    try {
      const r = await fetch('/api/dashboard?range=today');
      if (!r.ok) return;
      const d = await r.json();
      const s = d.summary || {};
      const w = d.world || {};
      const scene = $('scene');
      curMood = w.mood_override || 'auto';

      const fired = d.reminders?.fired || w.fired_reminders || [];
      const hasAlert = fired.length > 0;
      const pState = hasAlert ? 'reminder_alert' : (w.pelican_state || 'working');

      ['working', 'focused', 'thinking', 'coffee', 'happy', 'greeting', 'slacking', 'resting', 'sleepy', 'tired', 'celebrating', 'reminder-alert'].forEach((c) => scene.classList.remove(c));
      scene.dataset.time = w.time_phase || 'day';
      scene.dataset.pelicanSkin = w.visual_pelican_skin || w.pelican || 'classic';
      scene.dataset.outfit = w.outfit || 'default';
      if (w.effect) scene.dataset.effect = w.effect;
      else delete scene.dataset.effect;

      if (window.PelicanAtmosphere) {
        window.PelicanAtmosphere.syncWearableAccessory(w.accessory);
        const curK = Number(s.keys || 0);
        if (lastKeysCount !== null && curK > lastKeysCount) {
          window.PelicanAtmosphere.notifyTyping(curK - lastKeysCount);
        }
        lastKeysCount = curK;
      }

      if (hasAlert) {
        scene.classList.add('reminder-alert');
        activeRemId = fired[0].id;
        $('miniStateText').textContent = '🔔 提醒响铃!';
        $('miniDot').className = 'mini-dot alert';
        $('miniAlertTitle').textContent = `🔔 ${fired[0].text}`;
        $('miniAlertBar').classList.remove('hidden');
        $('sceneBubble').classList.add('hidden');
      } else {
        activeRemId = null;
        $('miniAlertBar').classList.add('hidden');
        $('sceneBubble').classList.remove('hidden');
        if (pState === 'slacking' || w.work_state === 'slacking') {
          scene.classList.add('slacking');
          $('miniStateText').textContent = '🧋 快乐摸鱼';
          $('miniDot').className = 'mini-dot slacking';
          $('sceneBubble').textContent = '🐦 吸口珍珠奶茶放松一下～';
        } else if (pState === 'sleepy' || pState === 'resting' || w.work_state === 'resting') {
          scene.classList.add('resting');
          $('miniStateText').textContent = pState === 'sleepy' ? '🌙 夜深困倦' : '☾ 休息小憩';
          $('miniDot').className = 'mini-dot resting';
          $('sceneBubble').textContent = pState === 'sleepy' ? '🐦 夜深啦，早点休息哦～' : '🐦 趴桌垫打个盹，敲键即醒～';
        } else if (pState === 'coffee') {
          scene.classList.add('coffee');
          $('miniStateText').textContent = '☕ 咖啡慢享';
          $('miniDot').className = 'mini-dot resting';
          $('sceneBubble').textContent = '🐦 抿口热拿铁回回血～';
        } else if (pState === 'thinking') {
          scene.classList.add('thinking');
          $('miniStateText').textContent = '💭 深度思考';
          $('miniDot').className = 'mini-dot';
          $('sceneBubble').textContent = '🐦 推敲灵感中，马上就有好点子！';
        } else if (pState === 'tired') {
          scene.classList.add('tired');
          $('miniStateText').textContent = '☕ 略显疲惫';
          $('miniDot').className = 'mini-dot slacking';
          $('sceneBubble').textContent = '🐦 连续忙好久啦，活动下肩膀吧！';
        } else if (pState === 'celebrating' || pState === 'happy' || pState === 'greeting') {
          scene.classList.add('celebrating');
          $('miniStateText').textContent = pState === 'greeting' ? '👋 开工元气' : '🎉 状态超棒';
          $('miniDot').className = 'mini-dot';
          $('sceneBubble').textContent = pState === 'greeting' ? '🐦 新的一天陪你一起冲！' : '🐦 干得漂亮，继续保持节奏！';
        } else {
          scene.classList.add('working');
          $('miniStateText').textContent = w.ai_coding_active ? '🤖 AI 协同' : (pState === 'focused' ? '🔥 深度心流' : '⌨ 专注工作');
          $('miniDot').className = 'mini-dot';
          $('sceneBubble').textContent = `🐦 已敲 ${Number(s.keys || 0).toLocaleString()} 键，小翅膀同步陪跑中！`;
        }
      }

      $('miniWorkTime').textContent = fmtSec(s.active_seconds);
      $('miniKeys').textContent = Number(s.keys || 0).toLocaleString();
      if ($('miniMouseMeters')) {
        $('miniMouseMeters').textContent = `${Number(s.cursor_distance_m || 0).toFixed(1)}m`;
      }
      $('miniLv').textContent = `Lv.${d.lifetime?.level || 1}`;
    } catch (_) {}
  }

  async function ackMini(action) {
    if (!activeRemId) return;
    await fetch(`/api/reminders/${activeRemId}/ack`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, snooze_minutes: 5 }),
    });
    await refreshMini();
  }

  if ($('expandLiteBtn')) $('expandLiteBtn').onclick = () => void switchMode('lite');
  if ($('expandMainBtn')) $('expandMainBtn').onclick = () => void switchMode('workbench');
  if ($('miniPinBtn')) {
    $('miniPinBtn').onclick = async () => {
      const next = !miniPinned;
      const r = await fetch('/api/window/on-top', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ on_top: next }),
      });
      if (r.ok) {
        miniPinned = next;
        $('miniPinBtn').classList.toggle('active', miniPinned);
      }
    };
  }
  if ($('miniHideBtn')) {
    $('miniHideBtn').onclick = () => {
      void fetch('/api/window/hide', { method: 'POST' });
    };
  }
  const sceneEl = $('scene');
  if (sceneEl) {
    sceneEl.addEventListener('mousedown', (e) => {
      if (e.button !== 0) return;
      if (e.target.closest('button') || e.target.closest('.pelican-hit-zone') || e.target.closest('.mini-alert-bar')) return;
      void fetch('/api/window/start-drag', { method: 'POST' });
    });
  }
  const topbar = document.querySelector('.mini-topbar');
  if (topbar) {
    topbar.addEventListener('dblclick', (e) => {
      if (e.target.closest('button')) return;
      void switchMode('lite');
    });
  }
  $('miniAckBtn').onclick = () => void ackMini('dismiss');
  $('miniSnoozeBtn').onclick = () => void ackMini('snooze');
  if ($('miniBubbleBtn')) {
    const syncBubbleBtn = () => {
      if (window.PelicanAtmosphere) {
        $('miniBubbleBtn').classList.toggle('active', window.PelicanAtmosphere.getKeyBubbles());
      }
    };
    syncBubbleBtn();
    setTimeout(syncBubbleBtn, 120);
    $('miniBubbleBtn').onclick = () => {
      if (!window.PelicanAtmosphere) return;
      const next = !window.PelicanAtmosphere.getKeyBubbles();
      window.PelicanAtmosphere.setKeyBubbles(next);
      $('miniBubbleBtn').classList.toggle('active', next);
    };
  }
  $('miniMoodBtn').onclick = async () => {
    const next = MOODS[(MOODS.indexOf(curMood) + 1) % MOODS.length];
    await fetch('/api/pet/mood', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: next, duration_seconds: 90 }),
    });
    await refreshMini();
  };

  const sharedEs = typeof window.__pelicanGetEventSource === 'function'
    ? window.__pelicanGetEventSource()
    : (typeof EventSource !== 'undefined' && !location.search.includes('nosse=1') ? new EventSource('/api/events') : null);
  if (sharedEs) {
    ['tracker_tick', 'equipment', 'reminders', 'reminder_due', 'settings'].forEach((ev) =>
      sharedEs.addEventListener(ev, () => { if (!document.hidden) refreshMini(); })
    );
  }

  refreshMini();
  setInterval(() => { if (!document.hidden) refreshMini(); }, 8000);
})();
