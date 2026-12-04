/**
 * Pelican Workbench <-> Desktop Pet 双向单源联动桥接器
 * 1. 单源键鼠脱敏脉冲：在 PelicanPet 运行期间接管全局键鼠计数与密码框防偷窥状态，让 Python 端自动挂起重复 pynput 钩子；
 * 2. 双向装扮与番茄钟实时同步：通过 SSE 订阅工作台已装备的鹈鹕造型、配饰、特效及番茄钟状态；
 * 3. 出海捕鱼与大喉囊投喂同步：稀有鱼获实时反向解锁工作台专属桌面藏品。
 */

const DEFAULT_WORKBENCH_PORTS = [8765, 8000, 18765];
const STORAGE_URL_KEY = 'pelican_workbench_api_url';

export interface WorkbenchEquipmentSync {
  pelican: string;
  outfit: string;
  accessory: string | null;
  effect: string | null;
  pomodoroPhase: 'idle' | 'focus' | 'break';
}

function isPrintableVk(vk: number): boolean {
  return (
    (vk >= 48 && vk <= 90) || // 0-9, A-Z
    (vk >= 96 && vk <= 111) || // Numpad
    (vk >= 186 && vk <= 222) || // Punctuation
    vk === 9 // Tab
  );
}

export class WorkbenchBridge {
  private baseUrl: string | null = null;
  private privacyActive = false;
  private flushTimer: number | null = null;
  private heartbeatTimer: number | null = null;
  private probePromise: Promise<string | null> | null = null;
  private eventSource: EventSource | null = null;
  private eqListeners: Array<(eq: WorkbenchEquipmentSync) => void> = [];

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
  };
  private lastCursorX: number | null = null;
  private lastCursorY: number | null = null;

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
    // Keep a lightweight 6s pulse so Workbench knows PelicanPet is alive and keeps redundant pynput hooks suspended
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

  public async resolveUrl(): Promise<string | null> {
    if (this.baseUrl) return this.baseUrl;
    if (this.probePromise) return this.probePromise;
    this.probePromise = (async () => {
      for (const port of DEFAULT_WORKBENCH_PORTS) {
        const candidate = `http://127.0.0.1:${port}`;
        try {
          const ctrl = new AbortController();
          const timer = window.setTimeout(() => ctrl.abort(), 500);
          const res = await fetch(`${candidate}/api/health`, { signal: ctrl.signal });
          window.clearTimeout(timer);
          if (res.ok) {
            this.baseUrl = candidate;
            return candidate;
          }
        } catch {
          // Try next candidate port
        }
      }
      return null;
    })();
    const found = await this.probePromise;
    this.probePromise = null;
    return found;
  }

  public async pullStatusAndConnectSse(): Promise<void> {
    const url = await this.resolveUrl();
    if (!url) return;
    try {
      const res = await fetch(`${url}/api/pet/status`);
      if (res.ok) {
        const data = await res.json();
        const eq = data.equipment || {};
        const pomo = data.pomodoro || {};
        this.emitEquipment({
          pelican: String(eq.pelican || data.pelican?.id || 'classic'),
          outfit: String(eq.outfit || data.pelican?.outfit || 'default'),
          accessory: eq.accessory ? String(eq.accessory) : null,
          effect: eq.effect ? String(eq.effect) : null,
          pomodoroPhase: pomo.active ? (pomo.phase === 'break' ? 'break' : 'focus') : 'idle',
        });
      }
    } catch {
      // Non-fatal
    }

    if (!this.eventSource && typeof EventSource !== 'undefined') {
      try {
        const es = new EventSource(`${url}/api/events`);
        this.eventSource = es;
        const refresh = () => {
          void this.pullStatusOnly();
        };
        es.addEventListener('equipment', refresh);
        es.addEventListener('pomodoro', refresh);
        es.onerror = () => {
          es.close();
          this.eventSource = null;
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
      const eq = data.equipment || {};
      const pomo = data.pomodoro || {};
      this.emitEquipment({
        pelican: String(eq.pelican || data.pelican?.id || 'classic'),
        outfit: String(eq.outfit || data.pelican?.outfit || 'default'),
        accessory: eq.accessory ? String(eq.accessory) : null,
        effect: eq.effect ? String(eq.effect) : null,
        pomodoroPhase: pomo.active ? (pomo.phase === 'break' ? 'break' : 'focus') : 'idle',
      });
    } catch {
      // Non-fatal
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
      if (this.lastCursorX !== null && this.lastCursorY !== null && !privacyActive) {
        const dist = Math.hypot(x - this.lastCursorX, y - this.lastCursorY);
        if (Number.isFinite(dist) && dist > 0) {
          this.pending.cursorDistancePx += dist;
        }
      }
      this.lastCursorX = x;
      this.lastCursorY = y;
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
          privacy_active: this.privacyActive,
        }),
      });
    } catch {
      // Non-fatal when workbench backend is closed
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
          privacy_active: this.privacyActive,
          pelican_skin: skin,
        }),
      });
    } catch {
      // Non-fatal
    }
  }
}

export const workbenchBridge = new WorkbenchBridge();
