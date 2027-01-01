import { createRenderer } from './render';
import { camera } from './camera';
import { matrixMask } from './visibility';
import { travel as pressTravel } from './model';
import { initOrbit } from './orbit';
import { underside } from './underside';
import { initControls, initPress } from './controls';
import { initMotion } from './motion';

const clamp = (n: number) => Math.min(1, Math.max(0, n));
function ease(t: number, from: number, to: number) {
  const x = clamp((t-from)/(to-from));
  return x*x*(3-2*x);
}

const logoComplete = .42;
const nameComplete = .95;
const signatureHoldMs = 600;

// Each pen starts when the previous letter is halfway drawn.
function writeLine(line: SVGGElement, from: number, to: number) {
  const pens = line.querySelectorAll<SVGPathElement>('[data-pen]');
  let previous = -1;
  return (t: number) => {
    const progress = clamp((t - from) / (to - from));
    if (progress === previous) return;
    previous = progress;
    const step = progress * (pens.length + 1);
    pens.forEach((pen, i) => {
      const offset = String(1 - ease(step, i, i + 2));
      if (pen.style.strokeDashoffset !== offset) pen.style.strokeDashoffset = offset;
    });
  };
}

export function initBoard(intro: HTMLElement) {
  const find = <T extends Element = HTMLElement>(selector: string) => intro.querySelector<T>(selector)!;
  const stage = find('.stage');
  const frame = find('.view');
  const slot = find('.frame');
  const front = find('.print-plane');
  const back = find('.back-plane');
  const copy = intro.querySelectorAll<HTMLElement>('.surface > section');
  const canvas = find<HTMLCanvasElement>('canvas');
  const blockers = find<SVGPathElement>('[data-blockers]');
  const spiral = find<SVGPathElement>('.branding [data-spiral]');
  const stem = find<SVGPathElement>('.branding [data-stem]');
  const lettering = find<SVGGElement>('.lettering');
  const lines = intro.querySelectorAll<SVGGElement>('.branding [data-line]');
  const drawFirst = writeLine(lines[0], 0, .52);
  const drawLast = writeLine(lines[1], .42, 1);
  const percent = find('[data-percent]');
  const prompt = find('[data-prompt]');
  const next = find('[data-next]');
  const reveal = find<HTMLButtonElement>('.scroll');
  const skills = document.querySelector<HTMLAnchorElement>('#skills-link')!;
  const skillsSection = document.getElementById('skills')!;
  const languages = document.querySelectorAll<HTMLAnchorElement>('.language a');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const time = find<HTMLTimeElement>('time');
  const clock = new Intl.DateTimeFormat('it-IT', { timeZone: 'Europe/Rome', hour: '2-digit', minute: '2-digit' });
  const updateClock = () => { time.textContent = clock.format(new Date()); };
  updateClock();
  setInterval(updateClock, 15_000);

  let draw: ReturnType<typeof createRenderer>;
  let w = 0, h = 0, slotWidth = 0, scheduled = 0;
  let position = 0, destination = 0, lastTime = 0;
  const orbit = initOrbit(intro, motion, requestPaint);
  const { board: theme, powerOn, timeline } = initMotion(intro, motion, requestPaint);
  let zoom = 0;
  let gameFocus = 0, gameFrame = 0;
  let lastProgress = -1;
  const pressure = initPress(intro, motion, requestPaint);
  let lastFrame = '';
  let onReturn: (() => void) | undefined;

  // The scroll target can reach the end before the slower pen animation.
  // Hold the handoff to Skills until the ink is visible. With a mouse, the
  // styles also keep the native scroll range at the board.
  let travel = 0, screenHeight = 0;
  let releaseTimer: number | undefined;
  function setBoardHold(hold: boolean) {
    clearTimeout(releaseTimer);
    releaseTimer = undefined;
    document.body.toggleAttribute('data-signing', hold);
  }
  function releaseBoard() {
    setBoardHold(false);
    readScroll();
  }
  function readScroll() {
    const y = window.scrollY;
    const held = document.body.hasAttribute('data-signing');
    timeline.scroll(held ? 0 : (y - travel) / screenHeight);
    const readingSkills = !held && y > travel + screenHeight / 2;
    if (readingSkills !== document.body.hasAttribute('data-skills')) {
      document.body.toggleAttribute('data-skills', readingSkills);
      for (const link of languages) link.hash = readingSkills ? 'skills' : '';
    }
    if (!travel || intro.hasAttribute('data-game')) return;
    if (position === destination) lastTime = performance.now();
    const progress = clamp(y / (travel * .86));
    if (progress > destination) onReturn = undefined;
    if (progress < nameComplete && progress < destination) setBoardHold(true);
    destination = progress;
    requestPaint();
  }

  function updateReveal() {
    const now = performance.now();
    const delta = Math.min(64, now - lastTime);
    lastTime = now;
    // A swipe onwards should not have to wait for the full signature.
    const waiting = window.scrollY > travel + 1;
    const step = delta / (destination < position ? 510 : waiting ? 1000 : 2200);
    // A direct Skills jump can finish the pen work once the board has faded.
    position = motion.matches || timeline.boardHidden || Math.abs(destination-position) <= step
      ? destination : position + Math.sign(destination-position)*step;
    const done = position >= nameComplete;
    if (done && destination >= nameComplete && document.body.hasAttribute('data-signing') && !releaseTimer) {
      releaseTimer = window.setTimeout(releaseBoard, waiting ? signatureHoldMs/2 : signatureHoldMs);
    }
    if (position === lastProgress) return;
    lastProgress = position;
    const t = clamp(position * 1.09);
    zoom = motion.matches ? 0 : ease(t, .05, logoComplete);

    // Start at the tip in the centre. Both offsets run along the same path,
    // so the spiral can unwind without replacing the L underneath it.
    spiral.style.strokeDashoffset = String(1-clamp(t/.265)-ease(t,.5,.675));
    stem.style.strokeDashoffset = String(1-clamp((t-.265)/(logoComplete-.265)));
    const nameStart = .66;
    const writing = (position - nameStart) / (nameComplete - nameStart);
    drawFirst(writing);
    drawLast(writing);
    lettering.toggleAttribute('data-written', done);
    const progress = Math.round(position*100) + '%';
    if (percent.textContent !== progress) percent.textContent = progress;
    percent.hidden = position === 0 || position === 1;
    intro.style.setProperty('--stamp', String(ease(t,.12,.34)));
    prompt.hidden = done;
    next.hidden = !done;
  }

  function paint() {
    scheduled = 0;
    if (!w || !h) return;
    updateReveal();
    const playing = intro.hasAttribute('data-game');
    const goal = playing ? 1 : 0;
    if (gameFocus !== goal) {
      const now = performance.now();
      const step = motion.matches ? 1 : (now - gameFrame) / (playing ? 620 : 450);
      gameFrame = now;
      gameFocus = clamp(gameFocus + (playing ? step : -step));
    }
    const rotation = orbit.update(zoom);
    // Face the screen before moving into the LED grid, even when the game
    // was opened from the hidden shortcut on the underside.
    const flipTime = rotation.turned ? .55 : 0;
    const turn = flipTime ? 1 - ease(gameFocus,0,flipTime) : 1-gameFocus;
    const tilt = playing || frame.hasAttribute('data-dragging') ? 0 : theme.tilt;
    const pose = camera(w,h,slotWidth,(rotation.pitch - tilt*.09)*turn,
      (rotation.yaw + tilt*.24)*turn,zoom,ease(gameFocus, flipTime, 1));
    const { x, y, pitch, yaw, scale, distance } = pose;
    const facing = Math.cos(pitch)*Math.cos(yaw);
    const rear = facing < 0;
    frame.toggleAttribute('data-back',rear);
    front.inert = !playing && facing < .18;
    back.inert = playing || facing > -.18;
    if (rear && !draw) {
      const current = back.querySelector('canvas');
      const dark = theme.dark >= .5;
      if (!current || current.hasAttribute('data-dark') !== dark) {
        const poster = underside(dark);
        poster.toggleAttribute('data-dark', dark);
        current?.remove();
        back.querySelector('.reverse')!.prepend(poster);
      }
    }
    // Only clear the side columns if enlarging the board needs their space.
    const hide = pose.expanded && !motion.matches ? ease(position,0,.115) : 0;
    timeline.zoom(hide);
    for (const section of copy) section.inert = hide > .5;
    if (position === 0 && onReturn) {
      onReturn();
      onReturn = undefined;
    }
    // Use the GPU's projection for the vector silkscreen and the poster too.
    const transform = `perspective(${distance*scale}px) scale3d(${scale},${scale},${scale}) rotateX(${pitch}rad) rotateY(${yaw}rad) translate3d(${-x}px,${-y}px,0)`;
    frame.style.setProperty('--camera',transform);
    frame.style.setProperty('--inverse-scale', String(1/scale));
    const ratio = Math.min(devicePixelRatio, 2, Math.sqrt(3_200_000 / (w*h)));
    const { lightX, lightY } = rotation;
    const { part, amount } = pressure;
    const light = ease(facing, .20, .72);
    front.style.setProperty('--face-light', String(light));
    const height = 7.6 - (part === 'matrix' ? amount * pressTravel.matrix : 0);
    const mask = draw && light > 0 ? matrixMask(pose, draw.obstacles, height) : '';
    if (blockers.getAttribute('d') !== mask) blockers.setAttribute('d', mask);
    const state = [transform, w, h, ratio, part, amount, theme.dark, lightX, lightY].join();
    if (draw && state !== lastFrame) {
      draw(pose,w,h,ratio, { part, amount, darkMix: theme.dark, lightX, lightY });
      lastFrame = state;
    }
    if (position !== destination || gameFocus !== goal) requestPaint();
  }
  function requestPaint() {
    if (!scheduled) scheduled = requestAnimationFrame(paint);
  }
  function measure() {
    w = frame.clientWidth;
    h = frame.clientHeight;
    slotWidth = slot.clientWidth;
    screenHeight = stage.offsetHeight;
    const previousTravel = travel;
    // The board's own stretch, then one tall screen for the handoff.
    travel = motion.matches ? 0 : (intro.offsetHeight - screenHeight) / 2;
    if (!travel) setBoardHold(false);
    else if (!previousTravel && window.scrollY <= travel && location.hash !== '#skills') setBoardHold(true);
    readScroll();
    lastProgress = -1;
    requestPaint();
  }
  function setup() {
    try {
      draw = createRenderer(canvas);
      if (draw) {
        lastFrame = '';
        // The initial ResizeObserver notification may already have queued this draw.
        cancelAnimationFrame(scheduled);
        paint();
      }
    } catch (error) {
      draw = undefined;
      console.warn('Using the board poster.',error);
    }
    intro.toggleAttribute('data-fallback', !draw);
    intro.toggleAttribute('data-rendered', !!draw);
  }

  intro.setAttribute('data-active','');
  measure();
  const resize = new ResizeObserver(measure);
  resize.observe(intro);
  resize.observe(frame);
  resize.observe(slot);
  window.addEventListener('resize',measure);
  motion.addEventListener('change',measure);
  function home() {
    orbit.reset();
    window.scrollTo({ top: 0 });
    if (!travel) destination = 0;
    requestPaint();
  }
  function returnToBoard(activate: () => void) {
    home();
    onReturn = activate;
  }
  reveal.addEventListener('click', () => {
    if (position >= nameComplete) skills.click();
    else if (travel) window.scrollTo({ top: travel });
    else {
      destination = 1;
      requestPaint();
    }
  });
  // Explicit navigation can skip the animation, including tabbing into Skills.
  skills.addEventListener('click', releaseBoard);
  document.addEventListener('focusin', event => {
    if (!document.body.hasAttribute('data-signing') || !(event.target instanceof Element)) return;
    if (event.target.closest('#skills, footer')) {
      releaseBoard();
      skillsSection.scrollIntoView();
    }
  });
  window.addEventListener('scroll', readScroll, { passive: true });
  // The layout changes above can make a reload lose the Skills anchor.
  window.addEventListener('load', () => {
    if (location.hash === '#skills' && !window.scrollY) skillsSection.scrollIntoView({ behavior: 'instant' });
  }, { once: true });
  window.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || intro.hasAttribute('data-game')) return;
    if (event.target instanceof Element && event.target.closest('details')) return;
    if (event.key === 'End') releaseBoard();
    if (event.key === 'Home' || event.key === 'Escape') {
      event.preventDefault();
      home();
    }
  });
  document.querySelectorAll('a[href="#top"]').forEach(link => link.addEventListener('click', home));
  document.querySelector('.skip')?.addEventListener('click', event => {
    event.preventDefault();
    returnToBoard(() => find('#work').focus({ preventScroll: true }));
  });
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    draw = undefined;
    intro.removeAttribute('data-rendered');
    intro.setAttribute('data-fallback','');
  });
  canvas.addEventListener('webglcontextrestored',setup);
  // Give the browser a frame to show the poster before building the mesh and texture.
  requestAnimationFrame(() => requestAnimationFrame(() => {
    setup();
    powerOn();
    initControls(intro, motion, returnToBoard, () => {
      gameFrame = performance.now();
      requestPaint();
    });
  }));
}
