import * as THREE from 'three';

/**
 * Full pointer, touch, wheel, and keyboard interaction controller for SNAGGED:
 * - Pinch & drag stocking (with 3D drag plane aligned to camera view)
 * - Pull pleated skirt hem
 * - Orbit model 360° (background drag, right-click drag, Shift+drag, or arrow keys)
 * - Continuous zoom-to-cursor (wheel, pinch, +/- keys, slider) & pan (middle-drag, Alt+drag, two-finger drag)
 * - Keyboard stretch mode (hold Space + Arrow keys), Pin/Unpin (1), Undo (Ctrl/Cmd+Z), Repair (R/2)
 */
export function createInteractionController({
  canvas,
  camera,
  bodyGroup,
  stockings,
  skirt,
  audio,
  state,
  callbacks,
}) {
  const raycaster = new THREE.Raycaster();
  const pointerNDC = new THREE.Vector2();
  const dragPlane = new THREE.Plane();
  const planeHit = new THREE.Vector3();
  const prevWorldPos = new THREE.Vector3();

  // Active interaction mode: 'none' | 'orbit' | 'pan' | 'stocking' | 'skirt' | 'pinch' | 'touch-bg-pending' | 'scroll'
  let mode = 'none';
  let primaryPointerId = null;
  const activePointers = new Map();
  let lastPointerX = 0;
  let lastPointerY = 0;
  let touchStartX = 0;
  let touchStartY = 0;
  let lastMoveTime = 0;
  let scrollVelY = 0;
  let scrollMomentumRaf = 0;
  let pinchPrevDist = 0;
  let pinchPrevMidX = 0;
  let pinchPrevMidY = 0;

  function cancelScrollMomentum() {
    if (scrollMomentumRaf) {
      cancelAnimationFrame(scrollMomentumRaf);
      scrollMomentumRaf = 0;
    }
    scrollVelY = 0;
  }

  function startScrollMomentum(initialVelPxPerMs) {
    cancelScrollMomentum();
    let v = THREE.MathUtils.clamp(initialVelPxPerMs, -2.8, 2.8);
    if (Math.abs(v) < 0.14) return;
    let prevTs = performance.now();
    const step = (now) => {
      const dt = Math.min(34, Math.max(4, now - prevTs));
      prevTs = now;
      window.scrollBy({ top: -v * dt, behavior: 'instant' });
      v *= Math.pow(0.92, dt / 16);
      if (Math.abs(v) > 0.06) {
        scrollMomentumRaf = requestAnimationFrame(step);
      } else {
        scrollMomentumRaf = 0;
      }
    };
    scrollMomentumRaf = requestAnimationFrame(step);
  }

  function isStageViewLocked() {
    const stageEl = canvas.parentElement;
    return (
      !!document.fullscreenElement ||
      !!(stageEl && (stageEl.classList.contains('immersive') || stageEl.classList.contains('expand-fallback')))
    );
  }

  // Keyboard stretch mode
  let spaceGrabActive = false;
  const keysHeld = new Set();

  function getNDC(clientX, clientY, out = pointerNDC) {
    const rect = canvas.getBoundingClientRect();
    out.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    out.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    return out;
  }

  function screenToWorldOnPlane(clientX, clientY, out) {
    getNDC(clientX, clientY);
    raycaster.setFromCamera(pointerNDC, camera);
    return raycaster.ray.intersectPlane(dragPlane, out);
  }

  function haptic(pattern) {
    if (state.touchPulse && navigator.vibrate) {
      try {
        navigator.vibrate(pattern);
      } catch (_) {}
    }
  }

  function clampPan() {
    const z = state.zoom;
    const maxPanX = Math.max(0, (z - 1) * 0.42);
    const maxPanY = Math.max(0, (z - 1) * 0.95);
    state.panX = THREE.MathUtils.clamp(state.panX, -maxPanX, maxPanX);
    state.panY = THREE.MathUtils.clamp(state.panY, -maxPanY, maxPanY);
  }

  function setZoom(newZoom, focusClientX = null, focusClientY = null) {
    const oldZoom = state.zoom;
    const clamped = THREE.MathUtils.clamp(newZoom, 1.0, 8.0);
    if (Math.abs(clamped - oldZoom) < 1e-4) return;

    if (focusClientX !== null && focusClientY !== null) {
      const rect = canvas.getBoundingClientRect();
      const nx = ((focusClientX - rect.left) / rect.width) * 2 - 1;
      const ny = -((focusClientY - rect.top) / rect.height) * 2 + 1;
      const halfW = (camera.right - camera.left) * 0.5;
      const halfH = (camera.top - camera.bottom) * 0.5;
      const worldX = state.panX + (nx * halfW) / oldZoom;
      const worldY = state.panY + (ny * halfH) / oldZoom;
      state.zoom = clamped;
      state.panX = worldX - (nx * halfW) / clamped;
      state.panY = worldY - (ny * halfH) / clamped;
    } else {
      state.zoom = clamped;
    }

    if (clamped <= 1.005) {
      state.panX = 0;
      state.panY = 0;
    }
    clampPan();
    callbacks.onZoomChanged(state.zoom);
  }

  function resetZoom() {
    state.zoom = 1.0;
    state.panX = 0;
    state.panY = 0;
    callbacks.onZoomChanged(1.0);
  }

  function setOrbitView(yawRadians, label) {
    state.targetYaw = yawRadians;
    if (label) callbacks.showToast(label);
  }

  function dismissHint() {
    if (!state.hintDismissed) {
      state.hintDismissed = true;
      callbacks.onHintDismissed();
    }
  }

  function startStockingOrSkirtGrab(clientX, clientY) {
    getNDC(clientX, clientY);
    raycaster.setFromCamera(pointerNDC, camera);

    const targets = [skirt.skirtMesh, stockings.left.mesh, stockings.right.mesh];
    const hits = raycaster.intersectObjects(targets, false);

    if (hits.length === 0) return false;

    const hit = hits[0];
    const worldPt = hit.point.clone();
    const localPt = bodyGroup.worldToLocal(worldPt.clone());

    // View-aligned drag plane through hit point
    const camDir = new THREE.Vector3();
    camera.getWorldDirection(camDir);
    dragPlane.setFromNormalAndCoplanarPoint(camDir.negate(), worldPt);
    prevWorldPos.copy(worldPt);

    if (hit.object === skirt.skirtMesh) {
      // Skirt hem / pleated region
      if (localPt.y < 1.02) {
        mode = 'skirt';
        skirt.startGrab(localPt);
        audio.begin(localPt);
        dismissHint();
        haptic(8);
        canvas.classList.add('grabbing');
        return true;
      }
      return false;
    }

    // Stocking hit (left or right leg) — respect top visibility of seamless vs stay-up/garter
    const leg = hit.object === stockings.left.mesh ? stockings.left : stockings.right;
    const maxHitY = state.fabric.accessory === 'seamless' ? 0.66 : 0.415;
    if (hit.uv && localPt.y <= maxHitY) {
      // If a previous pinned hold existed, release it cleanly on new grab
      if (stockings.grab.pinned) {
        stockings.releaseGrab();
        callbacks.onPinChanged(false);
      }
      mode = 'stocking';
      stockings.startGrab(leg, hit.uv, localPt);
      audio.begin(localPt);
      dismissHint();
      haptic(10);
      canvas.classList.add('grabbing');
      return true;
    }
    return false;
  }

  // Pointer Events
  canvas.addEventListener('pointerdown', (e) => {
    cancelScrollMomentum();
    if (audio.unlockFromGesture) audio.unlockFromGesture(true);
    else audio.unlock();
    canvas.classList.add('pointer-focus');
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (activePointers.size === 2) {
      // Transition cleanly into two-finger pinch-zoom & pan
      if (mode === 'stocking' && !stockings.grab.pinned) {
        stockings.releaseGrab();
      }
      if (mode === 'skirt') {
        skirt.releaseGrab();
      }
      mode = 'pinch';
      const pts = Array.from(activePointers.values());
      pinchPrevDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      pinchPrevMidX = (pts[0].x + pts[1].x) * 0.5;
      pinchPrevMidY = (pts[0].y + pts[1].y) * 0.5;
      return;
    }

    if (activePointers.size > 2) return;

    primaryPointerId = e.pointerId;
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;
    touchStartX = e.clientX;
    touchStartY = e.clientY;
    lastMoveTime = performance.now();
    scrollVelY = 0;
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch (_) {}

    // Middle click or Alt+click => Pan
    if (e.button === 1 || e.altKey) {
      mode = 'pan';
      canvas.classList.add('grabbing');
      return;
    }

    // Right click or Shift+click => Orbit
    if (e.button === 2 || e.shiftKey) {
      mode = 'orbit';
      canvas.classList.add('grabbing');
      dismissHint();
      return;
    }

    // Primary button: try grabbing stocking or skirt first; on touch background, detect vertical scroll vs horizontal orbit!
    if (!startStockingOrSkirtGrab(e.clientX, e.clientY)) {
      if (e.pointerType === 'touch' && !isStageViewLocked() && state.zoom <= 1.05) {
        mode = 'touch-bg-pending';
      } else {
        mode = 'orbit';
        canvas.classList.add('grabbing');
      }
    }
  });

  let lastHoverMs = 0;
  let prevHoverX = 0;
  let prevHoverY = 0;

  canvas.addEventListener('pointerleave', () => {
    stockings.setHover(null, null, 0);
    if (callbacks.onHoverCaress) callbacks.onHoverCaress(0, null, 0);
  });

  canvas.addEventListener('pointermove', (e) => {
    if (activePointers.has(e.pointerId)) {
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    // Gentle hover / caress micro-response when gliding over stockings without clicking!
    if (mode === 'none' && activePointers.size === 0 && e.pointerType === 'mouse') {
      const now = performance.now();
      if (now - lastHoverMs >= 28) {
        const dtMs = Math.max(16, now - lastHoverMs);
        const hDist = Math.hypot(e.clientX - prevHoverX, e.clientY - prevHoverY);
        const hSpeed = Math.min(1, hDist / (dtMs * 0.45));
        lastHoverMs = now;
        prevHoverX = e.clientX;
        prevHoverY = e.clientY;

        getNDC(e.clientX, e.clientY);
        raycaster.setFromCamera(pointerNDC, camera);
        const hits = raycaster.intersectObjects([skirt.skirtMesh, stockings.left.mesh, stockings.right.mesh], false);
        const hit = hits[0];
        if (hit && hit.object !== skirt.skirtMesh && hit.uv) {
          const localPt = bodyGroup.worldToLocal(hit.point.clone());
          const maxHitY = state.fabric.accessory === 'seamless' ? 0.66 : 0.415;
          if (localPt.y <= maxHitY) {
            const leg = hit.object === stockings.left.mesh ? stockings.left : stockings.right;
            stockings.setHover(leg, hit.uv, hSpeed);
            if (callbacks.onHoverCaress) callbacks.onHoverCaress(leg.side, hit.uv, hSpeed);
            if (hSpeed > 0.14) audio.caress(hSpeed, state.fabric.denier);
            return;
          }
        }
        stockings.setHover(null, null, 0);
        if (callbacks.onHoverCaress) callbacks.onHoverCaress(0, null, 0);
      }
      return;
    }

    if (mode === 'pinch' && activePointers.size === 2) {
      const pts = Array.from(activePointers.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const midX = (pts[0].x + pts[1].x) * 0.5;
      const midY = (pts[0].y + pts[1].y) * 0.5;

      if (pinchPrevDist > 10) {
        const factor = dist / pinchPrevDist;
        setZoom(state.zoom * factor, midX, midY);
      }

      const rect = canvas.getBoundingClientRect();
      const halfW = (camera.right - camera.left) * 0.5;
      const halfH = (camera.top - camera.bottom) * 0.5;
      state.panX -= ((midX - pinchPrevMidX) / rect.width) * (2 * halfW) / state.zoom;
      state.panY += ((midY - pinchPrevMidY) / rect.height) * (2 * halfH) / state.zoom;
      clampPan();

      pinchPrevDist = dist;
      pinchPrevMidX = midX;
      pinchPrevMidY = midY;
      return;
    }

    if (e.pointerId !== primaryPointerId) return;

    const nowMs = performance.now();
    const dx = e.clientX - lastPointerX;
    const dy = e.clientY - lastPointerY;
    const moveDt = Math.max(4, nowMs - lastMoveTime);
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;
    lastMoveTime = nowMs;

    if (mode === 'touch-bg-pending') {
      const totalDx = e.clientX - touchStartX;
      const totalDy = e.clientY - touchStartY;
      if (Math.hypot(totalDx, totalDy) < 6) return;
      if (Math.abs(totalDy) > Math.abs(totalDx) * 1.05) {
        mode = 'scroll';
        window.scrollBy({ top: -totalDy, behavior: 'instant' });
        scrollVelY = totalDy / Math.max(12, moveDt);
        return;
      }
      mode = 'orbit';
      canvas.classList.add('grabbing');
    }

    if (mode === 'scroll') {
      window.scrollBy({ top: -dy, behavior: 'instant' });
      const instVel = dy / moveDt;
      scrollVelY = scrollVelY * 0.55 + instVel * 0.45;
      return;
    }

    if (mode === 'orbit') {
      state.targetYaw += dx * 0.0085;
      return;
    }

    if (mode === 'pan') {
      const rect = canvas.getBoundingClientRect();
      const halfW = (camera.right - camera.left) * 0.5;
      const halfH = (camera.top - camera.bottom) * 0.5;
      state.panX -= (dx / rect.width) * (2 * halfW) / state.zoom;
      state.panY += (dy / rect.height) * (2 * halfH) / state.zoom;
      clampPan();
      return;
    }

    if (mode === 'stocking' && stockings.grab.active && !stockings.grab.pinned) {
      if (screenToWorldOnPlane(e.clientX, e.clientY, planeHit)) {
        prevWorldPos.copy(planeHit);
        const localTarget = bodyGroup.worldToLocal(planeHit.clone());
        stockings.updateGrabTarget(localTarget);
        audio.drag(localTarget, stockings.grab.tension, false, state.fabric.skirt, state.fabric.denier);
        if (stockings.grab.tension > 0.80) {
          haptic(6);
        }
      }
      return;
    }

    if (mode === 'skirt' && skirt.grabState.active) {
      if (screenToWorldOnPlane(e.clientX, e.clientY, planeHit)) {
        prevWorldPos.copy(planeHit);
        const localTarget = bodyGroup.worldToLocal(planeHit.clone());
        skirt.updateGrab(localTarget);
        audio.drag(localTarget, 0.35, true, state.fabric.skirt, state.fabric.denier);
      }
    }
  });

  function endPointer(e) {
    activePointers.delete(e.pointerId);
    if (mode === 'pinch' && activePointers.size < 2) {
      mode = 'none';
      canvas.classList.remove('grabbing');
      return;
    }
    if (e.pointerId !== primaryPointerId) return;

    if (mode === 'scroll') {
      startScrollMomentum(scrollVelY);
    } else if (mode === 'stocking') {
      if (!stockings.grab.pinned) {
        audio.playRelease(stockings.grab.tension, 0.55);
        stockings.releaseGrab();
      } else {
        audio.stopStroke();
      }
    } else if (mode === 'skirt') {
      audio.stopStroke();
      skirt.releaseGrab();
    }

    mode = 'none';
    primaryPointerId = null;
    canvas.classList.remove('grabbing');
  }

  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  // Subtle hover cursor cue: grab over fabric, ew-resize over background orbit area
  let hoverCheckLast = 0;
  canvas.addEventListener('pointermove', (e) => {
    if (mode !== 'none' || e.pointerType !== 'mouse') return;
    const now = performance.now();
    if (now - hoverCheckLast < 48) return;
    hoverCheckLast = now;
    getNDC(e.clientX, e.clientY);
    raycaster.setFromCamera(pointerNDC, camera);
    const hits = raycaster.intersectObjects([skirt.skirtMesh, stockings.left.mesh, stockings.right.mesh], false);
    canvas.classList.toggle('orbit-hover', hits.length === 0);
  });

  // Double-click empty background => smoothly reset camera orbit, zoom & pan!
  canvas.addEventListener('dblclick', (e) => {
    getNDC(e.clientX, e.clientY);
    raycaster.setFromCamera(pointerNDC, camera);
    const hits = raycaster.intersectObjects([skirt.skirtMesh, stockings.left.mesh, stockings.right.mesh], false);
    if (hits.length === 0) {
      state.targetYaw = 0;
      resetZoom();
      const d = callbacks.getDict ? callbacks.getDict() : null;
      callbacks.showToast(d ? d.toastResetView : '视角已复位');
    }
  });

  // Wheel handling: allow natural page scrolling down to editorial SEO guide;
  // zoom 3D stage on Ctrl/Cmd+wheel (trackpad pinch), or anytime in fullscreen/immersive mode!
  canvas.addEventListener(
    'wheel',
    (e) => {
      const stageEl = canvas.parentElement;
      const lockedView =
        !!document.fullscreenElement ||
        (stageEl && (stageEl.classList.contains('immersive') || stageEl.classList.contains('expand-fallback')));
      if (e.ctrlKey || e.metaKey || lockedView) {
        e.preventDefault();
        const scale = e.ctrlKey ? 0.0042 : 0.0014;
        const factor = Math.exp(-e.deltaY * scale);
        setZoom(state.zoom * factor, e.clientX, e.clientY);
      }
    },
    { passive: false }
  );

  // Keyboard interactions (matching #guide specification)
  window.addEventListener('keydown', (e) => {
    // Allow dialog & input native keys
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;

    if (e.key === 'Tab') {
      canvas.classList.remove('pointer-focus');
      return;
    }

    // Ctrl/Cmd + Z => undo tear
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      callbacks.undoTear();
      return;
    }

    if (e.key === 'Escape') {
      callbacks.onEscape();
      return;
    }

    if (e.key === '1') {
      if (stockings.grab.active) {
        const nextPin = !stockings.grab.pinned;
        stockings.setPinned(nextPin);
        callbacks.onPinChanged(nextPin);
        const d = callbacks.getDict ? callbacks.getDict() : null;
        callbacks.showToast(
          nextPin
            ? d ? d.toastPinned : '已固定手套，可环绕观察'
            : d ? d.toastUnpin : '已松开固定'
        );
        if (!nextPin && mode !== 'stocking' && !spaceGrabActive) {
          audio.playRelease(stockings.grab.tension);
          stockings.releaseGrab();
        }
      }
      return;
    }

    if (e.key.toLowerCase() === 'r' || e.key === '2') {
      callbacks.repairAll();
      return;
    }

    if (e.key.toLowerCase() === 'm') {
      if (callbacks.toggleMusic) callbacks.toggleMusic();
      return;
    }

    if (e.key.toLowerCase() === 's' && !e.ctrlKey && !e.metaKey) {
      if (callbacks.captureSnapshot) callbacks.captureSnapshot();
      return;
    }

    if (e.key === '+' || e.key === '=') {
      e.preventDefault();
      setZoom(state.zoom * 1.18);
      return;
    }
    if (e.key === '-' || e.key === '_') {
      e.preventDefault();
      setZoom(state.zoom / 1.18);
      return;
    }
    if (e.key === '0') {
      e.preventDefault();
      resetZoom();
      const d = callbacks.getDict ? callbacks.getDict() : null;
      callbacks.showToast(d ? d.toastResetZoom : '已回到全景');
      return;
    }

    // Spacebar starts keyboard stocking pinch on right thigh
    if (e.code === 'Space' && document.activeElement === canvas) {
      e.preventDefault();
      if (!spaceGrabActive) {
        spaceGrabActive = true;
        dismissHint();
        const anchor = stockings.getDefaultHintLocal();
        audio.begin(anchor);
        stockings.startGrab(stockings.right, stockings.getDefaultHintUV(), anchor);
        const d = callbacks.getDict ? callbacks.getDict() : null;
        callbacks.showToast(d ? d.toastSpaceHint : '按方向键拉伸，松开空格释放');
      }
      return;
    }

    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
      if (document.activeElement === canvas || spaceGrabActive) {
        e.preventDefault();
        keysHeld.add(e.key);
      }
    }
  });

  window.addEventListener('keyup', (e) => {
    keysHeld.delete(e.key);
    if (e.code === 'Space' && spaceGrabActive) {
      spaceGrabActive = false;
      if (!stockings.grab.pinned) {
        audio.playRelease(stockings.grab.tension, 0.55);
        stockings.releaseGrab();
      } else {
        audio.stopStroke();
      }
    }
  });

  function updateKeyboard(dt) {
    if (keysHeld.size === 0) return;

    if (spaceGrabActive && stockings.grab.active && !stockings.grab.pinned) {
      const speed = 0.42 * dt;
      const t = stockings.grab.targetLocal;
      if (keysHeld.has('ArrowRight')) t.x += speed;
      if (keysHeld.has('ArrowLeft')) t.x -= speed;
      if (keysHeld.has('ArrowUp')) t.y += speed;
      if (keysHeld.has('ArrowDown')) t.y -= speed;
      stockings.updateGrabTarget(t);
      audio.drag(t, stockings.grab.tension, false, state.fabric.skirt, state.fabric.denier);
    } else {
      const rotSpeed = 1.8 * dt;
      if (keysHeld.has('ArrowLeft')) state.targetYaw -= rotSpeed;
      if (keysHeld.has('ArrowRight')) state.targetYaw += rotSpeed;
    }
  }

  return {
    setZoom,
    resetZoom,
    setOrbitView,
    updateKeyboard,
    clampPan,
  };
}
