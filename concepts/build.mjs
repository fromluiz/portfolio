// Bundle three self-contained design studies for offline review. Nothing enters dist/.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import drawing from './drawing.mjs';

const path = name => fileURLToPath(new URL(name, import.meta.url));
const read = name => readFileSync(path(name), 'utf8');
const data = (file, type) => 'data:' + type + ';base64,' + readFileSync(path(file)).toString('base64');
const image = file => data('./art/' + file + '.webp', 'image/webp');
const font = (name, file, weight=400, style='normal') =>
  `@font-face{font-family:${name};src:url("${data(file+'.woff2','font/woff2')}");font-weight:${weight};font-style:${style}}`;
const fonts = [
  font('Archivo','../public/cv/fonts/archivo-latin-400'),
  font('Archivo','../public/cv/fonts/archivo-latin-600',600),

  font('Jet','../public/fonts/jetbrains-mono-latin-400'),
  font('Instrument','type/instrument-serif-latin-400-normal'),
  font('Instrument','type/instrument-serif-latin-400-italic',400,'italic'),
].join('');
const metrics = JSON.parse(read('../src/cv/metrics.json'));
const fmt = n => n.toLocaleString('en-US');
const date = new Date(metrics.asOf).toLocaleDateString('en-GB',{month:'short',year:'numeric',day:'numeric',timeZone:'UTC'});
const arrow = '<svg class="arrow" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M3 17 17 3M3 3h14v14"/></svg>';
const logo = `<svg class="logo" viewBox="0 0 64 64" aria-label="Luiz Miranda" role="img">
  <path fill="currentColor" d="M4 4H13V51H45V60H4Z"/>
  <path class="spiral" fill="none" stroke="currentColor" stroke-width="9" pathLength="100" d="M13 8.5H55.5V40.5H23.5V23.5H40.5V31"/>
</svg>`;
const email = `<a class="email" href="mailto:luiz.ai@outlook.com">Get in touch ${arrow}</a>`;
const github = `<a href="https://github.com/fromluiz">GitHub ${arrow}</a>`;
const clock = '<span class="clock">Fano, Italy <time></time></span>';
const projects = [
  ['n9ne','WhatsApp bot',fmt(metrics.commands)+' commands','https://ninezinho.site/'],
  ['wsio','Personal pages',fmt(metrics.profileViews)+' profile views','https://wsio.lol/'],
  ['Pier Dock','Desktop application','Open source','https://www.pierdock.dev/'],
];
const work = projects.map(([name, description, stat, url]) => `<a class="project" href="${url}">
  <b>${name}</b><span>${description}</span><small>${stat}</small>${arrow}
</a>`).join('');
const list = `<div class="work-head"><h2>Selected work</h2><small>Usage as of ${date}</small></div>${work}`;

const instrument = `<section class="study instrument" aria-label="Physical instrument">
  <header>${logo}${clock}<nav>${github}${email}</nav></header>
  <div class="bench">
    <div><h1>Luiz<br>Miranda</h1><p>Electrical engineer &amp;<br>backend developer</p></div>
    <div class="meter">
      <button class="device" aria-label="Hold to measure press duration" aria-describedby="press-note">
        <img alt="" draggable="false" src="${image('switch')}">
        <img alt="" draggable="false" src="${image('pressed')}">
      </button>
      <div class="readout"><span id="press-note">Hold the switch</span><output aria-live="off">0000</output> ms</div>
    </div>
  </div>
  <div class="work">${list}</div>
</section>`;

const publication = `<section class="study publication" aria-label="Engineering publication">
  <header>${logo}<span>Fano, Italia</span><nav>${github}<a href="mailto:luiz.ai@outlook.com">Correspondence ${arrow}</a></nav></header>
  <h1>Luiz <i>Miranda</i></h1>
  <div class="spread">
    <div class="index"><p>Electrical engineer<br><i>&amp; backend developer.</i></p>
      <h2>Selected work</h2>
      ${projects.map(([name,desc,,link])=>`<a href="${link}"><b>${name}</b><span></span><i>${desc}</i>${arrow}</a>`).join('')}
    </div>
    <figure>
      <button class="plate" aria-label="Assemble the switch" aria-pressed="false">${drawing}</button>
      <figcaption><i>Momentary switch</i><button class="assemble">Assemble +</button></figcaption>
    </figure>
  </div>
  <footer><span>${fmt(metrics.commands)} commands on n9ne</span><span>${fmt(metrics.profileViews)} profile views on wsio</span><i>${date}</i></footer>
</section>`;

const frames = Array.from({length:16},(_,i)=>image(i?'metal-'+i:'metal'));
const cinema = `<section class="study cinema" aria-label="Cinematic object">
  <header>${logo}<span>Luiz Miranda</span><nav>${github}${email}</nav></header>
  <div class="theatre">
    <h1>Electrical<br>engineer <span>&amp;</span><br>backend<br>developer</h1>
    <button class="object" aria-label="Separate the spiral layers" aria-pressed="false">
      ${frames.map((file,i)=>`<img ${i?'hidden':''} alt="" draggable="false" src="${file}">`).join('')}
    </button>
    <div class="transport">
      <button class="play"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="m2 8 10-5 10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5"/></svg><span>Separate layers</span></button>
      <input type="range" min="0" max="15" value="0" aria-label="Layer separation">
    </div>
    ${clock}
  </div>
  <div class="work">${list}</div>
</section>`;

const choices = ['Instrument', 'Publication', 'Cinema'];
const studies = [instrument,publication,cinema];
const picker = `<div class="picker" role="group" aria-label="Design direction">${choices.map((name,i)=>
  `<button aria-pressed="${i===0}">${name}</button>`).join('')}</div>`;
const css = read('styles.css');
const js = read('interactions.js');
const licenses = read('type/OFL.txt') + '\n' + read('../public/fonts/OFL.txt');
mkdirSync(path('../review'), {recursive:true});
function write(name, body) {
  writeFileSync(path('../review/'+name+'.html'), `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Luiz Miranda · ${name}</title><meta name="robots" content="noindex">
<!-- ${licenses} -->
<style>${fonts}\n${css}</style></head>
<body><main>${body}</main><script>${js}</script></body></html>`);
}
const wrap = (html,hidden=false)=>`<div class="frame"${hidden?' hidden':''}>${html}</div>`;
choices.forEach((name,i)=>write(name, wrap(studies[i])));
write('Concepts', picker+studies.map((s,i)=>wrap(s, i>0)).join(''));
