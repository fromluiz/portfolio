import { gsap } from 'gsap';

function initLanguage(reduced: MediaQueryList) {
  const language = document.querySelector<HTMLDetailsElement>('.language')!;
  const summary = language.querySelector('summary')!;
  const menu = language.querySelector('nav')!;
  const animation = gsap.timeline({
    paused: true,
    onReverseComplete: () => { language.open = false; },
  })
    .to(summary.querySelector('svg'), { rotation: 180, transformOrigin: '50% 50%', duration: .22 }, 0)
    .fromTo(menu, { opacity: 0, scale: .94, y: -6 },
      { opacity: 1, scale: 1, y: 0, duration: .22, ease: 'power2.out' }, 0)
    .fromTo(menu.children, { opacity: 0, x: 5 },
      { opacity: 1, x: 0, duration: .16, stagger: .035 }, .04);

  function setOpen(open: boolean) {
    if (open) language.open = true;
    menu.inert = !open;
    if (reduced.matches || (!open && !animation.time())) {
      animation.pause().progress(open ? 1 : 0);
      language.open = open;
    } else if (open) animation.timeScale(1).play();
    else animation.timeScale(1.65).reverse();
  }
  summary.addEventListener('click', event => {
    event.preventDefault();
    setOpen(!language.open || menu.inert);
  });
  document.addEventListener('click', event => {
    if (language.open && !language.contains(event.target as Node)) setOpen(false);
  });
  language.addEventListener('focusout', event => {
    if (event.relatedTarget && !language.contains(event.relatedTarget as Node)) setOpen(false);
  });
  language.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !language.open) return;
    event.preventDefault();
    summary.focus();
    setOpen(false);
  });
}

// Both light effects keep the print stationary and move a radial mask over it.
function initSpot(area: HTMLElement, spot: HTMLElement, reduced: MediaQueryList) {
  const moveX = gsap.quickTo(spot, '--x', { duration: .26, ease: 'power3.out' });
  const moveY = gsap.quickTo(spot, '--y', { duration: .26, ease: 'power3.out' });
  let visible = false;

  function hide() {
    visible = false;
    gsap.to(spot, { opacity: 0, duration: reduced.matches ? 0 : .35, overwrite: 'auto' });
  }
  function follow(event: PointerEvent) {
    if (reduced.matches) return;
    const rect = spot.getBoundingClientRect();
    const x = event.clientX - rect.left - rect.width / 2;
    const y = event.clientY - rect.top - rect.height / 2;
    if (!visible) {
      moveX(x, x);
      moveY(y, y);
      gsap.to(spot, { opacity: 1, duration: .18, overwrite: 'auto' });
      visible = true;
      return;
    }
    moveX(x);
    moveY(y);
  }
  area.addEventListener('pointermove', follow);
  area.addEventListener('pointerdown', follow);
  area.addEventListener('pointerleave', hide);
  area.addEventListener('pointercancel', hide);
  reduced.addEventListener('change', hide);
}

// The last screen of native scroll is shared by the board and the Skills chip.
function scrollMotion(surface: HTMLElement, footer: HTMLElement, reduced: MediaQueryList) {
  const skills = document.querySelector<HTMLElement>('#skills')!;
  const paper = skills.querySelector<HTMLElement>('.paper')!;
  const panels = gsap.timeline({ paused: true })
    .fromTo(surface.querySelectorAll('section'),
      { xPercent: 0, opacity: 1 },
      { xPercent: i => i ? 6 : -6, opacity: 0, duration: 1, ease: 'none' });
  const leave = gsap.timeline({ paused: true })
    .to(surface.parentElement!.querySelector('.tools'), { opacity: 0, y: 12, duration: .17 }, 0)
    .to(surface.querySelector('.frame'), {
      scale: .62, yPercent: -12, rotation: -6, duration: .49, ease: 'power1.inOut',
    }, 0)
    .to(surface, { opacity: 0, duration: .29, ease: 'power1.inOut' }, .17);
  const enter = gsap.timeline({ paused: true, defaults: { ease: 'power2.out' } })
    .from(paper, { opacity: 0, duration: .21, ease: 'power1.inOut' }, .19)
    .from(skills.querySelector('.art'), {
      rotation: 28, xPercent: 36, yPercent: 36, scale: .29, duration: .55, ease: 'power2.inOut',
    }, .15)
    .from(skills.querySelector('h2'), { opacity: 0, y: 54, duration: .28 }, .36)
    .from(skills.querySelectorAll('li'), {
      opacity: 0, y: 48, duration: .26, stagger: .075,
    }, .44)
    .from(footer, { opacity: 0, duration: .15 }, .72)
    .from(footer.querySelector('p'), { opacity: 0, y: 16, duration: .15 }, .75)
    .fromTo(footer.querySelectorAll('[data-stem], [data-spiral]'),
      { strokeDasharray: 1, strokeDashoffset: -1 },
      { strokeDashoffset: 0, duration: .15, ease: 'none' }, .83)
    .from(footer.querySelectorAll('.word'), { yPercent: 100, duration: .14 }, .85)
    .from(footer.querySelector('.up'), { opacity: 0, y: 8, duration: .1 }, .9);

  // Ease toward the scroll position. A trackpad flick can cross the entire
  // range in one event, but it should still play the exchange in both directions.
  const playhead = { time: 0 };
  let target = -1;
  function render() {
    leave.time(playhead.time);
    enter.time(playhead.time);
    if (target === 0 && !playhead.time) paper.style.translate = '';
  }
  const follow = gsap.quickTo(playhead, 'time', { duration: 1, ease: 'power1.out', onUpdate: render });
  return {
    get boardHidden() {
      return !reduced.matches && playhead.time >= leave.duration();
    },
    zoom(amount: number) {
      panels.progress(reduced.matches ? 0 : amount);
    },
    scroll(amount: number, height: number) {
      if (reduced.matches) {
        follow.tween.pause();
        leave.progress(0);
        enter.progress(1);
        paper.style.translate = '';
        target = -1;
        return;
      }
      const progress = gsap.utils.clamp(0, 1, amount);
      // Only move the paper, keeping the anchor and document height intact.
      // On a fast upward scroll, keep the chip in view until its exit finishes.
      paper.style.translate = amount < 1 && (progress || playhead.time)
        ? `0 ${(amount - 1) * height}px` : '';
      if (target === progress) return;
      const initial = target < 0;
      target = progress;
      if (initial) {
        playhead.time = progress;
        render();
      } else follow(progress, playhead.time);
    },
  };
}

export function initMotion(intro: HTMLElement, reduced: MediaQueryList, repaint: () => void) {
  const root = document.documentElement;
  const toggle = document.querySelector<HTMLButtonElement>('#theme-toggle')!;
  const meta = document.querySelector<HTMLMetaElement>('meta[name=theme-color]')!;
  const surface = intro.querySelector<HTMLElement>('.surface')!;
  const wave = surface.querySelector<HTMLElement>('.wave')!;
  const logo = intro.querySelector<SVGGElement>('.matrix .idle')!;
  const glyph = intro.querySelector<SVGGElement>('.theme-glyph')!;
  const board = { dark: Number(root.dataset.theme === 'dark'), tilt: 0 };
  const footer = document.querySelector<HTMLElement>('footer')!;
  const timeline = scrollMotion(surface, footer, reduced);
  let transition: gsap.core.Timeline | undefined;
  let startup: gsap.core.Timeline | undefined;
  initLanguage(reduced);
  initSpot(surface, surface.querySelector<HTMLElement>('.spot')!, reduced);
  initSpot(footer, footer.querySelector<HTMLElement>('.flare')!, reduced);

  function powerOn() {
    if (reduced.matches || transition) return;
    try {
      if (sessionStorage.getItem('board-powered')) return;
      sessionStorage.setItem('board-powered', '1');
    } catch { /* Storage is optional. */ }
    // Test the thirteen columns once per tab, after the first board paint.
    const columns = intro.querySelectorAll('.startup rect');
    startup = gsap.timeline({ onComplete: () => { startup = undefined; } })
      .set(logo, { opacity: 0 })
      .to(columns, { opacity: .9, duration: .055, stagger: .033 }, 0)
      .to(columns, { opacity: 0, duration: .18, stagger: .033 }, .065)
      .to(logo, { opacity: 1, duration: .25 }, .43);
  }

  function palette() {
    const css = getComputedStyle(root);
    return Object.fromEntries(['--background', '--foreground', '--muted', '--border', '--dot'].map(
      key => [key, css.getPropertyValue(key).trim()]));
  }

  toggle.addEventListener('click', () => {
    const dark = root.dataset.theme !== 'dark';
    const theme = dark ? 'dark' : 'light';
    const from = palette();
    startup?.progress(1);
    transition?.kill();
    for (const key of Object.keys(from)) root.style.removeProperty(key);
    root.dataset.theme = theme;
    meta.content = root.style.getPropertyValue('--' + theme + '-background');
    try { localStorage.setItem('theme', theme); } catch {}
    if (reduced.matches) {
      board.dark = Number(dark);
      board.tilt = 0;
      repaint();
      return;
    }

    // One camera for the WebGL mesh and the printed overlays, even mid-turn.
    const direction = dark ? 1 : -1;
    const radius = Math.hypot(surface.clientWidth, surface.clientHeight) / 2;
    transition = gsap.timeline()
      .fromTo(root, from, { ...palette(), duration: .42, ease: 'power2.inOut', clearProps: Object.keys(from).join(',') }, 0)
      .fromTo(toggle.children, { rotation: -90 * direction, scale: .6 },
        { rotation: 0, scale: 1, duration: .45, ease: 'back.out(1.6)' }, 0)
      .to(board, { dark: Number(dark), duration: .5, ease: 'power2.inOut', onUpdate: repaint }, 0)
      .to(board, { tilt: direction, duration: .24, ease: 'power2.out', onUpdate: repaint }, 0)
      .to(board, { tilt: 0, duration: .58, ease: 'power3.out', onUpdate: repaint }, .24)
      .fromTo(wave, { '--radius': '0px', opacity: .6 },
        { '--radius': radius + 110 + 'px', opacity: 0, duration: .94, ease: 'power1.out' }, .07);
    // The game hides both layers. Always finish with the idle logo restored.
    transition
      .to(logo, { opacity: 0, duration: .1 }, 0)
      .to(glyph, { opacity: 1, duration: .14 }, .1)
      .to(glyph, { opacity: 0, duration: .15 }, 1)
      .to(logo, { opacity: 1, duration: .22 }, 1.12);
  });
  reduced.addEventListener('change', () => {
    if (reduced.matches) {
      startup?.progress(1);
      transition?.progress(1);
    }
  });
  return { board, powerOn, timeline };
}
