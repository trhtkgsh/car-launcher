// The same rules as in the launcher: panels on a grid of 24 by 12, colours that can always be read, and the Hebrew calendar.
export const COLUMNS = 24, ROWS = 12;
/** What makes room for another panel by itself never gets smaller than this, or than it was. The owner may go down to one place. */
export const SMALLEST = { map: [6, 6], clock: [6, 4], media: [6, 4], radio: [4, 4], phone: [4, 4], speed: [4, 4], shortcuts: [4, 2] };
const inside = p => p.column >= 0 && p.row >= 0 && p.width > 0 && p.height > 0 && p.column + p.width <= COLUMNS && p.row + p.height <= ROWS;
const covered = (a, b) => Math.max(0, Math.min(a.column + a.width, b.column + b.width) - Math.max(a.column, b.column)) * Math.max(0, Math.min(a.row + a.height, b.row + b.height) - Math.max(a.row, b.row));
const area = p => p.width * p.height;
const least = p => [Math.min(SMALLEST[p.id][0], p.width), Math.min(SMALLEST[p.id][1], p.height)];
const fits = (panel, at) => at.width >= least(panel)[0] && at.height >= least(panel)[1];
export const valid = layout => layout.every(inside) && layout.every((a, i) => layout.every((b, j) => i === j || a.id !== b.id && !covered(a, b)));

/** Everywhere on the grid, in every size from the smallest to that of the panel. */
function* spots(panel) {
  const [w, h] = least(panel);
  for (let width = panel.width; width >= w; width--) for (let height = panel.height; height >= h; height--)
    for (let row = 0; row <= ROWS - height; row++) for (let column = 0; column <= COLUMNS - width; column++) yield { id: panel.id, column, row, width, height };
}

function settle(others, target) {
  const fixed = [...others.filter(o => !covered(o, target)), target];
  let cost = 0;
  for (const panel of others.filter(o => covered(o, target)).sort((a, b) => area(b) - area(a))) {
    const price = p => (area(panel) - area(p)) * 10 + p.row + p.column * 0.1;
    let best = null;
    for (const p of spots(panel)) if ((!best || price(p) < price(best)) && !fixed.some(f => covered(f, p))) best = p;
    if (!best) return null;
    fixed.push(best);
    cost += price(best) + 1;
  }
  return { cost, layout: fixed };
}

/** The panels in the way settle elsewhere or swap with it, whichever changes sizes least. Null when there is no room. */
export function move(layout, target) {
  if (!inside(target)) return null;
  const before = layout.find(p => p.id === target.id), others = layout.filter(p => p.id !== target.id);
  const hit = others.filter(o => covered(o, target));
  if (!hit.length) return [...others, target];
  const other = hit.reduce((a, b) => covered(b, target) > covered(a, target) ? b : a);
  const swap = fits(target, other) && fits(other, before)
    ? { cost: 20 * Math.abs(area(before) - area(other)) + 3, layout: [...others.filter(o => o !== other), { ...other, id: target.id }, { ...before, id: other.id }] } : null;
  return [settle(others, target), swap].filter(Boolean).sort((a, b) => a.cost - b.cost)[0]?.layout ?? null;
}

export function resize(layout, target) {
  if (!inside(target)) return null;
  return settle(layout.filter(p => p.id !== target.id), target)?.layout ?? null;
}

function add(layout, wanted) {
  const free = p => !layout.some(o => covered(o, p));
  if (free(wanted)) return [...layout, wanted];
  let best = null;
  for (const p of spots(wanted)) if (free(p) && (!best || area(p) > area(best))) best = p;
  return best && [...layout, best];
}

/** Even on a full screen: the largest panel that can spare a place gives it up. */
export function insert(layout, wanted) {
  const free = add(layout, wanted), [w, h] = SMALLEST[wanted.id];
  if (free) return free;
  for (const giver of [...layout].sort((a, b) => area(b) - area(a))) {
    const height = Math.min(giver.height - SMALLEST[giver.id][1], wanted.height), width = Math.min(giver.width - SMALLEST[giver.id][0], wanted.width), rest = layout.filter(p => p !== giver);
    if (height >= h && giver.width >= w) return [...rest, { ...giver, height: giver.height - height }, { ...giver, id: wanted.id, row: giver.row + giver.height - height, height }];
    if (width >= w && giver.height >= h) return [...rest, { ...giver, width: giver.width - width }, { ...giver, id: wanted.id, column: giver.column + giver.width - width, width }];
  }
  return null;
}

const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
const hex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const light = c => { const [r, g, b] = c.map(v => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contrast = (a, b) => { const x = light(a) + 0.05, y = light(b) + 0.05; return Math.max(x, y) / Math.min(x, y); };

function readable(seed, panel) {
  const target = light(panel) < 0.5 ? [255, 255, 255] : [0, 0, 0];
  for (let step = 0; step < 1; step += 0.05) { const c = mix(seed, target, step); if (contrast(c, panel) >= 4.5) return c; }
  return target;
}

/** The families of colours: the screen, a panel, and what lies inside a panel; by night and by day. */
const SHELLS = {
  SLATE: ['#0d1117', '#171d26', '#2a323e', '#dfe3e8', '#ffffff', '#c3cad3'], BLACK: ['#000000', '#0e0e10', '#26262a', '#f4f4f5', '#ffffff', '#d6d6da'],
  MIDNIGHT: ['#081028', '#111c3d', '#24335f', '#d3def2', '#f6f9ff', '#b7c7e4'], GRAPHITE: ['#141210', '#211e1b', '#3a3530', '#e9e2d6', '#fffbf3', '#d3c8b6'],
  FOREST: ['#08150f', '#10241a', '#224334', '#d6e5da', '#f6fcf7', '#b5cebc'], WINE: ['#1a0a12', '#2a131e', '#4a2637', '#f0dce0', '#fff8f9', '#ddbcc4'],
};

export function colours(dark, seed, opacity, shell = 'SLATE') {
  const [bg, panel, track] = SHELLS[shell].slice(dark ? 0 : 3), solid = rgb(panel);
  const worst = mix(dark ? [255, 255, 255] : [0, 0, 0], solid, opacity);
  const accent = readable(rgb(seed), worst), ink = [16, 20, 26];
  return {
    '--bg': bg, '--solid': hex(solid), '--panel': `rgba(${solid},${opacity})`, '--text': dark ? '#f2f4f7' : '#141a22',
    '--muted': hex(readable(rgb(dark ? '#b3bcc8' : '#46515e'), worst)), '--track': track, '--accent': hex(accent),
    '--on': contrast(accent, ink) > contrast(accent, [255, 255, 255]) ? '#10141a' : '#ffffff',
  };
}

/** Whether the sun is up, within a few minutes. */
export function sunIsUp(time, latitude, longitude) {
  const d = time / 864e5 - 10957.5, r = Math.PI / 180, wave = x => Math.sin(x * r);
  const g = 357.529 + 0.98560028 * d, l = 280.459 + 0.98564736 * d + 1.915 * wave(g) + 0.02 * wave(2 * g);
  const tilt = Math.asin(wave(23.439) * wave(l)), eq = -1.915 * wave(g) - 0.02 * wave(2 * g) + 2.466 * wave(2 * l) - 0.053 * wave(4 * l);
  const h = ((time / 864e5 % 1) * 360 + longitude + eq - 180) * r;
  return Math.sin(latitude * r) * Math.sin(tilt) + Math.cos(latitude * r) * Math.cos(tilt) * Math.cos(h) > -0.0145;
}

// ---- The Hebrew calendar

const MONTHS = ['תשרי', 'חשוון', 'כסלו', 'טבת', 'שבט', 'אדר', 'ניסן', 'אייר', 'סיוון', 'תמוז', 'אב', 'אלול'], LEAP = [...MONTHS.slice(0, 5), 'אדר א׳', 'אדר ב׳', ...MONTHS.slice(6)];
const WEEK = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
const isLeap = year => (7 * year + 1) % 19 < 7;
/** Days to the first new moon of the year, put off where Rosh Hashana may not fall on Sunday, Wednesday or Friday. */
function elapsed(year) {
  const months = Math.floor((235 * year - 234) / 19), parts = 12084 + 13753 * months, day = 29 * months + Math.floor(parts / 25920);
  return 3 * (day + 1) % 7 < 3 ? day + 1 : day;
}
/** In days since 1.1.1970. A year of a length that does not exist moves its beginning. */
function newYear(year) {
  const [before, now, after] = [elapsed(year - 1), elapsed(year), elapsed(year + 1)];
  return now - 1373427 - 719163 + (after - now === 356 ? 2 : now - before === 382 ? 1 : 0);
}
/** A number up to 999 in Hebrew letters. 15 and 16 are not written with the letters of the Name. */
function letters(number) {
  let text = '', left = number;
  for (; left >= 400; left -= 400) text += 'ת';
  if (left >= 100) text += 'קרש'[Math.floor(left / 100) - 1];
  left %= 100;
  text += left === 15 ? 'טו' : left === 16 ? 'טז' : ('יכלמנסעפצ'[Math.floor(left / 10) - 1] ?? '') + ('אבגדהוזחט'[left % 10 - 1] ?? '');
  return text.length < 2 ? text + '׳' : text.slice(0, -1) + '״' + text.at(-1);
}
/** For example "י״ד בטבת תשפ״ז", of the day that lasts at noon. */
export function hebrew(date, withYear = true) {
  const day = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 864e5;
  let year = date.getFullYear() + 3761;
  if (day < newYear(year)) year--;
  const length = (newYear(year + 1) - newYear(year)) % 10;
  let left = day - newYear(year), month = 0;
  for (const days of [30, length === 5 ? 30 : 29, length === 3 ? 29 : 30, 29, 30, ...isLeap(year) ? [30, 29] : [29], 30, 29, 30, 29, 30, 29]) { if (left < days) break; left -= days; month++; }
  return `${letters(left + 1)} ב${(isLeap(year) ? LEAP : MONTHS)[month]}${withYear ? ' ' + letters(year % 1000) : ''}`;
}
const MONTH_DAY = new Intl.DateTimeFormat('he', { day: 'numeric', month: 'long' });
/** What the clock shows, each as [whole, short]. A Hebrew day begins in the evening, between sunset and midnight. */
export function dates(now, evening, { kind, hebrewFirst }) {
  const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + (evening ? 1 : 0)), short = MONTH_DAY.format(now);
  const ours = [`${kind === 'HEBREW' ? `${evening ? 'ליל ' : ''}${WEEK[day.getDay()]}, ` : ''}${hebrew(day)}`, hebrew(day, false)], theirs = [`${WEEK[now.getDay()]}, ${short}`, short];
  return kind === 'HEBREW' ? [ours] : kind === 'GREGORIAN' ? [theirs] : hebrewFirst ? [ours, theirs] : [theirs, ours];
}
