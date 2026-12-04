(function () {
  let pomoState = null;

  const FISH_META = {
    small_fry: { name: '银鳞小鱼', icon: '/assets/ui-art/catch-small_fry.webp', rare: false },
    silver_carp: { name: '白羽银鲳', icon: '/assets/ui-art/catch-silver_carp.webp', rare: false },
    salmon: { name: '琥珀三文鱼', icon: '/assets/ui-art/catch-salmon.webp', rare: false },
    lobster: { name: '深海红龙虾', icon: '/assets/ui-art/catch-lobster.webp', rare: true },
    golden_koi: { name: '黄金锦鲤', icon: '/assets/ui-art/catch-golden_koi.webp', rare: true },
    silver_feather_fish: { name: '银羽飞鱼', icon: '/assets/ui-art/catch-silver_feather_fish.webp', rare: true },
    deep_pearl: { name: '深海夜明珠', icon: '/assets/ui-art/catch-deep_pearl.webp', rare: true },
  };

  function fmtCountdown(sec) {
    const s = Math.max(0, Math.round(Number(sec) || 0));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  }

  function renderPomodoro(pomo) {
    if (!pomo) return;
    pomoState = pomo;
    const labelEl = document.getElementById('pomodoroPhaseLabel');
    const readoutEl = document.getElementById('pomodoroReadout');
    const doneEl = document.getElementById('pomodoroCompletedBadge');
    const stopBtn = document.getElementById('pomodoroStopBtn');

    if (doneEl) doneEl.textContent = `今日完成 ${pomo.completed_today || 0} 个`;
    if (stopBtn) stopBtn.disabled = !pomo.active;
    if (!pomo.active) {
      if (labelEl) labelEl.textContent = '🍅 专注番茄钟 · 待命';
      if (readoutEl) readoutEl.textContent = '25:00';
      return;
    }
    const phaseIcon = pomo.phase === 'break' ? '☕ 小憩恢复' : '🍅 专注进行中';
    if (labelEl) labelEl.textContent = `${phaseIcon} · ${pomo.label || ''}`;
    if (readoutEl) readoutEl.textContent = fmtCountdown(pomo.remaining_seconds);
  }

  async function feedCatchById(catchId) {
    if (!catchId) return;
    try {
      const r = await fetch('/api/pet/fishing/feed', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ catch_id: catchId, count: 1 }),
      });
      if (r.ok) {
        const d = await r.json();
        const meta = FISH_META[catchId] || { name: catchId };
        const notice = document.getElementById('petCatchNotice');
        if (notice) {
          notice.textContent = `😋 小鹈鹕美美享用了 1 条「${meta.name}」，获得 +${d.xp_gained || 12} XP 与 +${d.lucky_casts_added || 3} 次幸运抛竿加成！`;
        }
        window.playUiSound?.();
        window.refreshGrowthFromPet?.();
        await refreshPetFusion();
      }
    } catch (_) {}
  }

  function renderFishPouch(catches) {
    const strip = document.getElementById('petFishPouchStrip');
    if (!strip) return;
    const entries = Object.entries(catches || {}).filter(([, c]) => Number(c) > 0);
    if (!entries.length) {
      strip.innerHTML = '<span class="pouch-empty-hint">🪣 大喉囊鱼篓空空如也 —— 点击「🎣 工作室抛竿」或打开桌面伴侣出海试试运气吧！</span>';
      return;
    }
    strip.innerHTML = entries
      .map(([cid, count]) => {
        const meta = FISH_META[cid] || { name: cid, icon: '/assets/ui-art/catch-small_fry.webp', rare: false };
        return `<button type="button" class="fish-chip ${meta.rare ? 'rare' : ''}" data-feed-cid="${cid}" title="点击投喂 1 条 ${meta.name} (+12 XP / +3 幸运)">` +
          `<img src="${meta.icon}" alt="" draggable="false"><span>${meta.name}</span><em>×${count}</em></button>`;
      })
      .join('');
    strip.querySelectorAll('[data-feed-cid]').forEach((btn) => {
      btn.addEventListener('click', () => void feedCatchById(btn.dataset.feedCid));
    });
  }

  async function refreshPetFusion() {
    if (document.hidden) return;
    const panel = document.getElementById('petFusionPanel');
    if (!panel) return;
    try {
      const res = await fetch('/api/pet/status');
      if (!res.ok) return;
      const data = await res.json();
      const fishing = data.fishing || {};
      const companion = data.companion || {};

      const rodsEl = document.getElementById('petFishingRods');
      const progEl = document.getElementById('petFishingProgress');
      const luckyEl = document.getElementById('petLuckyCasts');
      const mcpEl = document.getElementById('petMcpBadge');
      const pouchEl = document.getElementById('petPouchCount');
      const srcEl = document.getElementById('inputSourceBadge');
      const feedBtn = document.getElementById('petFeedBtn');
      const castBtn = document.getElementById('petQuickCastBtn');

      const threshold = fishing.rod_threshold || 500;
      const toward = fishing.keys_toward_rod || 0;
      const rods = Number(fishing.rods_available ?? 0);
      const catches = fishing.catches || {};
      const totalFish = Object.values(catches).reduce((acc, v) => acc + (Number(v) || 0), 0);

      if (rodsEl) rodsEl.textContent = String(rods);
      if (progEl) progEl.textContent = `${toward} / ${threshold} 键`;
      if (luckyEl) luckyEl.textContent = `${fishing.lucky_casts ?? 0} 次`;
      if (pouchEl) pouchEl.textContent = `${totalFish} 条`;
      if (castBtn) castBtn.disabled = rods <= 0;

      if (srcEl) {
        srcEl.textContent =
          data.input_source === 'pelican_pet'
            ? '采集源: 桌宠单源直连 (已挂起重复钩子)'
            : '采集源: Python 本地钩子';
      }
      if (mcpEl) {
        if (companion.privacy_active) {
          mcpEl.textContent = '🔒 密码防偷窥遮眼中';
        } else if (companion.agent_status && companion.agent_status !== 'idle') {
          mcpEl.textContent = `🤖 AI 伴侣: ${companion.agent_status}`;
        } else {
          mcpEl.textContent = `🦤 桌宠就绪 (${data.pelican?.name || '基础鹈鹕'})`;
        }
      }
      if (feedBtn) {
        feedBtn.disabled = totalFish <= 0;
        feedBtn.dataset.firstCatch = Object.keys(catches).find((k) => Number(catches[k]) > 0) || '';
      }
      renderFishPouch(catches);
      if (data.pomodoro) {
        renderPomodoro(data.pomodoro);
      }
    } catch (_) {
      // Non-fatal
    }
  }

  async function startPomodoro(minutes, phase, label) {
    try {
      const r = await fetch('/api/pomodoro/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ minutes, phase, label }),
      });
      if (r.ok) renderPomodoro(await r.json());
    } catch (_) {}
  }

  document.addEventListener('DOMContentLoaded', () => {
    const launchBtn = document.getElementById('petLaunchBtn');
    if (launchBtn) {
      launchBtn.addEventListener('click', async () => {
        try {
          const r = await fetch('/api/pet/launch', { method: 'POST' });
          const d = await r.json();
          const badge = document.getElementById('petMcpBadge');
          if (badge) {
            badge.textContent = d.ok ? `🚀 已启动 ${d.launched}` : d.message || '请先编译 desktop-pet';
          }
        } catch (_) {}
      });
    }

    const castBtn = document.getElementById('petQuickCastBtn');
    if (castBtn) {
      castBtn.addEventListener('click', async () => {
        castBtn.disabled = true;
        try {
          const r = await fetch('/api/pet/fishing/cast', { method: 'POST' });
          const d = await r.json();
          const notice = document.getElementById('petCatchNotice');
          if (r.ok && d.ok) {
            const unlockMsg =
              d.newly_unlocked && d.newly_unlocked.length
                ? ` 🎉 并跨级解锁了珍稀藏品：${d.newly_unlocked.map((u) => u.item_id).join('、')}！`
                : '';
            if (notice) {
              notice.textContent = `${d.rare ? '✨ 稀有收获！' : '🎣 抛竿成功！'} 钓起了「${d.catch_name || d.catch_id}」(+${d.xp_gained} XP)${unlockMsg}`;
            }
            window.playUiSound?.();
            window.refreshGrowthFromPet?.();
          } else if (notice) {
            notice.textContent = d?.error?.message || '鱼竿不足，敲击键盘满 500 次即可再获 1 根鱼竿！';
          }
        } catch (_) {}
        await refreshPetFusion();
      });
    }

    const feedBtn = document.getElementById('petFeedBtn');
    if (feedBtn) {
      feedBtn.addEventListener('click', () => {
        void feedCatchById(feedBtn.dataset.firstCatch);
      });
    }

    document.getElementById('pomodoroStart25')?.addEventListener('click', () => startPomodoro(25, 'focus', '25m 番茄冲刺'));
    document.getElementById('pomodoroStart45')?.addEventListener('click', () => startPomodoro(45, 'focus', '45m 深度心流'));
    document.getElementById('pomodoroBreak5')?.addEventListener('click', () => startPomodoro(5, 'break', '5m 起身小憩'));
    document.getElementById('pomodoroStopBtn')?.addEventListener('click', async () => {
      try {
        const r = await fetch('/api/pomodoro/stop', { method: 'POST' });
        if (r.ok) renderPomodoro(await r.json());
      } catch (_) {}
    });

    window.addEventListener('pelican-sse-pet', refreshPetFusion);
    window.addEventListener('pelican-sse-pomodoro', (ev) => renderPomodoro(ev.detail));

    window.setInterval(() => {
      if (document.hidden || !pomoState || !pomoState.active) return;
      if (pomoState.remaining_seconds > 0) {
        pomoState.remaining_seconds -= 1;
        renderPomodoro(pomoState);
      } else {
        void refreshPetFusion();
      }
    }, 1000);

    refreshPetFusion();
    window.setInterval(() => {
      if (!document.hidden && !window.state?.sseConnected) {
        void refreshPetFusion();
      }
    }, 15000);
  });
})();
