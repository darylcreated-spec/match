/**
 * Unified Pointer Events camera controller with pinch-to-zoom,
 * cursor-anchored wheel zoom, inertia panning, elastic bounds,
 * and zero-accidental-flip arbitration.
 */

export interface CameraCallbacks {
  onTap: (worldX: number, worldY: number, clientX: number, clientY: number) => void;
  isPointOnTile: (worldX: number, worldY: number) => boolean;
  onCameraChange?: () => void;
}

interface PointerEntry {
  id: number;
  startX: number;
  startY: number;
  lastX: number;
  lastY: number;
  maxMove: number;
  button: number;
}

export class BoardCamera {
  public x = 0; // World coordinate at viewport center
  public y = 0;
  public scale = 1;
  public minScale = 1;
  public maxScale = 3.25;

  private viewportW = 1;
  private viewportH = 1;
  private boardW = 600;
  private boardH = 500;
  private restY = 0;
  private reducedMotion = false;

  // Velocity for inertial pan (in world units / sec)
  private vx = 0;
  private vy = 0;

  // Smooth animation target
  private animActive = false;
  private animStartX = 0;
  private animStartY = 0;
  private animStartScale = 1;
  private animTargetX = 0;
  private animTargetY = 0;
  private animTargetScale = 1;
  private animStartTime = 0;
  private animDuration = 260;

  // Pointer state
  private pointers = new Map<number, PointerEntry>();
  private multiTouchOccurred = false;
  private isDraggingPan = false;
  private wasArrestingMomentum = false;
  private postPinchLockUntil = 0;
  private spacePressed = false;

  // Pinch tracking
  private lastPinchDist = 0;
  private lastPinchMidX = 0;
  private lastPinchMidY = 0;

  // Double-tap on empty desk/border tracking
  private lastEmptyTapTime = 0;
  private lastEmptyTapX = 0;
  private lastEmptyTapY = 0;

  private element: HTMLElement | null = null;
  private callbacks: CameraCallbacks;
  private boundHandlers: Array<() => void> = [];

  constructor(callbacks: CameraCallbacks) {
    this.callbacks = callbacks;
  }

  public setReducedMotion(value: boolean): void {
    this.reducedMotion = value;
  }

  public setSpacePressed(pressed: boolean): void {
    this.spacePressed = pressed;
  }

  public isZoomed(): boolean {
    return this.scale > this.minScale * 1.03;
  }

  public getZoomRatio(): number {
    return this.scale / Math.max(0.001, this.minScale);
  }

  public configure(
    viewportW: number,
    viewportH: number,
    boardW: number,
    boardH: number,
    cols: number,
    rows: number,
    resetView: boolean,
  ): void {
    this.viewportW = Math.max(1, viewportW);
    this.viewportH = Math.max(1, viewportH);
    this.boardW = Math.max(1, boardW);
    this.boardH = Math.max(1, boardH);

    const wasAtFit = !this.isZoomed();
    const padX = this.viewportW < 520 ? 18 : 34;
    const padTop = this.viewportH < 640 ? 18 : 32;
    const padBottom = this.viewportW < 520 ? 54 : padTop;
    const fitX = (this.viewportW - padX * 2) / this.boardW;
    const fitY = (this.viewportH - padTop - padBottom) / this.boardH;
    this.minScale = Math.max(0.25, Math.min(fitX, fitY));

    // Scale max zoom sensibly for larger boards so 6x8 tiles can be inspected closely
    const boardFactor = Math.max(cols, rows) >= 6 ? 3.45 : Math.max(cols, rows) >= 5 ? 3.1 : 2.75;
    this.maxScale = this.minScale * boardFactor;

    this.restY = this.viewportW < 520 ? (padBottom - padTop) / (2 * this.minScale) : 0;

    if (resetView || wasAtFit) {
      this.x = 0;
      this.y = this.restY;
      this.scale = this.minScale;
      this.vx = 0;
      this.vy = 0;
      this.animActive = false;
    } else {
      this.scale = Math.max(this.minScale, Math.min(this.maxScale, this.scale));
      this.clampPositionImmediate();
    }
    this.callbacks.onCameraChange?.();
  }

  public screenToWorld(clientX: number, clientY: number): { x: number; y: number } {
    if (!this.element) return { x: 0, y: 0 };
    const rect = this.element.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    return {
      x: (sx - this.viewportW / 2) / this.scale + this.x,
      y: (sy - this.viewportH / 2) / this.scale + this.y,
    };
  }

  public worldToScreen(wx: number, wy: number): { x: number; y: number } {
    return {
      x: (wx - this.x) * this.scale + this.viewportW / 2,
      y: (wy - this.y) * this.scale + this.viewportH / 2,
    };
  }

  public attach(element: HTMLElement): void {
    this.detach();
    this.element = element;

    const onPointerDown = (e: PointerEvent) => this.handlePointerDown(e);
    const onPointerMove = (e: PointerEvent) => this.handlePointerMove(e);
    const onPointerUp = (e: PointerEvent) => this.handlePointerUp(e);
    const onPointerCancel = (e: PointerEvent) => this.handlePointerCancel(e);
    const onWheel = (e: WheelEvent) => this.handleWheel(e);
    const onContextMenu = (e: MouseEvent) => e.preventDefault();

    element.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerCancel);
    element.addEventListener('wheel', onWheel, { passive: false });
    element.addEventListener('contextmenu', onContextMenu);

    this.boundHandlers = [
      () => element.removeEventListener('pointerdown', onPointerDown),
      () => window.removeEventListener('pointermove', onPointerMove),
      () => window.removeEventListener('pointerup', onPointerUp),
      () => window.removeEventListener('pointercancel', onPointerCancel),
      () => element.removeEventListener('wheel', onWheel),
      () => element.removeEventListener('contextmenu', onContextMenu),
    ];
  }

  public detach(): void {
    for (const off of this.boundHandlers) off();
    this.boundHandlers = [];
    this.pointers.clear();
    this.element = null;
  }

  public fitToBoard(animate = true): void {
    this.animateTo(0, this.restY, this.minScale, animate ? 250 : 0);
  }

  public zoomBy(factor: number, focusClientX?: number, focusClientY?: number): void {
    const baseScale = this.animActive ? this.animTargetScale : this.scale;
    const nextScale = Math.max(this.minScale, Math.min(this.maxScale, baseScale * factor));
    if (Math.abs(nextScale - this.scale) < 0.0005 && !this.animActive) return;

    if (focusClientX !== undefined && focusClientY !== undefined && this.element) {
      const before = this.screenToWorld(focusClientX, focusClientY);
      const rect = this.element.getBoundingClientRect();
      const sx = focusClientX - rect.left;
      const sy = focusClientY - rect.top;
      const targetX = before.x - (sx - this.viewportW / 2) / nextScale;
      const targetY = before.y - (sy - this.viewportH / 2) / nextScale;
      const clamped = this.clampCoords(targetX, targetY, nextScale);
      this.animateTo(clamped.x, clamped.y, nextScale, 190);
    } else {
      const clamped = this.clampCoords(this.x, this.y, nextScale);
      this.animateTo(clamped.x, clamped.y, nextScale, 190);
    }
  }

  public panToWorldPoint(wx: number, wy: number, animate = true): void {
    const clamped = this.clampCoords(wx, wy, this.scale);
    this.animateTo(clamped.x, clamped.y, this.scale, animate ? 260 : 0);
  }

  public ensureWorldPointVisible(wx: number, wy: number, marginPx = 72): void {
    if (!this.isZoomed()) return;
    const screen = this.worldToScreen(wx, wy);
    if (
      screen.x < marginPx ||
      screen.x > this.viewportW - marginPx ||
      screen.y < marginPx ||
      screen.y > this.viewportH - marginPx
    ) {
      this.panToWorldPoint(wx, wy, true);
    }
  }

  private animateTo(tx: number, ty: number, tScale: number, durationMs: number): void {
    this.vx = 0;
    this.vy = 0;
    if (this.reducedMotion || durationMs <= 0) {
      this.x = tx;
      this.y = ty;
      this.scale = tScale;
      this.animActive = false;
      this.callbacks.onCameraChange?.();
      return;
    }
    this.animStartX = this.x;
    this.animStartY = this.y;
    this.animStartScale = this.scale;
    this.animTargetX = tx;
    this.animTargetY = ty;
    this.animTargetScale = tScale;
    this.animStartTime = performance.now();
    this.animDuration = durationMs;
    this.animActive = true;
  }

  private getMaxPan(scale: number): { maxX: number; maxY: number } {
    const halfVisW = this.viewportW / (2 * scale);
    const halfVisH = this.viewportH / (2 * scale);
    const padWorld = 36 / scale;
    const maxX = Math.max(0, this.boardW / 2 + padWorld - halfVisW);
    const maxY = Math.max(0, this.boardH / 2 + padWorld - halfVisH);
    return { maxX, maxY };
  }

  private clampCoords(x: number, y: number, scale: number): { x: number; y: number } {
    const { maxX, maxY } = this.getMaxPan(scale);
    return {
      x: Math.max(-maxX, Math.min(maxX, x)),
      y: Math.max(-maxY, Math.min(maxY, y)),
    };
  }

  private clampPositionImmediate(): void {
    const c = this.clampCoords(this.x, this.y, this.scale);
    this.x = c.x;
    this.y = c.y;
  }

  public update(dtSec: number, now: number): boolean {
    let changed = false;

    if (this.animActive) {
      const t = Math.min(1, (now - this.animStartTime) / Math.max(1, this.animDuration));
      // Cubic ease-out
      const ease = 1 - Math.pow(1 - t, 3);
      this.x = this.animStartX + (this.animTargetX - this.animStartX) * ease;
      this.y = this.animStartY + (this.animTargetY - this.animStartY) * ease;
      this.scale = this.animStartScale + (this.animTargetScale - this.animStartScale) * ease;
      if (t >= 1) {
        this.animActive = false;
      }
      changed = true;
    } else if (this.pointers.size === 0) {
      // Inertial coasting
      if (!this.reducedMotion && (Math.abs(this.vx) > 2 || Math.abs(this.vy) > 2)) {
        this.x += this.vx * dtSec;
        this.y += this.vy * dtSec;
        const decay = Math.exp(-7.5 * dtSec);
        this.vx *= decay;
        this.vy *= decay;
        changed = true;
      } else {
        this.vx = 0;
        this.vy = 0;
      }

      // Elastic rubber-band settle back to bounds
      const clamped = this.clampCoords(this.x, this.y, this.scale);
      const dx = clamped.x - this.x;
      const dy = clamped.y - this.y;
      if (Math.abs(dx) > 0.2 || Math.abs(dy) > 0.2) {
        if (this.reducedMotion) {
          this.x = clamped.x;
          this.y = clamped.y;
        } else {
          const pull = 1 - Math.exp(-14 * dtSec);
          this.x += dx * pull;
          this.y += dy * pull;
          this.vx *= Math.exp(-14 * dtSec);
          this.vy *= Math.exp(-14 * dtSec);
        }
        changed = true;
      }
    }

    if (changed) {
      this.callbacks.onCameraChange?.();
    }
    return changed;
  }

  private handlePointerDown(e: PointerEvent): void {
    if (!this.element) return;
    if (e.pointerType === 'mouse' && e.button !== 0 && e.button !== 1) return;

    this.animActive = false;
    const speedPx = Math.hypot(this.vx, this.vy) * this.scale;
    if (this.pointers.size === 0) {
      this.wasArrestingMomentum = speedPx > 140;
      this.multiTouchOccurred = false;
      this.isDraggingPan = false;
    }
    this.vx = 0;
    this.vy = 0;

    try {
      this.element.setPointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer capture is unavailable
    }

    this.pointers.set(e.pointerId, {
      id: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastY: e.clientY,
      maxMove: 0,
      button: e.button,
    });

    if (this.pointers.size >= 2) {
      this.multiTouchOccurred = true;
      this.isDraggingPan = true;
      this.initPinchState();
    }
  }

  private initPinchState(): void {
    const arr = Array.from(this.pointers.values());
    if (arr.length < 2) return;
    const a = arr[0];
    const b = arr[1];
    this.lastPinchDist = Math.max(10, Math.hypot(b.lastX - a.lastX, b.lastY - a.lastY));
    this.lastPinchMidX = (a.lastX + b.lastX) / 2;
    this.lastPinchMidY = (a.lastY + b.lastY) / 2;
  }

  private handlePointerMove(e: PointerEvent): void {
    const entry = this.pointers.get(e.pointerId);
    if (!entry) return;

    const dx = e.clientX - entry.lastX;
    const dy = e.clientY - entry.lastY;
    const distFromStart = Math.hypot(e.clientX - entry.startX, e.clientY - entry.startY);
    if (distFromStart > entry.maxMove) {
      entry.maxMove = distFromStart;
    }
    entry.lastX = e.clientX;
    entry.lastY = e.clientY;

    if (this.pointers.size >= 2) {
      const arr = Array.from(this.pointers.values());
      const a = arr[0];
      const b = arr[1];
      const dist = Math.max(10, Math.hypot(b.lastX - a.lastX, b.lastY - a.lastY));
      const midX = (a.lastX + b.lastX) / 2;
      const midY = (a.lastY + b.lastY) / 2;

      const worldBefore = this.screenToWorld(this.lastPinchMidX, this.lastPinchMidY);
      const scaleFactor = dist / Math.max(10, this.lastPinchDist);
      const nextScale = Math.max(
        this.minScale * 0.92,
        Math.min(this.maxScale * 1.06, this.scale * scaleFactor),
      );
      this.scale = nextScale;

      if (this.element) {
        const rect = this.element.getBoundingClientRect();
        const sx = midX - rect.left;
        const sy = midY - rect.top;
        this.x = worldBefore.x - (sx - this.viewportW / 2) / this.scale;
        this.y = worldBefore.y - (sy - this.viewportH / 2) / this.scale;
      }

      this.lastPinchDist = dist;
      this.lastPinchMidX = midX;
      this.lastPinchMidY = midY;
      this.callbacks.onCameraChange?.();
      return;
    }

    // Single-pointer drag pan
    const canPan =
      entry.button === 1 || this.spacePressed || this.isZoomed() || this.isDraggingPan;
    if (canPan && entry.maxMove >= 9) {
      this.isDraggingPan = true;
      const { maxX, maxY } = this.getMaxPan(this.scale);
      let dWx = -dx / this.scale;
      let dWy = -dy / this.scale;
      // Elastic resistance past board edges
      if (Math.abs(this.x + dWx) > maxX) dWx *= 0.35;
      if (Math.abs(this.y + dWy) > maxY) dWy *= 0.35;
      this.x += dWx;
      this.y += dWy;
      // Track velocity for inertia
      this.vx = this.vx * 0.55 + (dWx * 60) * 0.45;
      this.vy = this.vy * 0.55 + (dWy * 60) * 0.45;
      this.callbacks.onCameraChange?.();
    }
  }

  private handlePointerUp(e: PointerEvent): void {
    const entry = this.pointers.get(e.pointerId);
    if (!entry) return;
    this.pointers.delete(e.pointerId);

    const now = performance.now();

    if (this.multiTouchOccurred) {
      this.postPinchLockUntil = now + 125;
      if (this.pointers.size === 1) {
        // Reset remaining pointer start so it doesn't jump
        const rem = Array.from(this.pointers.values())[0];
        rem.startX = rem.lastX;
        rem.startY = rem.lastY;
        rem.maxMove = 20;
      } else if (this.pointers.size === 0) {
        // Snap scale back inside valid [minScale, maxScale]
        const clampedScale = Math.max(this.minScale, Math.min(this.maxScale, this.scale));
        const clampedPos = this.clampCoords(this.x, this.y, clampedScale);
        if (Math.abs(clampedScale - this.scale) > 0.005) {
          this.animateTo(clampedPos.x, clampedPos.y, clampedScale, 180);
        }
        this.multiTouchOccurred = false;
        this.isDraggingPan = false;
      }
      return;
    }

    const isTap =
      entry.button === 0 &&
      !this.spacePressed &&
      !this.isDraggingPan &&
      !this.wasArrestingMomentum &&
      entry.maxMove < 9 &&
      now >= this.postPinchLockUntil;

    this.isDraggingPan = false;
    this.wasArrestingMomentum = false;

    if (!isTap) return;

    const world = this.screenToWorld(e.clientX, e.clientY);
    const onTile = this.callbacks.isPointOnTile(world.x, world.y);

    if (onTile) {
      this.lastEmptyTapTime = 0;
      this.callbacks.onTap(world.x, world.y, e.clientX, e.clientY);
      return;
    }

    // Empty desk or tray border: check for double-tap zoom toggle
    const distPrev = Math.hypot(
      e.clientX - this.lastEmptyTapX,
      e.clientY - this.lastEmptyTapY,
    );
    if (now - this.lastEmptyTapTime < 340 && distPrev < 36) {
      this.lastEmptyTapTime = 0;
      if (this.isZoomed()) {
        this.fitToBoard(true);
      } else {
        const targetScale = Math.min(this.maxScale, this.minScale * 1.9);
        const rect = this.element?.getBoundingClientRect();
        if (rect) {
          const sx = e.clientX - rect.left;
          const sy = e.clientY - rect.top;
          const tx = world.x - (sx - this.viewportW / 2) / targetScale;
          const ty = world.y - (sy - this.viewportH / 2) / targetScale;
          const clamped = this.clampCoords(tx, ty, targetScale);
          this.animateTo(clamped.x, clamped.y, targetScale, 240);
        }
      }
    } else {
      this.lastEmptyTapTime = now;
      this.lastEmptyTapX = e.clientX;
      this.lastEmptyTapY = e.clientY;
    }
  }

  private handlePointerCancel(e: PointerEvent): void {
    this.pointers.delete(e.pointerId);
    if (this.pointers.size === 0) {
      this.isDraggingPan = false;
      this.multiTouchOccurred = false;
    }
  }

  private handleWheel(e: WheelEvent): void {
    e.preventDefault();
    this.animActive = false;

    // Normalize line vs pixel deltaMode
    const modeScale = e.deltaMode === 1 ? 18 : e.deltaMode === 2 ? 120 : 1;
    const dx = e.deltaX * modeScale;
    const dy = e.deltaY * modeScale;

    const isTrackpadPan =
      !e.ctrlKey &&
      this.isZoomed() &&
      e.deltaMode === 0 &&
      (Math.abs(dx) > 1.5 || (Math.abs(dy) < 42 && !Number.isInteger(dy / 100)));

    if (isTrackpadPan) {
      this.x += dx / this.scale;
      this.y += dy / this.scale;
      this.clampPositionImmediate();
      this.callbacks.onCameraChange?.();
      return;
    }

    const zoomIntensity = e.ctrlKey ? 0.0085 : 0.0016;
    const factor = Math.exp(-dy * zoomIntensity);
    const nextScale = Math.max(this.minScale, Math.min(this.maxScale, this.scale * factor));
    if (Math.abs(nextScale - this.scale) < 0.0002) return;

    const before = this.screenToWorld(e.clientX, e.clientY);
    this.scale = nextScale;
    if (this.element) {
      const rect = this.element.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;
      this.x = before.x - (sx - this.viewportW / 2) / this.scale;
      this.y = before.y - (sy - this.viewportH / 2) / this.scale;
    }
    this.clampPositionImmediate();
    this.callbacks.onCameraChange?.();
  }
}
