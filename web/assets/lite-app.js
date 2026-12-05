const CAT = {
  document: ['文档编辑', '#38bdf8'],
  web: ['网页检索', '#34d399'],
  excel: ['Excel', '#4ade80'],
  ppt: ['PPT', '#fb923c'],
  ai_coding: ['AI 协同', '#818cf8'],
  wechat: ['沟通', '#c084fc'],
  meeting: ['会议', '#f87171'],
  slacking: ['摸鱼休闲', '#fbbf24'],
  focus: ['专注工作', '#60a5fa'],
  idle: ['休息离开', '#64748b'],
};

const ITEM_ICONS = {
  green_plant: '🌿 植物', lamp: '💡 台灯', coffee_machine: '☕ 咖啡机', sticky_notes: '🗒️ 彩色便签',
  succulent_trio: '🪴 多肉组', pomodoro_clock: '🍅 番茄钟', fish_tank: '🐠 生态鱼缸',
  pourover_carafe: '🫖 手冲壶', sprout_planter: '🌱 新芽盆栽', bookshelf: '📚 参考书摞',
  nautical_globe: '🌍 地球仪', vinyl_player: '💿 黑胶唱机', coral_aquarium: '🪸 珊瑚缸',
  deep_pearl_shell: '🦪 夜明珠贝', feather_quill: '🪶 白羽纪念瓶', golden_rod_trophy: '🏆 黄金鱼竿杯',
  office: '基础工作室', dual_monitor_office: '双屏工作室', rainy_cafe_office: '听雨咖啡窗台',
  sunset_office: '黄昏工作室', cozy_library_office: '暖木书屋', ocean_deck_office: '海景甲板',
  snowy_chalet_office: '雪霁暖窗', aurora_night_office: '极光夜航', misty_harbor_office: '晨雾海湾',
  classic: '基础鹈鹕', coffee_pelican: '咖啡鹈鹕', raincoat_pelican: '听雨风衣鹈鹕',
  explorer_pelican: '探索侦探鹈鹕', scholar_pelican: '书屋学者鹈鹕', captain_pelican: '航海船长鹈鹕',
  starlight_pelican: '极光星航鹈鹕', champion_pelican: '星耀庆典鹈鹕',
  default: '👕 基础卫衣', coffee_outfit: '🧑‍🍳 咖啡围裙', rain_poncho: '🧥 暖黄雨衣',
  explorer_vest: '🕵️ 探索风衣', scholar_cardigan: '🧶 学院开衫', captain_coat: '⚓ 船长卫衣',
  starlight_hoodie: '🌌 星图卫衣', champion_hoodie: '🎉 庆典礼服',
  aviator_glasses: '👓 金丝眼镜', headphones: '🎧 降噪耳机', warm_scarf: '🧣 暖橙围巾',
  sailor_hat: '🧢 航海船长帽', golden_crown: '👑 黄金王冠', feather_brooch: '🪶 银羽徽章',
  warm_sunbeams: '🌤️ 晨光光束', focus_sparkles: '✨ 专注星光', sea_breeze_bubbles: '🫧 海风气泡',
  lofi_notes: '🎵 轻音音符', snow_flurry: '❄️ 瑞雪粒子', aurora_glow: '🌌 极光流萤',
};

const ITEM_THUMBS = {
  office: '/assets/illustrations/office-day.webp',
  dual_monitor_office: '/assets/illustrations/office-hero-master.webp',
  rainy_cafe_office: '/assets/illustrations/scene-rainy-cafe-v36.webp',
  sunset_office: '/assets/illustrations/scene-sunset-golden.webp',
  cozy_library_office: '/assets/illustrations/scene-cozy-library-v36.webp',
  ocean_deck_office: '/assets/illustrations/scene-ocean-deck-v36.webp',
  snowy_chalet_office: '/assets/illustrations/scene-snowy-chalet.webp',
  aurora_night_office: '/assets/illustrations/scene-aurora-night-v36.webp',
  misty_harbor_office: '/assets/illustrations/scene-misty-harbor.webp',
  classic: '/assets/illustrations/pelican-working.webp',
  coffee_pelican: '/assets/illustrations/pelican-skin-coffee.webp',
  raincoat_pelican: '/assets/illustrations/pelican-skin-raincoat.webp',
  explorer_pelican: '/assets/illustrations/pelican-skin-explorer.webp',
  scholar_pelican: '/assets/illustrations/pelican-skin-scholar.webp',
  captain_pelican: '/assets/illustrations/pelican-skin-captain.webp',
  starlight_pelican: '/assets/illustrations/pelican-skin-starlight.webp',
  champion_pelican: '/assets/illustrations/pelican-skin-champion.webp',
  green_plant: '/assets/illustrations/prop-green-plant.webp',
  lamp: '/assets/illustrations/prop-desk-lamp.webp',
  coffee_machine: '/assets/illustrations/prop-coffee-station.webp',
  sticky_notes: '/assets/illustrations/prop-sticky-notes.webp',
  succulent_trio: '/assets/illustrations/prop-succulent-trio.webp',
  pomodoro_clock: '/assets/illustrations/prop-pomodoro-clock.webp',
  fish_tank: '/assets/illustrations/prop-fish-tank.webp',
  pourover_carafe: '/assets/illustrations/prop-pourover-carafe.webp',
  sprout_planter: '/assets/illustrations/prop-sprout-planter.webp',
  bookshelf: '/assets/illustrations/prop-bookshelf.webp',
  nautical_globe: '/assets/illustrations/prop-nautical-globe.webp',
  vinyl_player: '/assets/illustrations/prop-vinyl-player.webp',
  coral_aquarium: '/assets/illustrations/prop-coral-aquarium.webp',
  deep_pearl_shell: '/assets/illustrations/prop-deep-pearl.webp',
  feather_quill: '/assets/illustrations/prop-feather-quill.webp',
  golden_rod_trophy: '/assets/illustrations/prop-golden-rod.webp',
  aviator_glasses: '/assets/ui-art/acc-aviator_glasses.webp',
  headphones: '/assets/ui-art/acc-headphones.webp',
  warm_scarf: '/assets/ui-art/acc-warm_scarf.webp',
  sailor_hat: '/assets/ui-art/acc-sailor_hat.webp',
  golden_crown: '/assets/ui-art/acc-golden_crown.webp',
  feather_brooch: '/assets/ui-art/acc-feather_brooch.webp',
};

const ACH_MEDALS = {
  first_session: '/assets/ui-art/medal-first.webp',
  ten_hours: '/assets/ui-art/medal-focus.webp',
  hundred_hours: '/assets/ui-art/medal-trophy.webp',
  multi_monitor: '/assets/ui-art/medal-crown.webp',
  seven_day_streak: '/assets/ui-art/medal-streak.webp',
  first_catch: '/assets/ui-art/medal-growth.webp',
  master_angler: '/assets/ui-art/medal-trophy.webp',
  pouch_gourmet: '/assets/ui-art/medal-check.webp',
  first_pomodoro: '/assets/ui-art/medal-focus.webp',
  ai_pair_coder: '/assets/ui-art/medal-growth.webp',
  todo_finisher: '/assets/ui-art/medal-check.webp',
  collector_legend: '/assets/ui-art/medal-crown.webp',
};

const WEATHER_ART = {
  clear: '/assets/ui-art/weather-clear.webp',
  cloud: '/assets/ui-art/weather-cloud.webp',
  rain: '/assets/ui-art/weather-rain.webp',
  snow: '/assets/ui-art/weather-snow.webp',
  storm: '/assets/ui-art/weather-storm.webp',
  mist: '/assets/ui-art/weather-fog.webp',
};

const FISH_META = {
  small_fry: { name: '银鳞小鱼', icon: '/assets/ui-art/catch-small_fry.webp', rare: false },
  silver_carp: { name: '白羽银鲳', icon: '/assets/ui-art/catch-silver_carp.webp', rare: false },
  salmon: { name: '琥珀三文鱼', icon: '/assets/ui-art/catch-salmon.webp', rare: false },
  lobster: { name: '深海红龙虾', icon: '/assets/ui-art/catch-lobster.webp', rare: true },
  golden_koi: { name: '黄金锦鲤', icon: '/assets/ui-art/catch-golden_koi.webp', rare: true },
  silver_feather_fish: { name: '银羽飞鱼', icon: '/assets/ui-art/catch-silver_feather_fish.webp', rare: true },
  deep_pearl: { name: '深海夜明珠', icon: '/assets/ui-art/catch-deep_pearl.webp', rare: true },
};

const SLIDE_TITLES = ['实时脉搏', '24h 行为光谱', '节奏与分布', '成长与鱼篓', '定时提醒'];
const MOOD_CYCLE = ['auto', 'working', 'slacking', 'resting'];

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s || '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmtSec = (s) => {
  s = Math.max(0, Math.round(Number(s) || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return h ? `${h}h ${String(m).padStart(2, '0')}m` : `${m}m`;
};
const fmtCountdown = (sec) => {
  const s = Math.max(0, Math.round(Number(sec) || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  return h > 0
    ? `${h}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`
    : `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
};
const fmtNum = (n) => Number(n || 0).toLocaleString('en-US');

const state = {
  data: null,
  growth: null,
  fishing: null,
  tags: [],
  reminders: { fired: [], pending: [] },
  pomo: null,
  slideIndex: 0,
  autoCycle: true,
  monitorHovered: false,
  selectedTagColor: 'yellow',
  tagGroupFilter: 'all',
  editingTagId: null,
  exportRange: 'today',
  remPreset: { sec: null, min: 15 },
  weatherEnabled: true,
  soundsEnabled: true,
  windowOnTop: false,
  sseConnected: false,
  lastKeysCount: null,
  lastMousePx: null,
  lastAlertChimeId: null,
  lastTopKeysAt: 0,
  bubbleHoldUntil: 0,
  weatherController: null,
};
window.state = state;

function showTransientBubble(text, durationMs = 4500) {
  const el = $('sceneBubble');
  if (!el) return;
  if ((state.reminders?.fired || []).length > 0) return;
  el.textContent = text;
  state.bubbleHoldUntil = Date.now() + durationMs;
}
window.showStudioBubble = showTransientBubble;

/* -------------------------------------------------------------------------
 * 1. Clock & Sound Effects (Cheerful Chime & Soft Click)
 * ------------------------------------------------------------------------- */
function updateClock() {
  if (document.hidden) return;
  const d = new Date();
  const hm = d.toLocaleTimeString('zh-CN', { hour12: false, hour: '2-digit', minute: '2-digit' });
  const hms = d.toLocaleTimeString('zh-CN', { hour12: false });
  $('clock').textContent = hms;
  $('monMiniClock').textContent = hm;
  $('date').textContent = d.toLocaleDateString('zh-CN', { month: 'short', day: 'numeric', weekday: 'short' });
}
setInterval(updateClock, 1000);
updateClock();

function playTone(kind = 'tap') {
  if (!state.soundsEnabled) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = kind === 'alert' ? [659.25, 880, 1046.5, 1318.5] : kind === 'chirp' ? [880, 1174.66, 1396.9] : [784, 1046.5];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = kind === 'alert' ? 'triangle' : 'sine';
      osc.frequency.value = freq;
      const t0 = ctx.currentTime + idx * 0.11;
      gain.gain.setValueAtTime(0.055, t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.23);
      if (idx === notes.length - 1) osc.onended = () => ctx.close();
    });
  } catch (_) {}
}
window.playStudioChirp = () => playTone('chirp');

/* -------------------------------------------------------------------------
 * 2. Desk Computer Monitor Channel Switcher (Auto-Carousel & Manual)
 * ------------------------------------------------------------------------- */
function setMonitorSlide(idx, manual = false) {
  const hasAlert = (state.reminders?.fired || []).length > 0;
  if (hasAlert) idx = 4; // Lock onto Reminder Alert screen while a reminder is ringing!
  state.slideIndex = ((idx % 5) + 5) % 5;
  if (manual && !hasAlert) {
    state.autoCycle = false;
    syncAutoCycleBtn();
  }
  document.querySelectorAll('.mon-slide').forEach((el) => {
    el.classList.toggle('active', Number(el.dataset.slide) === state.slideIndex);
  });
  document.querySelectorAll('#monDots i').forEach((dot) => {
    dot.classList.toggle('active', Number(dot.dataset.dot) === state.slideIndex);
  });
  $('monScreenTitle').textContent = hasAlert ? '🔔 紧急提醒' : SLIDE_TITLES[state.slideIndex];
  if (state.slideIndex === 2) {
    void refreshTopKeys(false);
  }
}

function syncAutoCycleBtn() {
  const btn = $('monAutoBtn');
  btn.classList.toggle('active', state.autoCycle);
  btn.textContent = state.autoCycle ? '⟳ 自动' : '📌 锁定';
}

setInterval(() => {
  if (document.hidden || !state.autoCycle || state.monitorHovered) return;
  if ((state.reminders?.fired || []).length > 0) return;
  setMonitorSlide(state.slideIndex + 1, false);
}, 7500);

/* -------------------------------------------------------------------------
 * 3. Pelican Protagonist, Environment & Desk Monitor Rendering
 * ------------------------------------------------------------------------- */
function renderStudioWorld() {
  const d = state.data || {};
  const s = d.summary || {};
  const w = d.world || {};
  const scene = $('scene');

  // Fallback typing rig impulse only when live SSE stream is disconnected
  const curKeys = Number(s.keys || 0);
  if (state.lastKeysCount !== null && curKeys > state.lastKeysCount && !state.sseConnected) {
    if (window.PelicanAtmosphere) {
      window.PelicanAtmosphere.notifyTyping(curKeys - state.lastKeysCount);
    }
  }
  state.lastKeysCount = curKeys;
  state.lastMousePx = Number(s.cursor_distance_px || 0);

  const firedList = state.reminders?.fired || w.fired_reminders || [];
  const hasAlert = firedList.length > 0;
  const pState = hasAlert ? 'reminder_alert' : (w.pelican_state || 'working');
  const timePhase = w.time_phase || 'day';

  ['working', 'focused', 'thinking', 'coffee', 'happy', 'greeting', 'slacking', 'resting', 'sleepy', 'tired', 'celebrating', 'reminder-alert', 'scene-dual', 'scene-sunset'].forEach((c) =>
    scene.classList.remove(c)
  );

  let stateText = '专注工作中';
  let bubbleText = '🐦 保持节奏，敲击的每一行都有收获！';
  let emoteHtml = '';
  let dotCls = 'state-dot';
  let bannerCls = 'mon-status-banner';

  if (hasAlert) {
    scene.classList.add('reminder-alert');
    const topAlert = firedList[0];
    stateText = '🔔 提醒响铃中！';
    bubbleText = `🔔 叮铃铃！快看办公桌电脑屏幕：「${topAlert.text}」！`;
    emoteHtml = '🔔 ❗ ✨';
    dotCls = 'state-dot alert';
    if (state.lastAlertChimeId !== topAlert.id) {
      state.lastAlertChimeId = topAlert.id;
      playTone('alert');
    }
    setMonitorSlide(4, false);
  } else if (pState === 'slacking' || w.work_state === 'slacking') {
    scene.classList.add('slacking');
    stateText = '🐟 快乐摸鱼中';
    bubbleText = '🐦 嘘…喝口珍珠奶茶喘口气，劳逸结合才持久～';
    emoteHtml = '🐟 🧋';
    dotCls = 'state-dot slacking';
    bannerCls = 'mon-status-banner slacking';
  } else if (pState === 'celebrating') {
    scene.classList.add('celebrating');
    stateText = '🎉 打卡欢呼中';
    bubbleText = '🐦 干得漂亮！又完成了一件事！';
    emoteHtml = '✨ 🎉';
  } else if (pState === 'happy') {
    scene.classList.add('happy');
    stateText = '🌟 心情雀跃';
    bubbleText = '🐦 收获满满！大喉囊鼓鼓的感觉超棒～';
    emoteHtml = '💛 ✨';
  } else if (pState === 'greeting') {
    scene.classList.add('greeting');
    stateText = '👋 开工问好';
    bubbleText = '🐦 早安开工！今天我也在工位陪你一起冲！';
    emoteHtml = '👋 ☀️';
  } else if (pState === 'coffee') {
    scene.classList.add('coffee');
    stateText = '☕ 咖啡慢享';
    bubbleText = '🐦 刚忙完一阵，抿口热手冲咖啡暖暖神吧～';
    emoteHtml = '☕ ✨';
    dotCls = 'state-dot resting';
  } else if (pState === 'thinking') {
    scene.classList.add('thinking');
    stateText = '💭 深度思考中';
    bubbleText = '🐦 嗯…正在推敲思路，好点子马上浮现！';
    emoteHtml = '💭 💡';
  } else if (pState === 'tired') {
    scene.classList.add('tired');
    stateText = '☕ 略显疲惫';
    bubbleText = '🐦 今天已经连续奋战很久啦，起身望望窗外吧？';
    emoteHtml = '💦 ☕';
    dotCls = 'state-dot slacking';
  } else if (pState === 'sleepy') {
    scene.classList.add('sleepy');
    stateText = '🌙 夜深困倦';
    bubbleText = '🐦 夜深啦…小鹈鹕眼皮打架中，早点休息哦～';
    emoteHtml = '💤 🌙';
    dotCls = 'state-dot resting';
    bannerCls = 'mon-status-banner resting';
  } else if (pState === 'resting' || w.work_state === 'resting') {
    scene.classList.add('resting');
    stateText = '☾ 休息充电中';
    bubbleText = '🐦 安静小憩一会儿，随时等你敲键盘唤醒我～';
    emoteHtml = '💤 ☾';
    dotCls = 'state-dot resting';
    bannerCls = 'mon-status-banner resting';
  } else if (pState === 'focused') {
    scene.classList.add('focused');
    scene.classList.add('working');
    const focusSec = d.active_session?.live_seconds || 0;
    stateText = w.ai_coding_active ? '🤖 AI 深度心流' : '🔥 深度心流中';
    bubbleText = focusSec > 60 ? `🐦 已沉浸心流 ${fmtSec(focusSec)}，效率拉满！` : '🐦 思绪高度集中，进入心流节奏！';
    emoteHtml = '🔥 ✨';
  } else {
    scene.classList.add('working');
    const focusSec = d.active_session?.live_seconds || 0;
    stateText = w.ai_coding_active ? '🤖 AI 协同编码中' : '⌨ 专注工作中';
    bubbleText = focusSec > 60 ? `🐦 已连续专注 ${fmtSec(focusSec)}，手感火热！` : '🐦 小鹈鹕正在陪你认真推进工作！';
    emoteHtml = w.ai_coding_active ? '🤖 ⚡' : '✨';
  }

  if (w.mood_override && w.mood_override !== 'auto' && !hasAlert) {
    stateText += ' (预览)';
  }

  if (w.scene === 'dual_monitor_office') scene.classList.add('scene-dual');
  if (w.scene === 'sunset_office') scene.classList.add('scene-sunset');
  scene.dataset.worldScene = w.scene || 'office';
  scene.dataset.pelicanSkin = w.visual_pelican_skin || w.pelican || 'classic';
  scene.dataset.outfit = w.outfit || 'default';
  scene.dataset.time = timePhase;
  const sceneWeather = (w.scene_weather && w.scene_weather !== 'clear') ? w.scene_weather : (state.realWeatherKind || '');
  if (sceneWeather) scene.dataset.weather = sceneWeather;
  else delete scene.dataset.weather;
  scene.dataset.monitors = String(Math.min(3, Math.max(1, Number(w.display_count || d.display?.count || 1))));
  if (w.effect) scene.dataset.effect = w.effect;
  else delete scene.dataset.effect;

  // Sync 16 Studio Decorations (wearable sailor_hat stays on Pelican's head, never cloned onto desk)
  const eqDecors = new Set(w.decorations || []);
  document.querySelectorAll('#equippedDecorLayer [data-decor-id]').forEach((img) => {
    img.classList.toggle('is-equipped', eqDecors.has(img.dataset.decorId));
  });

  const accBadge = $('sceneAccessoryBadge');
  if (w.accessory) {
    accBadge.textContent = ITEM_ICONS[w.accessory] || w.accessory;
    accBadge.classList.remove('hidden');
  } else {
    accBadge.classList.add('hidden');
  }
  if (window.PelicanAtmosphere) {
    window.PelicanAtmosphere.syncWearableAccessory(w.accessory);
  }

  state.windowOnTop = Boolean(w.window_on_top);
  $('pinWindowBtn').classList.toggle('active', state.windowOnTop);

  $('pelicanState').textContent = stateText;
  $('stateDot').className = dotCls;
  if (hasAlert || Date.now() >= state.bubbleHoldUntil) {
    $('sceneBubble').textContent = bubbleText;
  }
  $('petEmoteFx').textContent = emoteHtml;

  const monBanner = $('monLiveBanner');
  monBanner.className = bannerCls;
  monBanner.textContent = stateText;
}

function renderDeskMonitorData() {
  const d = state.data || {};
  const s = d.summary || {};
  const w = d.world || {};

  // Slide 0: Live KPIs (calibrated 96-DPI px + physical meters + cross-screen switches)
  $('monActiveTime').textContent = fmtSec(s.active_seconds);
  $('monSlackingTime').textContent = fmtSec(w.slacking_seconds_today || 0);
  $('monKeys').textContent = fmtNum(s.keys);
  const physM = Number(s.cursor_distance_m || 0);
  const physTag = physM >= 0.05 ? ` (${physM.toFixed(1)}m)` : '';
  $('monMousePx').textContent = fmtNum(Math.round(s.cursor_distance_px || 0)) + ' px' + physTag;
  $('monCharsInfo').textContent = `输入 ${fmtNum(s.text_chars)} 字`;
  const ops = (s.keys || 0) + (s.left_click || 0) + (s.right_click || 0) + (s.middle_click || 0) + (s.scroll_events || 0);
  const sw = Number(s.monitor_switches || 0);
  $('monOpsInfo').textContent = sw > 0 ? `操作 ${fmtNum(ops)} 次 · 跨屏 ${fmtNum(sw)} 次` : `总操作 ${fmtNum(ops)} 次`;

  // Slide 1: 24h Spectrum & Pomodoro
  $('monFocusLive').textContent = d.active_session ? `专注 ${fmtSec(d.active_session.live_seconds)}` : `最长 ${fmtSec(d.longest_focus_seconds)}`;
  const tl = d.timeline || [];
  $('monSpectrum').innerHTML = tl
    .map((x) => {
      const dt = new Date(x.slice_start.replace(' ', 'T'));
      const min = dt.getHours() * 60 + dt.getMinutes();
      const left = ((min / 1440) * 100).toFixed(2);
      const width = Math.max(0.45, (x.seconds / 86400) * 100).toFixed(2);
      const color = CAT[x.category]?.[1] || '#60a5fa';
      return `<i class="mon-spec-seg" style="left:${left}%;width:${width}%;background:${color}"></i>`;
    })
    .join('');

  if (d.pomodoro) renderPomodoroState(d.pomodoro);

  // Slide 2: Category Bars & 7-Day Sparkbars
  $('monRhythmScore').textContent = `节奏 ${d.rhythm || 0}/100`;
  const apps = (d.apps || []).filter((x) => x.seconds > 0 && x.category !== 'idle').slice(0, 3);
  const maxCat = Math.max(...apps.map((x) => x.seconds), 1);
  $('monCatBars').innerHTML = apps.length
    ? apps
        .map((x) => {
          const meta = CAT[x.category] || [x.category, '#38bdf8'];
          const pct = Math.round((x.seconds / maxCat) * 100);
          return `<div class="mon-cat-row"><span>${esc(meta[0])}</span><div class="mon-cat-bar"><i style="width:${pct}%;background:${meta[1]}"></i></div><b>${fmtSec(x.seconds)}</b></div>`;
        })
        .join('')
    : '<div style="font-size:9px;color:#64748b;">敲击键鼠后自动生成工作/摸鱼类型占比</div>';

  const days = (d.days || []).slice(-7);
  const maxDay = Math.max(...days.map((x) => x.active_seconds || 0), 1);
  $('monWeekBars').innerHTML = days
    .map((x) => {
      const h = Math.max(8, Math.round(((x.active_seconds || 0) / maxDay) * 100));
      return `<div class="mon-wcol"><i style="height:${h}%"></i><small>${esc(x.day.slice(8))}</small></div>`;
    })
    .join('');

  // Dual-monitor secondary wing readout
  const lv = d.lifetime?.level || 1;
  const xp = d.lifetime?.xp || 0;
  $('secScreenStat').textContent = `Lv.${lv} · ${fmtNum(xp)} XP`;
  $('secScreenSub').textContent = `连胜 ${d.streak || 0} 天 · ${d.display?.count || 1} 屏`;
}

function renderPomodoroState(pomo) {
  if (!pomo) return;
  state.pomo = pomo;
  if (!pomo.active) {
    $('monPomoReadout').textContent = `🍅 待命 (今日${pomo.completed_today || 0})`;
  } else {
    const icon = pomo.phase === 'break' ? '☕' : '🍅';
    $('monPomoReadout').textContent = `${icon} ${fmtCountdown(pomo.remaining_seconds)}`;
  }
}

/* -------------------------------------------------------------------------
 * 4. Sticky Note Wall Stickers (Instant Pop + Hover Zoom + Drag-to-Move!)
 * ------------------------------------------------------------------------- */
function resetTagEditor() {
  state.editingTagId = null;
  $('tagPopoverTitle').textContent = '🏷️ 新增办公贴纸标签';
  $('tagSubmitBtn').textContent = '贴上去';
  $('tagCancelEditBtn').classList.add('hidden');
  $('tagInput').value = '';
}

function openTagEditor(tag) {
  state.editingTagId = tag.id;
  $('tagPopoverTitle').textContent = '✏️ 编辑办公贴纸标签';
  $('tagSubmitBtn').textContent = '保存修改';
  $('tagCancelEditBtn').classList.remove('hidden');
  $('tagInput').value = tag.text || '';
  $('tagGroupSelect').value = tag.group_name || '灵感';
  state.selectedTagColor = tag.color || 'yellow';
  document.querySelectorAll('#tagColorSwatches .swatch').forEach((x) => {
    x.classList.toggle('active', x.dataset.color === state.selectedTagColor);
  });
  ['reminderPopover', 'wardrobeDrawer', 'settingsPopover'].forEach((id) => $(id).classList.add('hidden'));
  $('tagPopover').classList.remove('hidden');
  $('tagInput').focus();
}

function renderStickers(tags) {
  state.tags = tags || [];
  $('tagCountBadge').textContent = String(state.tags.length);
  const visibleTags = state.tagGroupFilter === 'all'
    ? state.tags
    : state.tags.filter((t) => (t.group_name || '灵感') === state.tagGroupFilter);
  const wall = $('stickerWall');
  wall.innerHTML = visibleTags
    .map((t) => {
      const edgeCls = t.pos_x > 76 ? 'edge-right' : t.pos_x < 22 ? 'edge-left' : '';
      const timeShort = (t.created_at || '').slice(5, 16).replace('T', ' ');
      const grp = esc(t.group_name || '灵感');
      return (
        `<div class="studio-sticker ${esc(t.color || 'yellow')} ${t.done ? 'done' : ''} ${edgeCls}" ` +
        `data-tag-id="${t.id}" style="left:${t.pos_x}%;top:${t.pos_y}%;--tilt:${t.tilt || -2}deg;">` +
        `<div class="sticker-text"><b>[${grp}]</b> ${esc(t.text)}</div>` +
        `<div class="sticker-foot"><span>${esc(timeShort)}</span>` +
        `<div class="sticker-actions">` +
        `<button type="button" data-tag-edit="${t.id}" title="编辑内容与颜色">✎</button>` +
        `<button type="button" data-tag-rem="${t.id}" title="15分钟后提醒我">⏰</button>` +
        `<button type="button" data-tag-toggle="${t.id}" data-done="${t.done ? '1' : '0'}" title="${t.done ? '恢复未完成' : '标记完成'}">${t.done ? '↺' : '✓'}</button>` +
        `<button type="button" data-tag-del="${t.id}" title="撕掉贴纸">×</button>` +
        `</div></div></div>`
      );
    })
    .join('');

  wall.querySelectorAll('[data-tag-edit]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const target = state.tags.find((x) => String(x.id) === String(btn.dataset.tagEdit));
      if (target) openTagEditor(target);
    });
  });

  wall.querySelectorAll('[data-tag-toggle]').forEach((btn) => {
    btn.addEventListener('click', async (e) => {
      e.stopPropagation();
      const id = btn.dataset.tagToggle;
      const done = btn.dataset.done !== '1';
      const r = await fetch(`/api/tags/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ done }),
      });
      if (r.ok) {
        playTone('tap');
        const res = await r.json();
        renderStickers(res.items);
        refreshGrowth();
      }
    });
  });

  wall.querySelectorAll('[data-tag-del]').forEach((btn) => {
    btn.addEventListener('click', async (e) => {
      e.stopPropagation();
      const r = await fetch(`/api/tags/${btn.dataset.tagDel}`, { method: 'DELETE' });
      if (r.ok) {
        const res = await r.json();
        renderStickers(res.items);
      }
    });
  });

  wall.querySelectorAll('[data-tag-rem]').forEach((btn) => {
    btn.addEventListener('click', async (e) => {
      e.stopPropagation();
      const r = await fetch(`/api/tags/${btn.dataset.tagRem}/convert`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ target: 'reminder', minutes_from_now: 15 }),
      });
      if (r.ok) {
        playTone('tap');
        const res = await r.json();
        renderReminders(res);
        setMonitorSlide(4, false);
        showTransientBubble('🐦 已把这张贴纸转成定时提醒啦！到点我会在电脑屏幕叫你～', 4800);
      }
    });
  });

  // Drag sticker anywhere inside the office studio (live edge-class sync + grabbing cursor)!
  wall.querySelectorAll('.studio-sticker').forEach((card) => {
    let dragging = false;
    let moved = false;
    card.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button')) return;
      dragging = true;
      moved = false;
      card.classList.add('dragging');
      card.setPointerCapture(e.pointerId);
    });
    card.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const rect = $('scene').getBoundingClientRect();
      const nx = Math.max(6, Math.min(91, ((e.clientX - rect.left) / rect.width) * 100));
      const ny = Math.max(8, Math.min(82, ((e.clientY - rect.top) / rect.height) * 100));
      card.style.left = `${nx.toFixed(2)}%`;
      card.style.top = `${ny.toFixed(2)}%`;
      moved = true;
    });
    const finishDrag = async () => {
      if (!dragging) return;
      dragging = false;
      card.classList.remove('dragging');
      if (!moved) return;
      const pos_x = parseFloat(card.style.left);
      const pos_y = parseFloat(card.style.top);
      card.classList.toggle('edge-right', pos_x > 76);
      card.classList.toggle('edge-left', pos_x < 22);
      const item = state.tags.find((x) => String(x.id) === String(card.dataset.tagId));
      if (item) {
        item.pos_x = pos_x;
        item.pos_y = pos_y;
      }
      await fetch(`/api/tags/${card.dataset.tagId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pos_x, pos_y }),
      });
    };
    card.addEventListener('pointerup', finishDrag);
    card.addEventListener('pointercancel', finishDrag);
  });
}

/* -------------------------------------------------------------------------
 * 5. Reminders Rendering & Computer Monitor Alert Takeover
 * ------------------------------------------------------------------------- */
function renderPendingCountdownsOnly() {
  const pending = state.reminders?.pending || [];
  const monItems = $('monPendingList')?.querySelectorAll('.mon-rem-item em');
  if (monItems && monItems.length === pending.length) {
    pending.forEach((r, i) => {
      monItems[i].textContent = fmtCountdown(r.remaining_seconds || 0);
    });
  }
  const popItems = $('popReminderList')?.querySelectorAll('.pop-rem-row span');
  if (popItems && popItems.length === pending.length) {
    pending.forEach((r, i) => {
      popItems[i].textContent = `⏰ ${r.text} (${fmtCountdown(r.remaining_seconds || 0)})`;
    });
  }
}

function renderReminders(rem, opts = {}) {
  const syncWorld = opts.syncWorld !== false;
  if (!rem) return;
  state.reminders = {
    fired: rem.fired || [],
    pending: rem.pending || [],
  };
  const totalActive = state.reminders.fired.length + state.reminders.pending.length;
  $('remCountBadge').textContent = String(totalActive);

  const normalBox = $('monReminderNormal');
  const alertBox = $('monAlertScreen');

  if (state.reminders.fired.length > 0) {
    const activeAlert = state.reminders.fired[0];
    normalBox.classList.add('hidden');
    alertBox.classList.remove('hidden');
    $('monAlertText').textContent = activeAlert.text;
    $('monAlertTime').textContent = `预定时间 ${(activeAlert.remind_at || '').slice(11, 16)} · 共 ${state.reminders.fired.length} 条待确认`;
    $('monAckDismiss').dataset.remId = String(activeAlert.id);
    $('monAckSnooze').dataset.remId = String(activeAlert.id);
  } else {
    normalBox.classList.remove('hidden');
    alertBox.classList.add('hidden');
  }

  const pendingHtml = state.reminders.pending.length
    ? state.reminders.pending
        .map(
          (r) =>
            `<div class="mon-rem-item"><span>${esc(r.text)}</span><em>${fmtCountdown(r.remaining_seconds || 0)}</em></div>`
        )
        .join('')
    : '<div style="font-size:9px;color:#64748b;padding-top:8px;">暂无待触发提醒 · 点击右上角「⏰ 提醒」添加</div>';
  $('monPendingList').innerHTML = pendingHtml;

  const popHtml = state.reminders.pending
    .map(
      (r) =>
        `<div class="pop-rem-row"><span>⏰ ${esc(r.text)} (${fmtCountdown(r.remaining_seconds || 0)})</span>` +
        `<button type="button" data-del-rem="${r.id}">取消</button></div>`
    )
    .join('');
  $('popReminderList').innerHTML = popHtml;
  $('popReminderList').querySelectorAll('[data-del-rem]').forEach((b) => {
    b.addEventListener('click', async () => {
      const res = await fetch(`/api/reminders/${b.dataset.delRem}`, { method: 'DELETE' });
      if (res.ok) renderReminders(await res.json());
    });
  });

  if (syncWorld) renderStudioWorld();
}

async function ackReminder(remId, action) {
  if (!remId) return;
  const r = await fetch(`/api/reminders/${remId}/ack`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, snooze_minutes: 5 }),
  });
  if (r.ok) {
    playTone('tap');
    const data = await r.json();
    renderReminders(data);
    await refreshAll();
  }
}

/* -------------------------------------------------------------------------
 * 6. Growth Wardrobe, Fishing Pouch & Local Weather
 * ------------------------------------------------------------------------- */
function renderGrowthAndFishing() {
  const g = state.growth || {};
  const p = g.profile || {};
  const lv = p.level || 1;
  const maxLv = p.max_level || 24;

  $('lvDockBadge').textContent = `Lv.${lv}`;
  $('monLvBadge').textContent = `Lv.${lv}`;
  $('monXpFill').style.width = `${p.progress_pct || 0}%`;
  $('monUnlockCount').textContent = `${(g.unlocks || []).length}/${(g.unlock_catalog || []).length || 50}`;
  $('drawerLvTitle').textContent = `Lv.${lv} / ${maxLv} · 鹈鹕办公环境升级图鉴`;
  $('drawerXpSub').textContent = `${fmtNum(p.xp || 0)} XP · 已解锁 ${(g.unlocks || []).length} / ${(g.unlock_catalog || []).length || 50} 项元素`;

  const eq = Object.fromEntries((g.equipment || []).filter((x) => !x.slot.startsWith('decoration:')).map((x) => [x.slot, x.item_id]));
  const decorEq = new Set((g.equipment || []).filter((x) => x.item_type === 'decoration').map((x) => x.item_id));
  if ($('decorTabBtn')) {
    $('decorTabBtn').textContent = decorEq.size ? `摆件 (${decorEq.size})` : '摆件';
  }

  const buildCards = (items, slot) =>
    (items || [])
      .map((x) => {
        const isEq = slot === 'decoration' ? decorEq.has(x.id) : eq[slot] === x.id;
        const thumb = ITEM_THUMBS[x.id];
        const status = isEq ? '✓ 使用中' : x.unlocked ? '点击换上' : `🔒 Lv.${x.required_level}`;
        return (
          `<button type="button" class="visual-card ${x.unlocked ? '' : 'locked'} ${isEq ? 'equipped' : ''}" ` +
          `data-equip-slot="${slot}" data-equip-id="${x.id}" data-equipped="${isEq ? '1' : '0'}" ${x.unlocked ? '' : 'disabled'}>` +
          (thumb ? `<div class="vcard-thumb"><img src="${thumb}" alt="" loading="lazy" draggable="false"></div>` : '') +
          `<div class="vcard-name">${esc(x.name)}</div><div class="vcard-meta">${status}</div></button>`
        );
      })
      .join('');

  $('growthScenes').innerHTML = buildCards(g.collection?.scenes, 'scene');
  $('growthPelicans').innerHTML = buildCards(g.collection?.pelicans, 'pelican');
  $('growthDecorations').innerHTML = buildCards(g.collection?.decorations, 'decoration');
  $('growthAccessories').innerHTML = buildCards(g.collection?.accessories, 'accessory');

  [
    ['outfits', 'growthOutfits', 'outfit'],
    ['effects', 'growthEffects', 'effect'],
  ].forEach(([key, domId, slot]) => {
    $(domId).innerHTML = (g.collection?.[key] || [])
      .map((x) => {
        const isEq = eq[slot] === x.id;
        const label = ITEM_ICONS[x.id] || x.name;
        return (
          `<button type="button" class="equip-chip ${x.unlocked ? '' : 'locked'} ${isEq ? 'equipped' : ''}" ` +
          `data-equip-slot="${slot}" data-equip-id="${x.id}" data-equipped="${isEq ? '1' : '0'}" ${x.unlocked ? '' : 'disabled'}>` +
          `${isEq ? '✓ ' : !x.unlocked ? '🔒 ' : ''}${esc(label)}${x.unlocked ? '' : ' · Lv.' + x.required_level}</button>`
        );
      })
      .join('');
  });

  $('growthAchievements').innerHTML = (g.achievement_catalog || [])
    .map((a) => {
      const medal = ACH_MEDALS[a.id] || '/assets/ui-art/medal-first.webp';
      return (
        `<div class="medal-item ${a.unlocked ? 'unlocked' : 'locked'}">` +
        `<img src="${medal}" alt="" loading="lazy" draggable="false">` +
        `<div><b>${a.unlocked ? '✓ ' : ''}${esc(a.name)}</b><small>${esc(a.description)}</small></div></div>`
      );
    })
    .join('');

  document.querySelectorAll('[data-equip-slot]').forEach((btn) => {
    btn.onclick = async () => {
      const slot = btn.dataset.equipSlot;
      const itemId = btn.dataset.equipId;
      const already = btn.dataset.equipped === '1';
      let r;
      if (already && ['decoration', 'accessory', 'effect'].includes(slot)) {
        const key = slot === 'decoration' ? `decoration:${itemId}` : slot;
        r = await fetch(`/api/equipment/${encodeURIComponent(key)}`, { method: 'DELETE' });
      } else if (already && slot === 'outfit' && itemId !== 'default') {
        r = await fetch('/api/equipment', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ slot: 'outfit', item_id: 'default' }),
        });
      } else {
        r = await fetch('/api/equipment', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ slot, item_id: itemId }),
        });
      }
      if (r.ok) {
        playTone('tap');
        await refreshGrowth();
        await refreshAll();
      }
    };
  });
}

function renderFishingStatus(f) {
  if (!f) return;
  state.fishing = f;
  const catches = f.catches || {};
  const totalFish = Object.values(catches).reduce((a, v) => a + (Number(v) || 0), 0);
  $('monRods').textContent = String(f.rods_available ?? 0);
  $('monFishCount').textContent = String(totalFish);
  $('monLucky').textContent = String(f.lucky_casts ?? 0);
  $('monCastBtn').disabled = (f.rods_available ?? 0) <= 0;
  const firstCid = Object.keys(catches).find((k) => Number(catches[k]) > 0) || '';
  $('monFeedBtn').disabled = !firstCid;
  $('monFeedBtn').dataset.cid = firstCid;

  const entries = Object.entries(catches).filter(([, c]) => Number(c) > 0);
  $('drawerPouchStrip').innerHTML = entries.length
    ? entries
        .map(([cid, cnt]) => {
          const meta = FISH_META[cid] || { name: cid, icon: '/assets/ui-art/catch-small_fry.webp', rare: false };
          return `<button type="button" class="fish-chip ${meta.rare ? 'rare' : ''}" data-feed-fish="${cid}"><img src="${meta.icon}" alt=""><span>${esc(meta.name)} ×${cnt}</span></button>`;
        })
        .join('')
    : '<span style="font-size:10px;color:#94a3b8;">鱼篓暂无鲜鱼，可在桌面显示器第 4 屏点击「🎣 抛竿捕鱼」！</span>';

  $('drawerPouchStrip').querySelectorAll('[data-feed-fish]').forEach((b) => {
    b.onclick = () => void feedFish(b.dataset.feedFish);
  });
}

async function feedFish(cid) {
  if (!cid) return;
  const r = await fetch('/api/pet/fishing/feed', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ catch_id: cid, count: 1 }),
  });
  if (r.ok) {
    const d = await r.json();
    $('monFishToast').textContent = `😋 投喂成功！+${d.xp_gained} XP / +${d.lucky_casts_added} 幸运`;
    playTone('tap');
    await refreshPetFishing();
    await refreshGrowth();
  }
}

async function renderWeather() {
  const scene = $('scene');
  const cacheKey = 'pelican.weather.v1';
  const cacheMaxAge = 30 * 60 * 1000;
  if (state.weatherController) {
    try { state.weatherController.abort(); } catch (_) {}
  }
  const applyWeather = (w) => {
    if (!w || w.enabled === false) return;
    const cityPrefix = w.city ? `${w.city} ` : '';
    $('weather').textContent = `${cityPrefix}${w.temperature}°C · ${w.label}`;
    $('weatherArtIcon').src = WEATHER_ART[w.artKind || w.kind] || WEATHER_ART.clear;
    $('weatherArtIcon').style.display = '';
    state.realWeatherKind = w.kind || 'clear';
    const sw = state.data?.world?.scene_weather;
    scene.dataset.realWeather = state.realWeatherKind;
    scene.dataset.weather = (sw && sw !== 'clear') ? sw : state.realWeatherKind;
  };
  if (!state.weatherEnabled) {
    state.realWeatherKind = '';
    $('weather').textContent = '本地光影';
    $('weatherArtIcon').style.display = 'none';
    delete scene.dataset.realWeather;
    const sw = state.data?.world?.scene_weather;
    if (sw && sw !== 'clear') scene.dataset.weather = sw;
    else delete scene.dataset.weather;
    return;
  }
  const customCity = ($('weatherCity')?.value || state.weatherCity || '').trim();
  let cached = null;
  try { cached = JSON.parse(localStorage.getItem(cacheKey) || 'null'); } catch (_) {}
  if (cached?.data && cached.city === customCity && Date.now() - cached.savedAt < cacheMaxAge) {
    applyWeather(cached.data);
    return;
  }
  const fetchBackendWeather = async (lat = null, lon = null) => {
    const ctrl = new AbortController();
    state.weatherController = ctrl;
    const timer = setTimeout(() => ctrl.abort(), 5000);
    try {
      const qs = new URLSearchParams();
      if (customCity) qs.set('city', customCity);
      else if (lat !== null && lon !== null) {
        qs.set('lat', String(lat));
        qs.set('lon', String(lon));
      }
      const r = await fetch(`/api/weather?${qs.toString()}`, { signal: ctrl.signal });
      if (!r.ok) return;
      const wData = await r.json();
      if (wData?.ok && wData.enabled !== false) {
        applyWeather(wData);
        try { localStorage.setItem(cacheKey, JSON.stringify({ savedAt: Date.now(), city: customCity, data: wData })); } catch (_) {}
      }
    } catch (_) {
      if (cached?.data) applyWeather(cached.data);
    } finally {
      clearTimeout(timer);
    }
  };
  if (customCity || !('geolocation' in navigator)) {
    await fetchBackendWeather();
    return;
  }
  navigator.geolocation.getCurrentPosition(
    (pos) => { void fetchBackendWeather(pos.coords.latitude, pos.coords.longitude); },
    () => { void fetchBackendWeather(); },
    { enableHighAccuracy: false, timeout: 2600, maximumAge: cacheMaxAge }
  );
}

/* -------------------------------------------------------------------------
 * 7. Data Fetching, SSE Live Stream & Event Bindings
 * ------------------------------------------------------------------------- */
async function refreshTopKeys(force = false) {
  const ktEl = $('monTopKeysLine');
  if (!ktEl) return;
  const now = Date.now();
  if (!force && now - state.lastTopKeysAt < 15000) return;
  state.lastTopKeysAt = now;
  try {
    const kr = await fetch('/api/keys/top?range=today');
    if (kr.ok) {
      const kd = await kr.json();
      const keyNames = { char: '字符键', space: '空格', enter: '回车', backspace: '退格', delete: '删除' };
      const items = (kd.items || []).slice(0, 4);
      ktEl.textContent = items.length
        ? '高频键类: ' + items.map((x) => `${keyNames[x.key_name] || x.key_name}×${x.count}`).join(' · ')
        : '敲击键盘后自动汇总高频键位分类（不记录文字）';
    }
  } catch (_) {}
}

async function refreshAll() {
  try {
    const r = await fetch('/api/dashboard?range=today');
    if (!r.ok) return;
    const data = await r.json();
    state.data = data;
    renderStickers(data.tags || []);
    renderReminders(data.reminders || { fired: [], pending: [] }, { syncWorld: false });
    renderStudioWorld();
    renderDeskMonitorData();
    if (state.slideIndex === 2 || state.lastTopKeysAt === 0) {
      void refreshTopKeys(false);
    }
  } catch (_) {}
}

async function refreshGrowth() {
  try {
    const r = await fetch('/api/growth');
    if (r.ok) {
      state.growth = await r.json();
      renderGrowthAndFishing();
    }
  } catch (_) {}
}

async function refreshPetFishing() {
  try {
    const r = await fetch('/api/pet/fishing');
    if (r.ok) renderFishingStatus(await r.json());
  } catch (_) {}
}

async function loadSettings() {
  try {
    const r = await fetch('/api/settings');
    if (!r.ok) return;
    const s = await r.json();
    state.weatherEnabled = Boolean(s.weather_enabled);
    state.weatherCity = s.weather_city || '';
    state.soundsEnabled = s.sounds_enabled !== false;
    $('autostartSettings').checked = Boolean(s.autostart);
    $('weatherEnabled').checked = state.weatherEnabled;
    $('soundsEnabled').checked = state.soundsEnabled;
    if ($('keyBubblesToggle') && window.PelicanAtmosphere) {
      $('keyBubblesToggle').checked = window.PelicanAtmosphere.getKeyBubbles();
    }
    $('idleSeconds').value = String(s.idle_seconds || 120);
    if ($('weatherCity')) $('weatherCity').value = s.weather_city || '';
    if ($('workKeywords')) $('workKeywords').value = s.work_keywords || '';
    if ($('slackingKeywords')) $('slackingKeywords').value = s.slacking_keywords || '';
    if ($('updateStatusLine') && s.version && !state.updateChecked) {
      $('updateStatusLine').textContent = `当前版本 v${s.version} · 点击检查更新`;
    }
    state.onboardingDone = Boolean(s.onboarding_done);
    if (!state.onboardingDone && !state.onboardingPrompted && !location.search.includes('nosse=1')) {
      state.onboardingPrompted = true;
      openStudioOnboarding(0);
    }
  } catch (_) {}
}

let _obStep = 0;
let _latestReleaseUrl = '';

function renderStudioOnboarding() {
  document.querySelectorAll('#onboardSteps .ob-step').forEach((p, idx) => {
    p.classList.toggle('hidden', idx !== _obStep);
  });
  document.querySelectorAll('#onboardDots i').forEach((d, idx) => {
    d.classList.toggle('active', idx === _obStep);
  });
  if ($('onboardPrevBtn')) $('onboardPrevBtn').style.visibility = _obStep === 0 ? 'hidden' : 'visible';
  if ($('onboardNextBtn')) $('onboardNextBtn').textContent = _obStep === 2 ? '立即开始 ✓' : '下一步 →';
}

function openStudioOnboarding(start = 0) {
  const modal = $('onboardingModal');
  if (!modal) return;
  _obStep = start;
  renderStudioOnboarding();
  modal.classList.remove('hidden');
}

async function finishStudioOnboarding() {
  $('onboardingModal')?.classList.add('hidden');
  state.onboardingDone = true;
  try {
    await fetch('/api/settings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ onboarding_done: true }),
    });
  } catch (_) {}
}

async function runStudioUpdateCheck(force = false) {
  const statusEl = $('updateStatusLine');
  const dlBtn = $('openReleaseBtn');
  const chkBtn = $('checkUpdateBtn');
  if (!statusEl) return;
  if (chkBtn) chkBtn.disabled = true;
  statusEl.textContent = '正在连接 GitHub 检测最新版本…';
  try {
    const r = await fetch(`/api/update-check${force ? '?force=1' : ''}`);
    const d = await r.json();
    state.updateChecked = true;
    if (d.ok) {
      _latestReleaseUrl = d.release_url || '';
      if (d.has_update) {
        statusEl.textContent = `🎉 发现新版本 v${d.latest_version}（当前 v${d.current_version}）`;
        dlBtn?.classList.remove('hidden');
      } else {
        statusEl.textContent = `✓ 已是最新版本 v${d.current_version}`;
        dlBtn?.classList.add('hidden');
      }
    } else {
      statusEl.textContent = d.message || '当前离线，稍后重试';
    }
  } catch (_) {
    statusEl.textContent = '检查更新失败，请稍后重试';
  } finally {
    if (chkBtn) chkBtn.disabled = false;
  }
}

async function refreshHealth() {
  try {
    const h = await (await fetch('/api/health')).json();
    const monCount = Number(state.data?.display?.count || 1);
    $('healthStatusLine').textContent =
      h.status === 'ok'
        ? `✓ 监听正常 · ${monCount} 屏校准在线 · SQLite WAL 就绪`
        : `⚠ 状态: ${h.status} (${h.listener_error || '本地无头模式'})`;
  } catch (_) {}
}

function closeAllOverlays() {
  ['tagPopover', 'reminderPopover', 'wardrobeDrawer', 'settingsPopover'].forEach((id) => {
    $(id)?.classList.add('hidden');
  });
}

function toggleOverlay(targetId) {
  ['tagPopover', 'reminderPopover', 'wardrobeDrawer', 'settingsPopover'].forEach((id) => {
    const el = $(id);
    if (id === targetId) el.classList.toggle('hidden');
    else el.classList.add('hidden');
  });
}

function bindEvents() {
  // Monitor controls
  const mon = $('deskMonitor');
  mon.addEventListener('pointerenter', () => { state.monitorHovered = true; });
  mon.addEventListener('pointerleave', () => { state.monitorHovered = false; });
  $('monPrevBtn').onclick = () => setMonitorSlide(state.slideIndex - 1, true);
  $('monNextBtn').onclick = () => setMonitorSlide(state.slideIndex + 1, true);
  $('monAutoBtn').onclick = () => {
    state.autoCycle = !state.autoCycle;
    syncAutoCycleBtn();
  };
  document.querySelectorAll('#monDots i').forEach((dot) => {
    dot.onclick = () => setMonitorSlide(Number(dot.dataset.dot), true);
  });

  // Pomodoro inside Monitor
  const startPomo = async (minutes, phase, label) => {
    const r = await fetch('/api/pomodoro/start', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ minutes, phase, label }),
    });
    if (r.ok) {
      playTone('tap');
      renderPomodoroState(await r.json());
      showTransientBubble(phase === 'break' ? '☕ 5分钟小憩开始，放松望望窗外吧～' : '🍅 25分钟番茄专注冲刺已开启，加油！', 4200);
    }
  };
  $('monPomo25').onclick = () => startPomo(25, 'focus', '专注冲刺');
  $('monPomoBreak').onclick = () => startPomo(5, 'break', '起身小憩');
  $('monPomoStop').onclick = async () => {
    const r = await fetch('/api/pomodoro/stop', { method: 'POST' });
    if (r.ok) {
      playTone('tap');
      renderPomodoroState(await r.json());
    }
  };

  // Fishing inside Monitor (safe try/finally so cast button never locks on network error)
  $('monCastBtn').onclick = async () => {
    $('monCastBtn').disabled = true;
    try {
      const r = await fetch('/api/pet/fishing/cast', { method: 'POST' });
      const d = await r.json();
      if (r.ok && d.ok) {
        const unlockStr = d.newly_unlocked?.length ? ` 🎉解锁藏品!` : '';
        $('monFishToast').textContent = `${d.rare ? '✨稀有!' : '🎣钓获'} ${d.catch_name} (+${d.xp_gained}XP)${unlockStr}`;
        playTone(d.rare ? 'chirp' : 'tap');
        if (window.PelicanAtmosphere) window.PelicanAtmosphere.burst(d.rare ? 'celebrate' : 'pet', 0.34, 0.56);
        showTransientBubble(`🎣 出海钓获「${d.catch_name}」(+${d.xp_gained} XP)${unlockStr}`, 4500);
        renderFishingStatus(d.fishing);
        refreshGrowth();
      } else {
        $('monFishToast').textContent = d.detail || '暂无可用鱼竿，多敲键盘自动补竿～';
      }
    } catch (_) {
      $('monFishToast').textContent = '抛竿通信异常，请稍后再试';
    } finally {
      $('monCastBtn').disabled = (state.fishing?.rods_available ?? 0) <= 0;
    }
  };
  $('monFeedBtn').onclick = () => void feedFish($('monFeedBtn').dataset.cid);

  // Reminder ack buttons on Monitor
  $('monAckDismiss').onclick = () => void ackReminder($('monAckDismiss').dataset.remId, 'dismiss');
  $('monAckSnooze').onclick = () => void ackReminder($('monAckSnooze').dataset.remId, 'snooze');
  $('monAddRemBtn').onclick = () => {
    toggleOverlay('reminderPopover');
    $('reminderInput').focus();
  };

  // Top-right Dock buttons
  $('openTagBarBtn').onclick = () => {
    if ($('tagPopover').classList.contains('hidden')) resetTagEditor();
    toggleOverlay('tagPopover');
    if (!$('tagPopover').classList.contains('hidden')) $('tagInput').focus();
  };
  $('openRemBarBtn').onclick = () => {
    toggleOverlay('reminderPopover');
    if (!$('reminderPopover').classList.contains('hidden')) $('reminderInput').focus();
  };
  $('openWardrobeBtn').onclick = () => toggleOverlay('wardrobeDrawer');
  const switchMode = async (m) => {
    try {
      const r = await fetch('/api/window/mode', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: m }),
      });
      if (r.ok) {
        const d = await r.json();
        location.href = d.url || ('/' + m);
        return;
      }
    } catch (_) {}
    location.href = m === 'mini' ? '/mini' : '/workbench';
  };
  if ($('switchMiniBtn')) $('switchMiniBtn').onclick = () => void switchMode('mini');
  if ($('switchWorkbenchBtn')) $('switchWorkbenchBtn').onclick = () => void switchMode('workbench');
  $('openSettingsBtn').onclick = () => {
    toggleOverlay('settingsPopover');
    refreshHealth();
  };
  $('pinWindowBtn').onclick = async () => {
    const next = !state.windowOnTop;
    const r = await fetch('/api/window/on-top', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ on_top: next }),
    });
    if (r.ok) {
      state.windowOnTop = next;
      $('pinWindowBtn').classList.toggle('active', next);
    }
  };

  // Click Pet State Pill to cycle preview mood (auto -> working -> slacking -> resting)
  $('petStatePill').onclick = async () => {
    const cur = state.data?.world?.mood_override || 'auto';
    const next = MOOD_CYCLE[(MOOD_CYCLE.indexOf(cur) + 1) % MOOD_CYCLE.length];
    const r = await fetch('/api/pet/mood', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: next, duration_seconds: 90 }),
    });
    if (r.ok) {
      const res = await r.json();
      if (state.data) state.data.world = res.world;
      renderStudioWorld();
    }
  };

  document.querySelectorAll('[data-close]').forEach((b) => {
    b.onclick = () => $(b.dataset.close).classList.add('hidden');
  });

  // Wardrobe Tabs
  document.querySelectorAll('#drawerTabs button').forEach((btn) => {
    btn.onclick = () => {
      document.querySelectorAll('#drawerTabs button').forEach((x) => x.classList.remove('active'));
      btn.classList.add('active');
      document.querySelectorAll('.dtab-pane').forEach((p) => p.classList.add('hidden'));
      $(`dtab-${btn.dataset.dtab}`).classList.remove('hidden');
    };
  });

  // Escape key & click-outside backdrop dismissal for popovers/drawers
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeAllOverlays();
  });
  $('scene').addEventListener('pointerdown', (e) => {
    if (
      e.target.closest('.floating-popover') ||
      e.target.closest('.studio-drawer') ||
      e.target.closest('.studio-hud-right') ||
      e.target.closest('.studio-sticker') ||
      e.target.closest('#monAddRemBtn')
    ) return;
    closeAllOverlays();
  });

  // Tag Sticker Form (Create + Inline Edit + Group Filter)
  $('tagCancelEditBtn').onclick = () => {
    resetTagEditor();
    $('tagPopover').classList.add('hidden');
  };
  document.querySelectorAll('#tagFilterRow [data-group-filter]').forEach((chip) => {
    chip.onclick = () => {
      document.querySelectorAll('#tagFilterRow [data-group-filter]').forEach((x) => x.classList.remove('active'));
      chip.classList.add('active');
      state.tagGroupFilter = chip.dataset.groupFilter || 'all';
      renderStickers(state.tags);
    };
  });
  document.querySelectorAll('#tagColorSwatches .swatch').forEach((sw) => {
    sw.onclick = () => {
      document.querySelectorAll('#tagColorSwatches .swatch').forEach((x) => x.classList.remove('active'));
      sw.classList.add('active');
      state.selectedTagColor = sw.dataset.color;
    };
  });
  $('tagForm').onsubmit = async (e) => {
    e.preventDefault();
    const text = $('tagInput').value.trim();
    if (!text) return;
    const grp = $('tagGroupSelect')?.value || '灵感';
    if (state.editingTagId) {
      const r = await fetch(`/api/tags/${state.editingTagId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, color: state.selectedTagColor, group_name: grp }),
      });
      if (r.ok) {
        const res = await r.json();
        resetTagEditor();
        $('tagPopover').classList.add('hidden');
        playTone('tap');
        renderStickers(res.items);
        showTransientBubble(`✏️ 贴纸「${text.slice(0, 14)}」已更新！`, 4200);
      }
      return;
    }
    const r = await fetch('/api/tags', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text,
        color: state.selectedTagColor,
        group_name: grp,
      }),
    });
    if (r.ok) {
      const res = await r.json();
      resetTagEditor();
      $('tagPopover').classList.add('hidden');
      playTone('tap');
      renderStickers(res.items);
      if (window.PelicanAtmosphere && res.item) {
        window.PelicanAtmosphere.burst('sticker', (res.item.pos_x || 25) / 100, (res.item.pos_y || 25) / 100);
      }
      showTransientBubble(`🐦 新贴纸「${text.slice(0, 14)}」已贴上墙啦！移上去能放大看哦～`, 4500);
    }
  };

  // Reminder Form & Presets
  document.querySelectorAll('.rem-presets .preset-chip').forEach((chip) => {
    chip.onclick = () => {
      document.querySelectorAll('.rem-presets .preset-chip').forEach((x) => x.classList.remove('active'));
      chip.classList.add('active');
      $('reminderTimeHm').value = '';
      state.remPreset = {
        sec: chip.dataset.sec ? Number(chip.dataset.sec) : null,
        min: chip.dataset.min ? Number(chip.dataset.min) : null,
      };
    };
  });
  $('reminderForm').onsubmit = async (e) => {
    e.preventDefault();
    const text = $('reminderInput').value.trim() || '起身喝口水、活动一下肩膀！';
    const timeHm = $('reminderTimeHm').value.trim();
    const repeatRule = $('reminderRepeatRule')?.value || 'once';
    const hasNaturalTime = /^(每天|每日|工作日|半个?小时|\d+|[一二两三四五六七八九十]+|早上|上午|中午|下午|傍晚|晚上|今晚)/.test(text) && /(秒|分|小时|点|:|：)/.test(text);
    const body = { text, repeat_rule: repeatRule };
    if (timeHm) body.time_hm = timeHm;
    else if (!hasNaturalTime && state.remPreset.sec) body.seconds_from_now = state.remPreset.sec;
    else if (!hasNaturalTime) body.minutes_from_now = state.remPreset.min || 15;

    const r = await fetch('/api/reminders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (r.ok) {
      const res = await r.json();
      $('reminderInput').value = '';
      $('reminderPopover').classList.add('hidden');
      playTone('tap');
      renderReminders(res);
      setMonitorSlide(4, false);
      showTransientBubble(`🐦 记下来啦！到点我会跳起来叫你，并在电脑屏幕显示「${text.slice(0, 12)}」！`, 4800);
    }
  };

  // Settings controls
  const saveSetting = async (patchObj) => {
    await fetch('/api/settings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patchObj),
    });
  };
  $('autostartSettings').onchange = (e) => saveSetting({ autostart: e.target.checked });
  $('weatherEnabled').onchange = (e) => {
    state.weatherEnabled = e.target.checked;
    saveSetting({ weather_enabled: state.weatherEnabled }).then(renderWeather);
  };
  $('soundsEnabled').onchange = (e) => {
    state.soundsEnabled = e.target.checked;
    saveSetting({ sounds_enabled: state.soundsEnabled });
  };
  if ($('keyBubblesToggle')) {
    $('keyBubblesToggle').onchange = (e) => {
      if (window.PelicanAtmosphere) {
        window.PelicanAtmosphere.setKeyBubbles(e.target.checked);
      }
    };
  }
  document.querySelectorAll('#exportRangeRow [data-export-range]').forEach((chip) => {
    chip.onclick = () => {
      document.querySelectorAll('#exportRangeRow [data-export-range]').forEach((x) => x.classList.remove('active'));
      chip.classList.add('active');
      state.exportRange = chip.dataset.exportRange || 'today';
      $('csvExportLink').href = `/api/export/csv?range=${state.exportRange}`;
      $('xlsxExportLink').href = `/api/export/xlsx?range=${state.exportRange}`;
    };
  });
  $('idleSeconds').onchange = (e) => saveSetting({ idle_seconds: Number(e.target.value) });
  if ($('weatherCity')) {
    $('weatherCity').onchange = (e) => {
      state.weatherCity = e.target.value.trim();
      try { localStorage.removeItem('pelican.weather.v1'); } catch (_) {}
      saveSetting({ weather_city: state.weatherCity }).then(renderWeather);
    };
  }
  if ($('workKeywords')) {
    $('workKeywords').onchange = (e) => saveSetting({ work_keywords: e.target.value });
  }
  if ($('slackingKeywords')) {
    $('slackingKeywords').onchange = (e) => saveSetting({ slacking_keywords: e.target.value });
  }
  $('forgetToday').onclick = async () => {
    if (!confirm('清空今日统计数据？贴纸、等级与已解锁物品不会丢失。')) return;
    const r = await fetch('/api/forget-today', { method: 'POST' });
    if (r.ok) refreshAll();
  };
  if ($('checkUpdateBtn')) $('checkUpdateBtn').onclick = () => void runStudioUpdateCheck(true);
  if ($('openReleaseBtn')) {
    $('openReleaseBtn').onclick = () => {
      if (!_latestReleaseUrl) return;
      void fetch('/api/open-external', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: _latestReleaseUrl }),
      });
    };
  }
  if ($('replayOnboardingBtn')) {
    $('replayOnboardingBtn').onclick = () => {
      closeAllOverlays();
      openStudioOnboarding(0);
    };
  }
  if ($('onboardPrevBtn')) $('onboardPrevBtn').onclick = () => { if (_obStep > 0) { _obStep -= 1; renderStudioOnboarding(); } };
  if ($('onboardNextBtn')) $('onboardNextBtn').onclick = () => { if (_obStep < 2) { _obStep += 1; renderStudioOnboarding(); } else void finishStudioOnboarding(); };
  if ($('onboardSkipBtn')) $('onboardSkipBtn').onclick = () => void finishStudioOnboarding();
  if ($('onboardBackdrop')) $('onboardBackdrop').onclick = () => void finishStudioOnboarding();
}

function connectSse() {
  const es = typeof window.__pelicanGetEventSource === 'function'
    ? window.__pelicanGetEventSource()
    : (typeof EventSource !== 'undefined' && !location.search.includes('nosse=1') ? new EventSource('/api/events') : null);
  if (!es) return;
  try {
    es.addEventListener('connected', () => { state.sseConnected = true; });
    es.addEventListener('tracker_tick', () => { if (!document.hidden) refreshAll(); });
    es.addEventListener('tags', () => { if (!document.hidden) refreshAll(); });
    es.addEventListener('reminders', () => { if (!document.hidden) refreshAll(); });
    es.addEventListener('reminder_due', () => { refreshAll(); });
    es.addEventListener('settings', () => { if (!document.hidden) { loadSettings(); refreshAll(); } });
    es.addEventListener('equipment', () => {
      if (!document.hidden) { refreshGrowth(); refreshAll(); }
    });
    es.addEventListener('fishing', () => {
      if (!document.hidden) { refreshPetFishing(); refreshGrowth(); }
    });
    es.addEventListener('pomodoro', (ev) => {
      try {
        const p = JSON.parse(ev.data);
        renderPomodoroState(p.data);
        refreshAll();
      } catch (_) {}
    });
    es.onerror = () => { state.sseConnected = false; };
  } catch (_) {}
}

// Local 1-second countdown tick for Pomodoro & Pending Reminders (zero full DOM thrashing!)
setInterval(() => {
  if (document.hidden) return;
  if (state.pomo?.active && state.pomo.remaining_seconds > 0) {
    state.pomo.remaining_seconds -= 1;
    renderPomodoroState(state.pomo);
  }
  if (state.reminders?.pending?.length) {
    let anyZero = false;
    state.reminders.pending.forEach((r) => {
      if (typeof r.remaining_seconds === 'number') {
        r.remaining_seconds = Math.max(0, r.remaining_seconds - 1);
        if (r.remaining_seconds === 0) anyZero = true;
      }
    });
    if (anyZero) {
      void refreshAll();
    } else if (!state.reminders.fired.length) {
      renderPendingCountdownsOnly();
    }
  }
}, 1000);

document.addEventListener('visibilitychange', () => {
  document.body.classList.toggle('page-hidden', document.hidden);
  if (!document.hidden) {
    updateClock();
    refreshAll();
  }
});

bindEvents();
loadSettings().then(renderWeather);
refreshAll();
refreshGrowth();
refreshPetFishing();
connectSse();
if (!location.search.includes('nosse=1')) {
  setTimeout(() => void runStudioUpdateCheck(false), 3600);
}
setInterval(() => { if (!document.hidden) refreshAll(); }, 12000);
