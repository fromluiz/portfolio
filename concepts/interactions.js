const find = selector => document.querySelector(selector);
const buttons = document.querySelectorAll('.picker button');
const frames = document.querySelectorAll('.frame');
buttons.forEach((button, i) => button.addEventListener('click', () => {
  buttons.forEach((item, index) => {
    frames[index].hidden = index !== i;
    item.setAttribute('aria-pressed', index === i);
  });
}));

const time = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Rome', hour: '2-digit', minute: '2-digit', second: '2-digit',
});
function tick() {
  const local = time.format(new Date());
  document.querySelectorAll('.clock time').forEach(el => { el.textContent = local; });
}
if (find('.clock')) {
  tick();
  setInterval(tick, 1000);
}

const device = find('.device');
if (device) {
  const output = find('.readout output');
  let start, frame;
  function refresh() {
    output.textContent = String(Math.round(performance.now()-start)).padStart(4,'0');
  }
  function record() {
    refresh();
    frame = requestAnimationFrame(record);
  }
  function press() {
    if (start !== undefined) return;
    start = performance.now();
    device.classList.add('down');
    record();
  }
  function release() {
    if (start === undefined) return;
    cancelAnimationFrame(frame);
    refresh();
    device.classList.remove('down');
    device.setAttribute('aria-label', 'Last press ' + Number(output.textContent) + ' milliseconds. Hold to time again.');
    start = undefined;
  }
  device.addEventListener('pointerdown', e => {
    if (e.button !== 0 || !e.isPrimary) return;
    device.setPointerCapture(e.pointerId);
    press();
  });
  device.addEventListener('keydown', e => {
    if (['Enter',' '].includes(e.key)) { e.preventDefault(); press(); }
  });
  device.addEventListener('keyup', e => {
    if (['Enter',' '].includes(e.key)) release();
  });
  ['pointerup','pointercancel','lostpointercapture','blur'].forEach(event => device.addEventListener(event, release));
  device.addEventListener('contextmenu', event => event.preventDefault());
  window.addEventListener('blur', release);
}

const plate = find('.plate');
if (plate) {
  const action = find('.assemble');
  function assemble() {
    const assembled = plate.getAttribute('aria-pressed') !== 'true';
    plate.setAttribute('aria-pressed',assembled);
    plate.setAttribute('aria-label',assembled ? 'Take the switch apart' : 'Assemble the switch');
    action.textContent = assembled ? 'Disassemble −' : 'Assemble +';
  }
  [plate,action].forEach(button => button.addEventListener('click',assemble));
}

const sculpture = find('.object');
if (sculpture) {
  const images = sculpture.querySelectorAll('img');
  const slider = find('.transport input');
  const max = images.length-1;
  let index = 0, target = 0, frame;
  function paint(value) {
    images[index].hidden = true;
    index = value;
    images[index].hidden = false;
    slider.value = index;
    slider.setAttribute('aria-valuetext', Math.round(100 * index/max) + '% separated');
    const label = target === max ? 'Join layers' : 'Separate layers';
    sculpture.setAttribute('aria-label',label);
    sculpture.setAttribute('aria-pressed',target === max);
    find('.play span').textContent = label;
  }
  function toggle() {
    cancelAnimationFrame(frame);
    target = target === max ? 0 : max;
    const origin = index;
    const start = performance.now();
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return paint(target);
    function move(now) {
      const t = Math.min(1, (now-start)/820);
      paint(Math.round(origin+(target-origin)*(.5-.5*Math.cos(t*Math.PI))));
      if (t < 1) frame = requestAnimationFrame(move);
    }
    frame = requestAnimationFrame(move);
  }
  slider.addEventListener('input', () => {
    cancelAnimationFrame(frame);
    const value = Number(slider.value);
    target = value > max/2 ? max : 0;
    paint(value);
  });
  sculpture.addEventListener('click', toggle);
  find('.play').addEventListener('click',toggle);
  paint(0);
}
