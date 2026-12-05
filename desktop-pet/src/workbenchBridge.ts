/**
 * Pelican Workbench <-> Desktop Pet 双向单源联动桥接器 (V3.8 完整升级版)
 * 1. 单源键鼠脱敏脉冲 + 多屏异构 DPI/PPI 距离校准：
 *    - 同步工作台 `/api/display-info` 每块显示器的边界、有效缩放 DPI 与真实物理 PPI；
 *    - 消除跨屏边缘比例跳变（如 4K <-> 1080p 垂直坐标瞬移）与休眠/锁屏瞬移；
 *    - 同时上报 96-DPI 归一化逻辑像素、物理滑行米数 (`cursor_distance_m_delta`)、跨屏切换次数 (`monitor_switches_delta`) 与实时光标坐标。
 * 2. 动态端口自发现：优先读取 Tauri 端 `PELICAN_WORKBENCH_URL` / `%LOCALAPPDATA%/PelicanWorkbench/workbench_port.json`，避免动态端口失联。
 * 3. 全状态双向同步：装扮、配饰、全部 6 种特效、番茄钟阶段、工作/摸鱼/休息/思考/疲惫及定时提醒夸张响铃状态实时同步。
 */

import { invoke } from '@tauri-apps/api/core';

const DEFAULT_WORKBENCH_PORTS = [8765, 8000, 18765];
const STORAGE_URL_KEY = 'pelican_workbench_api_url';
const DEFAULT_DPI = 96.0;
const METERS_PER_INCH = 0.0254;

export interface WorkbenchEquipmentSync {
  pelican: string;
  outfit: string;
  visualSkin?: string;
  accessory: string | null;
  effect: string | null;
  pomodoroPhase: 'idle' | 'focus' | 'break';
  pelicanState?: string;
  reminderText?: string;
}

interface MonitorSpec {
  index: number;
  left: number;
  top: number;
  right: number;
  bottom: number;
  effective_dpi: number;
  ppi: number;
}

function isPrintableVk(vk: number): boolean {
  return (
    (vk >= 48 && vk <= 90) || // 0-9, A-Z
    (vk >= 96 && vk <= 111) || // Numpad
    (vk >= 186 && vk <= 222) || // Punctuation
    vk === 9 // Tab
  );
}

function sameRect(a: MonitorSpec | null, b: MonitorSpec | null): boolean {
  if (!a || !b) return false;
  return a.left === b.left && a.top === b.top && a.right === b.right && a.bottom === b.bottom;
}

function findMonitorAt(monitors: MonitorSpec[], x: number, y: number, gracePx: number = 4): MonitorSpec | null {
  for (const m of monitors) {
    if (x >= m.left && x < m.right && y >= m.top && y < m.bottom) {
      return m;
    }
  }
  if (gracePx > 0 && monitors.length > 0) {
    let best: MonitorSpec | null = null;
    let bestD2 = (gracePx + 1) * (gracePx + 1);
    for (const m of monitors) {
      const cx = Math.min(Math.max(x, m.left), m.right - 1);
      const cy = Math.min(Math.max(y, m.top), m.bottom - 1);
      const d2 = (x - cx) * (x - cx) + (y - cy) * (y - cy);
      if (d2 <= gracePx * gracePx && d2 < bestD2) {
        best = m;
        bestD2 = d2;
      }
    }
    return best;
  }
  return null;
}

function decomposeCrossMonitorStep(
  x0: number,
  y0: number,
  monA: MonitorSpec,
  x1: number,
  y1: number,
  monB: MonitorSpec
): { logicalPx: number; physicalM: number } {
  const wa = Math.max(1, monA.right - monA.left);
  const ha = Math.max(1, monA.bottom - monA.top);
  const wb = Math.max(1, monB.right - monB.left);
  const hb = Math.max(1, monB.bottom - monB.top);

  const scaleA = DEFAULT_DPI / Math.max(48, monA.effective_dpi || 96);
  const scaleB = DEFAULT_DPI / Math.max(48, monB.effective_dpi || 96);
  const avgScale = 0.5 * (scaleA + scaleB);

  const ppiA = Math.max(50, monA.ppi || 96);
  const ppiB = Math.max(50, monB.ppi || 96);
  const avgPpi = 0.5 * (ppiA + ppiB);

  const horizRight = monA.right <= monB.left + 8;
  const horizLeft = monB.right <= monA.left + 8;
  const vertDown = monA.bottom <= monB.top + 8;
  const vertUp = monB.bottom <= monA.top + 8;

  if ((horizRight || horizLeft) && !(vertDown || vertUp)) {
    const perpA = horizRight ? Math.max(0, monA.right - 1 - x0) : Math.max(0, x0 - monA.left);
    const perpB = horizRight ? Math.max(0, x1 - monB.left) : Math.max(0, monB.right - 1 - x1);
    const ua = (y0 - monA.top) / ha;
    const ub = (y1 - monB.top) / hb;
    const du = Math.abs(ub - ua);
    const minLogH = Math.min(ha * scaleA, hb * scaleB);
    const tangLog = Math.min(Math.abs(y1 - y0) * avgScale, du * minLogH);
    const perpLog = perpA * scaleA + perpB * scaleB + 1.0;

    const minPhysHIn = Math.min(ha / ppiA, hb / ppiB);
    const tangIn = Math.min(Math.abs(y1 - y0) / avgPpi, du * minPhysHIn);
    const perpIn = perpA / ppiA + perpB / ppiB + 1.0 / avgPpi;
    return {
      logicalPx: Math.hypot(perpLog, tangLog),
      physicalM: Math.hypot(perpIn, tangIn) * METERS_PER_INCH,
    };
  }

  if ((vertDown || vertUp) && !(horizRight || horizLeft)) {
    const perpA = vertDown ? Math.max(0, monA.bottom - 1 - y0) : Math.max(0, y0 - monA.top);
    const perpB = vertDown ? Math.max(0, y1 - monB.top) : Math.max(0, monB.bottom - 1 - y1);
    const ua = (x0 - monA.left) / wa;
    const ub = (x1 - monB.left) / wb;
    const du = Math.abs(ub - ua);
    const minLogW = Math.min(wa * scaleA, wb * scaleB);
    const tangLog = Math.min(Math.abs(x1 - x0) * avgScale, du * minLogW);
    const perpLog = perpA * scaleA + perpB * scaleB + 1.0;

    const minPhysWIn = Math.min(wa / ppiA, wb / ppiB);
    const tangIn = Math.min(Math.abs(x1 - x0) / avgPpi, du * minPhysWIn);
    const perpIn = perpA / ppiA + perpB / ppiB + 1.0 / avgPpi;
    return {
      logicalPx: Math.hypot(perpLog, tangLog),
      physicalM: Math.hypot(perpIn, tangIn) * METERS_PER_INCH,
    };
  }

  const exitAx = Math.min(Math.max(x1, monA.left), monA.right - 1);
  const exitAy = Math.min(Math.max(y1, monA.top), monA.bottom - 1);
  const entryBx = Math.min(Math.max(x0, monB.left), monB.right - 1);
  const entryBy = Math.min(Math.max(y0, monB.top), monB.bottom - 1);
  const segA = Math.hypot(exitAx - x0, exitAy - y0);
  const segB = Math.hypot(x1 - entryBx, y1 - entryBy);
  return {
    logicalPx: segA * scaleA + segB * scaleB + 1.0,
    physicalM: (segA / ppiA + segB / ppiB + 1.0 / avgPpi) * METERS_PER_INCH,
  };
}

export class WorkbenchBridge {
  private baseUrl: string | null = null;
  private privacyActive = false;
  private flushTimer: number | null = null;
  private heartbeatTimer: number | null = null;
  private probePromise: Promise<string | null> | null = null;
  private eventSource: EventSource | null = null;
  private eqListeners: Array<(eq: WorkbenchEquipmentSync) => void> = [];

  private monitors: MonitorSpec[] = [];
  private lastMonitorRefreshMs = 0;

  private pending = {
    keys: 0,
    textChars: 0,
    backspace: 0,
    del: 0,
    enter: 0,
    space: 0,
    leftClick: 0,
    rightClick: 0,
    middleClick: 0,
    scrollEvents: 0,
    scrollDistancePx: 0,
    cursorDistancePx: 0,
    cursorDistanceM: 0,
    monitorSwitches: 0,
  };
  private lastCursorX: number | null = null;
  private lastCursorY: number | null = null;
  private lastMoveAtMs = 0;
  private lastMonitor: MonitorSpec | null = null;

  constructor() {
    const saved = this.readSavedUrl();
    if (saved) this.baseUrl = saved;
    this.startLifecycle();
  }

  private readSavedUrl(): string | null {
    try {
      const params = new URLSearchParams(window.location.search);
      const fromQuery = params.get('workbenchUrl');
      if (fromQuery) {
        window.localStorage.setItem(STORAGE_URL_KEY, fromQuery);
        return fromQuery.replace(/\/+$/, '');
      }
      const saved = window.localStorage.getItem(STORAGE_URL_KEY);
      return saved ? saved.replace(/\/+$/, '') : null;
    } catch {
      return null;
    }
  }

  private startLifecycle(): void {
    if (typeof window === 'undefined') return;
    this.heartbeatTimer = window.setInterval(() => {
      void this.flush(true);
    }, 6000);
    void this.pullStatusAndConnectSse();
  }

  public onEquipmentChanged(cb: (eq: WorkbenchEquipmentSync) => void): void {
    this.eqListeners.push(cb);
    void this.pullStatusAndConnectSse();
  }

  private emitEquipment(eq: WorkbenchEquipmentSync): void {
    for (const fn of this.eqListeners) {
      try {
        fn(eq);
      } catch {
        // Ignore listener errors
      }
    }
  }

  private async probeCandidate(candidate: string): Promise<boolean> {
    try {
      const ctrl = new AbortController();
      const timer = window.setTimeout(() => ctrl.abort(), 500);
      const res = await fetch(`${candidate}/api/health`, { signal: ctrl.signal });
      window.clearTimeout(timer);
      return res.ok;
    } catch {
      return false;
    }
  }

  public async resolveUrl(): Promise<string | null> {
    if (this.baseUrl) return this.baseUrl;
    if (this.probePromise) return this.probePromise;
    this.probePromise = (async () => {
      const candidates: string[] = [];
      try {
        const fromTauri = await invoke<string | null>('get_workbench_saved_url');
        if (fromTauri) candidates.push(fromTauri.replace(/\/+$/, ''));
      } catch {
        // Running in plain browser or command unavailable
      }
      const saved = this.readSavedUrl();
      if (saved && !candidates.includes(saved)) candidates.push(saved);
      for (const port of DEFAULT_WORKBENCH_PORTS) {
        const std = `http://127.0.0.1:${port}`;
        if (!candidates.includes(std)) candidates.push(std);
      }
      for (const candidate of candidates) {
        if (await this.probeCandidate(candidate)) {
          this.baseUrl = candidate;
          try {
            window.localStorage.setItem(STORAGE_URL_KEY, candidate);
          } catch {
            // Ignore storage errors
          }
          void this.refreshDisplayTopology(candidate);
          return candidate;
        }
      }
      return null;
    })();
    const found = await this.probePromise;
    this.probePromise = null;
    return found;
  }

  private async refreshDisplayTopology(urlOverride?: string): Promise<void> {
    const now = performance.now();
    if (now - this.lastMonitorRefreshMs < 4000 && this.monitors.length > 0) return;
    this.lastMonitorRefreshMs = now;
    const url = urlOverride || (await this.resolveUrl());
    if (!url) return;
    try {
      const res = await fetch(`${url}/api/display-info`);
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.monitors)) {
        this.monitors = data.monitors.map((m: Record<string, unknown>, idx: number) => ({
          index: Number(m.index ?? idx),
          left: Number(m.left ?? 0),
          top: Number(m.top ?? 0),
          right: Number(m.right ?? 1920),
          bottom: Number(m.bottom ?? 1080),
          effective_dpi: Number(m.effective_dpi ?? 96),
          ppi: Number(m.ppi ?? 96),
        }));
      }
    } catch {
      // Non-fatal
    }
  }

  private parseStatusPayload(data: Record<string, any>): WorkbenchEquipmentSync {
    const eq = data.equipment || {};
    const pel = data.pelican || {};
    const pomo = data.pomodoro || {};
    const fired = Array.isArray(pel.fired_reminders) ? pel.fired_reminders : [];
    const hasAlert = fired.length > 0;
    return {
      pelican: String(eq.pelican || pel.id || 'classic'),
      outfit: String(eq.outfit || pel.outfit || 'default'),
      visualSkin: String(pel.visual_skin || eq.pelican || pel.id || 'classic'),
      accessory: eq.accessory ? String(eq.accessory) : null,
      effect: eq.effect ? String(eq.effect) : null,
      pomodoroPhase: pomo.active ? (pomo.phase === 'break' ? 'break' : 'focus') : 'idle',
      pelicanState: hasAlert ? 'reminder_alert' : String(pel.state || 'working'),
      reminderText: hasAlert ? String(fired[0]?.text || '定时提醒时间到！') : '',
    };
  }

  public async pullStatusAndConnectSse(): Promise<void> {
    const url = await this.resolveUrl();
    if (!url) return;
    await this.pullStatusOnly();

    if (!this.eventSource && typeof EventSource !== 'undefined') {
      try {
        const es = new EventSource(`${url}/api/events`);
        this.eventSource = es;
        const refresh = () => {
          void this.pullStatusOnly();
        };
        es.addEventListener('equipment', refresh);
        es.addEventListener('pomodoro', refresh);
        es.addEventListener('reminders', refresh);
        es.addEventListener('reminder_due', refresh);
        es.addEventListener('tracker_tick', refresh);
        es.onerror = () => {
          es.close();
          this.eventSource = null;
          this.baseUrl = null;
        };
      } catch {
        this.eventSource = null;
      }
    }
  }

  private async pullStatusOnly(): Promise<void> {
    const url = await this.resolveUrl();
    if (!url) return;
    try {
      const res = await fetch(`${url}/api/pet/status`);
      if (!res.ok) return;
      const data = await res.json();
      this.emitEquipment(this.parseStatusPayload(data));
    } catch {
      this.baseUrl = null;
    }
  }

  public recordKey(privacyActive: boolean, vk: number = 0): void {
    this.privacyActive = privacyActive;
    if (!privacyActive) {
      this.pending.keys += 1;
      if (vk === 8) this.pending.backspace += 1;
      else if (vk === 46) this.pending.del += 1;
      else if (vk === 13) this.pending.enter += 1;
      else if (vk === 32) this.pending.space += 1;
      else if (vk === 0 || isPrintableVk(vk)) this.pending.textChars += 1;
    }
    this.scheduleFlush();
  }

  public recordClick(privacyActive: boolean, button: string = 'left'): void {
    this.privacyActive = privacyActive;
    if (!privacyActive) {
      if (button === 'right') this.pending.rightClick += 1;
      else if (button === 'middle') this.pending.middleClick += 1;
      else this.pending.leftClick += 1;
    }
    this.scheduleFlush();
  }

  public recordWheel(privacyActive: boolean, delta: number): void {
    this.privacyActive = privacyActive;
    if (!privacyActive) {
      this.pending.scrollEvents += 1;
      this.pending.scrollDistancePx += Math.abs(Number(delta) || 1) * 120;
    }
    this.scheduleFlush();
  }

  public recordMouseMove(privacyActive: boolean, x: number, y: number): void {
    this.privacyActive = privacyActive;
    if (Number.isFinite(x) && Number.isFinite(y)) {
      const nowMs = performance.now();
      if (nowMs - this.lastMonitorRefreshMs > 20000) {
        void this.refreshDisplayTopology();
      }
      let curMon = findMonitorAt(this.monitors, x, y, 0);
      if (!curMon && this.monitors.length > 0) {
        void this.refreshDisplayTopology();
        curMon = findMonitorAt(this.monitors, x, y, 4);
      }

      if (this.lastCursorX !== null && this.lastCursorY !== null && !privacyActive) {
        const rawDist = Math.hypot(x - this.lastCursorX, y - this.lastCursorY);
        const switched = this.lastMonitor && curMon && !sameRect(this.lastMonitor, curMon) ? 1 : 0;
        const dtSec = this.lastMoveAtMs > 0 ? Math.max(0, (nowMs - this.lastMoveAtMs) / 1000) : 0.032;

        if (switched > 0) {
          this.pending.monitorSwitches += 1;
        }

        // Guard against sleep/wake, lock-screen, or stale anchor jumps after >1.5s inactivity
        const isStaleJump = this.lastMoveAtMs > 0 && dtSec > 1.5 && (switched > 0 || rawDist > 180);
        if (!isStaleJump && Number.isFinite(rawDist) && rawDist > 0) {
          let logicalPx = 0;
          let physicalM = 0;
          if (switched > 0 && this.lastMonitor && curMon) {
            const step = decomposeCrossMonitorStep(this.lastCursorX, this.lastCursorY, this.lastMonitor, x, y, curMon);
            logicalPx = step.logicalPx;
            physicalM = step.physicalM;
          } else {
            const mon = curMon || this.lastMonitor;
            const effDpi = mon ? Math.max(48, mon.effective_dpi || 96) : 96;
            const ppi = mon ? Math.max(50, mon.ppi || 96) : 96;
            logicalPx = rawDist * (DEFAULT_DPI / effDpi);
            physicalM = (rawDist / ppi) * METERS_PER_INCH;
          }
          const maxPlausible = Math.max(1800, 16000 * Math.min(dtSec > 0 ? dtSec : 0.032, 0.5));
          if (logicalPx > 0 && logicalPx <= maxPlausible) {
            this.pending.cursorDistancePx += logicalPx;
            this.pending.cursorDistanceM += physicalM;
          }
        }
      }
      this.lastCursorX = x;
      this.lastCursorY = y;
      this.lastMoveAtMs = nowMs;
      this.lastMonitor = curMon;
    }
    this.scheduleFlush();
  }

  public setPrivacy(active: boolean): void {
    if (this.privacyActive === active) return;
    this.privacyActive = active;
    void this.flush(true);
  }

  private scheduleFlush(): void {
    if (this.flushTimer !== null) return;
    this.flushTimer = window.setTimeout(() => {
      this.flushTimer = null;
      void this.flush(false);
    }, 2000);
  }

  public async flush(forceHeartbeat: boolean = false): Promise<void> {
    const snap = { ...this.pending };
    const hasActivity =
      snap.keys > 0 ||
      snap.leftClick > 0 ||
      snap.rightClick > 0 ||
      snap.middleClick > 0 ||
      snap.scrollEvents > 0 ||
      snap.monitorSwitches > 0 ||
      snap.cursorDistancePx >= 4;
    if (!hasActivity && !forceHeartbeat) return;

    this.pending.keys = 0;
    this.pending.textChars = 0;
    this.pending.backspace = 0;
    this.pending.del = 0;
    this.pending.enter = 0;
    this.pending.space = 0;
    this.pending.leftClick = 0;
    this.pending.rightClick = 0;
    this.pending.middleClick = 0;
    this.pending.scrollEvents = 0;
    this.pending.scrollDistancePx = 0;
    this.pending.cursorDistancePx = 0;
    this.pending.cursorDistanceM = 0;
    this.pending.monitorSwitches = 0;

    const url = await this.resolveUrl();
    if (!url) return;
    try {
      await fetch(`${url}/api/pet/input-pulse`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          keys_delta: snap.keys,
          text_chars_delta: snap.textChars,
          backspace_delta: snap.backspace,
          delete_delta: snap.del,
          enter_delta: snap.enter,
          space_delta: snap.space,
          clicks_delta: snap.leftClick + snap.rightClick + snap.middleClick,
          left_click_delta: snap.leftClick,
          right_click_delta: snap.rightClick,
          middle_click_delta: snap.middleClick,
          scroll_events_delta: snap.scrollEvents,
          scroll_distance_px_delta: Math.round(snap.scrollDistancePx * 10) / 10,
          cursor_distance_px_delta: Math.round(snap.cursorDistancePx * 10) / 10,
          cursor_distance_m_delta: Math.round(snap.cursorDistanceM * 10000) / 10000,
          monitor_switches_delta: snap.monitorSwitches,
          cursor_x: this.lastCursorX !== null ? Math.round(this.lastCursorX) : null,
          cursor_y: this.lastCursorY !== null ? Math.round(this.lastCursorY) : null,
          privacy_active: this.privacyActive,
        }),
      });
    } catch {
      this.baseUrl = null;
    }
  }

  public async syncCatch(catchId: string, rare: boolean): Promise<void> {
    const url = await this.resolveUrl();
    if (!url) return;
    try {
      await fetch(`${url}/api/pet/fishing/catch`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ catch_id: catchId, rare, use_rod: true }),
      });
    } catch {
      // Non-fatal
    }
  }

  public async syncFeed(catchId: string, count: number = 1): Promise<void> {
    const url = await this.resolveUrl();
    if (!url) return;
    try {
      await fetch(`${url}/api/pet/fishing/feed`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ catch_id: catchId, count }),
      });
    } catch {
      // Non-fatal
    }
  }

  public async syncMcpStatus(agentStatus: string, summary: string = '', skin?: string): Promise<void> {
    const url = await this.resolveUrl();
    if (!url) return;
    try {
      await fetch(`${url}/api/pet/mcp-sync`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          agent_status: agentStatus,
          agent_summary: summary,
          pelican_skin: skin,
        }),
      });
    } catch {
      // Non-fatal
    }
  }
}

export const workbenchBridge = new WorkbenchBridge();
