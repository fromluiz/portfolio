import { width, height, outline, holes } from './pcb';
import { lanes } from './traces';
import type { Point } from './geometry';

// Coordinates are read from the back after a half turn about the Y axis.
export function underside(dark = false) {
  const mask = document.createElement('canvas');
  mask.width = width * 2;
  mask.height = height * 2;
  const ctx = mask.getContext('2d')!;
  ctx.scale(2, 2);
  const silk = '#fff6db', gold = '#ffc65e', blue = dark ? '#070b13' : '#153999';
  function disk(x: number, y: number, r: number, fill: string) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI*2);
    ctx.fill();
  }
  function line(points: Point[], stroke: string, thickness: number) {
    ctx.beginPath();
    for (const [x,y] of points) ctx.lineTo(x,y);
    ctx.lineWidth = thickness;
    ctx.strokeStyle = stroke;
    ctx.stroke();
  }
  function label(text: string, x: number, y: number, size = 12) {
    ctx.font = 'bold ' + size + 'px monospace';
    ctx.fillStyle = silk;
    ctx.textAlign = 'center';
    ctx.fillText(text,x,y);
  }
  function via(x: number,y: number) {
    disk(x,y,3,'#80afff');
    disk(x,y,1.8,'#061b57');
  }
  function route(points: Point[], count = 1) {
    for (const lane of lanes(points,count)) {
      line(lane,'#0a2068',3.2);
      line(lane,dark ? '#1999ff' : '#4e81e6',1.45);
      via(...lane[0]);
      via(...lane[lane.length-1]);
    }
  }

  ctx.lineJoin = 'round';
  line([...outline,outline[0]].map(([x,y]) => [width-x,y]),'#6eabff',5);
  ctx.clip();
  ctx.fillStyle = blue;
  ctx.fillRect(0,0,width,height);
  ctx.strokeStyle = '#081e6a';
  ctx.lineWidth = 12;
  ctx.stroke();
  ctx.strokeStyle = '#629bf0';
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.lineCap = 'round';

  // Fan out the socket rows to the test vias. Each pad lines up with a 3D pin.
  function row(start: number, y: number, count: number) {
    const sign = y < 300 ? 1 : -1;
    for (let i=0; i<count; i++) {
      const x = width-start-i*29;
      const run = 40 + (i%4)*8;
      route([[x,y],[x,y+sign*run],[x-12,y+sign*(run+12)]]);
      disk(x,y,12,'#061951');
      disk(x,y,11,gold);
      disk(x,y,8,dark ? '#bce6ff' : '#a4abb7');
      disk(x,y,4,'#615541');
    }
  }
  row(217,23,10); row(523,23,8);
  row(322,579,8); row(557,579,8);
  for (const y of [80,109]) row(150,y,5);
  for (const y of [259,288,317]) row(727,y,2);

  route([[45,168],[85,128],[252,128],[293,169],[322,169]],5);
  route([[122,91],[149,118],[274,118],[309,153],[362,153]],4);
  route([[487,136],[451,172],[382,172]],5);
  route([[71,193],[105,159],[226,159],[260,193],[288,193]],4);
  route([[115,208],[148,175],[205,175],[230,200],[230,244],[260,274]],4);
  route([[20,395],[81,334],[81,251],[131,201],[176,201]],4);
  route([[61,427],[113,375],[113,263],[159,217],[195,217]],5);
  route([[146,267],[146,389],[93,442],[93,486]],4);
  route([[184,239],[184,380],[255,451],[390,451]],6);
  route([[261,314],[226,349],[226,382],[269,425],[345,425]],4);
  route([[154,466],[188,432],[222,466],[285,466],[316,497],[387,497]],3);
  route([[430,466],[490,466],[532,424],[532,340],[563,309],[621,309]],5);
  route([[493,276],[527,242],[583,242],[656,169],[656,84]],6);
  route([[490,213],[531,172],[581,172],[606,147]],4);
  route([[741,93],[691,143],[691,210],[641,260],[563,260],[511,312]],5);
  route([[737,204],[737,287],[707,317],[707,420],[739,452]],4);
  route([[749,482],[749,511],[704,556],[529,556],[486,513]],5);
  route([[513,498],[535,476],[666,476],[688,454]],3);

  // The personal mark is printed under the processor, with a gold test pad.
  ctx.lineCap = 'butt';
  ctx.save();
  ctx.lineJoin = 'miter';
  ctx.translate(299, 203);
  ctx.scale(2.7,2.7);
  line([[8.5,4],[8.5,55.5],[45,55.5]],silk,9);
  line([[40.5,31],[40.5,23.5],[23.5,23.5],[23.5,40.5],[55.5,40.5],[55.5,8.5],[12.8,8.5]],silk,9);
  disk(55.5,55.5,4.5,gold);
  ctx.restore();
  label('L U I Z . I N K',386,403,19);
  label('FANO, ITALY',693,583,12);
  label('REV 01',687,40);
  label('USB',745,185);
  for (let i=0;i<6;i++) disk(743,115+i*10,3.8,gold);

  // Pixel snake, the clue for the reset sequence and the secret play button.
  const snake = [[0,3],[1,3],[1,2],[1,1],[1,0],[2,0],[3,0],[3,1],[3,2],[4,2],[5,2],[5,1],[5,0],[6,0]];
  ctx.fillStyle = '#81e4ff';
  for (const [x,y] of snake) ctx.fillRect(565+x*13,350+y*13,11,11);
  disk(650,354,2.5,blue);
  disk(677,356,6,gold);
  label('RESET × 3',622,432,19);

  for (const [x,y] of holes) {
    disk(width-x,y,23,'#081950');
    disk(width-x,y,21.5,gold);
    ctx.globalCompositeOperation = 'destination-out';
    disk(width-x,y,17.5,blue);
    ctx.globalCompositeOperation = 'source-over';
  }
  return mask;
}
