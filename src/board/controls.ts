import { gsap } from 'gsap';
import { travel, type BoardPart } from './model';
import { initSignals } from './signals';
import { playSnake } from './snake';

export function initControls(
  intro: HTMLElement, motion: MediaQueryList, returnToBoard: (activate: () => void) => void,
  changeView: () => void,
) {
  const frame = intro.querySelector<HTMLElement>('.view')!;
  const reset = frame.querySelector<HTMLButtonElement>('.reset')!;
  const pad = frame.querySelector<HTMLButtonElement>('.led-pad')!;
  const secret = frame.querySelector<HTMLButtonElement>('.secret')!;
  const front = frame.querySelector<HTMLElement>('.print-plane')!;
  const signals = initSignals(frame, motion);
  const parts = frame.querySelectorAll<HTMLButtonElement>('.part');
  let game: ReturnType<typeof playSnake> | undefined;
  let presses = 0, sequenceStart = 0;

  // Mirror the light between each chip and the content it controls.
  const pairs = [...parts].map(part => ({
    part, target: document.getElementById(part.getAttribute('aria-controls')!)!,
  }));
  let fade: number;
  function clearLights() {
    clearTimeout(fade);
    for (const {part, target} of pairs) {
      part.removeAttribute('data-lit');
      target.removeAttribute('data-lit');
    }
  }

  function unlock(trigger = reset) {
    if (game) return;
    presses = 0;
    front.inert = false;
    signals.stop();
    clearLights();
    parts.forEach(part => part.disabled = true);
    const description = reset.ariaDescription;
    reset.ariaDescription = intro.querySelector('[data-again]')!.textContent;
    game = playSnake(intro, () => {
      parts.forEach(part => part.disabled = false);
      reset.ariaDescription = description;
      (trigger === secret ? frame : reset).focus({ preventScroll: true });
      game = undefined;
      changeView();
    });
    changeView();
  }

  secret.addEventListener('click', () => unlock(secret));
  for (const {part, target} of pairs) {
    part.disabled = false;
    const light = () => {
      if (game || frame.hasAttribute('data-dragging') || front.inert) return;
      clearLights();
      if (!part.disabled) part.setAttribute('data-lit', '');
      target.setAttribute('data-lit', '');
      fade = window.setTimeout(clearLights, 1500);
    };
    for (const element of [part, target]) {
      element.addEventListener('pointerenter', event => { if (event.pointerType === 'mouse') light(); });
      element.addEventListener('focusin', event => {
        if (event.target instanceof Element && event.target.matches(':focus-visible')) light();
      });
    }
    const activate = () => {
      if (target instanceof HTMLButtonElement || target instanceof HTMLAnchorElement) {
        target.click();
        return;
      }
      target.focus({preventScroll: true});
      light();
    };
    part.addEventListener('click', () => {
      presses = 0;
      if (target.inert) returnToBoard(activate);
      else activate();
    });
  }

  for (const button of [reset, pad]) {
    button.disabled = false;
    button.addEventListener('click', event => {
      if (button === reset) {
        if (game) return game.reset();
        if (event.timeStamp - sequenceStart > 2000) presses = 0;
        if (!presses) sequenceStart = event.timeStamp;
        if (++presses === 3 && !pad.disabled) {
          presses = 0;
          return unlock();
        }
      } else {
        presses = 0;
      }
      if (!game) signals.send(button === reset ? 'reset' : 'matrix');
    });
  }
}

// The mesh and any markings on top of it share the same travel in board units.
export function initPress(intro: HTMLElement, motion: MediaQueryList, repaint: () => void) {
  const frame = intro.querySelector<HTMLElement>('.view')!;
  const state = { part: 'reset' as BoardPart, amount: 0 };
  let spring: gsap.core.Timeline | undefined;
  let holding = false;

  function update() {
    frame.style.setProperty(`--${state.part}-travel`, state.amount * travel[state.part] + 'px');
    repaint();
  }

  function release() {
    if (!holding) return;
    holding = false;
    spring?.removePause(.08);
    spring?.play();
  }

  function push(button: HTMLButtonElement) {
    if (motion.matches || intro.hasAttribute('data-game') || button.disabled) return;
    spring?.kill();
    const part = button.dataset.circuit as BoardPart;
    if (part !== state.part) {
      frame.style.removeProperty(`--${state.part}-travel`);
      state.part = part;
      state.amount = 0;
    }
    holding = true;
    // Finish the downstroke even on a quick tap. A held press stays down.
    spring = gsap.timeline({ onUpdate: update })
      .to(state, { amount: 1, duration: .08, ease: 'power2.out' })
      .addPause()
      .to(state, { amount: 0, duration: .29, ease: 'back.out(1.35)' });
  }

  for (const button of frame.querySelectorAll<HTMLButtonElement>('button[data-circuit]')) {
    button.addEventListener('pointerdown', event => {
      if (event.isPrimary && event.button === 0) push(button);
    });
    button.addEventListener('click', event => {
      if (!event.detail) {
        push(button);
        release();
      }
    });
    button.addEventListener('pointerleave', release);
  }
  frame.addEventListener('pointermove', () => {
    if (frame.hasAttribute('data-dragging')) release();
  });
  for (const type of ['pointerup', 'pointercancel', 'blur']) window.addEventListener(type, release);
  motion.addEventListener('change', () => {
    if (motion.matches) {
      release();
      spring?.progress(1);
    }
  });
  return state;
}
