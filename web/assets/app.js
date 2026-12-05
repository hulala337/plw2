const CAT={
  document:['文档编辑','#3d8de2'],
  web:['网页检索','#42b99a'],
  excel:['Excel','#5dbb71'],
  ppt:['PPT','#ef9e46'],
  ai_coding:['AI 协同编码','#6366f1'],
  wechat:['微信','#8a73d7'],
  meeting:['会议','#dd6e77'],
  slacking:['摸鱼休闲','#f59e0b'],
  focus:['其他工作','#6ca6bf'],
  idle:['发呆 / 离开','#b7c2ca']
};
const ITEM_ICONS={
  green_plant:'🌿 植物',lamp:'💡 台灯',coffee_machine:'☕ 咖啡机',sticky_notes:'🗒️ 灵感彩色便签组',
  succulent_trio:'🪴 多肉盆栽组',pomodoro_clock:'🍅 专注番茄钟',fish_tank:'🐠 鱼缸',
  pourover_carafe:'🫖 手冲咖啡壶组',sprout_planter:'🌱 新芽成长陶盆',bookshelf:'📚 书架',
  nautical_globe:'🌍 航海地球仪',vinyl_player:'💿 复古黑胶唱机',coral_aquarium:'🪸 深海珊瑚生态缸',
  deep_pearl_shell:'🦪 深海夜明珠贝',feather_quill:'🪶 鹈鹕白羽纪念瓶',golden_rod_trophy:'🏆 黄金渔夫奖杯',
  office:'🏢 基础工作室',dual_monitor_office:'🖥️ 双屏工作室',rainy_cafe_office:'🌧️ 听雨咖啡窗台',
  sunset_office:'🌇 黄昏工作室',cozy_library_office:'📖 暖木书屋工作室',ocean_deck_office:'⛵ 海景甲板工作室',
  snowy_chalet_office:'❄️ 雪霁暖窗工作室',aurora_night_office:'🌌 极光夜航工作室',misty_harbor_office:'🌫️ 晨雾海湾工作室',
  classic:'🐦 基础鹈鹕',coffee_pelican:'☕ 咖啡鹈鹕',raincoat_pelican:'🧥 听雨风衣鹈鹕',
  explorer_pelican:'🔍 探索侦探鹈鹕',scholar_pelican:'🎓 书屋学者鹈鹕',captain_pelican:'⚓ 航海船长鹈鹕',
  starlight_pelican:'✨ 极光星航鹈鹕',champion_pelican:'🌟 星耀庆典鹈鹕',
  default:'👕 基础服装',coffee_outfit:'🧑‍🍳 咖啡围裙',rain_poncho:'🧥 暖黄听雨风衣',
  explorer_vest:'🕵️ 探索观察风衣',scholar_cardigan:'🧶 学院针织开衫',captain_coat:'⚓ 远航船长卫衣',
  starlight_hoodie:'🌌 极光星图卫衣',champion_hoodie:'🎉 星耀庆典礼服',
  aviator_glasses:'👓 金丝圆框眼镜',headphones:'🎧 耳机',warm_scarf:'🧣 暖橙条纹围巾',
  sailor_hat:'🧢 航海船长帽',golden_crown:'👑 渔夫黄金王冠',feather_brooch:'🪶 银羽领航徽章',
  warm_sunbeams:'🌤️ 晨光微尘光束',focus_sparkles:'✨ 专注星光',sea_breeze_bubbles:'🫧 海风浮光气泡',
  lofi_notes:'🎵 轻音律动音符',snow_flurry:'❄️ 瑞雪轻舞粒子',aurora_glow:'🌌 极光流萤灯效'
};
const ITEM_THUMBS={
  office:'/assets/illustrations/office-day.webp',
  dual_monitor_office:'/assets/illustrations/office-hero-master.webp',
  rainy_cafe_office:'/assets/illustrations/scene-rainy-cafe-v36.webp',
  sunset_office:'/assets/illustrations/scene-sunset-golden.webp',
  cozy_library_office:'/assets/illustrations/scene-cozy-library-v36.webp',
  ocean_deck_office:'/assets/illustrations/scene-ocean-deck-v36.webp',
  snowy_chalet_office:'/assets/illustrations/scene-snowy-chalet.webp',
  aurora_night_office:'/assets/illustrations/scene-aurora-night-v36.webp',
  misty_harbor_office:'/assets/illustrations/scene-misty-harbor.webp',
  classic:'/assets/illustrations/pelican-working.webp',
  coffee_pelican:'/assets/illustrations/pelican-skin-coffee.webp',
  raincoat_pelican:'/assets/illustrations/pelican-skin-raincoat.webp',
  explorer_pelican:'/assets/illustrations/pelican-skin-explorer.webp',
  scholar_pelican:'/assets/illustrations/pelican-skin-scholar.webp',
  captain_pelican:'/assets/illustrations/pelican-skin-captain.webp',
  starlight_pelican:'/assets/illustrations/pelican-skin-starlight.webp',
  champion_pelican:'/assets/illustrations/pelican-skin-champion.webp',
  green_plant:'/assets/illustrations/prop-green-plant.webp',
  lamp:'/assets/illustrations/prop-desk-lamp.webp',
  coffee_machine:'/assets/illustrations/prop-coffee-station.webp',
  sticky_notes:'/assets/illustrations/prop-sticky-notes.webp',
  succulent_trio:'/assets/illustrations/prop-succulent-trio.webp',
  pomodoro_clock:'/assets/illustrations/prop-pomodoro-clock.webp',
  fish_tank:'/assets/illustrations/prop-fish-tank.webp',
  pourover_carafe:'/assets/illustrations/prop-pourover-carafe.webp',
  sprout_planter:'/assets/illustrations/prop-sprout-planter.webp',
  bookshelf:'/assets/illustrations/prop-bookshelf.webp',
  nautical_globe:'/assets/illustrations/prop-nautical-globe.webp',
  vinyl_player:'/assets/illustrations/prop-vinyl-player.webp',
  coral_aquarium:'/assets/illustrations/prop-coral-aquarium.webp',
  deep_pearl_shell:'/assets/illustrations/prop-deep-pearl.webp',
  feather_quill:'/assets/illustrations/prop-feather-quill.webp',
  golden_rod_trophy:'/assets/illustrations/prop-golden-rod.webp',
  aviator_glasses:'/assets/ui-art/acc-aviator_glasses.webp',
  headphones:'/assets/ui-art/acc-headphones.webp',
  warm_scarf:'/assets/ui-art/acc-warm_scarf.webp',
  sailor_hat:'/assets/ui-art/acc-sailor_hat.webp',
  golden_crown:'/assets/ui-art/acc-golden_crown.webp',
  feather_brooch:'/assets/ui-art/acc-feather_brooch.webp'
};
const ACH_LABELS={
  first_session:'第一次 Session',ten_hours:'累计 10 小时',hundred_hours:'累计 100 小时',
  multi_monitor:'多显示器',seven_day_streak:'连续 7 天',first_catch:'初次出海',
  master_angler:'深海钓手',pouch_gourmet:'大喉囊美食家',first_pomodoro:'番茄钟启航',
  ai_pair_coder:'AI 结对先锋',todo_finisher:'待办清道夫',collector_legend:'工作室收藏家'
};
const ACH_MEDALS={
  first_session:'/assets/ui-art/medal-first.webp',
  ten_hours:'/assets/ui-art/medal-focus.webp',
  hundred_hours:'/assets/ui-art/medal-trophy.webp',
  multi_monitor:'/assets/ui-art/medal-crown.webp',
  seven_day_streak:'/assets/ui-art/medal-streak.webp',
  first_catch:'/assets/ui-art/medal-growth.webp',
  master_angler:'/assets/ui-art/medal-trophy.webp',
  pouch_gourmet:'/assets/ui-art/medal-check.webp',
  first_pomodoro:'/assets/ui-art/medal-focus.webp',
  ai_pair_coder:'/assets/ui-art/medal-growth.webp',
  todo_finisher:'/assets/ui-art/medal-check.webp',
  collector_legend:'/assets/ui-art/medal-crown.webp'
};
const WEATHER_ART={
  clear:'/assets/ui-art/weather-clear.webp',
  cloud:'/assets/ui-art/weather-cloud.webp',
  rain:'/assets/ui-art/weather-rain.webp',
  snow:'/assets/ui-art/weather-snow.webp',
  storm:'/assets/ui-art/weather-storm.webp',
  fog:'/assets/ui-art/weather-fog.webp',
  mist:'/assets/ui-art/weather-fog.webp'
};

const state={data:null,growth:null,range:'today',zoom:1,replayTimer:null,dataRequestId:0,growthRequestId:0,weatherRequestId:0,weatherController:null,sseConnected:false,lastKeysCount:null,lastAlertId:null,weatherCity:''};
window.state=state;
window.CAT=CAT;
let weatherEnabled=true;
let soundsEnabled=false;
const $=id=>document.getElementById(id);
const fmtSec=s=>{s=Math.max(0,Math.round(s||0));const h=Math.floor(s/3600),m=Math.floor((s%3600)/60);return h?`${h}h ${String(m).padStart(2,'0')}m`:`${m}m`;};
const fmtNum=n=>Number(n||0).toLocaleString('en-US');

const clock=()=>{
  if(document.hidden)return;
  const d=new Date();
  $('clock').textContent=d.toLocaleTimeString('zh-CN',{hour12:false});
  $('date').textContent=d.toLocaleDateString('zh-CN',{month:'long',day:'numeric',weekday:'short'});
};
setInterval(clock,1000);
clock();

async function getData(range='today'){
  const requestId=++state.dataRequestId;
  try{
    const r=await fetch(`/api/dashboard?range=${range}`);
    if(!r.ok)throw new Error(`dashboard ${r.status}`);
    const data=await r.json();
    if(requestId!==state.dataRequestId)return;
    if(!data.world){
      try{const wr=await fetch('/api/world');if(wr.ok)data.world=await wr.json();}catch(_e){}
    }
    if(requestId!==state.dataRequestId)return;
    state.data=data;
    renderAll();
  }catch(e){
    if(requestId!==state.dataRequestId)return;
    const live=$('liveStatus');
    if(live)live.textContent='数据连接异常';
    console.error(e);
  }
}

async function refreshWorldOnly(){
  try{
    const wr=await fetch('/api/world');
    if(wr.ok&&state.data){
      state.data.world=await wr.json();
      renderPet();
    }
  }catch(_e){}
}

async function getGrowth(){
  const requestId=++state.growthRequestId;
  try{
    const r=await fetch('/api/growth');
    if(!r.ok)throw new Error(`growth ${r.status}`);
    const data=await r.json();
    if(requestId!==state.growthRequestId)return;
    state.growth=data;
    renderGrowth();
  }catch(e){if(requestId===state.growthRequestId)console.error(e);}
}

function setView(view){
  const target=$(`view-${view}`);
  if(!target)return;
  document.querySelectorAll('.view').forEach(v=>v.classList.add('hidden'));
  target.classList.remove('hidden');
  document.querySelectorAll('.nav').forEach(n=>n.classList.toggle('active',n.dataset.view===view));
  if(view==='timeline')renderBigTimeline();
  window.scrollTo({top:0,behavior:'smooth'});
}
const on=(id,event,fn)=>{const el=$(id);if(el)el.addEventListener(event,fn);return el;};
document.querySelectorAll('.nav[data-view]').forEach(n=>n.addEventListener('click',e=>{e.preventDefault();setView(n.dataset.view);}));
document.querySelectorAll('[data-view-jump]').forEach(n=>n.addEventListener('click',e=>{e.preventDefault();setView(n.dataset.viewJump);}));
document.querySelectorAll('[data-action="autostart"]').forEach(btn=>btn.addEventListener('click',e=>{
  if(e.target.closest('label')||e.target.tagName==='INPUT')return;
  const cb=$('autostart');
  if(cb){cb.checked=!cb.checked;cb.dispatchEvent(new Event('change'));}
}));
document.querySelectorAll('[data-switch-mode]').forEach(btn=>btn.addEventListener('click',async()=>{
  const m=btn.dataset.switchMode;
  try{
    const r=await fetch('/api/window/mode',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({mode:m})});
    if(r.ok){const d=await r.json();location.href=d.url||('/'+m);return;}
  }catch(_e){}
  location.href=m==='mini'?'/mini':'/lite';
}));

function renderMetrics(){
  const d=state.data||{},s=d.summary||{};
  $('active').textContent=fmtSec(s.active_seconds);
  $('keys').textContent=fmtNum(s.keys);
  $('chars').textContent=fmtNum(s.text_chars);
  $('cursorDistance').textContent=fmtNum(Math.round(Number(s.cursor_distance_px||0)));
  const mMeters=Number(s.cursor_distance_m||0);
  if($('cursorMeters'))$('cursorMeters').textContent=mMeters>=0.05?`px · ${mMeters.toFixed(1)}m`:'px';
  const curKeys=Number(s.keys||0);
  if(state.lastKeysCount!==null&&curKeys>state.lastKeysCount&&window.PelicanAtmosphere){
    window.PelicanAtmosphere.burst('keystroke',0.52,0.88);
  }
  state.lastKeysCount=curKeys;
  if(d.display){
    const mons=d.display.monitors||[];
    const specStr=mons.slice(0,3).map(m=>`${m.width}×${m.height}@${Math.round((m.scale_factor||1)*100)}%`).join(' + ');
    const sw=Number(s.monitor_switches||0);
    const msg=d.display.count<=1
      ?`已识别：单显示器 (${specStr||'标准DPI'}) · 96-DPI 归一化与物理折算已启用`
      :`已识别：${d.display.count} 个显示器 (${specStr}) · 跨屏防跳变与异构 DPI/PPI 校准已启用 · 今日跨屏 ${sw} 次`;
    if($('displayInfo'))$('displayInfo').textContent=msg;
    if($('displayInfoSettings'))$('displayInfoSettings').textContent=msg;
    const curIdx=d.display.current_monitor_index!=null?`当前位于第 ${d.display.current_monitor_index+1} 屏`:'虚拟桌面监听中';
    const clicks=(s.left_click||0)+(s.right_click||0)+(s.middle_click||0);
    if($('todayDisplayBar')){
      $('todayDisplayBar').innerHTML=`<span>🖥️ 显示器：<b>${d.display.count||1}</b> 屏 (${curIdx})</span><span>🖱️ 点击：<b>${fmtNum(clicks)}</b> 次 (左 ${fmtNum(s.left_click||0)} / 右 ${fmtNum(s.right_click||0)} / 中 ${fmtNum(s.middle_click||0)})</span><span>↕ 滚轮：<b>${fmtNum(s.scroll_events||0)}</b> 次</span><span>⇄ 跨屏：<b>${fmtNum(sw)}</b> 次</span><span>☾ 今日空闲：<b>${fmtSec(s.idle_seconds||0)}</b></span>`;
    }
  }
  $('ops').textContent=fmtNum((s.keys||0)+(s.left_click||0)+(s.right_click||0)+(s.middle_click||0)+(s.scroll_events||0));
  $('longest').textContent=fmtSec(d.longest_focus_seconds);
  $('rhythm').textContent=d.rhythm||0;
  $('rhythmBar').style.width=(d.rhythm||0)+'%';
}

function sceneState(){
  const d=state.data||{},s=d.summary||{},sess=d.active_session,w=d.world||{},active=Number(s.active_seconds||0),worldState=w.pelican_state||null;
  const firedList=d.reminders?.fired||w.fired_reminders||[];
  const hasAlert=firedList.length>0;
  let cls='';
  const time=w.time_phase||(()=>{const h=new Date().getHours();return h>=19||h<6?'night':h>=17?'dusk':h<9?'morning':'day';})();
  if(time==='night')cls+='night ';
  let title='准备开工',hint='鹈鹕正在整理桌面。',speech='“今天准备做一件什么小事？”';
  if(hasAlert){
    cls+='reminder-alert';
    const topAlert=firedList[0];
    title='🔔 提醒响铃中！';
    hint=`定时提醒已触发（共 ${firedList.length} 条待确认）`;
    speech=`“叮铃铃！别忘了：${topAlert.text}！”`;
    if(state.lastAlertId!==topAlert.id){state.lastAlertId=topAlert.id;playUiSound();}
  }else if(w.pomodoro?.active&&w.pomodoro.phase==='break'){
    cls+='coffee';title='番茄小憩中';hint='小鹈鹕捧起咖啡提醒你活动肩膀。';speech='“喝口热饮、看看远处吧！”';
  }else if(w.ai_coding_active){
    cls+='working';title='AI 协同编码中';hint='小鹈鹕正与你的 AI 编程伙伴并肩推进。';speech='“人机默契配合中！”';
  }else if(w.work_state==='slacking'||worldState==='slacking'){
    cls+='slacking';title='快乐摸鱼中';hint='小鹈鹕正吸着珍珠奶茶偷偷放松。';speech='“劳逸结合，喝口奶茶再冲！”';
  }else if(worldState==='celebrating'){
    cls+='celebrating';title='打卡欢呼中';hint='小鹈鹕正为你刚完成的事项鼓掌！';speech='“干得漂亮，又推进了一步！”';
  }else if(worldState==='happy'){
    cls+='happy';title='心情雀跃';hint='收获满满，小鹈鹕大喉囊鼓鼓的。';speech='“今天的手气和节奏都超棒！”';
  }else if(worldState==='greeting'){
    cls+='greeting';title='元气开工';hint='小鹈鹕挥着翅膀向你问好。';speech='“早安开工！今天我也在工位陪你！”';
  }else if(worldState==='thinking'){
    cls+='thinking';title='深度思考中';hint='小鹈鹕托着下巴陪你推敲方案。';speech='“嗯…好思路马上就要浮现啦！”';
  }else if(worldState==='coffee'){
    cls+='coffee';title='咖啡慢享';hint='小鹈鹕正抿着热咖啡回味刚才的进展。';speech='“忙完一段，抿口热咖啡喘口气～”';
  }else if(worldState==='tired'||active>4*3600){
    cls+='tired';title='今天已经很努力了';hint='鹈鹕偷偷看了一眼空咖啡杯。';speech='“我们去窗边站两分钟？”';
  }else if(worldState==='focused'){
    cls+='focused working';title='深度心流中';hint='已经连续专注 '+fmtSec(sess?.live_seconds||0);speech='“思绪全开，保持这个节奏！”';
  }else if(w.work_state==='working'||sess){
    cls+='working';title='专注中';hint='已经连续工作 '+fmtSec(sess?.live_seconds||0);speech='“看起来状态不错。”';
  }else if(w.work_state==='active'||active>2*3600){
    cls+='working';title='工作进行中';hint='鹈鹕的翅膀偶尔敲敲键盘。';speech='“一小段一小段地做，也很好。”';
  }else if(worldState==='sleepy'){
    cls+='sleepy';title='夜深困倦';hint='夜深了，小鹈鹕眼皮正在打架。';speech='“夜深啦，早点休息明天再战～”';
  }else if(w.work_state==='resting'||(s.idle_seconds||0)>1800){
    cls+='resting';title='休息时间';hint='鹈鹕正在看窗外。';speech='“休息也算一天的一部分。”';
  }
  const el=$('scene');
  if(el){
    ['night','working','slacking','tired','steady','resting','sleepy','thinking','focused','celebrating','coffee','happy','greeting','reminder-alert','scene-dual','scene-sunset','scene-coffee'].forEach(k=>el.classList.remove(k));
    if(worldState){el.dataset.pelicanState=worldState;}else delete el.dataset.pelicanState;
    cls.trim().split(/\s+/).filter(Boolean).forEach(k=>el.classList.add(k));
    if(w.scene==='dual_monitor_office')el.classList.add('scene-dual');
    if(w.scene==='sunset_office')el.classList.add('scene-sunset');
    const effSkin=w.visual_pelican_skin||w.pelican||'classic';
    if(effSkin==='coffee_pelican')el.classList.add('scene-coffee');
    el.dataset.worldScene=w.scene||'office';
    el.dataset.pelicanSkin=effSkin;
    el.dataset.outfit=w.outfit||'default';
    const sceneWeather=(w.scene_weather&&w.scene_weather!=='clear')?w.scene_weather:(state.realWeatherKind||'');
    if(sceneWeather){el.dataset.weather=sceneWeather;el.classList.toggle('raining',sceneWeather==='rain');el.classList.toggle('snowing',sceneWeather==='snow');}
    else if(!weatherEnabled){delete el.dataset.weather;el.classList.remove('raining','snowing');}
    if(w.effect)el.dataset.effect=w.effect; else delete el.dataset.effect;
    el.dataset.time=time;
    el.dataset.artScene=time==='night'?'night':(time==='dusk'?'dusk':'day');
    el.dataset.monitors=String(Math.min(3,Math.max(1,Number(w.display_count||d.display?.count||1))));
    const equippedSet=new Set(w.decorations||[]);
    if(w.accessory==='sailor_hat')equippedSet.add('sailor_hat');
    document.querySelectorAll('#equippedDecorLayer [data-decor-id]').forEach(img=>{
      img.classList.toggle('is-equipped',equippedSet.has(img.dataset.decorId));
    });
    const accBadge=$('sceneAccessoryBadge');
    if(accBadge){
      const outfitNote=(w.outfit&&w.outfit!=='default')?` · ${ITEM_ICONS[w.outfit]||w.outfit}`:'';
      if(w.accessory||outfitNote){
        const accPart=w.accessory?(ITEM_ICONS[w.accessory]||w.accessory):'🎨 装扮';
        accBadge.textContent=`${accPart}${outfitNote} · 桌宠已同步`;
        accBadge.classList.remove('hidden');
      }else{
        accBadge.classList.add('hidden');
      }
    }
    if(window.PelicanAtmosphere){
      window.PelicanAtmosphere.syncWearableAccessory(w.accessory);
    }
  }
  if($('pelicanState'))$('pelicanState').textContent=title;
  if($('sceneHint'))$('sceneHint').textContent=hint;
  if($('petSpeech'))$('petSpeech').textContent=speech;
  if($('sceneBubble'))$('sceneBubble').textContent='🐦 '+speech.replaceAll('“','').replaceAll('”','');
  if($('petState'))$('petState').textContent=sess?'专注中':active>0?'工作过':'待命';
  if($('sideMood'))$('sideMood').textContent=title;
  if($('sidePetText'))$('sidePetText').textContent=hint;
}

function renderPet(){
  const l=state.data?.lifetime||{};
  const petEnabled=state.data?.world?.desktop_pet!==false;
  const mainPet=$('pelican');
  if(mainPet)mainPet.style.display=petEnabled?'':'none';
  const sidePet=document.querySelector('.rail-pet');
  if(sidePet)sidePet.style.display=petEnabled?'':'none';
  $('level').textContent=l.level||1;
  $('streak').textContent=state.data?.streak||0;
  const pct=state.growth?.profile?.progress_pct!=null?Number(state.growth.profile.progress_pct):Math.min(100,((Number(l.xp||0)%600)/600)*100);
  $('levelBar').style.width=pct+'%';
  $('lifetimeText').textContent=`累计工作 ${fmtSec((l.active_hours||0)*3600)}`;
  const html=(l.unlocked||[]).map(x=>`<span>${ITEM_ICONS[x]||x}</span>`).join('');
  $('unlocks').innerHTML=html;
  $('settingsUnlocks').innerHTML=html||'<span>继续真实工作以解锁办公室内容。</span>';
  $('growthText').textContent=`等级 ${l.level||1} · 累计 ${l.active_hours||0} 小时 · 已解锁 ${(l.unlocked||[]).length} 件内容。`;
  if($('growthTextSettings'))$('growthTextSettings').textContent=`等级 ${l.level||1} · 已解锁 ${(l.unlocked||[]).length} 件场景与装扮。`;
  sceneState();
}

function renderSessions(){
  const list=state.data?.sessions||[];
  const active=state.data?.active_session;
  $('focusStatus').textContent=active?'专注中':'待命';
  $('focusLive').textContent=fmtSec(active?active.live_seconds:(list[0]?.active_seconds||0));
  $('focusHint').textContent=active?'当前 Session':'最近 Session';
  $('sessionList').innerHTML=list.slice(-6).reverse().map(x=>`<div class="session"><b>${fmtSec(x.active_seconds)}</b><span>${new Date(x.started_at).toLocaleTimeString('zh-CN',{hour12:false,hour:'2-digit',minute:'2-digit'})} · ${(x.categories||'').split(',').map(k=>CAT[k]?.[0]||k).filter(Boolean).join(' → ')}</span></div>`).join('')||'<div class="empty">今天还没有完整 Session。</div>';
}

function mergeTimeline(tl){
  const events=[];
  for(const x of tl||[]){
    const t=x.slice_start;
    const dt=new Date(t.replace(' ','T'));
    events.push({...x,minute:dt.getHours()*60+dt.getMinutes()});
  }
  return events;
}

function renderTimeline(){
  const tl=mergeTimeline(state.data?.timeline||[]), track=$('track'), seg=$('segments');
  track.style.minWidth=(Math.max(960,960*state.zoom))+'px';
  $('hours').innerHTML=Array.from({length:25},(_,i)=>`<span>${String(i).padStart(2,'0')}:00</span>`).join('');
  seg.innerHTML=tl.map(x=>{
    const left=x.minute/1440*100;
    const width=Math.max(.25,x.seconds/86400*100);
    const c=CAT[x.category]?.[1]||'#9aa';
    return `<div class="seg" data-min="${x.minute}" style="left:${left}%;width:${width}%;background:${c}"></div>`;
  }).join('');
  $('legend').innerHTML=Object.entries(CAT).filter(([k])=>tl.some(x=>x.category===k)).map(([,v])=>`<span><i style="background:${v[1]}"></i>${v[0]}</span>`).join('');
  setupScrubber($('track'),$('scrub'),$('scrubLabel'));
}

function setupScrubber(track,scrub,label){
  let drag=false;
  const set=(x,interactive=false)=>{
    const r=track.getBoundingClientRect();
    if(!r.width)return;
    const p=Math.max(0,Math.min(1,(x-r.left)/r.width));
    scrub.style.left=(p*100)+'%';
    const m=Math.round(p*1440);
    label.textContent=String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
    if(!interactive)return;
    const found=(state.data?.timeline||[]).find(x=>{
      const dt=new Date(x.slice_start.replace(' ','T'));
      const min=dt.getHours()*60+dt.getMinutes();
      return m>=min&&m<=min+Math.max(1,x.seconds/60);
    });
    $('sceneBubble').textContent=found?`🐦 ${CAT[found.category]?.[0]||found.category} · ${fmtSec(found.seconds)}`:'🐦 这一刻比较安静。';
  };
  scrub.onpointerdown=e=>{drag=true;scrub.setPointerCapture(e.pointerId);set(e.clientX,true);};
  scrub.onpointermove=e=>{if(drag)set(e.clientX,true);};
  scrub.onpointerup=()=>{drag=false;};
  const now=new Date();
  const nowPct=(now.getHours()*60+now.getMinutes())/1440;
  scrub.style.left=(nowPct*100)+'%';
  label.textContent=String(now.getHours()).padStart(2,'0')+':'+String(now.getMinutes()).padStart(2,'0');
}

function renderBigTimeline(){
  const src=$('segments').innerHTML;
  $('bigSegments').innerHTML=src;
  $('bigHours').innerHTML=Array.from({length:25},(_,i)=>`<span>${String(i).padStart(2,'0')}</span>`).join('');
  $('bigTrack').style.minWidth='1440px';
  setupScrubber($('bigTrack'),$('bigScrub'),$('bigLabel'));
  const a=state.data?.summary||{};
  const sessCount=(state.data?.sessions||[]).length;
  $('timelineSummary').innerHTML=`<div><small>活跃</small><b>${fmtSec(a.active_seconds)}</b></div><div><small>空闲</small><b>${fmtSec(a.idle_seconds)}</b></div><div><small>专注 Session</small><b>${sessCount} 段（最长 ${fmtSec(state.data?.longest_focus_seconds)}）</b></div><div><small>主要类型</small><b>${mainCategory()}</b></div><div><small>当前状态</small><b>${state.data?.active_session?'专注中':'待命'}</b></div>`;
}
function mainCategory(){return (state.data?.apps||[])[0]?CAT[(state.data.apps[0].category)]?.[0]||state.data.apps[0].category:'—';}

function renderApps(){
  const apps=(state.data?.apps||[]).filter(x=>x.seconds>0);
  const max=Math.max(...apps.map(x=>x.seconds),1);
  $('apps').innerHTML=Object.entries(CAT).filter(([k])=>apps.some(x=>x.category===k)).map(([k,v])=>{
    const x=apps.find(x=>x.category===k);
    return `<div class="app-row"><div><span>${v[0]}</span><b>${fmtSec(x.seconds)}</b></div><div class="bar"><i style="width:${x.seconds/max*100}%;background:${v[1]}"></i></div></div>`;
  }).join('')||'<div class="empty">今天还没有足够的工作活动。</div>';

  const activeApps=apps.filter(x=>x.category!=='idle');
  const totalSec=activeApps.reduce((acc,x)=>acc+Number(x.seconds||0),0);
  const donut=$('donutChart'), donutTotal=$('donutTotal'), donutLegend=$('donutLegend');
  if(donutTotal)donutTotal.textContent=fmtSec(totalSec||state.data?.summary?.active_seconds||0);
  if(donut){
    if(totalSec>0){
      let cursorPct=0;
      const stops=activeApps.map(x=>{
        const pct=(Number(x.seconds||0)/totalSec)*100;
        const start=cursorPct.toFixed(2);
        cursorPct+=pct;
        const color=CAT[x.category]?.[1]||'#6ca6bf';
        return `${color} ${start}% ${cursorPct.toFixed(2)}%`;
      });
      donut.style.background=`conic-gradient(${stops.join(', ')})`;
    }else{
      donut.style.background='conic-gradient(#dbe6ee 0% 100%)';
    }
  }
  if(donutLegend){
    donutLegend.innerHTML=activeApps.length
      ? activeApps.map(x=>{
          const meta=CAT[x.category]||[x.category,'#6ca6bf'];
          return `<div class="donut-item"><i style="background:${meta[1]}"></i><span>${meta[0]}</span><b>${fmtSec(x.seconds)}</b></div>`;
        }).join('')
      : '<div class="empty">开始工作后自动汇总各类型时长。</div>';
  }
}

function renderTodos(){
  const t=state.data?.todos||[],done=t.filter(x=>x.done),todo=t.filter(x=>!x.done);
  $('todoCount').textContent=`${done.length}/${t.length}`;
  $('todos').innerHTML=todo.map(x=>`<div class="todo-row"><label class="todo"><input type="checkbox" data-id="${x.id}"><span>${esc(x.title)}</span></label><button class="todo-delete" type="button" data-delete-id="${x.id}" aria-label="删除">×</button></div>`).join('')||'<div class="empty">TODO 已清空。</div>';
  $('doneTodos').innerHTML=done.map(x=>`<div class="todo-row"><div class="todo done">✓ ${esc(x.title)}</div><button class="todo-delete" type="button" data-delete-id="${x.id}" aria-label="删除">×</button></div>`).join('')||'<div class="empty">DONE 还在等着。</div>';
  $('todoBoardCount').textContent=todo.length;
  $('boardTodos').innerHTML=todo.slice(0,4).map(x=>`<span>□ ${esc(x.title)}</span>`).join('');
  $('boardDone').innerHTML=done.slice(0,4).map(x=>`<span>✓ ${esc(x.title)}</span>`).join('');
  document.querySelectorAll('#todos input').forEach(i=>i.onchange=async()=>{
    const r=await fetch(`/api/todos/${i.dataset.id}`,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({done:i.checked})});
    if(!r.ok){i.checked=!i.checked;return;}
    if(i.checked)playUiSound();
    getData(state.range);
  });
  document.querySelectorAll('[data-delete-id]').forEach(b=>b.onclick=async()=>{
    const r=await fetch(`/api/todos/${b.dataset.deleteId}`,{method:'DELETE'});
    if(r.ok)getData(state.range);
  });
}
function esc(s){return String(s).replace(/[&<>\\\"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','\\':'&#92;','"':'&quot;'}[c]));}

function renderStickersAndReminders(){
  const tags=state.data?.tags||[];
  const rem=state.data?.reminders||{fired:[],pending:[]};
  const wall=$('wbStickerWall');
  if(wall){
    wall.innerHTML=tags.map(t=>`<div class="wb-sticker ${esc(t.color||'yellow')} ${t.done?'done':''}" data-tag-id="${t.id}" style="left:${t.pos_x}%;top:${t.pos_y}%;--tilt:${t.tilt||-2}deg"><div>${esc(t.text)}</div><div class="wb-sticker-foot"><span>#${esc(t.group_name||'灵感')}</span><div><button type="button" data-wb-tag-rem="${t.id}" title="转为15分钟提醒">⏰</button> <button type="button" data-wb-tag-done="${t.id}" data-done="${t.done?'1':'0'}">${t.done?'↩':'✓'}</button> <button type="button" data-wb-tag-del="${t.id}">×</button></div></div></div>`).join('');
    wall.querySelectorAll('[data-wb-tag-done]').forEach(b=>b.onclick=async e=>{
      e.stopPropagation();
      await fetch(`/api/tags/${b.dataset.wbTagDone}`,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({done:b.dataset.done!=='1'})});
      getData(state.range);
    });
    wall.querySelectorAll('[data-wb-tag-rem]').forEach(b=>b.onclick=async e=>{
      e.stopPropagation();
      await fetch(`/api/tags/${b.dataset.wbTagRem}/convert`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({target:'reminder',minutes_from_now:15})});
      getData(state.range);
    });
    wall.querySelectorAll('[data-wb-tag-del]').forEach(b=>b.onclick=async e=>{
      e.stopPropagation();
      await fetch(`/api/tags/${b.dataset.wbTagDel}`,{method:'DELETE'});
      getData(state.range);
    });
    wall.querySelectorAll('.wb-sticker').forEach(card=>{
      let drag=false,moved=false;
      card.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;drag=true;moved=false;card.setPointerCapture(e.pointerId);});
      card.addEventListener('pointermove',e=>{
        if(!drag)return;
        const r=$('scene').getBoundingClientRect();
        card.style.left=Math.max(6,Math.min(90,((e.clientX-r.left)/Math.max(1,r.width))*100)).toFixed(2)+'%';
        card.style.top=Math.max(8,Math.min(82,((e.clientY-r.top)/Math.max(1,r.height))*100)).toFixed(2)+'%';
        moved=true;
      });
      card.addEventListener('pointerup',async()=>{
        if(!drag)return;drag=false;if(!moved)return;
        await fetch(`/api/tags/${card.dataset.tagId}`,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({pos_x:parseFloat(card.style.left),pos_y:parseFloat(card.style.top)})});
      });
    });
  }
  const fired=rem.fired||[],pending=rem.pending||[];
  if($('wbRemBadge'))$('wbRemBadge').textContent=String(fired.length+pending.length);
  const alertBox=$('wbReminderAlert');
  if(alertBox){
    if(fired.length>0){
      alertBox.classList.remove('hidden');
      if($('wbAlertText'))$('wbAlertText').textContent=fired[0].text;
      if($('wbAckDismiss'))$('wbAckDismiss').dataset.remId=String(fired[0].id);
      if($('wbAckSnooze'))$('wbAckSnooze').dataset.remId=String(fired[0].id);
    }else{
      alertBox.classList.add('hidden');
    }
  }
  const pBox=$('wbPendingRems');
  if(pBox){
    pBox.innerHTML=pending.slice(0,4).map(r=>{
      const m=Math.max(1,Math.ceil(Number(r.remaining_seconds||0)/60));
      return `<div class="wb-rem-row"><span>⏰ ${esc(r.text)} (${m}m)</span><button type="button" data-wb-rem-del="${r.id}" title="取消">×</button></div>`;
    }).join('')||'<small style="color:#94a3b8;">可输入“20分钟后开会”或“每天15:30喝水”</small>';
    pBox.querySelectorAll('[data-wb-rem-del]').forEach(b=>b.onclick=async()=>{
      await fetch(`/api/reminders/${b.dataset.wbRemDel}`,{method:'DELETE'});
      getData(state.range);
    });
  }
}

function renderStats(){
  const s=state.data?.summary||{};
  const mMeters=Number(s.cursor_distance_m||0);
  const mouseLabel=fmtNum(Math.round(s.cursor_distance_px||0))+' px'+(mMeters>=0.05?` (${mMeters.toFixed(1)} m)`:'');
  const totalClicks=(s.left_click||0)+(s.right_click||0)+(s.middle_click||0);
  const summaryHtml=[
    ['有效工作',fmtSec(s.active_seconds)],
    ['空闲离开',fmtSec(s.idle_seconds)],
    ['键盘按键',fmtNum(s.keys)],
    ['可打印字符',fmtNum(s.text_chars)+' 字'],
    ['鼠标点击',fmtNum(totalClicks)+' 次'],
    ['鼠标移动',mouseLabel],
    ['行为事件',fmtNum(s.activity_events||0)],
    ['最长专注',fmtSec(state.data?.longest_focus_seconds)]
  ].map(x=>`<div><small>${x[0]}</small><b>${x[1]}</b></div>`).join('');
  if($('statsReport'))$('statsReport').innerHTML=summaryHtml;
  if($('reportGrid'))$('reportGrid').innerHTML=summaryHtml;

  const otherKeys=Math.max(0,(s.keys||0)-(s.text_chars||0)-(s.backspace||0)-(s.delete_count||0)-(s.enter_count||0)-(s.space_count||0));
  const kb=$('statsKeyBreakdown');
  if(kb){
    kb.innerHTML=[
      `左键 ${fmtNum(s.left_click||0)} / 右键 ${fmtNum(s.right_click||0)} / 中键 ${fmtNum(s.middle_click||0)}`,
      `退格 ${fmtNum(s.backspace||0)}`,
      `删除 ${fmtNum(s.delete_count||0)}`,
      `回车 ${fmtNum(s.enter_count||0)}`,
      `空格 ${fmtNum(s.space_count||0)}`,
      `其他功能/控制键 ${fmtNum(otherKeys)}`,
      `滚轮 ${fmtNum(s.scroll_events||0)} 次 (${fmtNum(Math.round(s.scroll_distance_px||0))} px)`,
      `跨屏切换 ${fmtNum(s.monitor_switches||0)} 次`
    ].map(t=>`<span>${t}</span>`).join('');
  }
  const tk=$('statsTopKeys');
  if(tk){
    fetch(`/api/keys/top?range=${state.range}`).then(r=>r.ok?r.json():null).then(kd=>{
      if(!kd||!$('statsTopKeys'))return;
      const names={char:'可打印字符键',space:'Space 空格',enter:'Enter 回车',backspace:'Backspace 退格',delete:'Delete 删除',tab:'Tab 缩进'};
      $('statsTopKeys').innerHTML=(kd.items||[]).length
        ?kd.items.map(x=>`<span>⌨ ${esc(names[x.key_name]||x.key_name)} × ${fmtNum(x.count)}</span>`).join('')
        :'<span>暂无键位分类记录</span>';
    }).catch(()=>{});
  }

  const days=state.data?.days||[];
  const max=Math.max(...days.map(x=>x.active_seconds),1);
  const trendHtml=days.map(x=>`<div class="trend-col"><b>${fmtSec(x.active_seconds)}</b><i style="height:${Math.max(5,x.active_seconds/max*190)}px"></i><small>${x.day.slice(5)}</small></div>`).join('')||'<div class="empty">没有历史数据。</div>';
  if($('statsTrend'))$('statsTrend').innerHTML=trendHtml;
  if($('trendChart'))$('trendChart').innerHTML=trendHtml;

  const catListEl=$('statsCategoryList');
  if(catListEl){
    const catRows=(state.data?.apps||[]).filter(x=>x.seconds>0);
    const maxCat=Math.max(...catRows.map(x=>x.seconds),1);
    catListEl.innerHTML=catRows.length
      ?catRows.map(x=>{
          const meta=CAT[x.category]||[x.category,'#6ca6bf'];
          return `<div class="app-row"><div><span>${esc(meta[0])}</span><b>${fmtSec(x.seconds)}</b></div><div class="bar"><i style="width:${(x.seconds/maxCat)*100}%;background:${meta[1]}"></i></div></div>`;
        }).join('')
      :'<div class="empty">当前时间范围暂无分类时长记录。</div>';
  }
  const sessListEl=$('statsSessionList');
  if(sessListEl){
    const sessRows=state.data?.sessions||[];
    const reasonMap={idle:'空闲结束',shutdown:'关闭保存',recovered:'重启恢复',midnight_rollover:'零点跨天拆分'};
    sessListEl.innerHTML=sessRows.length
      ?sessRows.slice(0,12).map(x=>{
          const cats=(x.categories||'').split(',').map(k=>CAT[k]?.[0]||k).filter(Boolean).join(' → ')||'专注工作';
          const rLabel=x.ended_at?(reasonMap[x.ended_reason]||x.ended_reason||'已结束'):'进行中';
          return `<div class="session"><b>${fmtSec(x.active_seconds)}</b><span>${esc((x.started_at||'').replace('T',' ').slice(5,16))} · ${esc(cats)} · ${esc(rLabel)}</span></div>`;
        }).join('')
      :'<div class="empty">当前时间范围暂无完整专注 Session。</div>';
  }

  const range=state.range;
  const csv=$('csv'),xlsx=$('xlsx');
  if(csv)csv.href=`/api/export/csv?range=${range}`;
  if(xlsx)xlsx.href=`/api/export/xlsx?range=${range}`;
}

async function loadSettings(){
  const s=await (await fetch('/api/settings')).json();
  weatherEnabled=!!s.weather_enabled;
  state.weatherCity=s.weather_city||'';
  soundsEnabled=!!s.sounds_enabled;
  if($('autostartSettings'))$('autostartSettings').checked=s.autostart;
  if($('autostart'))$('autostart').checked=s.autostart;
  if($('desktopPet'))$('desktopPet').checked=s.desktop_pet;
  if($('soundsEnabled'))$('soundsEnabled').checked=s.sounds_enabled;
  if($('weatherEnabled'))$('weatherEnabled').checked=s.weather_enabled;
  if($('weatherCity'))$('weatherCity').value=s.weather_city||'';
  if($('workKeywords'))$('workKeywords').value=s.work_keywords||'';
  if($('slackingKeywords'))$('slackingKeywords').value=s.slacking_keywords||'';
  if($('idleSeconds'))$('idleSeconds').value=s.idle_seconds;
  state.onboardingDone=!!s.onboarding_done;
  if(!state.onboardingDone && !state.onboardingPrompted && !location.search.includes('nosse=1')){
    state.onboardingPrompted=true;
    openOnboarding(0);
  }
}
function playUiSound(){if(!soundsEnabled)return;try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;const c=new C(),o=c.createOscillator(),g=c.createGain();o.frequency.value=880;g.gain.value=.035;o.connect(g);g.connect(c.destination);o.start();g.gain.exponentialRampToValueAtTime(.0001,c.currentTime+.12);o.stop(c.currentTime+.12);o.onended=()=>c.close();}catch(_e){}}
window.playStudioChirp=playUiSound;
async function patch(key,value){const r=await fetch('/api/settings',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({[key]:value})});if(!r.ok)throw new Error(`settings ${r.status}`);return r.json();}
async function saveSetting(key,value,after){try{await patch(key,value);if(after)await after();}catch(e){console.error(e);await loadSettings();if(key==='weather_enabled')renderWeather();}}

on('autostartSettings','change',e=>saveSetting('autostart',e.target.checked));
on('autostart','change',e=>saveSetting('autostart',e.target.checked));
on('desktopPet','change',e=>saveSetting('desktop_pet',e.target.checked,()=>{if(state.data?.world)state.data.world.desktop_pet=e.target.checked;renderPet();}));
on('soundsEnabled','change',e=>{soundsEnabled=e.target.checked;saveSetting('sounds_enabled',e.target.checked);});
on('weatherEnabled','change',e=>{weatherEnabled=e.target.checked;saveSetting('weather_enabled',e.target.checked,renderWeather);});
on('weatherCity','change',e=>{state.weatherCity=e.target.value.trim();try{localStorage.removeItem('pelican.weather.v1');}catch(_e){}saveSetting('weather_city',state.weatherCity,renderWeather);});
on('workKeywords','change',e=>saveSetting('work_keywords',e.target.value));
on('slackingKeywords','change',e=>saveSetting('slacking_keywords',e.target.value));
on('idleSeconds','change',e=>saveSetting('idle_seconds',Number(e.target.value)));
on('wbTagForm','submit',async e=>{
  e.preventDefault();
  const txt=$('wbTagInput').value.trim();
  if(!txt)return;
  const color=$('wbTagColor')?.value||'yellow';
  const r=await fetch('/api/tags',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text:txt,color,group_name:'灵感'})});
  if(r.ok){$('wbTagInput').value='';playUiSound();getData(state.range);}
});
on('wbRemForm','submit',async e=>{
  e.preventDefault();
  const txt=$('wbRemInput').value.trim();
  if(!txt)return;
  const hasNatural=/^(每天|每日|工作日|半个?小时|\d+|[一二两三四五六七八九十]+|早上|上午|中午|下午|傍晚|晚上|今晚)/.test(txt)&&/(秒|分|小时|点|:|：)/.test(txt);
  const body=hasNatural?{text:txt}:{text:txt,minutes_from_now:15};
  const r=await fetch('/api/reminders',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  if(r.ok){$('wbRemInput').value='';playUiSound();getData(state.range);}
});
const ackWbRem=async(action)=>{
  const id=$('wbAckDismiss')?.dataset.remId;
  if(!id)return;
  const r=await fetch(`/api/reminders/${id}/ack`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,snooze_minutes:5})});
  if(r.ok){playUiSound();getData(state.range);}
};
on('wbAckDismiss','click',()=>ackWbRem('dismiss'));
on('wbAckSnooze','click',()=>ackWbRem('snooze'));
on('todoForm','submit',async e=>{
  e.preventDefault();
  const v=$('todoInput').value.trim();
  if(!v)return;
  const r=await fetch('/api/todos',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({title:v})});
  if(!r.ok){console.error('todo create failed',r.status);return;}
  $('todoInput').value='';
  getData(state.range);
});
on('nowBtn','click',()=>{
  const track=$('track'),scrub=$('scrub'),lbl=$('scrubLabel');
  if(!track||!scrub)return;
  const now=new Date();
  const p=(now.getHours()*60+now.getMinutes())/1440;
  scrub.style.left=(p*100)+'%';
  if(lbl)lbl.textContent=String(now.getHours()).padStart(2,'0')+':'+String(now.getMinutes()).padStart(2,'0');
});
on('zoomPlus','click',()=>{state.zoom=Math.min(2.5,state.zoom+.5);renderTimeline();if($('zoomLabel'))$('zoomLabel').textContent=state.zoom+'×';});
on('zoomMinus','click',()=>{state.zoom=Math.max(1,state.zoom-.5);renderTimeline();if($('zoomLabel'))$('zoomLabel').textContent=state.zoom+'×';});
on('startReplay','click',async()=>{
  try{
    const r=await fetch('/api/replay');
    if(!r.ok)throw new Error(`replay ${r.status}`);
    const ev=(await r.json()).events||[];
    if(!ev.length){$('replayCategory').textContent='今天还没有可回放的活动';return;}
    clearInterval(state.replayTimer);
    let i=0;
    $('startReplay').textContent='↻ 重播';
    state.replayTimer=setInterval(()=>{
      if(i>=ev.length){clearInterval(state.replayTimer);$('startReplay').textContent='▶ 开始播放';return;}
      const e=ev[i++],d=new Date(e.slice_start.replace(' ','T'));
      $('replayTime').textContent=d.toLocaleTimeString('zh-CN',{hour12:false,hour:'2-digit',minute:'2-digit'});
      $('replayCategory').textContent=CAT[e.category]?.[0]||e.category;
      $('replayDesc').textContent=`${fmtSec(e.seconds)} · ${e.events||0} 次行为`;
      $('replayBar').style.width=(i/ev.length*100)+'%';
      $('replayScene').className='replay-scene '+e.category;
    },500);
  }catch(e){console.error(e);$('replayCategory').textContent='回放数据暂时不可用';}
});
on('forgetToday','click',async()=>{
  if(!confirm('删除今天的统计与时间轴？此操作不可恢复。'))return;
  const r=await fetch('/api/forget-today',{method:'POST'});
  if(!r.ok){console.error('forget today failed',r.status);return;}
  getData(state.range);
  getGrowth();
});
document.querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>{
  document.querySelectorAll('.tabs button').forEach(x=>x.classList.remove('active'));
  b.classList.add('active');
  state.range=b.dataset.range;
  getData(state.range);
});

function setupDonation(){
  const modal=$('donateModal'),btn=$('donateBtn'),img=$('wechatQr'),fallback=$('qrFallback'),close=$('donateClose'),backdrop=$('donateBackdrop');
  if(!modal||!btn)return;
  if(img)img.onerror=()=>{img.style.display='none';if(fallback)fallback.style.display='block';};
  btn.addEventListener('click',()=>{modal.classList.remove('hidden');document.body.classList.add('modal-open');});
  if(close)close.addEventListener('click',()=>{modal.classList.add('hidden');document.body.classList.remove('modal-open');});
  if(backdrop)backdrop.addEventListener('click',()=>{if(close)close.click();});
}

async function renderWeather(){
  const scene=$('scene'), cacheKey='pelican.weather.v1', cacheMaxAge=30*60*1000, requestId=++state.weatherRequestId;
  if(state.weatherController){try{state.weatherController.abort();}catch(_e){}state.weatherController=null;}
  const iconEl=$('weatherArtIcon');
  const show=(x,source)=>{
    if(!x||x.enabled===false)return;
    const cityPrefix=x.city?(x.city+' '):'';
    if($('weather')){
      $('weather').textContent=cityPrefix+x.temperature+'°C · '+x.label;
      $('weather').title=source==='cache'?'使用最近一次天气缓存':(x.source==='offline_fallback'?'离线季节微气候兜底':'实时天气');
    }
    if(iconEl){iconEl.src=WEATHER_ART[x.artKind||x.kind]||WEATHER_ART.clear;iconEl.style.display='';}
    state.realWeatherKind=x.kind||'clear';
    const sceneWeather=state.data?.world?.scene_weather;
    const effWeather=(sceneWeather&&sceneWeather!=='clear')?sceneWeather:state.realWeatherKind;
    if(scene){scene.dataset.realWeather=state.realWeatherKind;scene.dataset.weather=effWeather;scene.classList.toggle('raining',effWeather==='rain');scene.classList.toggle('snowing',effWeather==='snow');}
    document.body.dataset.weather=effWeather;
  };
  if(!weatherEnabled){
    try{localStorage.removeItem('pelican.weather.v1');}catch(_e){}
    if($('weather')){$('weather').textContent='本地天气未启用';$('weather').title='未请求位置或天气服务';}
    if(iconEl)iconEl.style.display='none';
    state.realWeatherKind='';
    const sceneWeather=state.data?.world?.scene_weather;
    if(scene){
      delete scene.dataset.realWeather;
      if(sceneWeather&&sceneWeather!=='clear'){scene.dataset.weather=sceneWeather;scene.classList.toggle('raining',sceneWeather==='rain');scene.classList.toggle('snowing',sceneWeather==='snow');}
      else{delete scene.dataset.weather;scene.classList.remove('raining','snowing');}
    }
    delete document.body.dataset.weather;
    return;
  }
  const customCity=($('weatherCity')?.value||state.weatherCity||'').trim();
  let cached=null;
  try{cached=JSON.parse(localStorage.getItem(cacheKey)||'null');}catch(_e){}
  if(cached?.data && cached.city===customCity && cached.savedAt && Date.now()-cached.savedAt<cacheMaxAge){
    show(cached.data,'cache');
    return;
  }
  const fetchFromBackend=async(lat=null,lon=null)=>{
    if(requestId!==state.weatherRequestId||!weatherEnabled)return;
    const controller=new AbortController(); state.weatherController=controller;
    const timer=setTimeout(()=>controller.abort(),5000);
    try{
      const qs=new URLSearchParams();
      if(customCity)qs.set('city',customCity);
      else if(lat!==null&&lon!==null){qs.set('lat',String(lat));qs.set('lon',String(lon));}
      const r=await fetch('/api/weather?'+qs.toString(),{signal:controller.signal});
      if(!r.ok)throw new Error('weather '+r.status);
      const data=await r.json();
      if(data?.ok&&data.enabled!==false){
        show(data,'live');
        try{localStorage.setItem(cacheKey,JSON.stringify({savedAt:Date.now(),city:customCity,data}));}catch(_e){}
      }
    }catch(_e){
      if(cached?.data)show(cached.data,'cache');
      else if($('weather'))$('weather').textContent='本地晴好';
    }finally{clearTimeout(timer);}
  };
  if(customCity||!('geolocation' in navigator)){
    await fetchFromBackend();
    return;
  }
  navigator.geolocation.getCurrentPosition(
    pos=>{void fetchFromBackend(pos.coords.latitude,pos.coords.longitude);},
    ()=>{void fetchFromBackend();},
    {enableHighAccuracy:false,maximumAge:cacheMaxAge,timeout:2600}
  );
}

function renderGrowth(){
  const g=state.growth||{},p=g.profile||{},maxLv=Number(p.max_level||24),pct=Number(p.progress_pct||0);
  const eq=Object.fromEntries((g.equipment||[]).filter(x=>!x.slot.startsWith('decoration:')).map(x=>[x.slot,x.item_id]));
  const decorEq=new Set((g.equipment||[]).filter(x=>x.item_type==='decoration').map(x=>x.item_id));
  const report=$('growthReport');
  if(report){
    report.innerHTML=[
      ['等级',`Lv.${p.level||1} / ${maxLv}`],
      ['XP',fmtNum(p.xp||0)],
      ['本级进度',fmtNum(p.xp_into_level||0)+' / '+fmtNum(Math.max(0,(p.next_level_xp||0)-(p.level_xp_start||0)))],
      ['累计工作',fmtSec((p.active_hours||0)*3600)],
      ['已解锁',(g.unlocks||[]).length+' / '+(g.unlock_catalog||[]).length],
      ['成就',(g.achievements||[]).length+' / '+(g.achievement_catalog||[]).length]
    ].map(x=>'<div><small>'+x[0]+'</small><b>'+x[1]+'</b></div>').join('')+
    '<div class="growth-xp"><small>'+(p.level>=maxLv?'已达满级传奇工作室':'距下一级 '+fmtNum(p.xp_to_next_level||0)+' XP')+'</small><i style="width:'+pct+'%"></i></div>';
  }
  const ae=$('growthAchievements');
  if(ae){
    ae.innerHTML=(g.achievement_catalog||[]).map(x=>{
      const medal=ACH_MEDALS[x.id]||'/assets/ui-art/medal-first.webp';
      const label=ACH_LABELS[x.id]||x.name||x.id;
      return `<div class="medal-card ${x.unlocked?'unlocked':'locked'}" title="${esc(x.description||'')}"><img src="${medal}" alt="" loading="lazy" draggable="false"><div><b>${x.unlocked?'✓ ':''}${esc(label)}</b><small>${esc(x.description||'')}${x.unlocked?'':' (+'+x.xp+' XP)'}</small></div></div>`;
    }).join('')||'<span>暂无成就。</span>';
  }
  const ue=$('growthUnlocks');
  if(ue)ue.innerHTML=(g.unlocks||[]).map(x=>'<span>'+(ITEM_ICONS[x.item_id]||x.item_id)+'</span>').join('')||'<span>继续真实工作以解锁内容。</span>';

  const renderVisualCards=(items,slot)=>{
    return (items||[]).map(x=>{
      const isEq=slot==='decoration'?decorEq.has(x.id):eq[slot]===x.id;
      const thumb=ITEM_THUMBS[x.id];
      const title=x.name||ITEM_ICONS[x.id]||x.id;
      const statusTxt=isEq?'✓ 已装备':(x.unlocked?'点击装备':'🔒 Lv.'+x.required_level);
      return `<button type="button" class="growth-visual-card ${x.unlocked?'':'locked'}${isEq?' equipped':''}" data-equip-slot="${slot}" data-equip-id="${x.id}" data-equipped="${isEq?'1':'0'}" ${x.unlocked?'':'disabled'}>`+
        (thumb?`<div class="growth-card-thumb"><img src="${thumb}" alt="" loading="lazy" draggable="false"></div>`:'')+
        `<div class="growth-card-title">${esc(title)}</div><div class="growth-card-meta">${statusTxt}</div></button>`;
    }).join('')||'<span>暂无内容。</span>';
  };

  if($('growthScenes'))$('growthScenes').innerHTML=renderVisualCards(g.collection?.scenes,'scene');
  if($('growthPelicans'))$('growthPelicans').innerHTML=renderVisualCards(g.collection?.pelicans,'pelican');
  if($('growthDecorations'))$('growthDecorations').innerHTML=renderVisualCards(g.collection?.decorations,'decoration');
  if($('growthAccessories'))$('growthAccessories').innerHTML=renderVisualCards(g.collection?.accessories,'accessory');

  [['outfits','growthOutfits','outfit'],['effects','growthEffects','effect']].forEach(([key,id,slot])=>{
    const el=$(id);
    if(!el)return;
    el.innerHTML=(g.collection?.[key]||[]).map(x=>{
      const isEq=eq[slot]===x.id;
      const iconLabel=ITEM_ICONS[x.id]||x.name;
      return '<button type="button" class="growth-item '+(x.unlocked?'':'locked')+(isEq?' equipped':'')+'" data-equip-slot="'+slot+'" data-equip-id="'+x.id+'" data-equipped="'+(isEq?'1':'0')+'" '+(x.unlocked?'':'disabled')+'>'+(isEq?'✓ ':(!x.unlocked?'🔒 ':''))+iconLabel+(x.unlocked?'':' · Lv.'+x.required_level)+'</button>';
    }).join('')||'<span>暂无内容。</span>';
  });

  document.querySelectorAll('[data-equip-slot]').forEach(b=>b.onclick=async()=>{
    const slot=b.dataset.equipSlot, itemId=b.dataset.equipId, already=b.dataset.equipped==='1';
    let r;
    if(already && ['decoration','accessory','effect'].includes(slot)){
      const slotKey=slot==='decoration'?`decoration:${itemId}`:slot;
      r=await fetch(`/api/equipment/${encodeURIComponent(slotKey)}`,{method:'DELETE'});
    }else{
      r=await fetch('/api/equipment',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({slot,item_id:itemId})});
    }
    if(!r.ok){console.error('equip failed',r.status);return;}
    playUiSound();
    await getGrowth();
    await getData(state.range);
  });
}

function renderAll(){renderMetrics();renderStickersAndReminders();renderPet();renderTimeline();renderSessions();renderTodos();renderApps();renderStats();}

function healthLabel(ok){return ok?'正常':'异常';}
function renderHealthPanel(h){
  const box=$('healthChecks');
  if(!box)return;
  const srcLabel=h.input_source==='pelican_pet'?'桌面伴侣单源桥接':'Python 本地钩子';
  const checks=[
    ['键盘监听 ('+srcLabel+')',h.keyboard_listener],
    ['鼠标监听 ('+srcLabel+')',h.mouse_listener],
    ['Tracker',h.tracker],
    ['SQLite WAL',h.database],
    ['Web UI',h.web],
    ['显示器检测',h.display]
  ];
  box.innerHTML=checks.map(([name,ok])=>'<span class="'+(ok?'ok':'bad')+'"><i></i>'+name+' · '+healthLabel(ok)+'</span>').join('');
  box.dataset.status=h.status||'degraded';
  const srcBadge=$('inputSourceBadge');
  if(srcBadge){
    srcBadge.textContent=h.input_source==='pelican_pet'?'采集源: 桌宠单源直连 (已挂起重复钩子)':'采集源: Python 本地钩子';
  }
}

async function refreshHealth(){
  if(document.hidden)return;
  try{
    const h=await (await fetch('/api/health')).json();
    const live=$('liveStatus');
    if(live){
      live.textContent=h.privacy_guard_active?'密码脱敏保护中':(h.status==='ok'?'监听中':(h.listeners?'监听恢复中':'监听异常'));
      live.title=h.listener_error||h.db_error||'';
      live.dataset.health=h.status;
    }
    renderHealthPanel(h);
  }catch(_e){
    const live=$('liveStatus');
    if(live)live.textContent='连接异常';
    renderHealthPanel({status:'degraded',keyboard_listener:false,mouse_listener:false,tracker:false,database:false,web:false,display:false});
  }
}

function setupUpdateAndOnboarding(){
  let latestUrl='';
  async function runUpdateCheck(force=false){
    const txt=$('updateStatusText'), dlBtn=$('openReleaseBtn'), chkBtn=$('checkUpdateBtn');
    if(!txt)return;
    if(chkBtn)chkBtn.disabled=true;
    txt.textContent='正在连接 GitHub Releases 检测版本…';
    try{
      const r=await fetch(`/api/update-check${force?'?force=1':''}`);
      const d=await r.json();
      if(d.ok){
        latestUrl=d.release_url||'';
        if(d.has_update){
          txt.textContent=`🎉 发现新版本 v${d.latest_version}（当前 v${d.current_version}），点击前往下载覆盖安装即可。`;
          if(dlBtn)dlBtn.classList.remove('hidden');
        }else{
          txt.textContent=`✓ 当前已是最新版本 v${d.current_version}`;
          if(dlBtn)dlBtn.classList.add('hidden');
        }
      }else{
        txt.textContent=d.message||'当前处于离线状态，稍后再试。';
      }
    }catch(_e){
      txt.textContent='检查更新失败，请检查网络连接后重试。';
    }finally{
      if(chkBtn)chkBtn.disabled=false;
    }
  }
  on('checkUpdateBtn','click',()=>void runUpdateCheck(true));
  on('openReleaseBtn','click',()=>{
    if(!latestUrl)return;
    void fetch('/api/open-external',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({url:latestUrl})});
  });

  let obIdx=0;
  const modal=$('onboardingModal');
  function renderOb(){
    document.querySelectorAll('#onboardSteps .onboard-pane').forEach((p,i)=>p.classList.toggle('hidden',i!==obIdx));
    document.querySelectorAll('#onboardDots i').forEach((d,i)=>d.classList.toggle('active',i===obIdx));
    if($('onboardPrevBtn'))$('onboardPrevBtn').style.visibility=obIdx===0?'hidden':'visible';
    if($('onboardNextBtn'))$('onboardNextBtn').textContent=obIdx===2?'立即开始 ✓':'下一步 →';
  }
  window.openOnboarding=(start=0)=>{
    if(!modal)return;
    obIdx=start;
    renderOb();
    modal.classList.remove('hidden');
  };
  async function finishOb(){
    if(modal)modal.classList.add('hidden');
    state.onboardingDone=true;
    try{await patch('onboarding_done',true);}catch(_e){}
  }
  on('onboardPrevBtn','click',()=>{if(obIdx>0){obIdx--;renderOb();}});
  on('onboardNextBtn','click',()=>{if(obIdx<2){obIdx++;renderOb();}else void finishOb();});
  on('onboardSkipBtn','click',()=>void finishOb());
  on('onboardBackdrop','click',()=>void finishOb());
  on('replayOnboardingBtn','click',()=>window.openOnboarding(0));

  if(!location.search.includes('nosse=1')){
    setTimeout(()=>void runUpdateCheck(false),3500);
  }
}

function connectEventStream(){
  const es=typeof window.__pelicanGetEventSource==='function'
    ? window.__pelicanGetEventSource()
    : (typeof EventSource!=='undefined' && !location.search.includes('nosse=1') ? new EventSource('/api/events') : null);
  if(!es)return;
  try{
    es.addEventListener('connected',()=>{state.sseConnected=true;});
    es.addEventListener('todo',()=>{if(!document.hidden)getData(state.range);});
    es.addEventListener('tags',()=>{if(!document.hidden)getData(state.range);});
    es.addEventListener('reminders',()=>{if(!document.hidden)getData(state.range);});
    es.addEventListener('reminder_due',()=>{getData(state.range);});
    es.addEventListener('equipment',()=>{if(!document.hidden){refreshWorldOnly();getGrowth();}});
    es.addEventListener('settings',()=>{if(!document.hidden)loadSettings();});
    es.addEventListener('forget_today',()=>{if(!document.hidden){getData(state.range);getGrowth();}});
    es.addEventListener('tracker_tick',()=>{if(!document.hidden)getData(state.range);});
    es.addEventListener('privacy',()=>{if(!document.hidden)refreshHealth();});
    es.addEventListener('fishing',()=>{if(!document.hidden){getGrowth();window.dispatchEvent(new CustomEvent('pelican-sse-pet'));}});
    es.addEventListener('mcp',()=>{if(!document.hidden){refreshWorldOnly();window.dispatchEvent(new CustomEvent('pelican-sse-pet'));}});
    es.addEventListener('pomodoro',e=>{
      try{
        const payload=JSON.parse(e.data);
        window.dispatchEvent(new CustomEvent('pelican-sse-pomodoro',{detail:payload.data}));
        if(!document.hidden)refreshWorldOnly();
      }catch(_e){}
    });
    es.onerror=()=>{state.sseConnected=false;};
  }catch(_e){}
}

document.addEventListener('visibilitychange',()=>{
  if(!document.hidden){
    clock();
    getData(state.range);
    refreshHealth();
  }
});

window.patch=patch;
window.playUiSound=playUiSound;
window.refreshGrowthFromPet=getGrowth;
loadSettings().then(renderWeather).catch(()=>{weatherEnabled=false;renderWeather();});
getData();
getGrowth();
refreshHealth();
setupDonation();
setupUpdateAndOnboarding();
connectEventStream();
on('healthRefresh','click',refreshHealth);

// Low-frequency fallback timers when SSE is connected; skips completely while window is hidden in tray
setInterval(()=>{if(!document.hidden && !state.sseConnected){getData(state.range);getGrowth();}},20000);
setInterval(()=>{if(!document.hidden && state.sseConnected){getData(state.range);}},60000);
setInterval(()=>{if(!document.hidden)refreshHealth();},15000);
