import { ICONS } from './demo/icons.js';

const $ = q => document.querySelector(q);
const draw = from => { for (const e of from.querySelectorAll('svg[data-icon]')) { e.innerHTML = ICONS[e.dataset.icon]; e.setAttribute('aria-hidden', 'true'); } };
draw(document);

// ---- Simulator: the part after # opens a screen.
const frame = $('#demo');
if (frame) {
  const open = () => {
    const show = location.hash.slice(1);
    const address = `demo/index.html${/^[a-z]+$/.test(show) ? '?show=' + show : ''}`;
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

// ---- The road through the page, and the arrow that drives it with the scrolling.
const road = $('#road');
if (road) {
  const [base, done] = road.querySelectorAll('#route path'), driver = $('#driver');
  let length = 0, table = [], drawn = null, heading = 180, frameAsked = false;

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

  addEventListener('scroll', ask, { passive: true });
  new ResizeObserver(lay).observe(road);
  lay();
}

// ---- The films: one large button until it plays, and links that open the film they point at in the middle of it.
const plays = {};
for (const film of document.querySelectorAll('.film')) {
  const video = film.querySelector('video'), start = film.querySelector('button');
  plays[film.id] = at => {
    if (at != null) video.currentTime = at;
    video.play().catch(() => {});
  };
  video.controls = false;
  start.hidden = false;
  start.addEventListener('click', () => plays[film.id]());
  video.addEventListener('play', () => {
    start.hidden = true;
    video.controls = true;
    for (const other of document.querySelectorAll('.film video')) if (other !== video) other.pause();
  });
  video.addEventListener('error', () => { start.hidden = false; start.querySelector('span').textContent = 'הסרטון לא נטען. ייתכן שהסינון באינטרנט חוסם אותו.'; });
}
for (const link of document.querySelectorAll('[data-film]')) link.addEventListener('click', () => plays[link.hash.slice(1)](+link.dataset.film));

// ---- The files to download: the app, and the maps
const size = file => `${Math.round(file.size / 1e6)} מ"ב`;
const card = (file, name, about) => {
  const a = document.createElement('a');
  a.href = file.url;
  a.innerHTML = '<svg viewBox="0 0 24 24" data-icon="download"></svg><span><b></b><small></small></span>';
  a.querySelector('b').textContent = name;
  a.querySelector('small').textContent = about;
  return a;
};
async function list(box, address, cards) {
  if (!box) return;
  try {
    const answer = await fetch(address);
    if (!answer.ok) throw new Error(answer.status);
    box.replaceChildren(...cards(await answer.json()));
    draw(box);
  } catch {
    box.innerHTML = '<p>הפרטים לא נטענו. נסה לרענן את הדף.</p>';
  }
}
list($('#app'), 'app.json', app => [card(app, 'הורדת האפליקציה', `גרסה ${app.version}, ${size(app)}`)]);
const NAMES = { 'israel.pmtiles': 'תצוגת המפה', 'israel.nav': 'מסלולים וחיפוש' };
list($('#files'), 'maps.json', maps => maps.files.map(file => card(file, NAMES[file.name] ?? file.name, `${size(file)}, ${file.date.split('-').reverse().map(Number).join('.')}`)));
