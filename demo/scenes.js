// The launcher's drawn backgrounds, and the pretended films. Everything is drawn, 1024 by 600, stretched to the canvas.
export const SCENES = { hills: 'הרים', dusk: 'ערב', sea: 'ים', stars: 'כוכבים', city: 'עיר', road: 'כביש', dunes: 'מדבר', forest: 'יער', glow: 'זוהר', waves: 'גלים', facets: 'גבישים', carbon: 'קרבון' };

/** Always the same for the same i, between 0 and 1. */
function chance(i, salt) {
  let x = (Math.imul(i, 374761393) + Math.imul(salt, 668265263)) | 0;
  x = Math.imul(x ^ (x >>> 13), 1274126177);
  return ((x ^ (x >>> 16)) & 0xffff) / 65535;
}
const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * t))})`; };
const clear = (hex, alpha) => `rgba(${rgb(hex)},${alpha})`;

class Painter {
  constructor(c, night, colors, time) { Object.assign(this, { c, night, colors, time }); }
  pick(day, dark) { return this.night ? dark : day; }
  box(color, x = 0, y = 0, w = 1024, h = 600) { this.c.fillStyle = color; this.c.fillRect(x, y, w, h); }
  sky(top, bottom) { const g = this.c.createLinearGradient(0, 0, 0, 600); g.addColorStop(0, top); g.addColorStop(1, bottom); this.box(g); }
  shape(color, points) { const c = this.c; c.fillStyle = color; c.beginPath(); points.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fill(); }
  land(color, points) { this.shape(color, [[0, 600], ...points, [1024, 600]]); }
  hills(color, left, ...peaks) { this.land(color, [[0, left], ...peaks, [1024, 440]]); }
  wave(color, height, rise, length, shift) { this.land(color, Array.from({ length: 65 }, (_, i) => [i * 16, height + rise * Math.sin((i * 16 / length + shift + this.time * 0.03) * 2 * Math.PI)])); }
  /** A strip of the ground that narrows towards the horizon at 345. */
  strip(color, near, far, top, bottom) { const [a, b] = [top, bottom].map(y => far + (near - far) * (y - 345) / 255); this.shape(color, [[512 - a, top], [512 + a, top], [512 + b, bottom], [512 - b, bottom]]); }
  round(color, x, y, r) { this.c.fillStyle = color; this.c.beginPath(); this.c.arc(x, y, r, 0, 7); this.c.fill(); }
}

const PAINT = {
  hills(p) { p.sky(p.pick('#a9cdea', '#16233c'), p.pick('#f4dfc5', '#3b4a66')); p.hills(p.pick('#8fa9bd', '#1a2740'), 420, [170, 260], [290, 370], [470, 190], [660, 400], [800, 280]); p.hills(p.pick('#6d8a86', '#0e1626'), 510, [210, 400], [410, 490], [640, 370], [820, 470]); },
  dusk(p) { p.sky(p.pick('#f3c9a5', '#2a1633'), p.pick('#f7e9d2', '#9a4a43')); p.hills(p.pick('#cf9d8c', '#331c36'), 420, [170, 260], [290, 370], [470, 190], [660, 400], [800, 280]); p.hills(p.pick('#a87a78', '#190f1f'), 510, [210, 400], [410, 490], [640, 370], [820, 470]); },
  sea(p) { p.sky(p.pick('#cdeef0', '#04222b'), p.pick('#eaf7f2', '#0d4d57')); p.wave(p.pick('#9fd3d3', '#0b414b'), 330, 16, 420, 0.1); p.wave(p.pick('#7dbdbf', '#07333d'), 410, 20, 520, 0.5); p.wave(p.pick('#5a9ea3', '#031a20'), 500, 22, 640, 0.2); },
  stars(p) {
    p.sky(p.pick('#9dbde8', '#03060f'), p.pick('#e3eefb', '#1b2a52'));
    for (let i = 0; i < 170; i++) { p.c.globalAlpha = 0.35 + 0.65 * chance(i, 5); p.round(p.pick('#ffffff', '#e8eeff'), 1024 * chance(i, 1), 560 * chance(i, 2), 0.7 + 1.7 * chance(i, 3) * chance(i, 4)); }
    p.c.globalAlpha = 1;
    p.hills(p.pick('#6f8fb8', '#05080f'), 560, [230, 500], [460, 560], [700, 490], [900, 545]);
  },
  city(p) {
    p.sky(p.pick('#bfd4e6', '#0a1024'), p.pick('#f6e3cc', '#3a2b4f'));
    for (const row of [0, 1]) {
      const wall = row ? p.pick('#7c90a4', '#0b0e1c') : p.pick('#a3b5c6', '#1a1e38');
      for (let x = -10, i = row * 100; x < 1024; i++) {
        const width = 48 + 52 * chance(i, 1), top = (row ? 370 : 250) + 130 * chance(i, 2);
        p.box(wall, x, top, width + 1, 600 - top);
        for (let floor = 0; floor < Math.floor((560 - top) / 24); floor++) for (let w = 0; w < Math.floor(width / 16) - 1; w++) {
          const n = i * 977 + floor * 31 + w;
          if (chance(n, 6) > 0.62) { p.c.globalAlpha = p.night ? 0.35 + 0.5 * chance(n, 7) : 0.5; p.box(p.pick('#e9f1f7', '#ffd48a'), x + 10 + w * 16, top + 14 + floor * 24, 7, 11); p.c.globalAlpha = 1; }
        }
        x += width;
      }
    }
  },
  road(p) {
    p.sky(p.pick('#9cc7e8', '#0b1430'), p.pick('#fbe4c6', '#b0563f'));
    p.round(p.pick('#fff3d6', '#ffb067'), 512, 300, 46);
    p.hills(p.pick('#9db38b', '#1d1626'), 330, [200, 270], [420, 330], [600, 325], [820, 262]);
    p.land(p.pick('#7f9a6c', '#120e19'), [[0, 345], [1024, 345]]);
    p.strip(p.pick('#6a7078', '#23222c'), 520, 9, 345, 600);
    // Each line is 1.588 times as far from the horizon as the one before it, so a drive only shifts them along that row.
    for (let top = 22 * 1.588 ** ((p.time * 1.5) % 1 - 1); top < 270; top *= 1.588) if (top > 5) p.strip(p.pick('#ffffff', '#ffd9a0'), 13, 0.4, 330 + Math.max(top, 16), Math.min(600, 330 + Math.max(top * 1.28, 16)));
  },
  dunes(p) { p.sky(p.pick('#f6d9ae', '#1c1326'), p.pick('#fcf0dc', '#6b3f3a')); p.wave(p.pick('#e9be86', '#4b2c2e'), 350, 46, 760, 0.15); p.wave(p.pick('#dda768', '#331d22'), 430, 40, 620, 0.6); p.wave(p.pick('#c98f52', '#1d1015'), 520, 34, 900, 0.35); },
  forest(p) {
    p.sky(p.pick('#cfe6e0', '#07181a'), p.pick('#f1f6e6', '#1e4840'));
    [['#a9cbb9', '#15382f'], ['#78a88e', '#0c241f'], ['#4b7f64', '#051210']].forEach(([day, dark], row) => {
      const color = p.pick(day, dark), ground = 420 + row * 75, step = 46 + row * 22;
      p.land(color, [[0, ground], [1024, ground - 14]]);
      for (let i = 0; i <= Math.floor(1024 / step) + 1; i++) {
        const x = i * step + 26 * chance(i, row + 10), tall = 110 + 34 * row + 70 * chance(i, row + 20);
        for (let level = 0; level < 3; level++) { const top = ground + 14 - tall * (1 - level * 0.24), half = step * (0.32 + 0.14 * level); p.shape(color, [[x, top], [x + half, top + tall * 0.42], [x - half, top + tall * 0.42]]); }
      }
    });
  },
  glow(p) {
    p.box(p.colors.bg);
    for (const [x, y, strength] of [[130, 60, 0.38], [930, 560, 0.26]]) { const g = p.c.createRadialGradient(x, y, 0, x, y, 620); g.addColorStop(0, clear(p.colors.accent, strength)); g.addColorStop(1, clear(p.colors.accent, 0)); p.box(g); }
  },
  waves(p) { p.box(p.colors.bg); for (let i = 0; i < 6; i++) p.wave(mix(p.colors.bg, p.colors.accent, 0.08 + 0.055 * i), 150 + i * 78, 34, 700 + i * 60, i * 0.17); },
  facets(p) {
    p.box(p.colors.bg);
    const corner = (column, row) => { const i = row * 40 + column; return [column * 128 + 60 * (chance(i, 1) - 0.5), row * 120 + 56 * (chance(i, 2) - 0.5)]; };
    for (let row = -1; row < 6; row++) for (let column = -1; column < 9; column++) {
      const at = [corner(column, row), corner(column + 1, row), corner(column, row + 1), corner(column + 1, row + 1)];
      [[0, 1, 2], [1, 3, 2]].forEach((three, side) => { const tone = chance(row * 80 + column * 2 + side + 90, 3); p.shape(mix(p.colors.bg, tone > 0.72 ? p.colors.accent : p.colors.text, 0.02 + 0.14 * tone), three.map(n => at[n])); });
    }
  },
  carbon(p) {
    p.box(p.pick('#d5d8dc', '#0b0c0e'));
    for (let row = 0; row < 101; row++) for (let column = 0; column < 171; column++) p.box((row + column) % 4 < 2 ? p.pick('#e7e9ec', '#23262b') : p.pick('#c3c7cc', '#15171a'), column * 6 + 0.4, row * 6 + 0.4, 5.2, 5.2);
    const g = p.c.createLinearGradient(0, 0, 0, 600);
    for (const [at, color] of [[0, `rgba(255,255,255,${p.night ? 0.05 : 0.25})`], [0.5, 'rgba(128,128,128,0)'], [1, `rgba(0,0,0,${p.night ? 0.4 : 0.08})`]]) g.addColorStop(at, color);
    p.box(g);
  },
  /** A film only: a wall of books, and an open one on the table before it. */
  books(p) {
    p.box('#2b1d14');
    for (let shelf = 0; shelf < 4; shelf++) {
      const floor = 128 + shelf * 122;
      for (let x = 14, i = shelf * 60; x < 1010; i++) {
        const w = 16 + 20 * chance(i, 1), h = 78 + 26 * chance(i, 2), color = ['#7a2f2a', '#234b63', '#5b4a22', '#2f5a41', '#5a2c4a', '#8a6b3a', '#33363f'][Math.floor(chance(i, 3) * 6.99)];
        p.box(color, x, floor - h, w - 2, h);
        p.box('#d9b66a', x + 3, floor - h + 14, w - 8, 3);
        p.box('#d9b66a', x + 3, floor - 20, w - 8, 3);
        x += w;
      }
      p.box('#4a3322', 0, floor, 1024, 12);
    }
    const g = p.c.createRadialGradient(512, 330 + 8 * Math.sin(p.time), 30, 512, 330, 520);
    g.addColorStop(0, 'rgba(255,214,140,.42)'); g.addColorStop(1, 'rgba(10,6,4,.62)');
    p.box(g);
    p.shape('#6a4a2f', [[120, 600], [230, 470], [794, 470], [904, 600]]);
    p.shape('#f3ead6', [[512, 560], [512, 455], [330, 430], [290, 540]]);
    p.shape('#e8dcc2', [[512, 560], [512, 455], [694, 430], [734, 540]]);
    for (let i = 0; i < 6; i++) for (const side of [-1, 1]) p.shape('#8d8069', [[512 + side * 24, 474 + i * 13], [512 + side * (164 + i * 4), 454 + i * 15], [512 + side * (164 + i * 4), 457 + i * 15], [512 + side * 24, 477 + i * 13]]);
  },
};

export function draw(canvas, id, night, colors, time = 0) {
  const c = canvas.getContext('2d');
  c.setTransform(canvas.width / 1024, 0, 0, canvas.height / 600, 0, 0);
  PAINT[id](new Painter(c, night, colors, time));
}

const kept = new Map();
/** The address of a drawn background. */
export function picture(id, night, colors, width = 240) {
  const key = [id, night, colors.bg, colors.accent, width].join();
  if (!kept.has(key)) {
    if (kept.size > 60) kept.clear();
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = Math.round(width * 9 / 16);
    draw(canvas, id, night, colors);
    kept.set(key, canvas.toDataURL(width > 500 ? 'image/webp' : 'image/png', 0.9));
  }
  return kept.get(key);
}
