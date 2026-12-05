(function () {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const MOODS = ['auto', 'working', 'slacking', 'resting'];
  let curMood = 'auto';
  let activeRemId = null;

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

      ['working', 'slacking', 'resting', 'tired', 'celebrating', 'reminder-alert'].forEach((c) => scene.classList.remove(c));
      scene.dataset.time = w.time_phase || 'day';
      scene.dataset.pelicanSkin = w.pelican || 'classic';
      if (w.effect) scene.dataset.effect = w.effect;
      else delete scene.dataset.effect;

      if (window.PelicanAtmosphere) {
        window.PelicanAtmosphere.syncWearableAccessory(w.accessory);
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
          $('miniStateText').textContent = '🐟 快乐摸鱼';
          $('miniDot').className = 'mini-dot slacking';
          $('sceneBubble').textContent = '🐦 吸口珍珠奶茶放松一下～';
        } else if (pState === 'resting' || w.work_state === 'resting') {
          scene.classList.add('resting');
          $('miniStateText').textContent = '☾ 休息小憩';
          $('miniDot').className = 'mini-dot resting';
          $('sceneBubble').textContent = '🐦 安静打个盹，敲键即醒～';
        } else {
          scene.classList.add('working');
          $('miniStateText').textContent = w.ai_coding_active ? '🤖 AI 协同' : '⌨ 专注工作';
          $('miniDot').className = 'mini-dot';
          $('sceneBubble').textContent = `🐦 今日已敲 ${Number(s.keys || 0).toLocaleString()} 键，继续加油！`;
        }
      }

      $('miniWorkTime').textContent = fmtSec(s.active_seconds);
      $('miniKeys').textContent = Number(s.keys || 0).toLocaleString();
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

  $('expandLiteBtn').onclick = () => void switchMode('lite');
  $('expandMainBtn').onclick = () => void switchMode('workbench');
  $('miniAckBtn').onclick = () => void ackMini('dismiss');
  $('miniSnoozeBtn').onclick = () => void ackMini('snooze');
  $('miniMoodBtn').onclick = async () => {
    const next = MOODS[(MOODS.indexOf(curMood) + 1) % MOODS.length];
    await fetch('/api/pet/mood', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: next, duration_seconds: 90 }),
    });
    await refreshMini();
  };

  if (typeof EventSource !== 'undefined' && !location.search.includes('nosse=1')) {
    try {
      const es = new EventSource('/api/events');
      ['tracker_tick', 'equipment', 'reminders', 'reminder_due'].forEach((ev) =>
        es.addEventListener(ev, () => { if (!document.hidden) refreshMini(); })
      );
    } catch (_) {}
  }

  refreshMini();
  setInterval(() => { if (!document.hidden) refreshMini(); }, 8000);
})();
