import type { APIRoute } from 'astro';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import opentype from 'opentype.js';
import sharp from 'sharp';
import { site } from '../config';

const width = 1200;
const height = 630;

const fontsDir = join(process.cwd(), 'src', 'assets', 'fonts');
const fontCache = new Map<string, opentype.Font>();

function loadFont(file: string): opentype.Font {
  let font = fontCache.get(file);
  if (!font) {
    font = opentype.parse(readFileSync(join(fontsDir, file)));
    fontCache.set(file, font);
  }
  return font;
}

function pathToData(path: opentype.Path): string {
  const f = (n: number) => Number(n.toFixed(2));
  return path.commands
    .map((c) => {
      switch (c.type) {
        case 'M':
          return `M${f(c.x)} ${f(c.y)}`;
        case 'L':
          return `L${f(c.x)} ${f(c.y)}`;
        case 'Q':
          return `Q${f(c.x1)} ${f(c.y1)} ${f(c.x)} ${f(c.y)}`;
        case 'C':
          return `C${f(c.x1)} ${f(c.y1)} ${f(c.x2)} ${f(c.y2)} ${f(c.x)} ${f(c.y)}`;
        case 'Z':
          return 'Z';
      }
    })
    .join('');
}

/** Render one left-aligned line as an SVG path scaled from 100px font units for crisp librsvg output. */
function lineToPath(
  font: opentype.Font,
  line: string,
  x: number,
  baselineY: number,
  size: number,
  tracking: number,
): { d: string; x: number; y: number; width: number; scale: number } {
  const renderSize = 100;
  const letterSpacing = tracking / size;
  const path = font.getPath(line, 0, 0, renderSize, { letterSpacing });
  const width = font.getAdvanceWidth(line, size, { letterSpacing });
  return { d: pathToData(path), x, y: baselineY, width, scale: size / renderSize };
}

function renderPath(path: { d: string; x: number; y: number; scale: number }, fill: string): string {
  return `<g transform="translate(${path.x} ${path.y}) scale(${path.scale})"><path d="${path.d}" fill="${fill}"/></g>`;
}

function measure(font: opentype.Font, text: string, size: number, tracking: number): number {
  return font.getAdvanceWidth(text, size, { letterSpacing: tracking / size });
}

function wrapLines(
  font: opentype.Font,
  text: string,
  size: number,
  tracking: number,
  maxWidth: number,
): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(/\s+/)) {
    const trial = line ? `${line} ${word}` : word;
    if (line && measure(font, trial, size, tracking) > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = trial;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/** Lit LED coordinates on the 13 × 8 matrix matching LedMatrix.astro's L + spiral mark. */
const ledGrid = [
  '..#########..',
  '..#.......#..',
  '..#.#####.#..',
  '..#.#...#.#..',
  '..#.#.....#..',
  '..#.#######..',
  '..#..........',
  '..#######....',
];

function buildBoardOverlay(
  boardWidth: number,
  boardHeight: number,
  tektur: opentype.Font,
  name: string,
): Buffer {
  const persp = 2500 / (2500 - 7.6);
  const cx = 420;
  const cy = 330;

  const matrixX = 390;
  const matrixY = 399.25;
  const cellW = 312 / 13;
  const cellH = 188 / 8;

  let leds = '';
  let blooms = '';
  for (let row = 0; row < ledGrid.length; row++) {
    for (let col = 0; col < ledGrid[row].length; col++) {
      if (ledGrid[row][col] !== '#') continue;
      const px = matrixX + (col + 0.5) * cellW;
      const py = matrixY + (row + 0.5) * cellH;
      blooms += `<circle cx="${px.toFixed(2)}" cy="${py.toFixed(2)}" r="${(cellW * 0.72).toFixed(2)}" fill="#38bdf8" opacity="0.48"/>`;
      leds += `<g transform="translate(${px.toFixed(2)} ${py.toFixed(2)}) rotate(-45)">
        <rect x="${(-cellW * 0.41).toFixed(2)}" y="${(-cellH * 0.22).toFixed(2)}" width="${(cellW * 0.82).toFixed(2)}" height="${(cellH * 0.44).toFixed(2)}" rx="${(cellW * 0.06).toFixed(2)}" fill="#56ccff"/>
        <rect x="${(-cellW * 0.19).toFixed(2)}" y="${(-cellH * 0.15).toFixed(2)}" width="${(cellW * 0.38).toFixed(2)}" height="${(cellH * 0.3).toFixed(2)}" rx="${(cellW * 0.03).toFixed(2)}" fill="#d8f8ff"/>
      </g>`;
    }
  }

  // Board silkscreen branding inside the corner brackets (matching BoardIntro + BoardLettering).
  const [first, ...rest] = name.split(' ');
  const restFirst = lineToPath(tektur, first.slice(1), 227.87, 300.2, 45.1, 1.55);
  const surname = lineToPath(tektur, rest.join(' '), 200.68, 325, 23.61, 0);
  const silkscreen = '#fffbe8';
  const boardMark = `<g transform="translate(199.7 265.7) scale(0.575)" fill="none" stroke="${silkscreen}" stroke-width="9">
    <path d="M8.5 4V55.5H45"/>
    <path d="M40.5 31V23.5H23.5V40.5H55.5V8.5H12.8"/>
  </g>`;

  // Subtle chip stamp on the LPDDR4X memory package.
  const memoryStamp = `<g transform="translate(364.6 115.5) scale(0.613)" fill="none" stroke="#dad9d0" stroke-width="9" opacity="0.72">
    <path d="M8.5 4V55.5H45"/>
    <path d="M40.5 31V23.5H23.5V40.5H55.5V8.5H12.8"/>
  </g>`;

  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${boardWidth}" height="${boardHeight}" viewBox="0 0 840 660">
    <defs>
      <filter id="led-bloom" x="-40%" y="-40%" width="180%" height="180%">
        <feGaussianBlur stdDeviation="5.7" />
      </filter>
    </defs>
    <g transform="translate(35 27)">
      ${boardMark}
      ${renderPath(restFirst, silkscreen)}
      ${renderPath(surname, silkscreen)}
    </g>
    ${memoryStamp}
    <g transform="translate(${cx} ${cy}) scale(${persp}) translate(${-cx} ${-cy})">
      <g filter="url(#led-bloom)">${blooms}</g>
      ${leds}
    </g>
  </svg>`);
}

export const GET: APIRoute = async () => {
  const grotesk = loadFont('SpaceGrotesk-500.ttf');
  const mono = loadFont('JetBrainsMono-400.ttf');
  const tektur = loadFont('Tektur-500.ttf');
  const colors = site.theme.dark;
  const signal = '#56ccff';
  const host = new URL(site.meta.siteUrl).hostname.replace(/^www\./, '');

  // Prepare the Arduino board render with lit cyan LED matrix, then tilt and size it.
  const rawBoard = readFileSync(join(process.cwd(), 'public', 'board-dark.webp'));
  const boardMeta = await sharp(rawBoard).metadata();
  const bw = boardMeta.width ?? 1176;
  const bh = boardMeta.height ?? 924;

  const boardOverlay = buildBoardOverlay(bw, bh, tektur, site.profile.name);
  const compositedBoard = await sharp(rawBoard)
    .composite([{ input: boardOverlay, top: 0, left: 0 }])
    .png()
    .toBuffer();
  const litBoard = await sharp(compositedBoard)
    .rotate(-7, { background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .resize({ width: 570 })
    .png()
    .toBuffer();
  const litMeta = await sharp(litBoard).metadata();

  // Soft shadow behind the tilted board
  const boardShadow = await sharp(litBoard)
    .ensureAlpha()
    .modulate({ brightness: 0 })
    .blur(22)
    .png()
    .toBuffer();

  // Typography on the left column
  const [firstName, ...restName] = site.meta.title.split(' ');
  const lastName = restName.join(' ');
  const firstPath = lineToPath(grotesk, firstName, 84, 266, 92, -3);
  const lastPath = lineToPath(grotesk, lastName, 84, 352, 92, -3);

  const descriptionLines = wrapLines(mono, site.meta.description, 24, 0, 440);
  const descStartY = 414;
  const description = descriptionLines
    .map((line, i) => renderPath(lineToPath(mono, line, 86, descStartY + i * 36, 24, 0), '#a4a4ab'))
    .join('');

  const footerMeta = `${host}  ·  ${site.profile.location}`;
  const domain = lineToPath(mono, footerMeta, 86, 548, 21, 0);

  // Crisp vector mark (matching public/favicon.svg)
  const mark = `<g transform="translate(86 84) scale(0.88)">
    <path d="M13 4H60V45H19V19H45V31H36V28H28V36H51V13H13Z" fill-rule="evenodd" fill="${signal}"/>
    <path d="M4 4H13V51H45V60H4Z" fill="${colors.foreground}"/>
  </g>`;

  const backdrop = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <defs>
      <pattern id="dots" width="24" height="24" patternUnits="userSpaceOnUse">
        <circle cx="2" cy="2" r="1.25" fill="#ffffff" opacity="0.07"/>
      </pattern>
      <radialGradient id="board-glow" cx="76%" cy="54%" r="48%">
        <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.22"/>
        <stop offset="55%" stop-color="#0284c7" stop-opacity="0.08"/>
        <stop offset="100%" stop-color="#0b0b0b" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="mark-glow" cx="112" cy="112" r="95" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#56ccff" stop-opacity="0.16"/>
        <stop offset="100%" stop-color="#0b0b0b" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="${width}" height="${height}" fill="${colors.background}"/>
    <rect width="${width}" height="${height}" fill="url(#board-glow)"/>
    <rect width="${width}" height="${height}" fill="url(#mark-glow)"/>
    <rect width="${width}" height="${height}" fill="url(#dots)"/>
    <rect x="28" y="28" width="${width - 56}" height="${height - 56}" rx="18" fill="none" stroke="#ffffff" stroke-opacity="0.07" stroke-width="1"/>
    ${mark}
    ${renderPath(firstPath, colors.foreground)}
    ${renderPath(lastPath, colors.foreground)}
    ${description}
    ${renderPath(domain, colors.soft)}
  </svg>`);

  const boardLeft = 568;
  const boardTop = Math.round((height - (litMeta.height ?? 495)) / 2) + 4;

  const image = await sharp(backdrop)
    .composite([
      { input: boardShadow, left: boardLeft + 6, top: boardTop + 18, blend: 'over' },
      { input: litBoard, left: boardLeft, top: boardTop },
    ])
    .png({ compressionLevel: 9 })
    .toBuffer();

  return new Response(new Uint8Array(image), {
    headers: { 'Content-Type': 'image/png' },
  });
};
