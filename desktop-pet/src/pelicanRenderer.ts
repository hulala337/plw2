import idleSpriteUrl from './assets/pelican/idle.webp';
import blinkSpriteUrl from './assets/pelican/blink.webp';
import privacySpriteUrl from './assets/pelican/privacy.webp';
import happySpriteUrl from './assets/pelican/happy.webp';
import captainSpriteUrl from './assets/pelican/captain.webp';
import starlightSpriteUrl from './assets/pelican/starlight.webp';
import scholarSpriteUrl from './assets/pelican/scholar.webp';
import raincoatSpriteUrl from './assets/pelican/raincoat.webp';
import coffeeSpriteUrl from './assets/pelican/coffee.webp';
import explorerSpriteUrl from './assets/pelican/explorer.webp';
import championSpriteUrl from './assets/pelican/champion.webp';
import type { DaFeiYuFishingMetrics, DaFeiYuFishingPose, DaFeiYuLayout } from './dafeiyuRenderer';
import type { WorkbenchEquipmentSync } from './workbenchBridge';

interface WingHandState {
  x: number;
  y: number;
  tx: number;
  ty: number;
  lastAt: number;
  squash: number;
  heldVks: Set<number>;
}

interface PelicanParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  kind: 'heart' | 'spark' | 'bubble' | 'note' | 'snow';
}

type CoreSpriteKey = 'idle' | 'blink' | 'privacy' | 'happy';
type SkinSpriteKey = 'captain' | 'starlight' | 'scholar' | 'raincoat' | 'coffee' | 'explorer' | 'champion';

const SKIN_URL_MAP: Record<SkinSpriteKey, string> = {
  captain: captainSpriteUrl,
  starlight: starlightSpriteUrl,
  scholar: scholarSpriteUrl,
  raincoat: raincoatSpriteUrl,
  coffee: coffeeSpriteUrl,
  explorer: explorerSpriteUrl,
  champion: championSpriteUrl,
};

function resolvePelicanLayoutMetrics(layout: DaFeiYuLayout) {
  const id = layout.keyboardLayout ?? (layout.is108 ? '108' : '65');
  if (id === '108') {
    return {
      charX: 268,
      baseCharY: 366,
      drawW: 268,
      mouseShiftTyping: -86,
      mouseShiftIdle: -120,
      typingShiftAmp: 20,
      maxMouseReach: 94,
    };
  }
  if (id === '98') {
    return {
      charX: 232,
      baseCharY: 365,
      drawW: 265,
      mouseShiftTyping: -62,
      mouseShiftIdle: -82,
      typingShiftAmp: 17,
      maxMouseReach: 90,
    };
  }
  return {
    charX: 192,
    baseCharY: 364,
    drawW: 262,
    mouseShiftTyping: -36,
    mouseShiftIdle: -36,
    typingShiftAmp: 13,
    maxMouseReach: 86,
  };
}

/**
 * Pelican Workbench 主角桌宠渲染器 (PelicanRenderer)
 * 还原 B01_v01.png 母版视觉特征，并实时同步工作台已装备的鹈鹕造型、
 * 配饰（金丝眼镜/耳机/暖橙围巾/水手帽/黄金王冠）、特效与番茄钟陪学状态。
 */
export class PelicanRenderer {
  private lastKeyAt = -10000;
  private lastKeyGazeAt = -10000;
  private lastKeyPtX = 214;
  private lastKeyPtY = 353;
  private lastMouseClickAt = -10000;
  private keyTimes: number[] = [];
  private typingHeat = 0;
  private pouchBounce = 0;
  private pouchVel = 0;
  private blushLevel = 0;
  private nextBlinkAt = performance.now() + 3400 + Math.random() * 2400;
  private blinkUntil = 0;

  private eyeGazeX = 0;
  private eyeGazeY = 0;

  private bodyShiftX = 0;
  private bodyShiftVel = 0;
  private bodyShiftTarget = 0;
  private bodyTilt = 0;
  private bodyTiltVel = 0;
  private bodyTiltTarget = 0;
  private bodyDiveY = 0;
  private bodyBob = 0;

  private equippedPelican: string = 'classic';
  private equippedOutfit: string = 'default';
  private equippedAccessory: string | null = null;
  private equippedEffect: string | null = null;
  private pomodoroPhase: 'idle' | 'focus' | 'break' = 'idle';
  private workbenchState: string = 'working';
  private reminderText: string = '';

  private leftHand: WingHandState = {
    x: 155,
    y: 312,
    tx: 155,
    ty: 312,
    lastAt: -10000,
    squash: 0,
    heldVks: new Set(),
  };

  private rightHand: WingHandState = {
    x: 235,
    y: 312,
    tx: 235,
    ty: 312,
    lastAt: -10000,
    squash: 0,
    heldVks: new Set(),
  };

  private particles: PelicanParticle[] = [];
  private sprites: Record<CoreSpriteKey, HTMLImageElement | null> = {
    idle: null,
    blink: null,
    privacy: null,
    happy: null,
  };
  private skinSprites: Partial<Record<SkinSpriteKey, HTMLImageElement | null>> = {};
  private spritesLoaded = false;

  public setWorkbenchEquipment(eq: Partial<WorkbenchEquipmentSync>): void {
    if (eq.pelican !== undefined) this.equippedPelican = eq.pelican;
    if (eq.outfit !== undefined) this.equippedOutfit = eq.outfit;
    if (eq.accessory !== undefined) this.equippedAccessory = eq.accessory;
    if (eq.effect !== undefined) this.equippedEffect = eq.effect;
    if (eq.pomodoroPhase !== undefined) this.pomodoroPhase = eq.pomodoroPhase;
    if (eq.pelicanState !== undefined) this.workbenchState = eq.pelicanState;
    if (eq.reminderText !== undefined) this.reminderText = eq.reminderText;
    const skinKey = this.resolveSkinKey();
    if (skinKey) {
      this.ensureSkinSprite(skinKey);
    }
  }

  private resolveSkinKey(): SkinSpriteKey | null {
    if (this.equippedPelican === 'champion_pelican' || this.equippedOutfit === 'champion_hoodie') return 'champion';
    if (this.equippedPelican === 'captain_pelican' || this.equippedOutfit === 'captain_coat') return 'captain';
    if (this.equippedPelican === 'starlight_pelican' || this.equippedOutfit === 'starlight_hoodie') return 'starlight';
    if (this.equippedPelican === 'scholar_pelican' || this.equippedOutfit === 'scholar_cardigan') return 'scholar';
    if (this.equippedPelican === 'explorer_pelican' || this.equippedOutfit === 'explorer_vest') return 'explorer';
    if (this.equippedPelican === 'raincoat_pelican' || this.equippedOutfit === 'rain_poncho') return 'raincoat';
    if (this.equippedPelican === 'coffee_pelican' || this.equippedOutfit === 'coffee_outfit') return 'coffee';
    return null;
  }

  private ensureSkinSprite(key: SkinSpriteKey): HTMLImageElement | null {
    if (key in this.skinSprites) {
      return this.skinSprites[key] ?? null;
    }
    if (typeof Image === 'undefined') return null;
    this.skinSprites[key] = null;
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      if (img.naturalWidth >= 64 && img.naturalHeight >= 64) {
        this.skinSprites[key] = img;
      }
    };
    img.src = SKIN_URL_MAP[key];
    return null;
  }

  private ensureIllustratedSprites(): void {
    if (this.spritesLoaded || typeof Image === 'undefined') return;
    this.spritesLoaded = true;
    const urlMap: Record<CoreSpriteKey, string> = {
      idle: idleSpriteUrl,
      blink: blinkSpriteUrl,
      privacy: privacySpriteUrl,
      happy: happySpriteUrl,
    };
    (Object.keys(urlMap) as CoreSpriteKey[]).forEach((key) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        if (img.naturalWidth >= 64 && img.naturalHeight >= 64) {
          this.sprites[key] = img;
        }
      };
      img.src = urlMap[key];
    });
  }

  public releaseSprites(): void {
    this.particles.length = 0;
  }

  public onPrivacyModeChanged(active: boolean): void {
    if (active) {
      this.leftHand.heldVks.clear();
      this.rightHand.heldVks.clear();
    }
  }

  public onPrivacyTyping(): void {
    this.bodyBob = Math.min(0.65, this.bodyBob + 0.36);
    this.pouchVel += 0.8;
  }

  public resetLeftHandForMouse(): void {
    this.leftHand.lastAt = -10000;
  }

  public onMouseAction(now: number = performance.now()): void {
    this.lastMouseClickAt = now;
    this.pouchVel += 0.9;
  }

  public getHandBusyState(now: number): { leftHeld: number; rightHeld: number; rightBusy: boolean } {
    const leftHeld = this.leftHand.heldVks.size;
    const rightHeld = this.rightHand.heldVks.size;
    const rightBusy = rightHeld > 0 || now - this.rightHand.lastAt < 135;
    return { leftHeld, rightHeld, rightBusy };
  }

  public triggerTailPreview(_pt: { x: number; y: number }, _layout: DaFeiYuLayout): void {
    this.pouchVel += 4.2;
    this.bodyBob = Math.min(1.0, this.bodyBob + 0.65);
  }

  public onKeyDown(
    vk: number,
    pt: { x: number; y: number },
    layout: DaFeiYuLayout,
    repeat: boolean,
    _useTail: boolean = false
  ): void {
    const now = performance.now();
    this.lastKeyAt = now;
    this.lastKeyGazeAt = now;
    this.lastKeyPtX = pt.x;
    this.lastKeyPtY = pt.y;

    if (!repeat) {
      this.keyTimes.push(now);
      while (this.keyTimes.length > 0 && now - this.keyTimes[0] > 4200) {
        this.keyTimes.shift();
      }
      this.typingHeat = Math.min(1, this.typingHeat + 0.14);
      this.pouchVel += 2.2;
    }

    const mouseBusy =
      layout.mouseLeft ||
      layout.mouseRight ||
      now - layout.mouseActiveAt < 820;

    let useLeft = true;
    if (mouseBusy) {
      useLeft = true;
    } else if (pt.x > layout.kbCenterX + 12) {
      useLeft = false;
    } else if (pt.x < layout.kbCenterX - 12) {
      useLeft = true;
    } else {
      useLeft = this.leftHand.lastAt <= this.rightHand.lastAt;
    }

    const hand = useLeft ? this.leftHand : this.rightHand;
    hand.heldVks.add(vk);
    hand.tx = pt.x;
    hand.ty = pt.y;
    hand.lastAt = now;
    hand.squash = 1.0;

    if (!repeat && Math.random() < 0.3 && this.particles.length < 18) {
      const pKind: PelicanParticle['kind'] =
        this.equippedEffect === 'lofi_notes'
          ? 'note'
          : this.equippedEffect === 'sea_breeze_bubbles'
            ? 'bubble'
            : 'spark';
      this.particles.push({
        x: pt.x + (Math.random() - 0.5) * 10,
        y: pt.y - 6,
        vx: (Math.random() - 0.5) * 18,
        vy: -24 - Math.random() * 16,
        life: 0.85,
        kind: pKind,
      });
    }
  }

  public onKeyUp(vk: number): void {
    this.leftHand.heldVks.delete(vk);
    this.rightHand.heldVks.delete(vk);
  }

  public update(dt: number, now: number, layout: DaFeiYuLayout): void {
    const safeDt = Math.min(0.05, Math.max(0.001, dt));
    const metrics = resolvePelicanLayoutMetrics(layout);

    while (this.keyTimes.length > 0 && now - this.keyTimes[0] > 4200) {
      this.keyTimes.shift();
    }
    const keysPerSec = this.keyTimes.length / 4.2;
    const typingActive = now - this.lastKeyAt < 1800;
    const mouseActive =
      layout.mouseLeft ||
      layout.mouseRight ||
      now - layout.mouseActiveAt < 1100;

    this.typingHeat = Math.max(0, this.typingHeat - safeDt * 0.28);
    this.blushLevel += ((keysPerSec > 2.2 || layout.petEnergy > 0.2 ? 1 : 0) - this.blushLevel) * (1 - Math.exp(-safeDt * 4.5));

    const pouchK = 140;
    const pouchD = 12;
    const pouchAcc = -pouchK * this.pouchBounce - pouchD * this.pouchVel;
    this.pouchVel += pouchAcc * safeDt;
    this.pouchBounce = Math.max(-0.25, Math.min(0.45, this.pouchBounce + this.pouchVel * safeDt));

    if (now >= this.nextBlinkAt) {
      this.blinkUntil = now + 125;
      this.nextBlinkAt = now + 2800 + Math.random() * 3400;
    }

    let targetGazeX = 0;
    let targetGazeY = 0;
    if (layout.privacyMode) {
      targetGazeX = 0;
      targetGazeY = 0.2;
    } else if (now - this.lastKeyGazeAt < 750) {
      targetGazeX = Math.max(-1, Math.min(1, (this.lastKeyPtX - metrics.charX) / 140));
      targetGazeY = 0.45;
    } else if (layout.cursor) {
      targetGazeX = Math.max(-1, Math.min(1, (layout.cursor.x - metrics.charX) / 170));
      targetGazeY = Math.max(-0.6, Math.min(0.8, (layout.cursor.y - (metrics.baseCharY - 140)) / 140));
    }
    this.eyeGazeX += (targetGazeX - this.eyeGazeX) * (1 - Math.exp(-safeDt * 12));
    this.eyeGazeY += (targetGazeY - this.eyeGazeY) * (1 - Math.exp(-safeDt * 12));

    if (layout.privacyMode) {
      this.bodyShiftTarget = 0;
      this.bodyTiltTarget = 0;
    } else if (mouseActive && !typingActive) {
      this.bodyShiftTarget = Math.max(-24, Math.min(28, layout.mouseNX * 18));
      this.bodyTiltTarget = layout.mouseNX * 0.06;
    } else if (typingActive) {
      const side = (this.lastKeyPtX - layout.kbCenterX) / Math.max(80, layout.kbWidth * 0.5);
      this.bodyShiftTarget = Math.max(-metrics.typingShiftAmp, Math.min(metrics.typingShiftAmp, side * 14));
      this.bodyTiltTarget = side * 0.05;
    } else {
      this.bodyShiftTarget = 0;
      this.bodyTiltTarget = 0;
    }

    const bodyStiff = 95;
    const bodyDamp = 15;
    const accX = bodyStiff * (this.bodyShiftTarget - this.bodyShiftX) - bodyDamp * this.bodyShiftVel;
    this.bodyShiftVel += accX * safeDt;
    this.bodyShiftX += this.bodyShiftVel * safeDt;

    const accT = bodyStiff * (this.bodyTiltTarget - this.bodyTilt) - bodyDamp * this.bodyTiltVel;
    this.bodyTiltVel += accT * safeDt;
    this.bodyTilt += this.bodyTiltVel * safeDt;

    this.bodyBob = Math.max(0, this.bodyBob - safeDt * 2.2);
    this.bodyDiveY += (((typingActive ? 3.5 : 0) + this.bodyBob * 4) - this.bodyDiveY) * (1 - Math.exp(-safeDt * 10));

    const charCenterX = metrics.charX + this.bodyShiftX;
    const leftRestX = charCenterX - 58;
    const leftRestY = metrics.baseCharY - 64;
    const rightRestX = charCenterX + 58;
    const rightRestY = metrics.baseCharY - 64;

    if (layout.privacyMode) {
      this.leftHand.tx = charCenterX - 24;
      this.leftHand.ty = metrics.baseCharY - 152;
      this.rightHand.tx = charCenterX + 24;
      this.rightHand.ty = metrics.baseCharY - 152;
    } else {
      if (this.leftHand.heldVks.size === 0 && now - this.leftHand.lastAt > 200) {
        this.leftHand.tx = leftRestX;
        this.leftHand.ty = leftRestY;
      }
      if (mouseActive) {
        this.rightHand.tx = layout.mouseBtnX;
        this.rightHand.ty = layout.mouseBtnY;
      } else if (this.rightHand.heldVks.size === 0 && now - this.rightHand.lastAt > 200) {
        this.rightHand.tx = rightRestX;
        this.rightHand.ty = rightRestY;
      }
    }

    const handFollow = 1 - Math.exp(-safeDt * 26);
    this.leftHand.x += (this.leftHand.tx - this.leftHand.x) * handFollow;
    this.leftHand.y += (this.leftHand.ty - this.leftHand.y) * handFollow;
    this.leftHand.squash = Math.max(0, this.leftHand.squash - safeDt * 7.5);

    this.rightHand.x += (this.rightHand.tx - this.rightHand.x) * handFollow;
    this.rightHand.y += (this.rightHand.ty - this.rightHand.y) * handFollow;
    this.rightHand.squash = Math.max(0, this.rightHand.squash - safeDt * 7.5);

    if (layout.petEnergy > 0.35 && Math.random() < safeDt * 4.5 && this.particles.length < 22) {
      this.particles.push({
        x: charCenterX + (Math.random() - 0.5) * 70,
        y: metrics.baseCharY - 188,
        vx: (Math.random() - 0.5) * 16,
        vy: -32 - Math.random() * 14,
        life: 1.0,
        kind: 'heart',
      });
    } else if (
      this.equippedEffect &&
      !layout.privacyMode &&
      Math.random() < safeDt * 1.6 &&
      this.particles.length < 14
    ) {
      const ambKind: PelicanParticle['kind'] =
        this.equippedEffect === 'sea_breeze_bubbles'
          ? 'bubble'
          : this.equippedEffect === 'lofi_notes'
            ? 'note'
            : this.equippedEffect === 'snow_flurry'
              ? 'snow'
              : 'spark';
      this.particles.push({
        x: charCenterX + (Math.random() - 0.5) * 120,
        y: metrics.baseCharY - 110 - Math.random() * 90,
        vx: (Math.random() - 0.5) * 10,
        vy: -16 - Math.random() * 12,
        life: 0.95,
        kind: ambKind,
      });
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * safeDt;
      p.y += p.vy * safeDt;
      p.life -= safeDt * 1.25;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
      }
    }
  }

  private drawEquippedOverlays(
    ctx: CanvasRenderingContext2D,
    cx: number,
    baseY: number,
    now: number,
    isPrivacy: boolean
  ): void {
    const acc = this.equippedAccessory;
    const fx = this.equippedEffect;
    const wearHeadphones = acc === 'headphones' || this.pomodoroPhase === 'focus';

    ctx.save();
    ctx.translate(cx, baseY);
    ctx.rotate(this.bodyTilt);

    // Ambient Aurora halo or Warm Sunbeams behind/around character
    if (fx === 'aurora_glow') {
      const pulse = 0.22 + 0.08 * Math.sin(now * 0.0025);
      const grad = ctx.createRadialGradient(0, -145, 16, 0, -145, 118);
      grad.addColorStop(0, `rgba(52, 211, 153, ${pulse.toFixed(2)})`);
      grad.addColorStop(0.55, `rgba(99, 102, 241, ${(pulse * 0.75).toFixed(2)})`);
      grad.addColorStop(1, 'rgba(99, 102, 241, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, -145, 118, 0, Math.PI * 2);
      ctx.fill();
    } else if (fx === 'warm_sunbeams') {
      ctx.save();
      const pulse = 0.20 + 0.06 * Math.sin(now * 0.002);
      const sunGrad = ctx.createLinearGradient(-95, -245, 75, -15);
      sunGrad.addColorStop(0, `rgba(253, 224, 71, ${pulse.toFixed(2)})`);
      sunGrad.addColorStop(0.55, `rgba(251, 191, 36, ${(pulse * 0.48).toFixed(2)})`);
      sunGrad.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = sunGrad;
      ctx.beginPath();
      ctx.moveTo(-90, -245);
      ctx.lineTo(35, -245);
      ctx.lineTo(95, -10);
      ctx.lineTo(-45, -10);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Warm striped scarf around collar
    if (acc === 'warm_scarf') {
      ctx.save();
      ctx.fillStyle = '#EA580C';
      ctx.strokeStyle = '#9A3412';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(-48, -112, 96, 22, 10);
      ctx.fill();
      ctx.stroke();
      // Cream stripes
      ctx.fillStyle = '#FEF3C7';
      ctx.fillRect(-30, -111, 10, 20);
      ctx.fillRect(0, -111, 10, 20);
      ctx.fillRect(26, -111, 10, 20);
      // Scarf tail
      ctx.fillStyle = '#EA580C';
      ctx.beginPath();
      ctx.roundRect(14, -94, 20, 36, 6);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Cushioned Headphones
    if (wearHeadphones) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, -166, 60, Math.PI * 1.08, Math.PI * 1.92);
      ctx.strokeStyle = '#1E3A8A';
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.stroke();

      ctx.fillStyle = '#2563EB';
      ctx.strokeStyle = '#172554';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(-65, -180, 15, 34, 7);
      ctx.roundRect(50, -180, 15, 34, 7);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Gold-Rimmed Aviator/Round Work Glasses
    if (acc === 'aviator_glasses' && !isPrivacy) {
      ctx.save();
      const eyeY = -168;
      ctx.strokeStyle = '#D97706';
      ctx.fillStyle = 'rgba(254, 243, 199, 0.14)';
      ctx.lineWidth = 2.8;
      for (const ex of [-21, 21]) {
        ctx.beginPath();
        ctx.arc(ex, eyeY, 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(-6, eyeY - 1);
      ctx.lineTo(6, eyeY - 1);
      ctx.stroke();
      ctx.restore();
    }

    // Nautical Sailor Captain Hat
    if (acc === 'sailor_hat' && this.resolveSkinKey() !== 'captain') {
      ctx.save();
      ctx.translate(0, -214);
      // Blue visor
      ctx.fillStyle = '#1D4ED8';
      ctx.strokeStyle = '#1E3A8A';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(2, 6, 36, 10, -0.05, 0, Math.PI);
      ctx.fill();
      ctx.stroke();
      // White crown
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.ellipse(0, -8, 40, 16, -0.04, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Gold band & badge
      ctx.fillStyle = '#F59E0B';
      ctx.fillRect(-28, -3, 56, 6);
      ctx.beginPath();
      ctx.arc(0, -7, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Golden Angler Crown
    if (acc === 'golden_crown') {
      ctx.save();
      ctx.translate(0, -218);
      ctx.fillStyle = '#FBBF24';
      ctx.strokeStyle = '#B45309';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-24, 4);
      ctx.lineTo(-28, -18);
      ctx.lineTo(-11, -7);
      ctx.lineTo(0, -24);
      ctx.lineTo(11, -7);
      ctx.lineTo(28, -18);
      ctx.lineTo(24, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#EF4444';
      ctx.beginPath();
      ctx.arc(0, -5, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Silver Feather Navigator Brooch
    if (acc === 'feather_brooch') {
      ctx.save();
      ctx.translate(-30, -76);
      ctx.rotate(-0.35);
      ctx.fillStyle = '#F8FAFC';
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(0, 0, 12, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FBBF24';
      ctx.beginPath();
      ctx.arc(-8, 0, 2.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Workbench state & Reminder Alert / Pomodoro badges
    if (!isPrivacy) {
      let badgeLabel = '';
      let badgeBg = 'rgba(15, 23, 42, 0.80)';
      let badgeFg = '#FDE68A';
      if (this.workbenchState === 'reminder_alert') {
        const shortRem = (this.reminderText || '提醒时间到！').slice(0, 11);
        badgeLabel = `🔔 ${shortRem}`;
        badgeBg = 'rgba(180, 83, 9, 0.94)';
        badgeFg = '#FEF08A';
      } else if (this.pomodoroPhase === 'break') {
        badgeLabel = '☕ 番茄小憩中';
      } else if (this.workbenchState === 'slacking') {
        badgeLabel = '🧋 快乐摸鱼中';
      } else if (this.workbenchState === 'resting' || this.workbenchState === 'sleepy') {
        badgeLabel = this.workbenchState === 'sleepy' ? '🌙 夜深困倦 Zzz' : '💤 小憩充电中';
        badgeFg = '#BAE6FD';
      } else if (this.workbenchState === 'tired') {
        badgeLabel = '💦 歇口气喝杯水吧';
      } else if (this.workbenchState === 'thinking') {
        badgeLabel = '💭 深度推敲中';
        badgeFg = '#E0E7FF';
      } else if (this.workbenchState === 'coffee') {
        badgeLabel = '☕ 咖啡慢享中';
      }
      if (badgeLabel) {
        ctx.save();
        ctx.font = '600 12px sans-serif';
        const tw = Math.max(96, Math.min(184, ctx.measureText(badgeLabel).width + 22));
        ctx.fillStyle = badgeBg;
        ctx.beginPath();
        ctx.roundRect(-tw * 0.5, -256, tw, 24, 12);
        ctx.fill();
        if (this.workbenchState === 'reminder_alert') {
          ctx.strokeStyle = '#FBBF24';
          ctx.lineWidth = 1.8;
          ctx.stroke();
        }
        ctx.fillStyle = badgeFg;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(badgeLabel, 0, -244);
        ctx.restore();
      }
    }

    ctx.restore();
  }

  private drawPelicanCharacter(
    ctx: CanvasRenderingContext2D,
    cx: number,
    baseY: number,
    now: number,
    opts: {
      tilt: number;
      gazeX: number;
      gazeY: number;
      isBlinking: boolean;
      isHappy: boolean;
      isWorking: boolean;
      isPrivacy: boolean;
      pouchStretch: number;
      blush: number;
    }
  ): void {
    ctx.save();
    ctx.translate(cx, baseY);
    ctx.rotate(opts.tilt);

    const hoodGrad = ctx.createLinearGradient(-72, -138, 72, 10);
    if (this.equippedPelican === 'coffee_pelican' || this.equippedOutfit === 'coffee_outfit') {
      hoodGrad.addColorStop(0, '#92400E');
      hoodGrad.addColorStop(0.55, '#78350F');
      hoodGrad.addColorStop(1, '#451A03');
    } else {
      hoodGrad.addColorStop(0, '#3668B8');
      hoodGrad.addColorStop(0.55, '#254D96');
      hoodGrad.addColorStop(1, '#1A366E');
    }

    ctx.beginPath();
    ctx.moveTo(-66, -10);
    ctx.quadraticCurveTo(-78, -76, -42, -112);
    ctx.lineTo(42, -112);
    ctx.quadraticCurveTo(78, -76, 66, -10);
    ctx.quadraticCurveTo(0, 6, -66, -10);
    ctx.closePath();
    ctx.fillStyle = hoodGrad;
    ctx.fill();
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = '#182C54';
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(0, -54, 34, 40, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#F7F9FC';
    ctx.fill();

    ctx.beginPath();
    ctx.ellipse(0, -104, 46, 17, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#2A55A0';
    ctx.fill();
    ctx.strokeStyle = '#182C54';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    ctx.strokeStyle = '#EAF1FB';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-13, -95);
    ctx.quadraticCurveTo(-15, -74, -12, -62);
    ctx.moveTo(13, -95);
    ctx.quadraticCurveTo(15, -74, 12, -62);
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(33, -64, 5.5, 0, Math.PI * 2);
    ctx.fill();

    const breath = Math.sin(now * 0.0032) * 1.4;
    ctx.save();
    ctx.translate(0, breath);

    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#C9D6E4';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-10, -214);
    ctx.quadraticCurveTo(-22, -238, -6, -246);
    ctx.quadraticCurveTo(-2, -230, 0, -218);
    ctx.quadraticCurveTo(6, -244, 18, -244);
    ctx.quadraticCurveTo(16, -225, 11, -213);
    ctx.quadraticCurveTo(26, -230, 30, -224);
    ctx.quadraticCurveTo(22, -210, 14, -206);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    const headGrad = ctx.createRadialGradient(-10, -172, 12, 0, -160, 66);
    headGrad.addColorStop(0, '#FFFFFF');
    headGrad.addColorStop(0.8, '#F4F8FC');
    headGrad.addColorStop(1, '#DCE6F2');
    ctx.beginPath();
    ctx.ellipse(0, -160, 56, 54, 0, 0, Math.PI * 2);
    ctx.fillStyle = headGrad;
    ctx.fill();
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = '#B8C8DC';
    ctx.stroke();

    if (opts.blush > 0.05) {
      ctx.fillStyle = `rgba(255, 138, 128, ${(0.35 * opts.blush).toFixed(2)})`;
      ctx.beginPath();
      ctx.ellipse(-34, -148, 11, 6.5, 0, 0, Math.PI * 2);
      ctx.ellipse(34, -148, 11, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    const eyeY = -168;
    const leftEyeX = -21;
    const rightEyeX = 21;

    if (opts.isBlinking || opts.isPrivacy) {
      ctx.strokeStyle = '#24344D';
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      for (const ex of [leftEyeX, rightEyeX]) {
        ctx.beginPath();
        ctx.moveTo(ex - 9, eyeY);
        ctx.quadraticCurveTo(ex, eyeY + 5, ex + 9, eyeY);
        ctx.stroke();
      }
    } else if (opts.isHappy) {
      ctx.strokeStyle = '#24344D';
      ctx.lineWidth = 3.4;
      ctx.lineCap = 'round';
      for (const ex of [leftEyeX, rightEyeX]) {
        ctx.beginPath();
        ctx.moveTo(ex - 9, eyeY + 2);
        ctx.quadraticCurveTo(ex, eyeY - 9, ex + 9, eyeY + 2);
        ctx.stroke();
      }
    } else {
      for (const ex of [leftEyeX, rightEyeX]) {
        ctx.beginPath();
        ctx.ellipse(ex, eyeY, 10.5, 12.5, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.lineWidth = 1.8;
        ctx.strokeStyle = '#24344D';
        ctx.stroke();

        const px = ex + opts.gazeX * 3.6;
        const py = eyeY + opts.gazeY * 3.8;
        ctx.beginPath();
        ctx.ellipse(px, py, 6.4, 8.2, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#1E2D45';
        ctx.fill();

        ctx.beginPath();
        ctx.arc(px + 2.2, py - 2.8, 2.4, 0, Math.PI * 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
      }
    }

    const pouchDrop = 24 + opts.pouchStretch * 18;
    const beakGrad = ctx.createLinearGradient(-10, -155, 55, -110);
    beakGrad.addColorStop(0, '#FFCC5C');
    beakGrad.addColorStop(0.55, '#F59E0B');
    beakGrad.addColorStop(1, '#D97706');

    ctx.beginPath();
    ctx.moveTo(-16, -142);
    ctx.quadraticCurveTo(8, -142 + pouchDrop, 46, -138);
    ctx.quadraticCurveTo(22, -136, -16, -142);
    ctx.closePath();
    ctx.fillStyle = '#F59E0B';
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = '#B45309';
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-18, -148);
    ctx.quadraticCurveTo(18, -160, 54, -142);
    ctx.quadraticCurveTo(56, -136, 48, -135);
    ctx.quadraticCurveTo(14, -138, -18, -142);
    ctx.closePath();
    ctx.fillStyle = beakGrad;
    ctx.fill();
    ctx.strokeStyle = '#B45309';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(-4, -149, 1.8, 0, Math.PI * 2);
    ctx.fillStyle = '#92400E';
    ctx.fill();

    ctx.restore();
    ctx.restore();
  }

  private drawWingHand(
    ctx: CanvasRenderingContext2D,
    shoulderX: number,
    shoulderY: number,
    handX: number,
    handY: number,
    squash: number,
    isLeft: boolean
  ): void {
    ctx.save();
    const ctrlX = (shoulderX + handX) * 0.5 + (isLeft ? -16 : 16);
    const ctrlY = (shoulderY + handY) * 0.5 + 8;

    const skinKey = this.resolveSkinKey();
    const sleeveColor =
      skinKey === 'raincoat'
        ? '#D97706'
        : skinKey === 'scholar' || skinKey === 'coffee'
          ? '#92400E'
          : skinKey === 'starlight'
            ? '#312E81'
            : skinKey === 'champion'
              ? '#1D4ED8'
              : '#254D96';

    ctx.beginPath();
    ctx.moveTo(shoulderX, shoulderY);
    ctx.quadraticCurveTo(ctrlX, ctrlY, handX, handY);
    ctx.lineWidth = 22;
    ctx.lineCap = 'round';
    ctx.strokeStyle = sleeveColor;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(handX, handY, 13.5, 0, Math.PI * 2);
    ctx.fillStyle = '#F1F5F9';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#1E3A6D';
    ctx.stroke();

    const sx = 1 + squash * 0.18;
    const sy = 1 - squash * 0.18;
    ctx.translate(handX, handY);
    ctx.scale(sx, sy);
    ctx.beginPath();
    ctx.ellipse(0, 2, 13, 10.5, isLeft ? -0.2 : 0.2, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = '#94A3B8';
    ctx.stroke();
    ctx.restore();
  }

  public renderBody(ctx: CanvasRenderingContext2D, now: number, layout: DaFeiYuLayout, _peekP: number = 0): void {
    const metrics = resolvePelicanLayoutMetrics(layout);
    const isAlert = !layout.privacyMode && this.workbenchState === 'reminder_alert';
    const isSlacking = !layout.privacyMode && this.workbenchState === 'slacking';
    const isSleeping = !layout.privacyMode && (this.workbenchState === 'resting' || this.workbenchState === 'sleepy');
    const alertHopY = isAlert ? -Math.abs(Math.sin(now * 0.0095)) * 18 : 0;
    const slackSway = isSlacking ? Math.sin(now * 0.0024) * 0.055 : 0;
    const cx = metrics.charX + this.bodyShiftX;
    const baseY = metrics.baseCharY + this.bodyDiveY + alertHopY;
    const isBlinking = now < this.blinkUntil || isSleeping;
    const isWorking = now - this.lastKeyAt < 5000 || this.typingHeat > 0.2;
    const isHappy = layout.petEnergy > 0.35 || isAlert || this.workbenchState === 'celebrating' || this.workbenchState === 'happy';

    this.ensureIllustratedSprites();
    const skinKey = this.resolveSkinKey();
    const skinImg = !layout.privacyMode && !isSleeping && skinKey ? this.ensureSkinSprite(skinKey) : null;

    const activeSprite = layout.privacyMode
      ? (this.sprites.privacy ?? this.sprites.blink ?? this.sprites.idle)
      : skinImg && skinImg.complete && skinImg.naturalWidth > 0
        ? skinImg
        : isBlinking
          ? (this.sprites.blink ?? this.sprites.idle)
          : isHappy
            ? (this.sprites.happy ?? this.sprites.idle)
            : this.sprites.idle;

    if (activeSprite && activeSprite.complete && activeSprite.naturalWidth > 0) {
      ctx.save();
      ctx.translate(cx, baseY);
      ctx.rotate(this.bodyTilt + slackSway);
      const drawW = metrics.drawW;
      const drawH = (activeSprite.naturalHeight / activeSprite.naturalWidth) * drawW;
      ctx.drawImage(activeSprite, -drawW * 0.5, -drawH + 10, drawW, drawH);
      ctx.restore();
      this.drawEquippedOverlays(ctx, cx, baseY, now, layout.privacyMode);
      return;
    }

    this.drawPelicanCharacter(ctx, cx, baseY, now, {
      tilt: this.bodyTilt + slackSway,
      gazeX: this.eyeGazeX,
      gazeY: this.eyeGazeY,
      isBlinking,
      isHappy,
      isWorking,
      isPrivacy: layout.privacyMode,
      pouchStretch: Math.max(0, this.pouchBounce),
      blush: this.blushLevel,
    });
    this.drawEquippedOverlays(ctx, cx, baseY, now, layout.privacyMode);
  }

  public renderForeground(ctx: CanvasRenderingContext2D, _dt: number, _now: number, layout: DaFeiYuLayout): void {
    const metrics = resolvePelicanLayoutMetrics(layout);
    const cx = metrics.charX + this.bodyShiftX;
    const baseY = metrics.baseCharY + this.bodyDiveY;

    const leftShoulderX = cx - 48;
    const leftShoulderY = baseY - 94;
    const rightShoulderX = cx + 48;
    const rightShoulderY = baseY - 94;

    const hasPaintedPrivacy = layout.privacyMode && Boolean(this.sprites.privacy?.complete && this.sprites.privacy.naturalWidth > 0);
    if (!hasPaintedPrivacy) {
      this.drawWingHand(ctx, leftShoulderX, leftShoulderY, this.leftHand.x, this.leftHand.y, this.leftHand.squash, true);
      this.drawWingHand(ctx, rightShoulderX, rightShoulderY, this.rightHand.x, this.rightHand.y, this.rightHand.squash, false);
    }

    for (const p of this.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
      if (p.kind === 'heart') {
        ctx.fillStyle = '#FB7185';
        ctx.font = '15px sans-serif';
        ctx.fillText('❤', p.x - 7, p.y);
      } else if (p.kind === 'note') {
        ctx.fillStyle = '#F59E0B';
        ctx.font = '14px sans-serif';
        ctx.fillText('♪', p.x - 5, p.y);
      } else if (p.kind === 'bubble') {
        ctx.strokeStyle = '#38BDF8';
        ctx.fillStyle = 'rgba(186, 230, 253, 0.45)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (p.kind === 'snow') {
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = '#93C5FD';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.fillStyle = '#FBBF24';
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  public renderEdgePeekHands(
    ctx: CanvasRenderingContext2D,
    edgeX: number,
    midY: number,
    isLeft: boolean,
    peekP: number,
    now: number
  ): void {
    const dir = isLeft ? 1 : -1;
    const reveal = Math.max(0, Math.min(1, (peekP - 0.22) / 0.78));
    if (reveal <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = reveal;
    const cx = edgeX + dir * 24;
    const cy = midY + 42;
    this.drawPelicanCharacter(ctx, cx, cy + 54, now, {
      tilt: dir * 0.14,
      gazeX: dir * 0.4,
      gazeY: 0.1,
      isBlinking: now < this.blinkUntil,
      isHappy: false,
      isWorking: false,
      isPrivacy: false,
      pouchStretch: 0.05,
      blush: 0.2,
    });
    this.drawWingHand(ctx, cx - 32, cy - 28, edgeX + dir * 8, cy - 10, 0, true);
    this.drawWingHand(ctx, cx + 32, cy - 28, edgeX + dir * 10, cy + 16, 0, false);
    ctx.restore();
  }

  public getDesktopCrownAnchor(
    _now: number,
    layout: DaFeiYuLayout
  ): { x: number; y: number; tilt: number } {
    const metrics = resolvePelicanLayoutMetrics(layout);
    return {
      x: metrics.charX + this.bodyShiftX,
      y: metrics.baseCharY + this.bodyDiveY - 218,
      tilt: this.bodyTilt,
    };
  }

  public stepFishing(
    dt: number,
    now: number,
    pose: DaFeiYuFishingPose | null
  ): void {
    const safeDt = Math.min(0.05, Math.max(0.001, dt));
    const targetShift = (pose?.headTilt ?? 0) * 18;
    this.bodyShiftX += (targetShift - this.bodyShiftX) * (1 - Math.exp(-safeDt * 10));
    this.bodyTilt += ((pose?.headTilt ?? 0) - this.bodyTilt) * (1 - Math.exp(-safeDt * 10));
    this.eyeGazeX += ((pose?.eyeLookX ?? 0) - this.eyeGazeX) * (1 - Math.exp(-safeDt * 12));
    this.eyeGazeY += ((pose?.eyeLookY ?? 0) - this.eyeGazeY) * (1 - Math.exp(-safeDt * 12));
    this.bodyDiveY = -(pose?.hopY ?? 0);
    if (pose?.happy) {
      this.pouchBounce = 0.28 + Math.sin(now * 0.012) * 0.08;
    } else {
      this.pouchBounce *= Math.exp(-safeDt * 6);
    }
  }

  public computeFishingMetrics(
    _now: number,
    _layout: DaFeiYuLayout,
    pose: DaFeiYuFishingPose | null,
    charCenterX: number,
    charBaseY: number
  ): DaFeiYuFishingMetrics {
    const cx = charCenterX + this.bodyShiftX;
    const baseY = charBaseY + this.bodyDiveY;
    return {
      charCenterX: cx,
      charBaseY: baseY,
      headX: cx,
      headY: baseY - 160,
      crownX: cx,
      crownY: baseY - 216,
      headTilt: pose?.headTilt ?? this.bodyTilt,
      leftShoulder: { x: cx - 48, y: baseY - 94 },
      rightShoulder: { x: cx + 48, y: baseY - 94 },
    };
  }

  public renderFishingBody(
    ctx: CanvasRenderingContext2D,
    now: number,
    _layout: DaFeiYuLayout,
    pose: DaFeiYuFishingPose | null,
    charCenterX: number,
    charBaseY: number
  ): void {
    const cx = charCenterX + this.bodyShiftX;
    const baseY = charBaseY + this.bodyDiveY;
    this.drawPelicanCharacter(ctx, cx, baseY, now, {
      tilt: pose?.headTilt ?? this.bodyTilt,
      gazeX: pose?.eyeLookX ?? this.eyeGazeX,
      gazeY: pose?.eyeLookY ?? this.eyeGazeY,
      isBlinking: now < this.blinkUntil,
      isHappy: Boolean(pose?.happy),
      isWorking: false,
      isPrivacy: false,
      pouchStretch: pose?.happy ? 0.3 : 0.06,
      blush: pose?.happy ? 0.85 : 0.15,
    });
    this.drawEquippedOverlays(ctx, cx, baseY, now, false);
  }

  public drawFishingArm(
    ctx: CanvasRenderingContext2D,
    side: 'left' | 'right',
    sx: number,
    sy: number,
    px: number,
    py: number,
    squash: number = 0
  ): void {
    this.drawWingHand(ctx, sx, sy, px, py, squash, side === 'left');
  }
}
