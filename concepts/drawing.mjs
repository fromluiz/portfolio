// Orthographic pen drawing of the switch. Each part moves on the same axis.
const repeat = (count, draw) => Array.from({length: count}, (_, i) => draw(i)).join('');
const project = 'matrix(.965 .424 -.81 .55 0 0)';
const face = (r, radius) => `<rect x="${-r}" y="${-r}" width="${2*r}" height="${2*r}" rx="${radius}"/>`;
function housing(r, radius, height, detail, ribs = false) {
  // A ruled side wall, two rim lines and a paper-filled face hiding the far edges.
  return `<g stroke-width="1.6">
    ${repeat(height + 1, i => `<g transform="translate(0 ${height-i}) ${project}" fill="var(--paper)"
      stroke-width="${i===0||i===height||i===5?1.8:.35}">${face(r,radius)}</g>`)}
    <g transform="${project}">
      ${face(r-3,radius-3)}
      ${detail}
    </g>
    ${ribs ? repeat(20, i => `<path d="M${49+4*i} ${r*.97-(49+4*i-.155*r)*.68+4}v${height-11}" stroke-width="1.7"/>`) : ''}
  </g>`;
}

const screw = `<circle r="7"/><circle r="5"/><path d="M-3 -3L3 3M-3 3L3 -3"/>`;
const corners = (r, detail) => [-r,r].flatMap(x=>[-r,r].map(y=>`<g transform="translate(${x} ${y})">${detail}</g>`)).join('');
const base = housing(107, 21, 33, `
  <g stroke-width="1.15">${corners(89, screw)}</g>
  <g transform="translate(0 11)" fill="url(#hatch)">${face(73,18)}</g>
  <g transform="translate(0 11)" fill="var(--paper)">${face(65,13)}</g>
  <path d="M-50 11H50M0 -39V61" stroke-width=".7" stroke-dasharray="6 3"/>
  <circle cy="11" r="37"/><circle cy="11" r="32" fill="url(#hatch)"/>
  <circle cx="-64" cy="-81" r="7" fill="currentColor"/>
  <text x="-51" y="-77" font-family="monospace" font-size="12" stroke="none" fill="currentColor">HOLD</text>
  ${repeat(10,i=>repeat(3,j=>`<circle cx="${3+i*7}" cy="${-89+j*7}" r="2" fill="currentColor"/>`))}
`,true);
const plate = housing(55, 6, 9, `
  <g stroke-width=".9">${corners(43, '<circle r="4"/><circle r="2"/>')}</g>
  <circle r="35" fill="url(#hatch)"/><circle r="29" fill="var(--paper)"/>
  <circle r="21"/><circle r="12" fill="currentColor"/>
  <path d="M-43 -17H-33M-43 -11H-33M34 11H44M34 17H44"/>
`);
const cap = housing(69, 14, 30, `<g transform="scale(1.12) translate(-32 -32)" stroke="none" fill="currentColor">
  <path d="M4 4H60V45H19V19H45V31H36V28H28V36H51V13H13V51H45V60H4Z"/>
</g>`);
const coil = repeat(7,i=> `<g transform="translate(0 ${i*13})">
  <path stroke-width="7" d="M-27 4C-27 -12 27 -12 27 4S-27 16 -27 4"/>
  <path stroke-width="4" stroke="var(--paper)" d="M-27 4C-27 -12 27 -12 27 4S-27 16 -27 4"/>
</g>`);
const label = (name,x,y,endX,endY) => `<path stroke-width="1" d="M${x} ${y+6}h${endX>x?68:-68}L${endX} ${endY}"/>
  <text text-anchor="${endX>x?'start':'end'}" x="${x}" y="${y}" stroke="none" fill="currentColor">${name}</text>
  <circle cx="${endX}" cy="${endY}" r="2.4" fill="currentColor"/>`;

export default `<svg class="drawing" viewBox="0 0 536 526" fill="none" stroke="currentColor" stroke-linejoin="round" aria-hidden="true">
  <defs><pattern id="hatch" width="4" height="4" patternUnits="userSpaceOnUse"><path d="M-1 1L1 -1M0 4L4 0M3 5L5 3" stroke-width=".8"/></pattern></defs>
  <g class="guides" opacity=".6" stroke-width=".8" stroke-dasharray="7 4 1 4">
    <path d="M260 1V518M149 93V364M368 85V375M269 125V426M189 302V413M333 283V388"/>
    <path d="M34 265L461 453M57 504L456 233"/>
  </g>
  <g transform="translate(269 374)"><g class="base">${base}</g></g>
  <g transform="translate(260 292)"><g class="contacts">
    <path d="M-41 22v31l7 3V20M48 13v32l-7 3V12" fill="url(#hatch)" stroke-width="1.5"/>${plate}
  </g></g>
  <g transform="translate(260 175)"><g class="spring">${coil}</g></g>
  <g transform="translate(260 79)"><g class="cap">
    <path d="M-17 63v30q18 11 34 0V63" fill="url(#hatch)" stroke-width="1.6"/>${cap}
  </g></g>
  <g class="guides">
    ${label('Keycap',499,41,349,91)}${label('Spring',32,173,235,216)}
    ${label('Contacts',499,237,318,292)}${label('Housing',24,302,132,370)}
  </g>
</svg>`;
