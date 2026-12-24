// The same rules as in the launcher: panels on a grid of 12 by 6, and colours that can always be read.
export const COLUMNS = 12, ROWS = 6;
export const SMALLEST = { map: [3, 3], clock: [3, 2], media: [3, 2], radio: [2, 2], phone: [3, 2], speed: [2, 2], shortcuts: [4, 1] };
const inside = p => p.column >= 0 && p.row >= 0 && p.width > 0 && p.height > 0 && p.column + p.width <= COLUMNS && p.row + p.height <= ROWS;
const covered = (a, b) => Math.max(0, Math.min(a.column + a.width, b.column + b.width) - Math.max(a.column, b.column)) * Math.max(0, Math.min(a.row + a.height, b.row + b.height) - Math.max(a.row, b.row));
const area = p => p.width * p.height;
const fits = (id, p) => p.width >= SMALLEST[id][0] && p.height >= SMALLEST[id][1];

function* spots(id, largest) {
  const [w, h] = SMALLEST[id];
  for (let width = largest.width; width >= w; width--) for (let height = largest.height; height >= h; height--)
    for (let row = 0; row <= ROWS - height; row++) for (let column = 0; column <= COLUMNS - width; column++) yield { id, column, row, width, height };
}

function settle(others, target) {
  const fixed = [...others.filter(o => !covered(o, target)), target];
  let cost = 0;
  for (const panel of others.filter(o => covered(o, target)).sort((a, b) => area(b) - area(a))) {
    const price = p => (area(panel) - area(p)) * 10 + p.row + p.column * 0.1;
    let best = null;
    for (const p of spots(panel.id, panel)) if (!fixed.some(f => covered(f, p)) && (!best || price(p) < price(best))) best = p;
    if (!best) return null;
    fixed.push(best);
    cost += price(best) + 1;
  }
  return { cost, layout: fixed };
}

export function move(layout, target) {
  if (!inside(target)) return null;
  const before = layout.find(p => p.id === target.id), others = layout.filter(p => p.id !== target.id);
  const hit = others.filter(o => covered(o, target));
  if (!hit.length) return [...others, target];
  const other = hit.reduce((a, b) => covered(b, target) > covered(a, target) ? b : a);
  const swap = fits(target.id, other) && fits(other.id, before)
    ? { cost: 20 * Math.abs(area(before) - area(other)) + 3, layout: [...others.filter(o => o !== other), { ...other, id: target.id }, { ...before, id: other.id }] } : null;
  return [settle(others, target), swap].filter(Boolean).sort((a, b) => a.cost - b.cost)[0]?.layout ?? null;
}

export function resize(layout, target) {
  if (!inside(target) || !fits(target.id, target)) return null;
  return settle(layout.filter(p => p.id !== target.id), target)?.layout ?? null;
}

export function add(layout, wanted) {
  const free = p => !layout.some(o => covered(o, p));
  if (free(wanted)) return [...layout, wanted];
  let best = null;
  for (const p of spots(wanted.id, wanted)) if (free(p) && (!best || area(p) > area(best))) best = p;
  return best && [...layout, best];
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
