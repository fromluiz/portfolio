import { circle, Mesh, rect, surface } from './geometry';
import { solderMask } from './pcb';
import type { Obstacle } from './visibility';

const { metal, printed, shield, led } = surface;
const silver = 0xe7e4d8, graphite = 0x323640, gold = 0xf3b24e, porcelain = 0xfaf1d3;
const white = '#fff8e4', ink = '#14151d';
const quarter = Math.PI/2;

export function createBoard() {
  const mesh = new Mesh();
  const { mask, ctx, fill, line, text, shadow, via } = solderMask(mesh);
  const box = mesh.box.bind(mesh);
  const disc = mesh.cylinder.bind(mesh);
  const obstacles: Obstacle[] = [];
  function obstacle(x: number, y: number, w: number, h: number, height: number) {
    obstacles.push({ left: x-w/2, top: y-h/2, right: x+w/2, bottom: y+h/2, height });
  }

  // Store the contiguous range for each button so the vertex shader can
  // depress only that part without splitting the board into separate draws.
  function part(build: () => void) {
    const first = mesh.vertexCount;
    build();
    return [first, mesh.vertexCount] as const;
  }

  // Solder and the clipped ends of through-hole pins on the underside.
  function joint(x: number, y: number) {
    const pad = circle(x,y,10,12).reverse();
    const fillet = circle(x,y,6,12).reverse();
    mesh.ring(pad,-14,fillet,-20,silver,metal);
    mesh.top(fillet,-20,silver,metal);
    const pin = rect(x,y,6,6).reverse();
    mesh.ring(pin,-20,pin,-24,0xab8255,metal);
    mesh.top(pin,-24,gold,metal);
  }

  // Chip capacitors, resistors and their solder fillets.
  function smd(x: number, y: number, w: number, h: number, tint: number) {
    shadow(x,y,w+1,h+1,3);
    const vertical = h>w;
    const size = Math.min(w,h);
    const bevel = size*.21;
    box(x,y,.2,w,h,size*.72,silver,bevel,metal);
    box(x,y,.4,vertical?w*.93:w*.53,vertical?h*.53:h*.93,size*.82,tint,bevel);
  }
  function bank(x: number, y: number, cols: number, rows: number, w: number, h: number, gap = 3) {
    for (let i=0; i<cols; i++) for (let j=0; j<rows; j++) {
      smd(x+(w+gap)*i,y+(h+gap)*j,w,h,(i+j*3)%4 === 1 ? 0x292a30 : 0xe4be84);
    }
  }
  function chip(x: number, y: number, w: number, h: number, depth: number, pins = 0) {
    if (depth > 8) obstacle(x,y,w,h,depth+1);
    shadow(x,y,w,h,depth);
    if (pins) for (let i=0; i<pins; i++) {
      const t = (i+.5)/pins - .5;
      for (const sign of [-1,1]) {
        box(x+sign*w*.5,y+h*t,.3,11,3.8,4,silver,.85,metal);
        box(x+w*t,y+sign*h*.5,.3,3.8,11,4,silver,.85,metal);
      }
    }
    fill(rect(x,y,w,h,3), '#40424c');
    fill(circle(x-w*.4,y-h*.39,Math.min(w,h)*.029), '#c3c0b9');
    box(x,y,1,w,h,depth,graphite,Math.min(2.5,w*.045),printed,Math.min(5,w*.1));
  }
  function indicator(x: number, y: number, on: boolean) {
    smd(x,y,17,8,porcelain);
    if (on) {
      box(x,y,7,9,7,1,0x71ff67,0,led);
      const glow = ctx.createRadialGradient(x,y,2,x,y,23);
      glow.addColorStop(0,'#83ff46ee');
      glow.addColorStop(1,'#58ff3900');
      ctx.fillStyle = glow;
      ctx.fillRect(x-23,y-23,46,46);
    }
  }

  // Legend, pin numbers and alignment marks printed in the solder mask.
  text('POWER',72,94,14);
  text('ON',58,246,14);
  text('USB-C',17,304,10,white,-quarter);
  text('JCTL',173,151,12);
  text('JSPI',750,236,13);
  text('QWIIC',741,394,13);
  text('RESET',122,43,9,white,-quarter);
  text('TX',706,135,11);
  text('RX',706,113,11);
  text('SCL',705,91,10);
  text('SDA',705,69,10);
  text('3V3',132,321,8,white,-quarter);
  text('BOOT',229,445,10);
  text('GND',239,564,10);
  text('D13',683,363,9);
  text('R3',206,458,8);
  text('C4',113,262,8);
  text('U2',302,146,8);
  text('U4',536,241,8);
  text('Y1',162,294,9,white);
  text('C8',252,109,8);
  text('L1',334,470,9);
  text('C16',510,117,8);
  text('IO',719,180,9);
  line([[104,116],[104,128],[112,136],[139,136]], white, 1.5);
  line([[194,333],[194,341],[205,341]], white, 2);
  line([[301,261],[301,253],[290,253]], white, 2);
  line([[301,333],[301,341],[290,341]], white, 2);
  line([[194,261],[194,253],[205,253]], white, 2);
  line([[344,558],[675,558],[683,550]], white, 1.3);
  line([[343,373],[343,362],[357,362]], white, 1.3);
  line([[46,369],[46,355],[70,355]], white, 2);
  line([[49,545],[49,557],[65,557]], white, 2);
  for (let i=0; i<4; i++) indicator(731,69+22*i,false);
  indicator(24,245,true);
  for (let i=0; i<4; i++) for (let j=0; j<2; j++) {
    disc(359+i*9,348+j*8,0,3.2,1.3,gold,.5,metal);
    disc(483+j*10,240+i*9,0,3.4,1.3,gold,.5,metal);
  }
  for (const [x,y] of [[96,291],[104,331],[133,265],[227,202],[229,235],[275,167],
    [304,244],[150,353],[308,346],[257,496],[298,371],[313,393],[244,473],
    [474,268],[475,330],[509,306],[539,55],[654,283],[674,228],[701,218],[721,336],
    [200,555],[118,108],[268,59],[694,534],[655,336],[540,258],[670,133]]) via(x,y,3);

  // Regulator banks and decoupling around the main ICs.
  bank(109,166,2,6,9,4,2);
  bank(142,162,1,5,12,5,3);
  bank(161,161,5,1,6,10,3);
  bank(156,228,3,2,12,5,3);
  bank(214,179,2,4,10,5,2);
  bank(254,182,1,3,7,13,4);
  bank(286,170,1,7,10,6,3);
  bank(261,142,3,1,7,12,3);
  bank(98,238,1,4,16,6,4);
  bank(120,276,1,2,11,6,3);
  bank(65,305,2,2,12,6);
  bank(107,371,4,1,7,11);
  bank(208,368,3,1,8,13);
  bank(243,414,1,2,23,11,4);
  bank(264,539,2,2,10,5);
  bank(323,348,4,2,5,8,2);
  bank(305,502,2,2,13,6);
  bank(341,521,1,3,12,6);
  bank(220,520,1,5,11,6,3);
  bank(64,569,4,2,7,10,3);
  bank(520,92,3,2,8,15,4);
  bank(509,146,1,5,17,9,4);
  bank(514,230,2,1,10,21);
  bank(528,267,3,2,15,7);
  bank(540,127,3,1,6,11);
  bank(559,89,5,2,7,12,2);
  bank(568,258,3,2,13,8);
  bank(643,143,3,6,7,12,3);
  bank(643,241,2,4,12,6,2);
  bank(682,384,2,5,6,10,2);
  bank(685,477,2,5,6,10,2);
  bank(706,428,1,4,9,6);
  bank(477,324,2,2,13,6);
  bank(579,331,1,2,14,6);
  bank(617,73,3,1,7,15);
  for (const [x,y,w,h] of [[114,142,20,16],[123,234,22,12],[113,303,21,24],
    [291,533,30,27],[238,493,23,29],[540,154,29,20],[540,189,29,20],[558,241,20,24],
    [586,238,21,26],[648,103,23,24],[660,235,17,16]]) chip(x,y,w,h,8);
  chip(180,198,45,43,10,6);
  text('CP2102',180,190,8,'#dedace');
  text('A01S',180,200,7,'#c7c4c0');
  text('2416',180,208,6,'#aeaeb4');
  const memory = part(() => chip(391,128,168,117,16));
  text('LPDDR4X',361,155,14,'#b4b4b7');
  text('K4F6E3S4HM',363,171,10,'#9598a5');
  const processor = part(() => chip(390,267,144,141,16));
  text('QRB2210',427,267,16,'#e1dfd4',quarter);
  text('ARM  64',405,256,12,'#b1b2b9',quarter);
  text('BGA  2419',335,285,10,'#b1b2b9',quarter);
  chip(596,169,76,93,13,11);
  text('PM4125',592,150,12,'#dfddd2');
  text('301',582,165,10,'#b1b2b9');
  text('PK447',601,201,9,'#b1b2b9');

  // Crystal oscillator and shielded inductor.
  shadow(162,264,31,42,6);
  box(162,264,1,31,42,3,gold,1,metal,4);
  box(162,264,4,26,37,5,silver,1.5,metal,5);
  shadow(302,441,66,71,17);
  box(302,441,1,69,72,5,silver,1,metal,3);
  box(302,441,6,65,66,17,0x838388,3,printed,11);
  obstacle(302,441,65,66,23);
  fill(rect(302,441,66,66,10),'#a1a1a2');
  text('2R2',302,442,16,ink,-quarter);
  bank(311,553,2,1,10,17);

  // USB-C shell, seam, folded tabs and copper tongue.
  shadow(37,175,89,101,28);
  const usb = part(() => {
    mesh.top(rect(35,175,91,92).reverse(),4,silver,metal);
    mesh.top(rect(35,175,92,96,3).reverse(),31,silver,metal);
    box(41,175,0,86,99,5,graphite,1,0,5);
    for (let i=0; i<12; i++) box(86,142+i*6,1,12,3,4,gold,.8,metal);
    for (const dir of [-1,1]) {
      box(36,175+dir*46,3,92,7,31,silver,1.5,metal);
      for (const x of [13,69]) box(x,175+dir*50,0,18,12,9,silver,2,metal,2);
    }
    box(35,175,4,91,92,4,silver,1,metal);
    box(36,175,12,81,75,7,graphite,1,0,3);
    for (let i=0; i<12; i++) box(11,142+6*i,19,21,3.2,.6,gold,.3,metal);
    box(35,175,31,92,96,5,silver,2,metal,3);
    box(-9,175,35,3,94,2,0xffffff,.5,metal);
    for (let i=0; i<6; i++) box(62,145+i*12,36,7,8,.4,graphite,0,0,1.3);
    for (const y of [152,198]) box(48,y,36,5,15,1.5,0xa5a5a1,.7,metal,2);
  });

  // Tactile reset switch.
  shadow(65,42,69,72,24);
  for (const x of [21,109]) for (const y of [19,66]) box(x,y,0,22,13,6,silver,1.7,metal,2);
  box(65,42,1,70,72,16,graphite,2,0,5);
  box(65,42,17,69,69,4,silver,1.8,metal,4);
  for (const x of [39,91]) for (const y of [16,68]) disc(x,y,21,3.4,2,graphite,.8);
  disc(65,42,21,21,3,0x1b1b22,1);
  const reset = part(() => disc(65,42,24,17.8,12,0xff4821,2,surface.switchCap));

  // Breakaway male and female headers. The sockets are hollow down to the contacts.
  function male(x: number, y: number, cols: number, rows: number) {
    for (let i=0; i<cols; i++) for (let j=0; j<rows; j++) {
      const cx=x+i*29, cy=y+j*29;
      joint(cx,cy);
      shadow(cx,cy,28,28,20);
      box(cx,cy,.5,29,29,20,0x26272f,2,0,6);
      box(cx,cy,20,7.6,7.6,46,gold,1.9,metal);
      obstacle(cx,cy,7.6,7.6,66);
    }
  }
  male(150,80,5,2);
  male(727,259,2,3);
  function sockets(x: number, y: number, labels: string[]) {
    const n = labels.length;
    const pitch = 29;
    obstacle(x+pitch*(n-1)/2,y,pitch*n,34,60);
    shadow(x+pitch*(n-1)/2,y,pitch*n,34,32);
    box(x+pitch*(n-1)/2,y,0,pitch*n,34,37,0x191b25,1.7,0,2);
    labels.forEach((label,i) => {
      const cx=x+pitch*i;
      joint(cx,y);
      if (y<300 || cx>671) text(label,cx,y+(y<300 ? 29 : -28),10);
      const base = rect(cx,y,29,34), top = rect(cx,y,27,30), rim = rect(cx,y,22,23), inner = rect(cx,y,17,18);
      mesh.ring(base,37,base,58,0x141620);
      mesh.ring(base,58,top,60,0x626470);
      mesh.ring(top,60,rim,60,0x383942);
      mesh.ring(rim,60,inner,57,0x666773);
      mesh.ring(inner,57,inner,38,0x11121b);
      mesh.top(inner,38,0x060811);
      box(cx,y+(y<300?6:-6),39,12,2,8,0xbe8a47,.7,metal);
    });
  }
  sockets(217,23,['SCL','SDA','REF','GND','13','12','11','10','9','8']);
  sockets(523,23,['7','6','5','4','3','2','TX','RX']);
  sockets(322,579,['IO','RST','3V3','5V','GND','GND','VIN','A0']);
  sockets(557,579,['A1','A2','A3','A4','A5','A6','A7']);

  // Wireless module and stamped RF can.
  shadow(130,449,135,182,13);
  const radio = part(() => {
    box(130,449,.5,135,182,5,0x0e784c,2,0,4);
    for (let i=0; i<15; i++) for (const x of [63,197]) box(x,368+11.5*i,2,6,5,5,gold,1,metal);
    box(165,403,6,59,80,13,silver,2,metal,4);
    box(128,415,6,92,32,12,silver,1.5,metal,4);
    disc(82,383,6,12,6,gold,1.6,metal);
    disc(82,383,12,7,2,graphite,1.4);
    disc(82,383,14,3,3,gold,1,metal);
    box(130,478,6,124,116,15,silver,3,shield,7);
  });
  fill(rect(130,478,124,116,5),'#ebe6d7');
  text('WCBN3536A',82,485,11,ink,0,'left');
  text('802.11 ac',82,501,10,ink,0,'left');
  text('BT 5.1',82,515,9,ink,0,'left');
  // Matrix-style manufacturing mark.
  for (let i=0; i<19; i++) for (let j=0; j<19; j++) {
    const x = i>=12 ? i-12 : i, y = j>=12 ? j-12 : j;
    const border = Math.min(x,y,6-x,6-y);
    const finder = border>=0 && (i<12 || j<12);
    if (finder ? border!==1 : (i*37+j*101+i*j*79)%17<8) {
      fill(rect(132+2.25*i,433+2.25*j,2.4,2.4),ink);
    }
  }

  // Four-pin I²C connector at the board edge.
  shadow(748,443,55,72,23);
  for (let j=0; j<4; j++) box(719,427+11*j,1,23,7,5,silver,1.5,metal);
  box(752,443,2,51,74,25,porcelain,2,0,2);
  obstacle(752,443,51,74,30);
  box(751,443,27,45,46,3,silver,1.2);
  for (const y of [410,476]) box(751,y,27,52,10,6,porcelain,1);

  // Smoked lenses. The illuminated pixels sit on this plane in LedMatrix.astro.
  const matrix = part(() => {
    for (let row=0; row<8; row++) for (let col=0; col<13; col++) {
      const x = 367+24*col, y = 384+23.5*row, angle = -Math.PI/4;
      shadow(x,y,26,12,5,angle);
      box(x,y,.2,25,11,2.6,0x8995ae,1,metal,0,angle);
      box(x,y,2.8,19,10,4,0x414f68,1,0,1,angle);
      box(x,y,6.8,8,7,.8,0x253550,.3,metal,0,angle);
    }
  });

  ctx.restore();
  return { vertices: mesh.vertices(), mask, obstacles, parts: { reset, usb, memory, processor, radio, matrix } };
}

export type BoardPart = keyof ReturnType<typeof createBoard>['parts'];
export const travel: Record<BoardPart, number> = {
  reset: 8, usb: 5, memory: 6, processor: 6, radio: 5, matrix: 2.5,
};
