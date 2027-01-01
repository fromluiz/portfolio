import { buses } from './traces';
import type { Point } from './geometry';

type Circuit = 'reset' | 'matrix';
type Hop = [bus: Point[][], delay: number, reverse?: boolean];
const circuits: Record<Circuit, Hop[]> = {
  reset: [[buses.reset, 0], [buses.memory, 55], [buses.control, 330], [buses.processor, 510, true], [buses.matrix, 610, true]],
  matrix: [[buses.matrix, 0], [buses.side, 0, true], [buses.processor, 280], [buses.control, 710, true]],
};

export function initSignals(frame: HTMLElement, motion: MediaQueryList) {
  const layer = frame.querySelector<SVGGElement>('[data-signals]')!;
  let timer: number;

  function stop() {
    clearTimeout(timer);
    layer.replaceChildren();
  }

  function send(source: Circuit) {
    stop();
    const paths = document.createDocumentFragment();
    let end = 0;
    for (const [bus, delay, reverse] of circuits[source]) {
      for (const lane of [0, 2]) {
        if (!bus[lane]) continue;
        const points = reverse ? [...bus[lane]].reverse() : bus[lane];
        const d = 'M' + points.join('L');
        const length = points.slice(1).reduce((n, [x, y], i) =>
          n + Math.hypot(x - points[i][0], y - points[i][1]), 0);
        const start = delay + lane * 54;
        const duration = Math.max(360, length * 1.95);
        end = Math.max(end, start + duration);
        const strokes = motion.matches ? [1] : [.34, .16, .04];
        strokes.forEach((size, index) => {
          const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
          path.setAttribute('d', d);
          path.setAttribute('pathLength', '1');
          path.setAttribute('stroke', ['#48caff', '#67e3ff', '#edffff'][index]);
          path.setAttribute('stroke-width', lane ? '1.7' : '2.6');
          path.setAttribute('opacity', String(index === 0 && !motion.matches ? .48 : 1));
          paths.append(path);
          if (!motion.matches) {
            path.setAttribute('stroke-dasharray', size + ' 2');
            const tail = size - 1.36;
            path.animate({ strokeDashoffset: [size + 'px', tail + 'px'] },
              { delay: start, duration, fill: 'both' });
          }
        });
      }
    }
    layer.append(paths);
    timer = window.setTimeout(stop, motion.matches ? 600 : end + 50);
  }

  motion.addEventListener('change', stop);
  return { send, stop };
}
