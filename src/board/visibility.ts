import type { View } from './render';

export interface Obstacle {
  left: number;
  top: number;
  right: number;
  bottom: number;
  height: number;
}

// Project the outline of each raised package onto the plane of the LEDs.
// The mask lives in board coordinates, so it also clips the animated glow
// without having to redraw the WebGL scene whenever an LED switches.
export function matrixMask(view: View, obstacles: Obstacle[], lensHeight: number) {
  const { x, y, pitch, yaw, distance } = view;
  const depth = distance * Math.cos(pitch);
  const eyeX = x - depth * Math.sin(yaw);
  const eyeY = y + distance * Math.sin(pitch);
  const eyeZ = depth * Math.cos(yaw);
  let path = '';
  for (const { left, top, right, bottom, height } of obstacles) {
    if (eyeZ <= height || height <= lensHeight) continue;
    const k = (height - lensHeight) / (eyeZ - height);
    const l = left + (left - eyeX) * k, r = right + (right - eyeX) * k;
    const t = top + (top - eyeY) * k, b = bottom + (bottom - eyeY) * k;
    // Include a little space around the grid for light spill.
    if (Math.max(right, r) < 330 || Math.min(left, l) > 692 ||
        Math.max(bottom, b) < 347 || Math.min(top, t) > 585) continue;

    // Walk clockwise. On sides facing the eye the silhouette follows the
    // base of the component. On the far sides it follows the projected roof.
    path += eyeY < top ? `M${left} ${top}H${right}` : `M${l} ${t}H${r}`;
    path += eyeX > right ? `L${right} ${top}V${bottom}` : `L${r} ${t}V${b}`;
    path += eyeY > bottom ? `L${right} ${bottom}H${left}` : `L${r} ${b}H${l}`;
    path += eyeX < left ? `L${left} ${bottom}V${top}Z` : `L${l} ${b}V${t}Z`;
  }
  return path;
}
