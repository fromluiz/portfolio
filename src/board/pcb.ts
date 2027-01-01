import { antenna, buses, lanes } from './traces';
import { circle, Mesh, rect, surface, type Point } from './geometry';

export const width = 780, height = 606;
export const outline: Point[] = [
  [0,7], [7,0], [731,0], [750,18], [750,144], [780,174], [780,550],
  [750,580], [750,598], [742,606], [7,606], [0,599],
];
export const holes = [[174,28], [752,202], [752,520], [160,577]];
const silk = '#fff8dd';

// The board, ICs and shield use a single XY-projected print texture.
// Draw the routes first, then the contact shadows and the component markings.
export function solderMask(mesh: Mesh) {
  const mask = document.createElement('canvas');
  const resolution = 4;
  mask.width = width * resolution;
  mask.height = height * resolution;
  const ctx = mask.getContext('2d')!;
  ctx.scale(resolution, resolution);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  function path(points: Point[]) {
    ctx.beginPath();
    for (const [x,y] of points) ctx.lineTo(x,y);
  }
  function line(points: Point[], color = silk, size = 1) {
    path(points);
    ctx.strokeStyle = color;
    ctx.lineWidth = size;
    ctx.stroke();
  }
  function fill(points: Point[], color: string) {
    path(points);
    ctx.fillStyle = color;
    ctx.fill();
  }
  function text(label: string, x: number, y: number, size: number, color = silk, angle = 0, align: CanvasTextAlign = 'center') {
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(angle);
    ctx.fillStyle = color;
    ctx.font = `bold ${size}px monospace`;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillText(label,0,0);
    ctx.restore();
  }
  function shadow(x: number, y: number, w: number, h: number, lift: number, angle = 0) {
    ctx.save();
    ctx.shadowColor = '#04071ace';
    ctx.shadowOffsetX = resolution * lift * .4;
    ctx.shadowOffsetY = resolution * lift * .64;
    ctx.shadowBlur = resolution * (.8 + lift * .27);
    fill(rect(x,y,w,h,1,angle), '#030820');
    ctx.restore();
  }
  function via(x: number, y: number, r = 2.4) {
    fill(circle(x,y,r,12), '#709beb');
    fill(circle(x,y,r*.68,12), '#03103a');
  }

  fill(outline, '#163db9');
  ctx.save();
  ctx.clip();
  const edge = [...outline, outline[0]];
  line(edge, '#070e35', 10);
  line(edge, '#78b6ff', 5);
  line(edge, '#2354e2', 2);

  function bus(traces: Point[][]) {
    for (const trace of traces) {
      line(trace, '#0b2171', 2.9);
      line(trace, '#578cf4', 1.15);
      via(...trace[0], 1.85);
      via(...trace[trace.length-1], 1.85);
    }
  }
  for (const traces of Object.values(buses)) bus(traces);
  for (let i=0; i<10; i++) {
    const x = 340+i*11;
    bus(lanes([[x,160],[x,184],[x+10,194],[x+10,210]], 2));
    bus(lanes([[x,315],[x,340],[x+18,358],[x+18,401]], 2));
  }
  for (let i=0; i<12; i++) {
    const x = 358+i*25;
    line([[x,365],[x,548],[x+12,560]], '#081e6e', 2);
  }

  // The antenna is an exposed meander on a keep-out at the left of the radio module.
  fill(rect(29,480,49,236), '#205cdb');
  line(antenna, '#081439', 6);
  line(antenna, '#729ffc', 1.5);
  for (const [x,y] of [[24,99],[111,577],[711,538],[665,102],[134,96],[310,264],[667,503]]) {
    fill(circle(x,y,11), '#092562');
    fill(circle(x,y,8), '#0a0e20');
    fill(circle(x,y,5.5), '#ffc55b');
    fill(circle(x-1,y-1,2.4), silk);
  }
  for (const [x,y] of holes) {
    fill(circle(x,y,23), '#0b1b59');
    fill(circle(x,y,21.5), '#fbe5a0');
    fill(circle(x,y,19), '#080f21');
    const bore = circle(x,y,17.5,48);
    const rim = circle(x,y,21,48);
    mesh.ring(bore, 0, bore, -14, 0xd4c59b, surface.metal);
    mesh.ring(rim, 0, bore, .65, 0xf6da85, surface.metal);
    ctx.globalCompositeOperation = 'destination-out';
    fill(bore, 'black');
    ctx.globalCompositeOperation = 'source-over';
  }
  mesh.ring(outline, -14, outline, 0, 0x1746b7);
  mesh.ring(outline, -12, outline, -10.5, 0x8db7ec);
  mesh.top(rect(width/2,height/2,width,height), 0, 0xffffff, surface.board);
  mesh.top(rect(width/2,height/2,width,height).reverse(), -14, 0xffffff, surface.underside);
  return { mask, ctx, fill, line, text, shadow, via };
}
