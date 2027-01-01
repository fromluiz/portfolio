const half = Math.PI;
const wrap = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));
const tilt = (angle: number) => Math.max(-1.32, Math.min(1.32, angle));
const decayMs = 84;

// Keep a deliberate stop on a face exact, even after a fast drag.
function settle(angle: number, drift: number, tolerance: number) {
  const face = Math.round(angle / half) * half;
  const end = angle + drift;
  return Math.min(Math.abs(face-angle), Math.abs(face-end)) < tolerance ? face : end;
}

interface Gesture {
  id: number;
  x: number;
  y: number;
  pitch: number;
  yaw: number;
  sample: number;
  yawRate: number;
  pitchRate: number;
  rotating: boolean;
}

export function initOrbit(intro: HTMLElement, motion: MediaQueryList, repaint: () => void) {
  const view = intro.querySelector<HTMLElement>('.view')!;
  const flip = intro.querySelector<HTMLButtonElement>('.flip')!;
  const surface = intro.querySelector<HTMLElement>('.frame')!;
  let gesture: Gesture | undefined;
  let suppressClick = false;
  let pitch = 0, yaw = 0, targetPitch = 0, targetYaw = 0;
  let pointerX = 0, pointerY = 0, lightX = 0, lightY = 0;
  let hovering = false, gliding = false;
  let lastFrame: number | undefined;

  function turn(x: number, y: number) {
    targetYaw = x;
    targetPitch = tilt(y);
    hovering = gliding = false;
    repaint();
  }

  function reset() { turn(0,0); }

  function finish(releasedAt?: number) {
    if (!gesture) return;
    if (gesture.rotating) {
      // Exponential drag travels v * decayMs in total. Limit even a fast
      // flick to 22 degrees and discard momentum if held still or cancelled.
      yaw = wrap(targetYaw);
      pitch = targetPitch;
      const { yawRate, pitchRate, sample } = gesture;
      const fresh = releasedAt === undefined || motion.matches ? 0 : Math.max(0, 1-(releasedAt-sample)/100);
      const coast = fresh * Math.min(decayMs, .38 / Math.hypot(yawRate, pitchRate));
      targetYaw = settle(yaw, yawRate*coast, .16);
      targetPitch = tilt(settle(pitch, pitchRate*coast, .12));
      gliding = coast > 0;
      lastFrame = performance.now();
      repaint();
    }
    gesture = undefined;
    view.removeAttribute('data-dragging');
  }

  view.addEventListener('pointerdown', event => {
    if (intro.hasAttribute('data-game') || event.button !== 0) return;
    if (!event.isPrimary) return finish();
    suppressClick = false;
    if (gliding) turn(yaw, pitch);
    gesture = {
      id: event.pointerId, x: event.clientX, y: event.clientY,
      pitch, yaw, rotating: false,
      sample: event.timeStamp, yawRate: 0, pitchRate: 0,
    };
  });

  view.addEventListener('pointermove', event => {
    if (intro.hasAttribute('data-game')) return;
    if (event.pointerType === 'mouse' && !motion.matches) {
      const rect = surface.getBoundingClientRect();
      pointerX = Math.max(-1, Math.min(1, (event.clientX-rect.left)*2/rect.width-1));
      pointerY = Math.max(-1, Math.min(1, (event.clientY-rect.top)*2/rect.height-1));
      if (!gesture && !event.buttons) hovering = true;
      repaint();
    }
    if (!gesture || gesture.id !== event.pointerId) return;
    const dx = event.clientX-gesture.x, dy = event.clientY-gesture.y;
    const previousYaw = gesture.rotating ? targetYaw : gesture.yaw;
    const previousPitch = gesture.rotating ? targetPitch : gesture.pitch;
    if (!gesture.rotating) {
      if (Math.hypot(dx,dy) < 6) return;
      // Vertical touch gestures belong to native page scrolling. Starting
      // horizontally captures the board for free rotation on both axes.
      if (event.pointerType === 'touch' && Math.abs(dy) > Math.abs(dx)) return;
      gesture.rotating = true;
      suppressClick = true;
      view.setPointerCapture(event.pointerId);
      view.setAttribute('data-dragging', '');
    }
    const travel = Math.max(1, Math.min(440, surface.clientWidth*.68, surface.clientHeight));
    turn(gesture.yaw + dx*half/travel, gesture.pitch - dy*half/travel);
    // Smooth angular velocity over the last few pointer samples. Use the
    // unwrapped angles so crossing the back doesn't reverse a fling.
    const dt = Math.max(1, event.timeStamp - gesture.sample);
    const blend = 1 - Math.exp(-dt/36);
    gesture.yawRate += ((targetYaw-previousYaw)/dt - gesture.yawRate)*blend;
    gesture.pitchRate += ((targetPitch-previousPitch)/dt - gesture.pitchRate)*blend;
    gesture.sample = event.timeStamp;
  });

  for (const type of ['pointerup','pointercancel','lostpointercapture'] as const) {
    view.addEventListener(type, event => {
      // Touch initially belongs to the chip under the finger. Transferring
      // capture from that chip bubbles a loss event through the view.
      if (type === 'lostpointercapture' && event.target !== view) return;
      if (gesture?.id === event.pointerId) finish(type === 'pointerup' ? event.timeStamp : undefined);
    });
  }
  view.addEventListener('pointerleave', () => {
    if (!gesture?.rotating) finish();
    pointerX = pointerY = 0;
    repaint();
  });
  // A drag starting on RESET or a chip must never count as a press.
  view.addEventListener('click', event => {
    if (suppressClick && event.detail) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
    suppressClick = false;
  }, true);

  flip.addEventListener('click', () => {
    if (Math.abs(wrap(targetYaw)) + Math.abs(targetPitch) > .01) reset();
    else turn(half,0);
  });
  view.addEventListener('dblclick', event => {
    if (!intro.hasAttribute('data-game') && !(event.target as Element).closest('button')) reset();
  });
  view.addEventListener('keydown', event => {
    if (intro.hasAttribute('data-game') || event.altKey || event.ctrlKey || event.metaKey) return;
    switch (event.key) {
      case 'ArrowLeft': turn(targetYaw-half/8,targetPitch); break;
      case 'ArrowRight': turn(targetYaw+half/8,targetPitch); break;
      case 'ArrowUp': turn(targetYaw,targetPitch+.2); break;
      case 'ArrowDown': turn(targetYaw,targetPitch-.2); break;
      default: return;
    }
    event.preventDefault();
  });

  function update(zoom: number) {
    const now = performance.now();
    const dt = lastFrame === undefined ? 1000/60 : now - lastFrame;
    const turned = Math.abs(wrap(targetYaw)) + Math.abs(targetPitch) > .01;
    const tracking = !motion.matches && !intro.hasAttribute('data-game');
    const hover = tracking && hovering && !turned ? 1-zoom : 0;
    const dx = wrap(targetYaw - pointerX*.13*hover - yaw);
    const dy = targetPitch + pointerY*.115*hover - pitch;
    const speed = motion.matches || gesture?.rotating || Math.abs(dx)+Math.abs(dy) < .001
      ? 1 : 1 - Math.exp(-dt/(gliding ? decayMs : turned ? 67 : 96));
    yaw = wrap(yaw + dx*speed);
    pitch += dy*speed;
    if (speed === 1) gliding = false;

    // Reflections still follow the pointer when the camera is steady.
    const lx = (tracking ? pointerX : 0) - lightX, ly = (tracking ? pointerY : 0) - lightY;
    const follow = !tracking || Math.abs(lx)+Math.abs(ly) < .002 ? 1 : 1 - Math.exp(-dt/60);
    lightX += lx * follow;
    lightY += ly * follow;
    lastFrame = speed < 1 || follow < 1 ? now : undefined;
    if (lastFrame !== undefined) repaint();
    flip.toggleAttribute('data-turned', turned);
    return {pitch, yaw, turned, lightX, lightY};
  }

  return { update, reset };
}
