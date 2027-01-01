import type { View } from './render';

const distance = 2500;

// Project the eight corners of a box enclosing the USB shell, sockets and
// solder joints. The shader and CSS perspective use the same rotation order.
function fit(x: number, y: number, pitch: number, yaw: number, w: number, h: number) {
  const cy = Math.cos(yaw), sy = Math.sin(yaw);
  const cp = Math.cos(pitch), sp = Math.sin(pitch);
  let scale = Infinity;
  for (const dx of [-12-x, 782-x]) {
    for (const dy of [-2-y, 608-y]) {
      for (const z of [-25, 67]) {
        const depth = z*cy - dx*sy;
        const perspective = 1 - (dy*sp + depth*cp)/distance;
        scale = Math.min(scale,
          w*.5*perspective / Math.abs(dx*cy + z*sy),
          h*.5*perspective / Math.abs(dy*cp - depth*sp));
      }
    }
  }
  return scale;
}

export function camera(w: number, h: number, slot: number, pitch: number, yaw: number,
                       zoom: number, game: number): View & { expanded: boolean } {
  const base = Math.min((slot-Math.min(slot*.04,40))/800, h*.86/606);
  const height = h - Math.min(30,h*.07);
  // A short landscape window can keep both text columns visible. In that
  // layout the projected corners must stay within the central slot too.
  const stacked = slot > w*.7;
  const expanded = !stacked && height*800/610 > slot;
  const width = stacked || expanded ? w-Math.min(42,w*.055) : slot;
  // Limit magnification against the flat board as well, so passing through
  // an edge-on view doesn't inflate the whole model.
  const limit = Math.min(width/800, height/610);
  const scale = base + (limit-base)*zoom;
  const room = Math.max(0, width/(2*scale) - 402);
  // Keep the foot of the L still wherever the available width allows it.
  const shift = (1-base/scale) * Math.max(0, Math.cos(yaw)) * Math.cos(pitch);
  const x = 385 - Math.min(room, 172*shift);
  const y = 303 - 7.5*shift;
  const bounds = fit(x,y,pitch,yaw,Math.min(width,slot+(w-slot)*zoom),height);
  const board = Math.min(scale, bounds);

  // The game deliberately fills the stage with just the 13 × 8 LED matrix.
  const grid = Math.min(w/362,h/248);
  const magnification = board + (grid-board)*game;
  const pan = game * grid / magnification;
  return {
    x: x + (511-x)*pan, y: y + (466.25-y)*pan,
    scale: magnification, pitch, yaw, distance, expanded,
  };
}
