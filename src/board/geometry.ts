// The model uses the board face as its XY plane. A positive Z is above the solder mask.
export type Point = [number, number];
type Paint = number;
export const surface = { matte: 0, board: 1, metal: 2, printed: 3, shield: 4, led: 5, switchCap: 6, underside: 7 };

export function circle(x: number, y: number, r: number, sides = 32): Point[] {
  return Array.from({ length: sides }, (_, i) => {
    const a = i * 2 * Math.PI / sides;
    return [x + r * Math.cos(a), y + r * Math.sin(a)];
  });
}

export function rect(x: number, y: number, w: number, h: number, corner = 0, angle = 0): Point[] {
  const a = w / 2, b = h / 2, c = Math.min(corner, a, b);
  const corners: Point[] = c ? [
    [-a+c,-b], [a-c,-b], [a,-b+c], [a,b-c], [a-c,b], [-a+c,b], [-a,b-c], [-a,-b+c],
  ] : [[-a,-b], [a,-b], [a,b], [-a,b]];
  const sin = Math.sin(angle), cos = Math.cos(angle);
  return corners.map(([u, v]) => [x + cos * u - sin * v, y + sin * u + cos * v]);
}

// Each face has flat normals. Pack the small repeated parts into one GPU draw.
export class Mesh {
  // Pack the board and its components directly into the upload buffer.
  private data = new Float32Array(90_000 * 10);
  private used = 0;

  private face(points: Point[], heights: number[], color: Paint, material: number) {
    const [a, b, c] = points;
    const ax = b[0]-a[0], ay = b[1]-a[1], az = heights[1]-heights[0];
    const bx = c[0]-a[0], by = c[1]-a[1], bz = heights[2]-heights[0];
    const nx = ay*bz-az*by, ny = az*bx-ax*bz, nz = ax*by-ay*bx;
    const length = Math.hypot(nx, ny, nz) || 1;
    const r = (color >> 16) / 255, g = (color >> 8 & 255) / 255, blue = (color & 255) / 255;
    for (let i = 2; i < points.length; i++) {
      for (const j of [0, i-1, i]) {
        if (this.used + 10 > this.data.length) {
          const larger = new Float32Array(this.data.length * 2);
          larger.set(this.data);
          this.data = larger;
        }
        this.data.set([points[j][0], points[j][1], heights[j], nx/length, ny/length, nz/length, r, g, blue, material], this.used);
        this.used += 10;
      }
    }
  }

  top(path: Point[], z: number, color: Paint, material = 0) {
    this.face(path, path.map(() => z), color, material);
  }

  // Join two contours. Reversing the heights makes the inside wall of a socket or hole.
  ring(base: Point[], z: number, top: Point[], end: number, color: Paint, material = 0) {
    base.forEach((point, i) => {
      const j = (i+1) % base.length;
      this.face([point, base[j], top[j], top[i]], [z, z, end, end], color, material);
    });
  }

  box(x: number, y: number, z: number, w: number, h: number, d: number,
      color: Paint, bevel = 0, material = 0, corner = 0, angle = 0) {
    const base = rect(x, y, w, h, corner, angle);
    this.ring(base, z, base, z+d-bevel, color, material === surface.metal ? material : 0);
    const top = bevel ? rect(x, y, w-2*bevel, h-2*bevel, corner*.75, angle) : base;
    if (bevel) this.ring(base, z+d-bevel, top, z+d, color, surface.metal === material ? material : 0);
    this.top(top, z+d, color, material);
  }

  cylinder(x: number, y: number, z: number, r: number, h: number, color: Paint, bevel = 0, material = 0) {
    const base = circle(x,y,r), top = bevel ? circle(x,y,r-bevel) : base;
    this.ring(base, z, base, z+h-bevel, color, material);
    if (bevel) this.ring(base, z+h-bevel, top, z+h, color, material);
    this.top(top, z+h, color, material);
  }

  get vertexCount() { return this.used / 10; }
  vertices() { return this.data.subarray(0, this.used); }
}
