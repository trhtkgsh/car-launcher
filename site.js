import { ICONS } from './demo/icons.js';

const $ = q => document.querySelector(q);
const draw = from => { for (const e of from.querySelectorAll('svg[data-icon]')) { e.innerHTML = ICONS[e.dataset.icon]; e.setAttribute('aria-hidden', 'true'); } };
draw(document);

// ---- Simulator: the part after # opens a screen, and the chosen car goes along.
const CARS = ['arrow', 'civic', 'jazz'];
let car = 'civic';
try { car = CARS.find(c => c === localStorage.getItem('car')) ?? car; } catch { /* A private window remembers nothing. */ }
const frame = $('#demo');
if (frame) {
  const open = () => {
    const show = location.hash.slice(1);
    const address = `demo/index.html?marker=${car}${/^[a-z]+$/.test(show) ? '&show=' + show : ''}`;
    frame.contentWindow.location.replace(new URL(address, location.href));
    $('#full').href = address;
  };
  open();
  for (const link of document.querySelectorAll('.cards a')) link.addEventListener('click', event => {
    event.preventDefault();
    history.replaceState(null, '', link.getAttribute('href'));
    open();
    scrollTo(0, 0);
  });
}

// ---- The road through the page, and the car that drives it with the scrolling.
const road = $('#road');
if (road) {
  const [base, done] = road.querySelectorAll('#route path'), driver = $('#driver');
  const buttons = [...document.querySelectorAll('[data-car]')];
  let length = 0, table = [], drawn = null, heading = 180, frameAsked = false;

  const choose = which => {
    car = which;
    try { localStorage.setItem('car', car); } catch { /* Same. */ }
    for (const b of buttons) { b.setAttribute('aria-checked', b.dataset.car === car); b.tabIndex = b.dataset.car === car ? 0 : -1; }
    driver.lastElementChild.replaceChildren($(`[data-car=${car}] .spot`).firstElementChild.cloneNode(true));
  };
  for (const b of buttons) {
    b.addEventListener('click', () => choose(b.dataset.car));
    b.addEventListener('keydown', event => {
      const step = { ArrowLeft: 1, ArrowDown: 1, ArrowRight: -1, ArrowUp: -1 }[event.key];
      if (!step) return;
      event.preventDefault();
      const next = buttons[(buttons.indexOf(b) + step + buttons.length) % buttons.length];
      choose(next.dataset.car);
      next.focus();
    });
  }

  /** Down through the gap of every section, turning between them as streets do. */
  function lay() {
    const box = road.getBoundingClientRect(), narrow = innerWidth <= 900;
    const at = e => { const r = e.getBoundingClientRect(); return { left: r.left - box.left, right: r.right - box.left, top: r.top - box.top, bottom: r.bottom - box.top }; };
    const stops = [...road.querySelectorAll('[data-stop]')], hero = at($('.hero'));
    const points = [];
    stops.forEach((stop, i) => {
      const r = at(stop);
      let x = (r.left + r.right) / 2;
      if (stop.classList.contains('stop')) {
        if (narrow) x = r.right - 22;
        else {
          // The middle of the gap between the words and the picture.
          const [a, b] = [...stop.children].map(at).sort((m, n) => m.left - n.left);
          x = (a.right + b.left) / 2;
        }
      }
      const from = i ? points.at(-1).x : x, corner = i ? r.top : hero.bottom - 40;
      if (i && Math.abs(from - x) > 2) points.push({ x: from, y: corner }, { x, y: corner });
      else if (!i) points.push({ x, y: corner });
      if (i === stops.length - 1) points.push({ x, y: r.top + (narrow ? 60 : 130) });
    });
    let d = `M${points[0].x},${points[0].y}`;
    for (let i = 1; i < points.length; i++) {
      const p = points[i], a = points[i - 1], b = points[i + 1];
      if (!b) { d += `L${p.x},${p.y}`; continue; }
      const one = Math.hypot(p.x - a.x, p.y - a.y), two = Math.hypot(b.x - p.x, b.y - p.y), r = Math.min(46, one / 2, two / 2);
      d += `L${p.x + (a.x - p.x) * r / one},${p.y + (a.y - p.y) * r / one}Q${p.x},${p.y} ${p.x + (b.x - p.x) * r / two},${p.y + (b.y - p.y) * r / two}`;
    }
    if (d === drawn) return;
    drawn = d;
    base.setAttribute('d', d);
    done.setAttribute('d', d);
    length = base.getTotalLength();
    done.style.strokeDasharray = `${length} ${length}`;
    // Every place on the way by the height at which it is reached. A street across the page takes a little height of its own.
    table = [];
    let high = points[0].y, before = base.getPointAtLength(0);
    for (let l = 0; l <= length; l += 6) {
      const p = base.getPointAtLength(l);
      high += Math.max(0, p.y - before.y) + Math.abs(p.x - before.x) * 0.0001;
      table.push([high, l]);
      before = p;
    }
    drive();
  }

  let shown = 0;
  function drive() {
    frameAsked = false;
    if (!table.length) return;
    const box = road.getBoundingClientRect(), eye = innerHeight * 0.55 - box.top;
    let low = 0, high = table.length - 1;
    while (low < high) { const mid = (low + high + 1) >> 1; if (table[mid][0] <= eye) low = mid; else high = mid - 1; }
    const wanted = table[low][1], still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    shown = still || Math.abs(wanted - shown) < 1 ? wanted : shown + (wanted - shown) * 0.16;
    const p = base.getPointAtLength(shown), back = base.getPointAtLength(Math.max(0, shown - 8)), ahead = base.getPointAtLength(Math.min(length, shown + 8));
    const way = Math.atan2(ahead.y - back.y, ahead.x - back.x) * 180 / Math.PI + 90;
    if (still) heading = way; else heading += (((way - heading + 540) % 360) - 180) * 0.35;
    driver.style.transform = `translate(${p.x}px,${p.y}px)`;
    driver.lastElementChild.style.transform = `rotate(${heading}deg)`;
    done.style.strokeDashoffset = length - shown;
    if (shown !== wanted || Math.abs(((way - heading + 540) % 360) - 180) > 0.5) ask();
  }
  const ask = () => { if (!frameAsked) { frameAsked = true; requestAnimationFrame(drive); } };

  choose(car);
  addEventListener('scroll', ask, { passive: true });
  new ResizeObserver(lay).observe(road);
  lay();
}

// ---- Map files
const box = $('#files');
if (box) {
  const NAMES = { 'israel.pmtiles': 'תצוגת המפה', 'israel.nav': 'חישוב מסלול וחיפוש' };
  try {
    const { files } = await (await fetch('maps.json')).json();
    box.replaceChildren(...files.map(file => {
      const a = document.createElement('a');
      a.href = file.url;
      a.innerHTML = '<svg viewBox="0 0 24 24" data-icon="download"></svg><span><b></b><small></small></span>';
      a.querySelector('b').textContent = NAMES[file.name] ?? file.name;
      a.querySelector('small').textContent = `${Math.round(file.size / 1e6)} מ"ב, נתונים מתאריך ${file.date.split('-').reverse().map(Number).join('.')}`;
      return a;
    }));
    draw(box);
  } catch {
    box.innerHTML = '<p>רשימת הקבצים לא נטענה. נסה לרענן את הדף.</p>';
  }
}
