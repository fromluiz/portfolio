const columns = 13, rows = 8;
const moves: Record<string, number> = {
  ArrowLeft: -1, ArrowRight: 1, ArrowUp: -columns, ArrowDown: columns,
};

// One number per LED, in row order. No game timers or key handlers run until
// the sequence on RESET is complete.
export function playSnake(intro: HTMLElement, onExit: () => void) {
  const find = <T extends Element = HTMLElement>(selector: string) => intro.querySelector<T>(selector)!;
  const matrix = find<SVGSVGElement>('.matrix');
  const pad = find<HTMLButtonElement>('.led-pad');
  const body = find<SVGPathElement>('[data-body]');
  const head = find<SVGRectElement>('[data-head]');
  const food = find<SVGRectElement>('[data-food]');
  const controls = find('[data-game-controls]');
  const score = find('[data-score]');
  const status = find('[data-status]');
  const arrows = find('.directions');
  const again = find<HTMLButtonElement>('[data-again]');
  const abort = new AbortController();
  const { signal } = abort;
  const label = pad.ariaLabel;
  const description = pad.ariaDescription;
  let cells: number[], target: number, direction: number;
  let started = false;
  let timer = 0;
  const turns: number[] = [];

  function place(pixel: SVGRectElement, cell: number) {
    pixel.setAttribute('x', String(cell % columns));
    pixel.setAttribute('y', String(Math.floor(cell / columns)));
  }

  function draw() {
    place(head, cells[0]);
    food.style.display = target < 0 ? 'none' : '';
    if (target >= 0) place(food, target);
    body.setAttribute('d', cells.slice(1).map(i =>
      `M${i % columns} ${Math.floor(i / columns)}h1v1h-1Z`).join(''));
  }

  function pause() {
    clearTimeout(timer);
    timer = 0;
    turns.length = 0;
  }

  function reset() {
    pause();
    started = false;
    const start = 3 * columns + 5;
    cells = [start, start-1, start-2, start-3];
    direction = 1;
    target = start + 4;
    status.textContent = 'Snake';
    score.textContent = '00';
    arrows.hidden = false;
    draw();
    pad.focus({ preventScroll: true });
  }

  function finish(won: boolean) {
    pause();
    status.textContent = won ? status.dataset.won! : status.dataset.over!;
    arrows.hidden = true;
    again.focus({ preventScroll: true });
  }

  function step() {
    direction = turns.shift() ?? direction;
    const next = cells[0] + direction;
    const crossedEdge = Math.abs(next % columns - cells[0] % columns) > 1;
    // The tail vacates its cell on the same tick.
    if (next < 0 || next >= columns * rows || crossedEdge || cells.slice(0, -1).includes(next)) {
      return finish(false);
    }
    cells.unshift(next);
    if (next === target) {
      score.textContent = String(cells.length - 4).padStart(2, '0');
      const free = Array.from({ length: columns * rows }, (_, i) => i).filter(i => !cells.includes(i));
      target = free.length ? free[Math.floor(Math.random() * free.length)] : -1;
    } else {
      cells.pop();
    }
    draw();
    if (target === -1) return finish(true);
    timer = window.setTimeout(step, Math.max(150, 330 - (cells.length - 4) * 9));
  }

  function steer(move: number) {
    if (arrows.hidden || turns.length >= 2) return;
    // At rest either end can lead. Once moving, never double back into the body.
    if (!started && move === -direction) {
      cells.reverse();
      direction = move;
    }
    started = true;
    const last = turns.at(-1) ?? direction;
    if (move !== last && move !== -last) turns.push(move);
    if (!timer) step();
  }

  function exit() {
    pause();
    abort.abort();
    matrix.removeAttribute('data-playing');
    controls.hidden = true;
    pad.ariaLabel = label;
    pad.ariaDescription = description;
    onExit();
    intro.removeAttribute('data-game');
  }

  intro.setAttribute('data-game', '');
  matrix.setAttribute('data-playing', '');
  controls.hidden = false;
  pad.ariaLabel = 'Snake';
  pad.ariaDescription = find('#snake-help').textContent;
  reset();

  intro.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      return exit();
    }
    if (moves[event.key]) {
      event.preventDefault();
      steer(moves[event.key]);
    }
  }, { signal });
  for (const button of arrows.querySelectorAll<HTMLButtonElement>('[data-key]')) {
    button.addEventListener('click', () => steer(moves[button.dataset.key!]), { signal });
  }
  again.addEventListener('click', reset, { signal });
  find('[data-exit]').addEventListener('click', exit, { signal });

  let origin: PointerEvent | undefined;
  pad.addEventListener('pointerdown', event => {
    origin = event;
    pad.setPointerCapture(event.pointerId);
  }, { signal });
  pad.addEventListener('pointerup', event => {
    if (origin?.pointerId !== event.pointerId) return;
    let dx = event.clientX - origin.clientX, dy = event.clientY - origin.clientY;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 8) {
      // Short taps point to a cell. Swipes can start anywhere on the matrix.
      dx = Math.floor(event.offsetX * columns / pad.clientWidth) - cells[0] % columns;
      dy = Math.floor(event.offsetY * rows / pad.clientHeight) - Math.floor(cells[0] / columns);
      if (!dx && !dy) return;
    }
    steer(Math.abs(dx) > Math.abs(dy) ? Math.sign(dx) : Math.sign(dy) * columns);
  }, { signal });
  pad.addEventListener('click', event => {
    if (!event.detail) steer(direction);
  }, { signal });
  window.addEventListener('blur', pause, { signal });
  window.addEventListener('scroll', exit, { signal, passive: true });
  return { exit, reset };
}
