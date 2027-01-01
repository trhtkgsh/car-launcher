// An interactive copy of the launcher's screens. Nothing here reaches a real car, phone or radio.
import { ICONS } from './icons.js';
import { COLUMNS, ROWS, SMALLEST, move, resize, insert, valid, colours, sunIsUp, dates } from './rules.js';
import { Drive, kmText, timeText } from './drive.js';
import { SCENES, draw, picture } from './scenes.js';

const $ = (q, from = document) => from.querySelector(q);
const unit = $('#unit'), stage = $('#stage'), outside = $('#outside');
const esc = text => String(text ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const icon = (name, size) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"${size ? ` style="width:${size}px;height:${size}px"` : ''}>${ICONS[name]}</svg>`;
const btn = (text, name, act, kind = '', arg = '') => `<button class="btn ${kind}" data-do="${act}" data-arg="${esc(arg)}">${icon(name)}<span class="one">${esc(text)}</span></button>`;
const tile = (text, name, act, kind = '', arg = '') => `<button class="tile ${kind}" data-do="${act}" data-arg="${esc(arg)}">${icon(name)}<span class="one">${esc(text)}</span></button>`;
const only = (label, name, act, arg = '', kind = '') => `<button class="icon-btn ${kind}" aria-label="${esc(label)}" title="${esc(label)}" data-do="${act}" data-arg="${esc(arg)}">${icon(name)}</button>`;
const minutes = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

const PANELS = { map: ['מפה', 'map'], clock: ['שעון', 'clock'], media: ['וידאו ומוזיקה', 'media'], radio: ['רדיו', 'radio'], phone: ['טלפון', 'phone'], speed: ['מהירות', 'gauge'], shortcuts: ['קיצורי דרך', 'apps'] };
const PLACES = { nav: ['ניווט', 'navigation'], phone: ['טלפון', 'phone'], music: ['מוזיקה', 'song'], radio: ['רדיו', 'radio'], media: ['וידאו', 'video'], settings: ['הגדרות', 'settings'], own: ['הגדרות אפליקציה', 'gear'], apps: ['הכול', 'apps'] };
const APPS = { waze: ['Waze', 'traffic'], eq: ['אקולייזר', 'equalizer'], files: ['קבצים', 'folder'], hebrew: ['לוח עברי', 'star'], weather: ['מזג אוויר', 'sun'] };
/** Whatever can stand among the shortcuts. */
const DOORS = { ...PLACES, ...APPS };
const COLOURS = { '#f0a83a': 'ענבר', '#e0be62': 'זהב', '#ffd93b': 'צהוב', '#ff8a3d': 'כתום', '#ff7f6b': 'אלמוג', '#f0504e': 'אדום', '#ff8fb8': 'ורוד', '#e06bd6': 'מג׳נטה', '#b48cff': 'סגול', '#8088ff': 'אינדיגו', '#6f9dff': 'כחול', '#45c4f5': 'תכלת', '#4cc9b0': 'טורקיז', '#7ccf6a': 'ירוק', '#b9db4a': 'ליים', '#d9d4c8': 'חול' };
const SHELL_NAMES = { SLATE: 'אפור כחלחל', BLACK: 'שחור מלא', MIDNIGHT: 'כחול לילה', GRAPHITE: 'חום חם', FOREST: 'ירוק יער', WINE: 'בורדו' };
const CORNERS = { SHARP: ['ישרות', 6, 4], ROUND: ['מעוגלות', 20, 14], SOFT: ['רכות', 34, 26] };
const FRAMES = { NONE: 'בלי', LINE: 'קו עדין', ACCENT: 'קו צבעוני' };
const CLOCKS = { RING: 'עיגול', BAR: 'פס', HANDS: 'מחוגים' };
const SCALES = { REGULAR: 1, SMALL: 0.8, TINY: 0.64 }, DISPLAYS = { REGULAR: 'רגילה', SMALL: 'קטנה', TINY: 'זעירה' };
const LOOK = { mode: 'dark', accent: '#f0a83a', background: 'plain', opacity: 90, shell: 'SLATE', corners: 'ROUND', frame: 'NONE', clock: 'RING' };
/** A whole look by one touch. */
const SETS = {
  classic: ['קלאסי', {}], sport: ['ספורט', { accent: '#f0504e', background: 'carbon', shell: 'BLACK', corners: 'SHARP', frame: 'ACCENT', clock: 'HANDS' }], night: ['לילה', { accent: '#6f9dff', background: 'stars', shell: 'MIDNIGHT', clock: 'BAR' }],
  gold: ['זהב', { accent: '#e0be62', background: 'glow', shell: 'GRAPHITE', frame: 'LINE', clock: 'HANDS' }], forest: ['יער', { accent: '#7ccf6a', background: 'forest', shell: 'FOREST', corners: 'SOFT' }], sunset: ['שקיעה', { accent: '#ff8a3d', background: 'road', shell: 'WINE', corners: 'SOFT', clock: 'BAR' }],
  city: ['עיר', { accent: '#45c4f5', background: 'city', corners: 'SHARP', clock: 'BAR' }], clean: ['בהיר נקי', { accent: '#2f6be0', mode: 'light', frame: 'LINE' }], bright: ['בהיר ים', { accent: '#4cc9b0', background: 'sea', mode: 'light', corners: 'SOFT', clock: 'HANDS' }],
};
const setOf = id => ({ ...LOOK, ...SETS[id][1] });
const place = (id, column, row, width, height) => ({ id, column, row, width, height });
const DEFAULTS = () => ({
  columns: COLUMNS, layout: [place('map', 0, 0, 10, 10), place('clock', 10, 0, 8, 6), place('media', 18, 0, 6, 10), place('radio', 10, 6, 4, 4), place('speed', 14, 6, 4, 4), place('shortcuts', 0, 10, 24, 2)],
  look: { ...LOOK }, shortcuts: ['nav', 'phone', 'music', 'media', 'own', 'apps'], grouped: true, turns: true, display: 'REGULAR', date: { kind: 'GREGORIAN', hebrewFirst: true, beside: false }, media: 'video',
});
/** The tab of the media panel is not a part of the design. */
const USUAL = () => ({ ...DEFAULTS(), media: settings.media });
const song = (title, artist, album, folder, length, drive = 'זיכרון המכשיר') => ({ title, artist, album, folder, length, drive });
const SONGS = [
  song('שלום עליכם', 'מקהלת הדוגמה', 'ניגוני שבת', 'שבת', 214), song('לכה דודי', 'מקהלת הדוגמה', 'ניגוני שבת', 'שבת', 268), song('מנוחה ושמחה', 'מקהלת הדוגמה', 'ניגוני שבת', 'שבת', 191),
  song('ניגון לדרך', 'כינור וחליל', 'כלי זמר', 'נסיעה', 243), song('ניגון שקט', 'כינור וחליל', 'כלי זמר', 'נסיעה', 305), song('שמחת הלב', 'כינור וחליל', 'כלי זמר', 'נסיעה', 178),
  song('הדף היומי, חלק א', 'שיעורים', 'דף יומי', 'שיעורים', 1840, 'כונן USB'), song('הדף היומי, חלק ב', 'שיעורים', 'דף יומי', 'שיעורים', 1765, 'כונן USB'), song('פרשת השבוע', 'שיעורים', 'פרשה', 'שיעורים', 1510, 'כונן USB'),
];
const video = (name, folder, length, at, drive, state, film) => ({ name, folder, length, at, drive, state, film });
const VIDEOS = [
  video('שיעור בהלכה 12', 'שיעורים', 2710, 1220, 'כונן USB', 'progress', 'books'), video('טיול בגליל', 'משפחה', 640, 300, 'זיכרון המכשיר', 'progress', 'hills'), video('שיעור בהלכה 13', 'שיעורים', 2590, 0, 'כונן USB', 'new', 'books'),
  video('שיעור בהלכה 14', 'שיעורים', 2650, 0, 'כונן USB', 'new', 'books'), video('בדרך לאילת', 'משפחה', 415, 0, 'זיכרון המכשיר', 'new', 'road'), video('שקיעה בכינרת', 'משפחה', 185, 0, 'זיכרון המכשיר', 'new', 'sea'), video('שיעור בהלכה 11', 'שיעורים', 2480, 2480, 'כונן USB', 'seen', 'books'),
];
const LINES = { he: ['זוהי כתובית לדוגמה', 'הכתוביות עולות לבד, לפי שם הקובץ', 'אפשר לשנות גודל וצבע', 'ואפשר גם להזיז אותן בזמן'], en: ['These are sample subtitles', 'They load by the file name', 'Size and colour can be changed', 'And so can their timing'] };
const ASPECTS = ['התאמה למסך', 'מתיחה', 'מילוי וחיתוך', 'גודל מקורי'];
const AIR = [[88.2, ''], [91.1, 'תחנת דוגמה'], [93.0, ''], [95.0, 'קול הדרך'], [98.4, 'אחרי השקיעה'], [101.3, ''], [104.5, 'צליל נקי']];
const day = 864e5;
const DATA = () => ({
  contacts: [['אבא', '0550000101'], ['אמא', '0550000102'], ['בית', '0250000103'], ['גרר ותיקונים', '0550000104'], ['דוד', '0550000105'], ['מוסך', '0250000106'], ['משרד', '0250000107'], ['רופא משפחה', '0250000108'], ['שכן', '0550000109']].map(([name, number]) => ({ name, number })),
  favourites: ['0250000103', '0550000101', '0550000102', '0250000107'],
  log: [{ number: '0550000102', kind: 'in', at: Date.now() - 4e6 }, { number: '0250000106', kind: 'missed', at: Date.now() - 9e6 }, { number: '0250000103', kind: 'out', at: Date.now() - day }],
  stations: [{ mhz: 91.1, name: 'תחנת דוגמה' }, { mhz: 95.0, name: 'קול הדרך' }, { mhz: 104.5, name: 'צליל נקי' }],
});

// ?show=nav opens a screen directly; &bare=1 is only the unit's own screen, as for the site's pictures.
const asked = new URLSearchParams(location.search), bare = asked.has('bare');
/** For someone who sits beside the driver: whether the check works, whether the other apps hear of a car that stands, and which of them hear the truth. */
const passenger = { check: 'WORKS', others: false, exempt: [] };
let settings = (bare ? null : load()) ?? DEFAULTS();
let data = DATA();
let page = 'home', history = [], call = null, usb = false, scanning = false;
const ui = { tab: 'fav', typed: '', missed: false, find: '', contact: null, station: null, where: '', quick: null, mediaTab: 'progress', kind: 'video', grid: false, mediaFind: null, music: 'folders', inside: null, part: 'panels', chosen: null, message: null, loud: false, picked: {}, app: '', from: 'home', looked: false, arranging: false, asking: false, menu: false };
const radio = { on: false, mhz: 91.1 };
const player = { list: [], i: -1, at: 0, playing: false, shuffle: false, repeat: 'off' };
/** The open video, and what the owner chose in the player. */
const film = { i: -1, playing: false, small: false, x: 0, y: 0, library: true, controls: 0, locked: false, sheet: null, speed: 1, aspect: 0, texts: 'he', size: 100, colour: '#ffffff', sound: 0, volume: 100, repeat: 'off', leaving: 'sound', told: null };
/** The maps and the launcher itself: what is installed, and what the search for something newer is doing. */
const roads = { map: true, picture: '21.12.2026', nav: '21.12.2026', state: 'idle', percent: 0, timer: 0, app: 'idle' }, NEWER = '24.12.2026';
/** The launcher's own list of what is new, from the version that is shown here and back. */
let news = [];
/** The other navigation app. Open, it lies on the panel of the map, or on the whole screen where the panel is too small. */
const waze = { open: false, target: null };
const volume = { level: 14, max: 40, muted: false };
const drive = new Drive(() => paint());
drive.turns = settings.turns;
drive.progressed = () => { for (const [q, html] of [['#guide', guideCard], ['#left', leftCard], ['#nextturn', nextTurn], ['#trip', tripCard]]) { const e = $(q); if (e) put(e, html()); } };

/** Settings of an earlier version: its grid was twice as coarse, and it had less to choose from. */
function load() {
  try {
    const kept = JSON.parse(localStorage.getItem('car-demo-9')), usual = DEFAULTS();
    if (!kept) return null;
    const layout = (kept.columns ? kept.layout : kept.layout.map(p => place(p.id, p.column * 2, p.row * 2, p.width * 2, p.height * 2))).filter(p => PANELS[p.id]);
    // The way to the settings is always there. It took the place of the way to the editing screen.
    const whole = !valid(layout) ? usual.layout : layout.some(p => p.id === 'shortcuts') ? layout : insert(layout, usual.layout.find(p => p.id === 'shortcuts')) ?? usual.layout;
    const shortcuts = kept.shortcuts.map(id => id === 'edit' ? 'own' : id).filter(id => DOORS[id]);
    Object.assign(passenger, kept.passenger);
    return { ...usual, layout: whole, look: { ...usual.look, ...kept.look }, shortcuts: shortcuts.includes('own') ? shortcuts : [...shortcuts, 'own'], grouped: kept.grouped ?? true, turns: kept.turns ?? true, display: SCALES[kept.display] ? kept.display : 'REGULAR', date: { ...usual.date, ...kept.date }, media: kept.media === 'audio' ? 'audio' : 'video' };
  } catch { return null; }
}
function save() { if (bare) return; try { localStorage.setItem('car-demo-9', JSON.stringify({ ...settings, passenger: { ...passenger, check: passenger.check === 'OFF' ? 'OFF' : 'WORKS' } })); } catch { /* A private window keeps nothing. */ } }
const put = (e, html) => { if (e.shown !== html) { e.innerHTML = html; e.shown = html; } };
const dark = () => settings.look.mode === 'auto' ? !sunIsUp(Date.now(), 31.8, 35.2) : settings.look.mode === 'dark';
const moving = () => drive.speed >= 8;
/** Whether what is not for a driver waits now. */
const driving = () => moving() && passenger.check === 'WORKS';
/** The speed that the other apps are told. */
const told = app => !drive.live ? '–' : passenger.others && passenger.check !== 'WORKS' && !passenger.exempt.includes(app) ? 0 : Math.round(drive.shown);
const notDriver = (kind = 'in') => btn('אני לא הנהג', 'passenger', 'passenger', kind);
const person = number => data.contacts.find(c => c.number === number);
const title = number => person(number)?.name ?? number;
const songs = () => SONGS.filter(s => usb || s.drive !== 'כונן USB');
const now = () => player.list[player.i];
const shownFilm = () => VIDEOS[film.i];
const reachable = v => usb || v.drive !== 'כונן USB';

// ---- Drawing

function turnSvg(step, size) {
  if (step.turn === 'ARRIVE') return `<span class="accent">${icon('flag', size)}</span>`;
  const line = 'fill="none" stroke="var(--accent)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"';
  const wrap = inner => `<svg viewBox="0 0 24 24" width="${size}" height="${size}" style="flex:none" ${line} aria-hidden="true">${inner}</svg>`;
  const head = (x, y, a) => `<path d="M${x - 4.2},${y + 4.2}L${x},${y}L${x + 4.2},${y + 4.2}" transform="rotate(${a} ${x} ${y})"/>`;
  if (step.turn === 'ROUNDABOUT') return wrap(`<circle cx="12" cy="10.5" r="8.5"/><path d="M12,19v4"/><text x="12" y="14.2" font-size="10" font-weight="600" text-anchor="middle" fill="var(--accent)" stroke="none">${step.exit}</text>`);
  if (step.turn === 'U_TURN') return wrap('<path d="M17,21V9C17,1.5 7,1.5 7,9V16"/>' + head(7, 17, 180));
  const angle = { KEEP_RIGHT: 35, RIGHT: 90, SHARP_RIGHT: 135, KEEP_LEFT: -35, LEFT: -90, SHARP_LEFT: -135 }[step.turn] ?? 0;
  const x = angle > 0 ? 7 : angle < 0 ? 17 : 12, y = angle ? 11 : 12, l = angle ? 11 : 9.5, r = angle * Math.PI / 180;
  const tx = x + l * Math.sin(r), ty = y - l * Math.cos(r);
  return wrap(`<path d="M${x},21.5V${y}L${tx.toFixed(2)},${ty.toFixed(2)}"/>` + head(+tx.toFixed(2), +ty.toFixed(2), angle));
}

// ---- The panels. Each is drawn for the size it has, and what does not fit is left out, as in the launcher.

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const pen = document.createElement('canvas').getContext('2d');
const wide = (text, size) => { pen.font = `${size}px Roboto,"Segoe UI",Arial,sans-serif`; return pen.measureText(text).width; };
/** One line that gets smaller until it fits, and only then is cut. */
const fitted = (text, room, size = 24) => `<span class="one" style="max-width:100%;font-size:${clamp(size * room / (wide(text, size) + 1), 11, size).toFixed(1)}px">${esc(text)}</span>`;
/** What is left of a panel that has no room for more: its icon, and one line beside it or under it where that fits. */
function small(w, h, name, text, act, arg = '', kind = 'accent') {
  const row = w >= 120 && w >= h * 1.6, named = row || h >= 84 && w >= 64, size = row ? clamp(h - 8, 20, 40) : named ? 40 : clamp(Math.min(w, h) - 10, 18, 48);
  return `<button class="less ${row ? 'beside' : ''}" data-do="${act}" data-arg="${esc(arg)}" aria-label="${esc(text)}"><span class="${kind}">${icon(name, size)}</span>${named ? fitted(text, row ? w - size - 30 : w - 12) : ''}</button>`;
}
const key = (label, name, act, arg = '', more = '', kind = '') => `<button class="key ${kind}" ${more} aria-label="${label}" title="${label}" data-do="${act}" data-arg="${esc(arg)}">${icon(name)}</button>`;
const progress = part => `<span class="bar" dir="ltr" style="width:100%"><i style="width:${part * 100}%"></i></span>`;

const evening = () => { const t = new Date(); return t.getHours() >= 12 && !sunIsUp(t.getTime(), 31.8, 35.2); };
const shownDates = () => dates(new Date(), evening(), settings.date);
/** Within `room`, each as long as fits: without the year or the day of the week, and then smaller. */
function dateLines(all, beside, size, room, more = '') {
  const taken = i => { const each = all.map(d => wide(d[i], size)); return beside ? each.reduce((a, b) => a + b) + (each.length - 1) * 20 : Math.max(...each); };
  const i = taken(0) <= room ? 0 : 1, height = i ? size * clamp(room / taken(1), Math.min(1, 11 / size), 1) : size;
  return `<span class="dates muted ${beside ? 'beside' : ''}" style="font-size:${height.toFixed(1)}px;${more}">${all.map(d => `<span>${d[i]}</span>`).join(beside ? '<i></i>' : '')}</span>`;
}
const seconds = high => `<div class="seconds" dir="ltr" style="height:${high}px"><i style="--high:${high}px"></i></div>`;
/** Too low for a round clock and for a date under the time. */
const flat = (w, h) => h < 130 && w >= h * 1.9;
const roundClock = (w, h) => settings.look.clock !== 'BAR' && !flat(w, h);
const CLOCK_FACES = {
  FLAT(w, h, all) {
    const bar = settings.look.clock === 'BAR' && h >= 70, high = h - (bar ? 22 : 4), left = w - high * 1.75 - 36;
    return `<div class="clock line" style="padding:2px 12px"><div class="t row"><b data-time style="font-size:${high * 0.66}px"></b>${left >= 84 ? dateLines(all, false, clamp(high / (all.length > 1 ? 3.2 : 2.6), 12, 28), left) : ''}</div>${bar ? `<div style="padding-bottom:8px">${seconds(8)}</div>` : ''}</div>`;
  },
  RING(w, h, all, beside) {
    const d = Math.min(w, h), two = all.length > 1 && !beside;
    return `<div class="clock"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" fill="none" stroke="var(--track)" stroke-width="3"/><path class="arc" fill="none" stroke="var(--accent)" stroke-width="3"/><circle class="dot" r="2.7" fill="var(--text)"/></svg><div class="t"><b data-time style="font-size:${d * (two ? 0.27 : 0.3)}px"></b>${d >= 140 ? dateLines(all, beside, clamp(d * (two ? 0.072 : 0.08), 12, 28), d * (two ? 0.64 : 0.72)) : ''}</div></div>`;
  },
  BAR(w, h, all, beside) {
    const low = h < 140, side = w < 84 ? 6 : low || w < 170 ? 10 : 20, room = w - side * 2;
    // In a narrow and high panel the minutes stand under the hours, and so all four digits are twice as large.
    const tower = room < 90 && h >= w * 1.5, apart = beside && room >= 230, dated = !low && room >= 60, two = all.length > 1 && !apart, date = clamp(h * 0.08, 15, 28);
    const left = h - (low ? 28 : 48) - (dated ? date * (two ? 2.6 : 1.3) : 0), size = tower ? Math.min(room * 0.8, left / 2.3) : Math.min(room * 0.38, left / 1.15, h * 0.48);
    return `<div class="clock line" style="padding:${low ? 8 : 14}px ${side}px"><div class="t" style="gap:0">${(tower ? ['0', '1'] : ['']).map(part => `<b data-time="${part}" style="font-size:${size}px;line-height:1.1"></b>`).join('')}${dated ? dateLines(all, apart, date, room) : ''}</div>${seconds(low || side < 10 ? 8 : 14)}</div>`;
  },
  HANDS(w, h, all, beside) {
    const d = Math.min(w, h), size = clamp(d * 0.064, 12, 24), at = y => `position:absolute;top:${(0.5 + y) * 100}%;left:50%;transform:translate(-50%,-50%)`;
    // One date over the middle and the other under it, as on a watch.
    const dated = d < 170 ? '' : all.length === 1 || beside ? dateLines(all, beside, size, d * 0.5, at(0.17)) : all.map((date, i) => dateLines([date], false, size, d * 0.46, at(i ? 0.17 : -0.17))).join('');
    return `<div class="clock"><svg viewBox="-50 -50 100 100" aria-hidden="true">${Array.from({ length: 60 }, (_, i) => `<path d="M0,-47.500V${i % 5 ? -45.5 : -43.5}" transform="rotate(${i * 6})" stroke="var(--${i % 5 ? 'track' : 'accent'})" stroke-width="${i % 5 ? 0.6 : 1.1}" stroke-linecap="round"/>`).join('')}${d < 110 ? '' : Array.from({ length: 12 }, (_, i) => { const a = (i + 1) * Math.PI / 6; return `<text x="${36.5 * Math.sin(a)}" y="${3.6 - 36.5 * Math.cos(a)}" font-size="10" font-weight="500" text-anchor="middle" fill="var(--text)">${i + 1}</text>`; }).join('')}</svg>${dated}<svg viewBox="-50 -50 100 100" aria-hidden="true"><g stroke-linecap="round"><path class="hour" d="M0,5V-23" stroke="var(--text)" stroke-width="2.800"/><path class="minute" d="M0,5V-34" stroke="var(--text)" stroke-width="1.900"/><path class="second" d="M0,5V-40" stroke="var(--accent)" stroke-width="0.800"/></g><circle r="2.300" fill="var(--accent)"/></svg></div>`;
  },
};

/** How loud the car plays. Quieter on the left, louder on the right, and a bar between them where it fits. */
function volumeRow(w, h) {
  const size = clamp(h - 10, 18, 32), k = Math.min(w / 4, 64), off = volume.muted || !volume.level;
  const one = (label, name, act, arg, width, kind = '', id = '') => `<button ${id} class="key ${kind}" style="flex:${width ? `none;width:${width}px` : 1}" aria-label="${label}" title="${label}" data-do="${act}" data-arg="${arg}">${icon(name, size)}</button>`;
  const speaker = width => one(volume.muted ? 'ביטול ההשתקה' : 'השתקה', off ? 'volume_off' : 'volume', 'silence', '', width, volume.muted ? 'muted' : 'accent', 'id="speaker"');
  const less = width => one('חלש יותר', 'minus', 'volume', -1, width), more = width => one('חזק יותר', 'plus', 'volume', 1, width);
  return `<div class="keyrow volume" dir="ltr">${w < 150 ? less() + (w >= 100 ? speaker() : '') + more() : `${w >= 230 ? speaker(k * 0.8) : ''}${less(k * 0.9)}<input id="volume" type="range" min="0" max="${volume.max}" value="${volume.muted ? 0 : volume.level}" aria-label="עוצמת השמע">${more(k * 0.9)}`}</div>`;
}
const about = v => v.at ? `המשך מ־${minutes(v.at)}` : 'סרטון חדש';
/** What is offered to go on with, but [open]. */
const offered = open => VIDEOS.find(x => x !== open && x.state === 'progress' && reachable(x)) ?? VIDEOS.find(x => x !== open && x.state === 'new' && reachable(x));
const still = v => `<img src="${picture(v.film, false, HUES)}" alt="">`;
const playWith = v => `data-do="play-video" data-arg="${VIDEOS.indexOf(v)}"`;
/** The file to go on with, in one row. */
const offer = (v, w, h, act) => `<button class="offer" style="flex:none;height:${h}px" ${act}>${w >= 230 ? `<span class="shot" style="height:${clamp(h - 12, 24, 56)}px">${v.film ? still(v) : ''}<span>${icon('play', 26)}</span></span>` : `<span class="accent">${icon('play', 28)}</span>`}<span class="grow">${fitted(v.name ?? v.title, w - (w >= 230 ? 40 + clamp(h - 12, 24, 56) * 1.4 : 68))}${h >= 72 ? `<span class="muted one" style="display:block">${v.film ? about(v) : v.artist}</span>` : ''}</span></button>`;
/** What played when the panel was last drawn, so that only something that begins brings its tab up. */
let heard = null;
/** The chosen tab is one surface with what is under it, and the others lie lower. */
function mediaTabs(w, h, chosen, plays) {
  const fresh = VIDEOS.filter(x => x.state === 'new' && reachable(x)).length, wide_ = w >= 260, each = (w - 3) / 2.6 - 48;
  const tab = (kind, name, picture_, count) => `<button role="tab" aria-selected="${kind === chosen}" class="${kind === chosen ? 'on' : ''}" data-do="media-side" data-arg="${kind}" aria-label="${name}${count ? `, ${count} חדשים` : ''}${kind === plays ? ', מתנגן עכשיו' : ''}">${icon(picture_, 28)}${wide_ ? fitted(name, each - (count ? 18 : 0)) + (count ? `<small>${count}</small>` : '') : ''}${kind === plays ? '<i></i>' : ''}</button>`;
  return `<div class="tabs2" role="tablist" style="height:${h}px">${tab('video', 'וידאו', 'video', fresh)}${tab('audio', 'מוזיקה', 'song', 0)}${key(chosen === 'video' ? 'תיקיות הווידאו' : 'תיקיות המוזיקה', 'folder', 'media-folders', chosen, wide_ ? 'style="flex:.6"' : '')}</div>`;
}
/** Which rows the bottom of the panel has: in a wide one the volume stands beside the buttons, and in a low one a button opens it. */
function mediaRows(w, h) {
  const together = w >= 500, own = h >= 320 && !together, placed = h >= (together ? 280 : 400), row = Math.min(76, h * (own ? 0.2 : 0.34));
  return { together, own, placed, row, bottom: row * (own ? 2 : 1) + (placed ? 52 : 0) };
}
const mediaFiles = kind => kind === 'video' ? VIDEOS.filter(reachable) : songs();
function mediaFace(w, h) {
  const v = shownFilm(), s = now(), high = part => `style="flex:none;height:${part}px"`, plays = v && film.playing ? 'video' : s && player.playing ? 'audio' : null;
  if (plays && plays !== heard) settings.media = plays;
  heard = plays;
  const tiny = h < 140 || w < 110;
  // An open video that is paused gives way to a song that plays.
  const kind = !tiny ? settings.media : v && plays !== 'audio' ? 'video' : 'audio';
  const main = kind === 'video'
    ? v && { title: v.name, line: v.folder, playing: film.playing, open: 'data-do="open-video"', keys: ['video-previous', 'panel-video', 'video-next'], art: still(v) }
    : s && { title: s.title, line: s.artist, playing: player.playing, open: 'data-do="go" data-arg="music"', keys: ['previous', 'toggle', 'next'], art: icon('song', 60) };
  const waits = kind === 'audio' && !tiny ? null : offered(v);
  const back = () => key('הקודם', 'step_back', main.keys[0]), next = () => key('הבא', 'step_forward', main.keys[2]), play = () => key(main.playing ? 'השהיה' : 'ניגון', main.playing ? 'pause' : 'play', main.keys[1], '', '', 'main');
  const loudKey = (more = '') => key('עוצמת השמע', 'volume', 'loud', '', more);
  if (tiny) {
    if (ui.loud) return volumeRow(w, h);
    const k = Math.min(76, h * 1.4), sound = w >= k + 150, rest = w - (sound ? k : 0), one = `style="flex:none;width:${k}px"`;
    let inner;
    if (!main) inner = small(rest, h, waits ? 'play' : 'media', waits?.name ?? PANELS.media[0], ...waits ? ['play-video', VIDEOS.indexOf(waits)] : ['go', 'media']);
    else if (h >= 84 && w < k + 110) return `<div class="column"><div style="height:${h / 2}px">${small(w, h / 2, 'song', main.title, ...kind === 'video' ? ['open-video'] : ['go', 'music'])}</div><div class="keyrow">${play()}</div></div>`;
    else {
      const count = rest < k * 2 ? 1 : rest < k * 3 + 120 ? 2 : 3, names = rest - k * count >= 60, side = names ? one : '';
      inner = `<div class="keyrow" dir="ltr">${count === 3 ? key('הקודם', 'step_back', main.keys[0], '', side) : ''}${key(main.playing ? 'השהיה' : 'ניגון', main.playing ? 'pause' : 'play', main.keys[1], '', side, 'main')}${count > 1 ? key('הבא', 'step_forward', main.keys[2], '', side) : ''}${names ? `<button class="names" dir="rtl" ${main.open}>${fitted(main.title, rest - k * count - 24)}${h >= 72 ? `<span class="muted one">${main.line}</span>` : ''}</button>` : ''}</div>`;
    }
    return `<div class="keyrow" dir="ltr"><div dir="rtl" style="width:${rest}px;height:100%">${inner}</div>${sound ? loudKey(one) : ''}</div>`;
  }
  const { together, own, placed, row, bottom } = mediaRows(w, h), room = h - row - bottom, tabs = mediaTabs(w, row, kind, plays);
  // Where nothing is open, back and forward look for another file, and only the button of playing starts it.
  const all = mediaFiles(kind), found = all[ui.picked[kind]] ?? waits, playIt = found && (kind === 'video' ? playWith(found) : `data-do="panel-song" data-arg="${SONGS.indexOf(found)}"`);
  let face;
  if (!main) {
    const choose = kind === 'video' ? ['video', 'בחירת סרטון', 'go', 'media'] : ['song', 'בחירת שיר', 'go', 'music'];
    face = !found ? small(w, room, ...choose) : room < 180 ? offer(found, w, room, playIt)
      : `<button class="wait" ${playIt}><span class="shot" style="height:${Math.min((w - 28) * 9 / 16, room - 112)}px">${found.film ? still(found) : ''}<span>${icon('play', 26)}</span></span><span class="one">${found.name ?? found.title}</span><span class="muted one">${found.film ? about(found) : found.artist}</span></button>`;
  } else {
    const art = clamp(room - 12, 24, 72), names = `${fitted(main.title, w - (room >= 180 || w < 230 ? 28 : 28 + 14 + art))}${room >= 72 ? `<span class="muted one">${main.line}</span>` : ''}`;
    face = room >= 180 ? `<button class="playing" ${main.open}><span class="art" style="--art:${room - 120}px">${main.art}</span>${names}</button>`
      : `<button class="playing beside" style="padding:${room < 96 ? 4 : 14}px 14px" ${main.open}>${w >= 230 ? `<span class="art" style="--art:${art}px">${main.art.replaceAll('60px', `${art / 2}px`)}</span>` : ''}<span class="names">${names}</span></button>`;
  }
  // The bottom is the same on both tabs, whether something plays or not. What cannot be done stays in its place, dimmed.
  const beside = !own && !together, row_ = main && kind === 'video' ? VIDEOS.filter(x => x.folder === v.folder) : null, can = by => main ? !row_ || row_.at(by > 0 ? -1 : 0) !== v : all.length > 0;
  const step = (label, name, i, by) => key(label, name, main ? main.keys[i] : 'media-look', by, can(by) ? '' : 'disabled');
  const start_ = main ? play() : `<button class="key main" aria-label="ניגון" title="ניגון" ${playIt || (all.length ? `data-do="panel-song" data-arg="${SONGS.indexOf(all[0])}"` : 'disabled')}>${icon('play')}</button>`;
  const keys = ui.loud && beside ? volumeRow(w, row) : `<div class="keyrow" dir="ltr">${!beside || w >= 190 ? step('הקודם', 'step_back', 0, -1) : ''}${start_}${step('הבא', 'step_forward', 2, 1)}${beside ? loudKey() : ''}${together ? `<div style="flex:none;width:${w * 0.54}px">${volumeRow(w * 0.54, row)}</div>` : ''}</div>`;
  const file = main ? kind === 'video' ? v : s : found, at = main && kind === 'audio' ? player.at : file?.at ?? 0, length = file?.length ?? 0, time = (id, t) => w >= 230 ? `<span ${id}>${length ? minutes(t) : '–'}</span>` : '';
  const where = placed ? `<div class="place" dir="ltr">${time('id="placed"', at)}${main ? `<input id="place" type="range" min="0" max="${length}" value="${at}" aria-label="המקום בקובץ">` : `<div>${progress(length ? at / length : 0)}</div>`}${time('', length)}</div>` : '';
  return `<div class="column">${tabs}<div style="flex:1;min-height:0;display:flex;flex-direction:column">${face}</div><div class="lit" ${high(bottom)}>${where}<div style="height:${row}px">${keys}</div>${own ? `<div style="height:${row}px">${volumeRow(w, row)}</div>` : ''}</div></div>`;
}

const busy = text => `<span class="row busy"><span class="spinning accent">${icon('refresh')}</span>${text}</span>`;
/** One touch brings the whole country. The other way opens the screen of the maps, for a file on a drive. */
function noMap(w, h, low) {
  const s = roads.state, comes = s === 'check' || s === 'load';
  if (low) return s === 'load' ? small(w, h, 'download', roads.percent + '%', 'maps').replace('class="one"', 'class="one" data-percent') : s === 'check' ? small(w, h, 'download', 'בודק…', 'maps') : small(w, h, 'download', 'הורדת המפות', 'map-fetch');
  const get = kind => btn('הורדת המפות', 'download', 'map-fetch', 'primary ' + kind), file = kind => btn('מקובץ', 'drive', 'maps', 'in ' + kind);
  return `<div class="stack" style="gap:20px;padding:24px">${comes ? `<span class="big">המפות יורדות</span>${s === 'check' ? busy('בודק…') : `${progress(roads.percent / 100).replace('<i', '<i data-percentbar')}<span class="muted" data-percent>${roads.percent}%</span>`}${btn('ביטול', 'close', 'map-cancel', 'in')}`
    : `<span class="big">אין עדיין מפה</span>${h >= 300 ? '<span class="muted">מפת כל הארץ, כ־240 מ"ב. צריך Wi-Fi או שיתוף מהטלפון.</span>' : ''}${w >= 480 ? `<div class="row">${get('')}${file('')}</div>` : h >= 420 ? `<div style="display:flex;flex-direction:column;gap:12px">${get('wide')}${file('wide')}</div>` : get('')}`}</div>`;
}
/** The size left for the next turn, and whether there is room to tell of the reception. */
let turnRoom = [400, 90, true];

const FACES = {
  map(w, h) {
    const on = drive.nav.stage === 'DRIVING', low = w < 230 || h < 180, whole = h < 290 || w < 180, least = Math.min(w, h);
    if (waze.open && least >= 90) return least >= 300 && page === 'home' ? wazeFace() : small(w, h, 'traffic', 'Waze', 'waze');
    // A map of the size of a stamp shows nothing.
    if (least < 90) { turnRoom = [w, h]; return on ? `<div id="nextturn" style="height:100%">${nextTurn()}</div>` : small(w, h, 'navigation', 'פתח ניווט', 'go', 'nav'); }
    if (!roads.map) return noMap(w, h, low);
    const tall = h >= 300, beside = low ? 12 : tall ? 108 : 192;
    turnRoom = [w - beside, h < 200 ? 60 : 90, !low && h >= 240 && w >= 290];
    const trip = on && w >= 280 && h >= 260 ? `<button class="card trip grow" id="trip" data-do="go" data-arg="nav" aria-label="נתוני הנסיעה">${tripCard()}</button>` : !on && !whole ? btn('פתח ניווט', 'navigation', 'go', 'primary grow', 'nav') : '';
    const other = whole || w < 280 ? '' : w < 440 || on ? only('Waze', 'traffic', 'waze', '', 'solid') : btn('Waze', 'traffic', 'waze');
    return `<div class="map" data-map="panel" style="--car:${least < 160 ? 48 : 84}px"></div>${whole ? '<button class="whole" data-do="go" data-arg="nav" aria-label="פתח ניווט"></button>' : ''}<div class="over ${low ? 'low' : ''} ${whole ? 'through' : ''}"><div class="row" style="gap:8px;align-items:flex-start"><div class="grow" id="nextturn">${nextTurn()}</div>${low ? '' : `<div style="display:flex;gap:8px;flex-direction:${tall ? 'column' : 'row'}">${compass()}${only(ui.menu ? 'סגירת התפריט' : 'כל כפתורי הניווט', ui.menu ? 'close' : 'more', 'menu', '', 'solid')}</div>`}</div><div>${low ? '' : `<div class="credit one">© OpenStreetMap, המפה מתאריך ${roads.picture}</div>`}<div class="row" style="gap:8px;align-items:flex-end">${trip}${other}</div></div></div>${ui.menu && !low && page === 'home' ? navMenu(w - beside - 12, on && tall) : ''}`;
  },
  clock(w, h) { return CLOCK_FACES[flat(w, h) ? 'FLAT' : settings.look.clock](w, h, shownDates(), settings.date.beside); },
  speed(w, h) {
    const side = Math.min(w, h);
    // Too low for a ring: the number alone, with the unit beside it.
    if (w >= h * 1.7 && side < 150) return `<div class="gauge row" style="justify-content:center;gap:${side * 0.14}px"><b style="font-size:${side * 0.62}px"></b>${side >= 64 ? '<span class="muted"></span>' : ''}</div>`;
    return `<div style="height:100%;padding:${side < 120 ? 4 : 10}px"><div class="gauge"><svg viewBox="0 0 100 100" aria-hidden="true"><path d="M18.9,81.1A44,44 0 1 1 81.1,81.1" fill="none" stroke="var(--track)" stroke-width="5" stroke-linecap="round"/><path class="arc" d="M18.9,81.1A44,44 0 1 1 81.1,81.1" pathLength="100" fill="none" stroke="var(--accent)" stroke-width="5" stroke-linecap="round" stroke-dasharray="0 200"/></svg><div class="t"><b style="font-size:${side * 0.36}px"></b>${side >= 150 ? '<span class="muted"></span>' : ''}</div></div></div>`;
  },
  media: mediaFace,
  radio(w, h) {
    const name = stationName(), fm = `FM ${radio.mhz.toFixed(1)}`, kind = radio.on ? 'accent' : 'muted', open = ['radio', name, 'go', 'radio', kind];
    const back = more => key('התחנה הקודמת', 'step_back', 'station', '-1', more), next = more => key('התחנה הבאה', 'step_forward', 'station', '1', more);
    if (h < 140 || w < 110) {
      const k = Math.min(76, h * 1.3), one = `style="flex:none;width:${k}px"`;
      if (w < k * 2 + 90) return small(w, h, ...open);
      return `<div class="keyrow" dir="ltr">${radio.on ? back(one) : key('הפעלה', 'play', 'radio-on', '', one)}<div dir="rtl" class="grow" style="height:100%">${small(w - k * (radio.on ? 2 : 1), h, ...open)}</div>${radio.on ? next(one) : ''}</div>`;
    }
    const foot = Math.min(76, h * 0.42);
    return `<div class="column"><button class="playing" style="padding:4px 12px" data-do="go" data-arg="radio">${h < 190 ? '' : `<span class="${kind}" style="display:flex">${icon('radio')}</span>`}<span class="one">${esc(name)}</span>${name === fm ? '' : `<span class="muted">${fm}</span>`}</button><div class="keyrow ways" dir="ltr" style="flex:none;height:${foot}px">${radio.on ? back() + next() : `<button data-do="radio-on" dir="rtl">${icon('play')}<span>הפעלה</span></button>`}</div></div>`;
  },
  phone(w, h) {
    const row = Math.min(76, h / 2), call_ = (number, inner) => `<button class="entry" data-do="dial" data-arg="${number}"><span class="accent">${icon('phone')}</span><span class="one">${inner}</span></button>`;
    // Too low for two rows: the first favourites beside each other, and then the way to the rest.
    if (row < 56 || w < 110) {
      const beside_ = data.favourites.slice(0, Math.max(0, Math.floor((w - 76) / 150)));
      if (!beside_.length) return small(w, h, 'phone', 'טלפון', 'go', 'phone');
      return `<div class="keyrow">${beside_.map(n => `<div class="grow" style="height:100%">${small((w - 76) / beside_.length, h, 'phone', title(n), 'dial', n)}</div>`).join('')}${key('חייגן', 'keypad', 'dialler', '', 'style="flex:none;width:76px"')}</div>`;
    }
    const lines = data.favourites.slice(0, Math.floor((h - row) / row));
    return `<div class="column">${lines.length ? lines.map(n => call_(n, esc(title(n)))).join('') : `<div class="grow">${small(w, h - row, 'phone', 'טלפון', 'go', 'phone')}</div>`}<div class="keyrow ways" style="flex:none;height:${row}px"><button data-do="dialler">${icon('keypad')}${fitted('חייגן', w - 82)}</button></div></div>`;
  },
  shortcuts(w, h) {
    // In a low or a narrow panel the icons stand without their names, and closer.
    const named = h >= 72 && w >= 72, rows = Math.max(1, Math.floor(h / (named ? 80 : 52))), columns = Math.max(1, Math.floor(w / (named ? 96 : 52)));
    const all = lines(fitting(arranged(), rows * columns), rows, columns), each = Math.max(...all.map(l => l.length)), size = Math.max(16, Math.min(w / each - 8, h / rows - 8, 46));
    const one = id => `<button data-do="go" data-arg="${id}" aria-label="${DOORS[id][0]}"><span class="accent">${icon(DOORS[id][1], size)}</span>${named ? fitted(DOORS[id][0], w / each - 8) : ''}</button>`;
    // A line parts the places from the apps, whether they share a row or not.
    const parted = (id, before) => settings.grouped && before && !APPS[before] && APPS[id];
    return `<div class="short">${all.map((line, i) => `${parted(line[0], all[i - 1]?.at(-1)) ? '<hr>' : ''}<div>${line.map((id, n) => (parted(id, line[n - 1]) ? '<u></u>' : '') + one(id)).join('')}${'<i></i>'.repeat(each - line.length)}</div>`).join('')}</div>`;
  },
};
/** The chosen shortcuts from first to last. When they are grouped, the apps come after the places. */
const arranged = () => settings.grouped ? [...settings.shortcuts.filter(id => !APPS[id]), ...settings.shortcuts.filter(id => APPS[id])] : settings.shortcuts;
/** The rows of the panel. The places and the apps get rows of their own where there is room for that; the icons stay as large as they can. */
function lines(shown, rows, columns) {
  const cut = (all, n) => Array.from({ length: Math.ceil(all.length / n) }, (_, i) => all.slice(i * n, i * n + n)), places = shown.filter(id => !APPS[id]), apps = shown.filter(id => APPS[id]);
  if (settings.grouped && places.length && apps.length) for (let n = 1; n <= columns; n++) { const apart = [...cut(places, n), ...cut(apps, n)]; if (apart.length <= rows) return apart; }
  return cut(shown, clamp(Math.ceil(shown.length / rows), 1, columns));
}
/** Where there is room for only some of them: the way to the settings, the way to everything, and then the first ones. */
function fitting(all, room) {
  if (all.length <= room) return all;
  const kept = [...new Set(['own', 'apps', ...all])].slice(0, room);
  return (all.includes('apps') ? all : [...all, 'apps']).filter(id => kept.includes(id));
}

/** The buttons of the navigation screen that mean something now, over the map panel. What needs room opens there. */
function navMenu(w, below) {
  const n = drive.nav, t = n.target, B = [], add = (text, name, act, arg = '', kind = 'in') => B.push(tile(text, name, act, kind, arg));
  if (n.stage === 'DRIVING') { add(n.sound ? 'הקראה פועלת' : 'מושתק', n.sound ? 'volume' : 'volume_off', 'sound'); add('סיום', 'close', 'menu-do', 'nav-stop'); }
  else if (n.stage === 'ARRIVED') add('סגירה', 'done', 'menu-do', 'nav-stop');
  else if (n.stage !== 'IDLE') { add('התחל', 'navigation', 'menu-do', 'nav-go'); add('ביטול', 'close', 'menu-do', 'nav-stop'); add('שמור כבית', 'home', 'keep', 'home', n.home === t ? 'on' : 'in'); add('שמור כעבודה', 'work', 'keep', 'work', n.work === t ? 'on' : 'in'); }
  else {
    add('לאן?', 'search', 'go', 'nav');
    if (n.home) add('הביתה', 'home', 'menu-plan', drive.places.indexOf(n.home)); if (n.work) add('לעבודה', 'work', 'menu-plan', drive.places.indexOf(n.work));
    add('תדלוק', 'fuel', 'menu-quick', 'FUEL'); add('חניה', 'parking', 'menu-quick', 'PARKING'); add('בתי כנסת', 'synagogue', 'menu-quick', 'SYNAGOGUE'); add('מפות', 'download', 'maps'); add('אפליקציה אחרת', 'apps', 'elsewhere', 'ניווט אחר');
  }
  add('Waze', 'traffic', 'waze'); if (ui.log) add('סימון תקלה בלוג', 'flag', 'menu-do', 'mark');
  return `<div class="scrim" data-do="menu"></div><div class="nav-menu scroll" style="width:${w}px;${below ? 'top:110px;max-height:calc(100% - 122px);' : ''}grid-template-columns:repeat(${Math.max(1, Math.min(4, Math.floor(w / 120)))},1fr)">${B.join('')}</div>`;
}
const compass = () => `<button class="icon-btn solid" data-do="turns" aria-label="${drive.turns ? 'הצפון למעלה' : 'המפה מסתובבת עם הרכב'}" title="${drive.turns ? 'הצפון למעלה' : 'המפה מסתובבת עם הרכב'}"><span id="needle" class="${drive.turns ? 'accent' : ''}" style="display:flex">${icon('compass')}</span></button>`;
/** The turn and the way to it come first, and the name of the road only where it fits. */
function nextTurn() {
  const p = drive.nav.progress, [w, h, tagged] = turnRoom, dim = drive.live ? '' : ' muted';
  if (drive.nav.stage !== 'DRIVING' || !p) return tagged ? `<span class="tag">${icon('position')}<span>${drive.live ? 'המיקום שלי' : 'אין קליטת GPS'}</span></span>` : '';
  if (w < 200 || h < 72) { const row = w >= h * 1.4, size = clamp(Math.min(w, h) - 10, 20, 48); return `<button class="turning ${row ? 'beside' : ''}" style="height:${h}px" data-do="go" data-arg="nav">${turnSvg(p.step, size)}${row || h >= 64 ? `<span class="${dim}">${fitted(kmText(p.left), row ? w - size - 16 : w - 8, row ? 32 : 24)}</span>` : ''}</button>`; }
  return `<button class="row card" style="flex-direction:row;padding:8px 14px;width:100%" data-do="go" data-arg="nav">${turnSvg(p.step, 52)}<span class="grow"><span class="big${dim}" style="display:block">${kmText(p.left)}</span><span class="muted one" style="display:block">${drive.live ? p.step.road : 'אין קליטת GPS'}</span></span></button>`;
}

const guideCard = () => { const p = drive.nav.progress; return p ? `<div class="card"><div class="row" style="gap:18px">${turnSvg(p.step, 84)}<span class="${drive.live ? '' : 'muted'}" style="font-size:52px;font-weight:600">${kmText(p.left)}</span></div><div style="font-size:28px">${p.step.turn === 'ARRIVE' ? 'אל היעד' : p.step.text}</div></div>${p.then ? `<div class="tag" style="margin-top:8px;border-radius:var(--rs);padding:10px 18px"><span class="muted">ואחר כך</span>${turnSvg(p.then, 34)}</div>` : ''}` : ''; };
const clockAt = s => new Date(Date.now() + s * 1000).toTimeString().slice(0, 5);
const leftCard = () => { const p = drive.nav.progress; return p ? `<div class="row" style="justify-content:space-between"><span class="big">${clockAt(p.seconds)}</span><span class="muted">${timeText(p.seconds)}</span><span class="muted">${kmText(p.metres)}</span></div>` : ''; };

const tripCard = () => { const p = drive.nav.progress, r = drive.nav.route; return p && r ? `<span class="row" style="justify-content:space-between;width:100%"><span class="row" style="gap:8px"><span class="accent">${icon('flag', 30)}</span><b>${clockAt(p.seconds)}</b></span><span>${timeText(p.seconds)}</span><span class="muted">${kmText(p.metres)}</span></span><span class="bar" dir="ltr" style="width:100%"><i style="width:${Math.max(0, Math.min(100, (1 - p.metres / r.at.at(-1)) * 100))}%"></i></span>` : ''; };

const HUES = { bg: '#0d1117', accent: '#f0a83a', text: '#f2f4f7' };
const SCREENS = {
  home: () => `<div id="grid">${settings.layout.map(p => panel(p)).join('')}</div>`, edit: editScreen, apps: appsScreen,
  nav: navScreen, own: ownScreen, maps: mapsScreen, check: checkScreen, exempt: exemptScreen, about: aboutScreen, log: logScreen, guide: guideScreen, waze: () => wazeFace(true), music: musicScreen, radio: radioScreen, phone: phoneScreen, media: mediaScreen, video: videoScreen, 'video-settings': videoSettings,
  settings: () => `<div class="row">${btn('בית', 'home', 'home')}<span class="big grow">הגדרות</span></div><div class="empty">ברכב נפתח כאן מסך ההגדרות של המכשיר עצמו.</div>`,
};

/** The edited home screen is shown this many times smaller. */
const REDUCED = 744 / 1280;
/** Where a panel stands on a home screen drawn `k` times as large, and in `w` and `h` the size that its content sees. */
function spot(p, k = 1) {
  const s = k * SCALES[settings.display], gap = 12 * s, x = (1256 * k + gap) / COLUMNS, y = (696 * k + gap) / ROWS, width = x * p.width - gap, height = y * p.height - gap;
  return { right: x * p.column, top: y * p.row, width, height, x, y, s, w: width / s, h: height / s };
}
const css = ({ right, top, width, height }) => `right:${right}px;top:${top}px;width:${width}px;height:${height}px`;
function panel(p, k = 1) {
  const at = spot(p, k), round = p.id === 'clock' && roundClock(at.w, at.h);
  if (round) { const d = Math.min(at.width, at.height); Object.assign(at, { right: at.right + (at.width - d) / 2, top: at.top + (at.height - d) / 2, width: d, height: d, w: d / at.s, h: d / at.s }); }
  return `<section class="panel${round ? ' round' : ''}" data-panel="${p.id}" style="${css(at)};--s:${at.s}" aria-label="${PANELS[p.id][0]}"${k === 1 ? '' : ' inert'}><div class="face" style="width:${at.w}px;height:${at.h}px${at.s === 1 ? '' : `;transform:scale(${at.s})`}">${FACES[p.id](at.w, at.h)}</div></section>`;
}
/** The corner to pull is as large as a finger even when the panel is not. */
function corner(p) {
  const at = spot(p, REDUCED), most = [1256 * REDUCED - 52, 696 * REDUCED - 52];
  return `<span class="corner" title="גודל ${PANELS[p.id][0]}" style="right:${clamp(at.right + at.width - 26, 0, most[0])}px;top:${clamp(at.top + at.height - 26, 0, most[1])}px">${icon('size', 28)}</span>`;
}

const HELP = 'נגיעה בפנל בוחרת אותו. גרירה מזיזה, ופינת הפנל הנבחר משנה את הגודל.', NO_ROOM = 'אין שם מקום. הקטן או הזז קודם פנל אחר.', FULL = 'אין מקום פנוי. הקטן או הסתר פנל אחר.';
const written = s => JSON.stringify({ ...s, layout: [...s.layout].sort((a, b) => a.id < b.id ? -1 : 1) });
function editScreen() {
  const l = settings.look, chosen = settings.layout.find(p => p.id === ui.chosen), vars = Object.entries(colours(dark(), l.accent, l.background === 'plain' ? 1 : l.opacity / 100, l.shell)).map(([k, v]) => `${k}:${v}`).join(';');
  return `<div class="editing"><div class="desk"><div class="row">${btn('סיום', 'done', 'home', 'primary grow')}${history.length ? btn('ביטול', 'undo', 'undo') : ''}${written(settings) === written(USUAL()) ? '' : btn('איפוס', 'reset', 'reset')}</div>
<div class="mini" style="width:744px;height:${720 * REDUCED}px;${vars}"><div class="ground">${backdrop()}</div><div id="grid" data-do="choose" style="inset:${12 * REDUCED}px">${settings.layout.map(p => panel(p, REDUCED)).join('')}${settings.layout.map(p => `<button class="hold ${p === chosen ? 'on' : ''}" data-panel="${p.id}" data-do="choose" data-arg="${p.id}" style="${css(spot(p, REDUCED))};--s:${spot(p, REDUCED).s}" aria-label="${PANELS[p.id][0]}"></button>`).join('')}${chosen ? corner(chosen) : ''}</div></div>
<div id="hint" class="${ui.message ? 'accent' : 'muted'}">${ui.message ?? HELP}</div></div>
<aside class="tabbed"><div class="scroll" data-tab="${ui.part}">${TABS[ui.part][2]()}</div><nav>${Object.entries(TABS).map(([id, [name, i]]) => `<button class="${ui.part === id ? 'on' : ''}" data-do="part" data-arg="${id}">${icon(i, 30)}${name}</button>`).join('')}</nav></aside></div>`;
}

/** A little home screen in that look. */
function preview(look) {
  const night = look.mode !== 'light', c = colours(night, look.accent, 1, look.shell), r = CORNERS[look.corners][1] / 3.4;
  const line = look.frame === 'ACCENT' ? c['--accent'] : look.frame === 'LINE' ? c['--muted'] : 'transparent', back = look.background === 'plain' || look.background === 'photo' ? '' : `background-image:url(${picture(look.background, night, { bg: c['--bg'], accent: c['--accent'], text: c['--text'] })});`;
  const part = (x, y, w, h, more = '') => `<i style="right:${x}%;top:${y}%;width:${w}%;height:${h}%;border-radius:${r}px;background:${c['--panel']};border-color:${line}${more}"></i>`;
  return `<span class="mini-home" style="${back}background-color:${c['--bg']}">${part(5, 8, 40, 60)}${part(49, 8, 46, 60)}${part(5, 74, 90, 18)}<u style="right:58%;top:22%;background:${c['--accent']}"></u></span>`;
}
const card = (name, on, act, key, value, inner) => `<button class="pick ${on ? 'on' : ''}" data-do="${act}" data-key="${key}" data-arg="${value}">${inner}<span class="one">${name}</span></button>`;
const three = inner => `<div class="picks">${inner}</div>`;
/** A question whose answers share one row. */
const pick = (name, answers, chosen, act, key = '') => `<h3>${name}</h3><div class="trio">${answers.map(([value, text]) => `<button class="one ${value === chosen ? 'on' : ''}" data-do="${act}" data-key="${key}" data-arg="${value}">${text}</button>`).join('')}</div>`;
const pill = on => `<span class="pill ${on ? 'on' : ''}"><i></i></span>`;
const note = text => `<span class="muted">${text}</span>`;
const SMALL_FACES = {
  RING: '<svg viewBox="0 0 48 48" class="face3"><circle cx="24" cy="24" r="20"/><path d="M24,4A20,20 0 1 1 5.200,30.800" class="lit"/><text x="24" y="28">10:10</text></svg>',
  BAR: '<svg viewBox="0 0 48 48" class="face3"><text x="24" y="26" style="font-size:16px">10:10</text><path d="M5,37H43"/><path d="M5,37H30" class="lit"/></svg>',
  HANDS: '<svg viewBox="0 0 48 48" class="face3"><circle cx="24" cy="24" r="20"/><path d="M24,24L16,18.500M24,24L37,16.500" class="ink"/><path d="M24,24L18.500,39" class="lit"/></svg>',
};
/** The hue of a colour in degrees, and the colour of a hue. */
const hueOf = c => { const [r, g, b] = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), most = Math.max(r, g, b), range = most - Math.min(r, g, b); return range ? 60 * (most === r ? ((g - b) / range + 6) % 6 : most === g ? (b - r) / range + 2 : (r - g) / range + 4) : 0; };
const ofHue = hue => '#' + [5, 3, 1].map(n => { const k = (n + hue / 60) % 6; return Math.round(255 * 0.95 * (1 - 0.68 * clamp(Math.min(k, 4 - k), 0, 1))).toString(16).padStart(2, '0'); }).join('');
/** The lists in which a shortcut can be moved. */
const groups = () => settings.grouped ? [arranged().filter(id => !APPS[id]), arranged().filter(id => APPS[id])].filter(g => g.length) : [settings.shortcuts];
const TABS = {
  panels: ['פנלים', 'panels', () => `${pick('גודל התצוגה', Object.entries(DISPLAYS), settings.display, 'display')}${settings.display === 'REGULAR' ? '' : note('נכנסים יותר פנלים, והכפתורים קטנים יותר בנסיעה.')}<h3>פנלים מוצגים</h3>${Object.entries(PANELS).map(([id, [name, i]]) => {
    const p = settings.layout.find(x => x.id === id), chosen = p && ui.chosen === id, always = id === 'shortcuts';
    const size = (text, k, most) => `<div class="row" style="gap:8px"><span class="grow">${text}</span>${[-1, 1].map(by => `<button class="step" data-again data-do="grow" data-key="${k}" data-arg="${by}" aria-label="${text}: ${by < 0 ? 'פחות' : 'יותר'}">${icon(by < 0 ? 'minus' : 'plus', 30)}</button>`).join(`<bdo dir="ltr" class="value">${p[k]}/${most}</bdo>`)}</div>`;
    return `<div class="shown ${chosen ? 'on' : ''}"><div class="row" style="gap:0"><button class="open grow ${p ? '' : 'muted'}" data-do="${p ? 'choose' : 'show'}" data-arg="${chosen ? '' : id}"><span class="${p ? 'accent' : ''}">${icon(i, 32)}</span><span class="one">${name}</span></button>${always ? `<span class="end muted">${icon('lock', 30)}</span>` : `<button class="end" role="switch" aria-checked="${!!p}" aria-label="הצגת ${name}" data-do="${p ? 'hide' : 'show'}" data-arg="${id}">${pill(p)}</button>`}</div>${chosen ? `<div class="sizes">${size('רוחב', 'width', COLUMNS)}${size('גובה', 'height', ROWS)}${always ? note('תמיד מוצג, כדי שההגדרות יישארו זמינות') : ''}${p.width < SMALLEST[id][0] || p.height < SMALLEST[id][1] ? note('קטן מהגודל הנוח: מוצג רק מה שנכנס.') : ''}</div>` : ''}</div>`;
  }).join('')}`],
  shortcuts: ['קיצורים', 'apps', () => {
    const views = `<div class="trio">${[['', 'בחירה', 'select'], ['1', 'סידור', 'sort']].map(([v, name, i]) => `<button class="${ui.arranging === !!v ? 'on' : ''}" data-do="arranging" data-arg="${v}">${icon(i, 30)}${name}</button>`).join('')}</div>`;
    if (ui.arranging) return `${views}<button class="choice" role="switch" aria-checked="${settings.grouped}" style="background:none;padding:0" data-do="grouping"><span class="grow"><span style="display:block">אפליקציות בקבוצה נפרדת</span>${note('אחרי הקיצורים של מסך הרכב')}</span>${pill(settings.grouped)}</button>${note('גוררים את הידית כדי לשנות את הסדר')}
${groups().map((group, g) => `${groups().length > 1 ? `<h3>${g ? 'אפליקציות' : 'במסך הרכב'}</h3>` : ''}<div class="order">${group.map((id, i) => `<div><span class="accent">${icon(DOORS[id][1])}</span><span class="one grow">${DOORS[id][0]}</span><button class="handle" data-do="nothing" data-group="${g}" data-at="${i}" aria-label="הזזת ${DOORS[id][0]}">${icon('handle', 32)}</button></div>`).join('')}</div>`).join('')}`;
    const one = id => { const on = settings.shortcuts.includes(id), locked = id === 'own'; return `<button class="choice" data-do="shortcut" data-arg="${id}"${locked ? ' disabled' : ''}><span class="accent">${icon(DOORS[id][1])}</span><span class="grow"><span class="one" style="display:block">${DOORS[id][0]}</span>${locked ? '<span class="muted" style="font-size:19px">תמיד במסך הבית</span>' : ''}</span>${locked ? `<span class="muted">${icon('lock', 30)}</span>` : on ? `<span class="accent">${icon('done')}</span>` : ''}</button>`; };
    return `${views}<h3>במסך הרכב</h3>${Object.keys(PLACES).map(one).join('')}<h3>שאר האפליקציות</h3>${Object.keys(APPS).map(one).join('')}`;
  }],
  sets: ['ערכות', 'star', () => three(Object.entries(SETS).map(([id, [name]]) => card(name, JSON.stringify(setOf(id)) === JSON.stringify(settings.look), 'set', '', id, preview(setOf(id)))).join(''))],
  look: ['מראה', 'palette', () => {
    const l = settings.look, mark = `<span class="mark">${icon('done', 24)}</span>`, like = more => preview({ ...l, mode: dark() ? 'dark' : 'light', ...more });
    return `<h3>יום ולילה</h3>${three([['dark', 'כהה', 'moon'], ['light', 'בהירה', 'sun'], ['auto', 'לפי השקיעה', 'sunset']].map(([id, name, i]) => card(name, l.mode === id, 'look', 'mode', id, icon(i))).join(''))}
<h3>גוון המעטפת</h3>${three(Object.entries(SHELL_NAMES).map(([id, name]) => card(name, l.shell === id, 'look', 'shell', id, like({ shell: id, background: 'plain' }))).join(''))}
<h3>צבע הדגשה</h3><div class="swatches">${Object.entries(COLOURS).map(([c, name]) => `<button aria-label="${name}" title="${name}" class="${l.accent === c ? 'on' : ''}" style="background-color:${c}" data-do="look" data-key="accent" data-arg="${c}">${l.accent === c ? mark : ''}</button>`).join('')}</div><input id="hue" class="rainbow" type="range" dir="ltr" min="0" max="359" value="${Math.round(hueOf(l.accent))}" aria-label="צבע חופשי">
<h3>פינות</h3>${three(Object.entries(CORNERS).map(([id, [name]]) => card(name, l.corners === id, 'look', 'corners', id, like({ corners: id }))).join(''))}<h3>מסגרת</h3>${three(Object.entries(FRAMES).map(([id, name]) => card(name, l.frame === id, 'look', 'frame', id, like({ frame: id }))).join(''))}`;
  }],
  background: ['רקע', 'image', () => {
    const l = settings.look;
    return `${l.background === 'plain' ? '' : `<h3>אטימות הפנלים</h3><input id="opacity" type="range" dir="ltr" min="80" max="100" value="${l.opacity}" aria-label="אטימות הפנלים">`}<label class="choice ${l.background === 'photo' ? 'on' : ''}" style="cursor:pointer">${icon('image')}<span class="grow">תמונה מהמכשיר</span><input id="photo" type="file" accept="image/*" hidden></label>
${three(card('חלק', l.background === 'plain', 'look', 'background', 'plain', '<span class="mini-home" style="background:var(--bg)"></span>') + Object.entries(SCENES).map(([id, name]) => card(name, l.background === id, 'look', 'background', id, `<span class="mini-home" style="background-image:url(${picture(id, dark(), hues())})"></span>`)).join(''))}`;
  }],
  clock: ['שעון', 'clock', () => {
    const { kind, hebrewFirst, beside: side } = settings.date;
    return `${three(Object.entries(CLOCKS).map(([id, name]) => card(name, settings.look.clock === id, 'look', 'clock', id, SMALL_FACES[id])).join(''))}${pick('תאריך', [['GREGORIAN', 'לועזי'], ['HEBREW', 'עברי'], ['BOTH', 'שניהם']], kind, 'date', 'kind')}${kind === 'BOTH' ? pick('מה ראשון', [[true, 'עברי'], [false, 'לועזי']], hebrewFirst, 'date', 'hebrewFirst') + pick('סידור', [[false, 'למעלה ולמטה'], [true, 'ימין ושמאל']], side, 'date', 'beside') : ''}${kind === 'GREGORIAN' ? '' : note('התאריך העברי מתחלף בשקיעה.')}`;
  }],
  map: ['מפה', 'position', () => `<button class="choice" role="switch" aria-checked="${settings.turns}" style="background:none;padding:0" data-do="turning"><span class="grow"><span style="display:block">המפה מסתובבת עם הרכב</span>${note('כבוי: הצפון תמיד למעלה')}</span>${pill(settings.turns)}</button>`],
};

function appsScreen() {
  const all = [...Object.entries(PLACES).filter(([id]) => id !== 'apps'), ...Object.entries(APPS)].filter(([, [name]]) => name.includes(ui.app.trim()));
  return `<div class="row">${btn('בית', 'home', 'home')}<span class="big" style="padding:0 8px">כל האפליקציות</span>${driving() ? '<span class="grow"></span>' : `<label class="field grow">${icon('search')}<input id="app" placeholder="חיפוש אפליקציה" aria-label="חיפוש אפליקציה" autocomplete="off" value="${esc(ui.app)}">${ui.app ? only('מחיקה', 'close', 'app-clear') : ''}</label>`}</div>
${all.length ? `<div class="apps scroll">${all.map(([id, [name, i]]) => `<button data-do="go" data-arg="${id}"><span class="face">${icon(i)}</span><span class="one" style="max-width:100%">${name}</span></button>`).join('')}</div>` : '<div class="empty">לא נמצאה אפליקציה כזו</div>'}`;
}

function navScreen() {
  const n = drive.nav, KIND = { FUEL: 'fuel', PARKING: 'parking', SYNAGOGUE: 'synagogue', STREET: 'route', TOWN: 'map', QUARTER: 'map' };
  const rows = list => `<div class="places scroll">${list.map(p => `<button data-do="plan" data-arg="${drive.places.indexOf(p)}"><span class="accent">${icon(KIND[p.kind] ?? 'flag')}</span><span class="grow"><span class="one" style="display:block">${esc(p.name || 'תדלוק')}</span><span class="muted small one" style="display:block">${esc(p.detail)}</span></span><span class="muted small">${kmText(p.metres)}</span></button>`).join('')}</div>`;
  let side;
  if (!roads.map) return `<div class="grow" style="position:relative;border-radius:var(--r);background:var(--panel)"><div class="side"><div class="card" style="background:var(--track)"><span class="big">אין עדיין מפת ניווט</span>${btn('מפות', 'download', 'maps', 'primary wide')}${btn('אפליקציה אחרת', 'apps', 'elsewhere', 'wide', 'ניווט אחר')}${btn('בית', 'home', 'home', 'wide')}</div></div></div>`;
  if (n.stage === 'DRIVING') side = `<div id="guide">${guideCard()}</div><div class="card" style="margin-top:auto"><div id="left">${leftCard()}</div><div class="row" style="gap:8px">${tile('בית', 'home', 'home', 'in')}${tile(n.sound ? 'הקראה פועלת' : 'מושתק', n.sound ? 'volume' : 'volume_off', 'sound', 'in')}${tile('סיום', 'close', 'nav-stop', 'in')}</div></div>`;
  else if (n.stage !== 'IDLE') {
    const t = n.target, r = n.route;
    side = `<div class="card"><div class="row"><span class="accent">${icon(KIND[t.kind] ?? 'flag')}</span><div class="grow"><div class="big">${esc(t.name || 'תדלוק')}</div><div class="muted">${esc(t.detail)}</div></div></div>${n.stage === 'ARRIVED' ? `<div class="accent">הגעת ליעד</div>${btn('סגירה', 'done', 'nav-stop', 'primary wide')}` : `<div class="row" style="justify-content:space-between"><b style="font-size:40px;font-weight:600">${timeText(r.time.at(-1))}</b><span style="text-align:end"><div>${kmText(r.at.at(-1))}</div><div class="muted">הגעה ב־${clockAt(r.time.at(-1))}</div></span></div><div class="row" style="gap:8px">${btn('התחל', 'navigation', 'nav-go', 'primary grow')}${btn('Waze', 'traffic', 'waze', 'in grow')}</div><div class="row" style="gap:8px">${tile('ביטול', 'close', 'nav-stop', 'in')}${tile('שמור כבית', 'home', 'keep', n.home === t ? 'on' : 'in', 'home')}${tile('שמור כעבודה', 'work', 'keep', n.work === t ? 'on' : 'in', 'work')}</div>`}</div>`;
  } else {
    const found = ui.quick ? drive.nearest(ui.quick) : ui.where.trim() ? drive.search(ui.where) : null;
    side = `<div class="row" style="gap:8px">${only('בית', 'home', 'home', '', 'solid')}${driving() ? notDriver('grow') : `<div class="field grow" style="border-radius:var(--r);padding-left:0;min-width:0"><span class="accent">${icon('search')}</span><input id="where" class="big" placeholder="לאן?" aria-label="לאן?" autocomplete="off" value="${esc(ui.where)}">${ui.where ? only('מחיקה', 'close', 'where-clear') : ''}</div>`}</div>
<div class="row" style="gap:8px">${[['FUEL', 'תדלוק', 'fuel'], ['PARKING', 'חניה', 'parking'], ['SYNAGOGUE', 'בתי כנסת', 'synagogue']].map(([k, name, i]) => tile(name, i, 'quick', ui.quick === k ? 'on' : '', k)).join('')}</div>
${found ? (found.length ? rows(found) : '<div class="card muted">לא נמצא. בהדגמה יש יעדים בירושלים בלבד, למשל: יפו, רחביה, הכותל.</div>') : `${n.home || n.work ? `<div class="row" style="gap:8px">${n.home ? btn('הביתה', 'home', 'plan', 'grow', drive.places.indexOf(n.home)) : ''}${n.work ? btn('לעבודה', 'work', 'plan', 'grow', drive.places.indexOf(n.work)) : ''}</div>` : ''}${rows(n.recent.length ? n.recent : drive.places.filter(p => !['FUEL', 'PARKING', 'SYNAGOGUE'].includes(p.kind)).slice(0, 6))}<div class="row" style="gap:8px">${tile('מפות', 'download', 'maps')}${tile('אפליקציה אחרת', 'apps', 'elsewhere', '', 'ניווט אחר')}</div>`}`;
  }
  return `<div class="grow" style="position:relative;border-radius:var(--r);overflow:hidden;background:var(--panel)"><div class="map" data-map="full"></div><div class="side">${side}</div><div style="position:absolute;top:12px;left:12px;display:flex;flex-direction:column;gap:12px">${compass()}${drive.following ? '' : only('חזרה למיקום שלי', 'position', 'center', '', 'solid')}${ui.log ? only('סימון תקלה בלוג', 'flag', 'mark', '', 'solid') : ''}</div>${drive.live ? '' : `<span class="tag muted" style="position:absolute;bottom:12px;left:12px">${icon('position')}אין קליטת GPS</span>`}</div>`;
}

const pageTitle = (name, back, end = '') => `<div class="row">${btn('חזרה', 'back', 'open', '', back)}<span class="big grow" style="padding:0 8px">${name}</span>${end}</div>`;
const CHECKS = { WORKS: 'פועלת', RIDE: 'מבוטלת עד כיבוי הרכב', OFF: 'מבוטלת תמיד' };
/** Everything that belongs to the launcher itself. A door tells what is behind it, or how things are there now. */
function ownScreen() {
  const s = roads.state, fresh = s === 'load' ? `מוריד: <span data-percent>${roads.percent}%</span>` : s === 'offer' ? 'יש מפות חדשות' : '';
  const doors = [['עיצוב', 'palette', 'פנלים, קיצורים, צבעים, רקע ושעון', 'go', 'edit'], ['עדכונים', 'download', fresh || `גרסה ${version()}`, 'maps', ''], ['בדיקת נסיעה', 'passenger', CHECKS[passenger.check], 'open', 'check'],
    ['נגן הווידאו', 'video', 'כתוביות, מהירות, רקע וחלון צף', 'open', 'video-settings'], ['בחירת רדיו', 'radio', 'איזו אפליקציה היא הרדיו', 'elsewhere', 'בחירת רדיו'], ['בדיקת GPS', 'satellite', 'עוצמת הקליטה והקלטת נסיעה', 'elsewhere', 'בדיקת GPS'],
    ['מדידת ביצועים', 'gauge', 'כמה חלק המסך פועל, על מסך הבית', 'elsewhere', 'מדידת ביצועים'], ['לוג ודוחות', 'save', 'רישום של כל המערכת, לאיתור תקלות', 'open', 'log'], ['אודות', 'notice', 'פרטיות, רכיבים ורישיונות', 'open', 'about']];
  return `<div class="row">${btn('בית', 'home', 'home')}<span class="big grow" style="padding:0 8px">הגדרות אפליקציה</span>${btn('סרטון הסבר', 'play', 'open', '', 'guide')}</div>
<div class="doors">${doors.map(([name, i, about_, act, arg]) => `<button data-do="${act}" data-arg="${arg}"><span class="accent">${icon(i, 48)}</span><span class="grow"><span class="big">${name}</span><span class="${name === 'עדכונים' && fresh ? 'accent' : 'muted'}">${about_}</span></span></button>`).join('')}</div>`;
}

/** Whether what is not for a driver waits until the car stands: in the launcher, and by what the other apps hear of the speed. */
function checkScreen() {
  const names = passenger.exempt.map(id => APPS[id][0]).join(', '), works = passenger.others && passenger.check !== 'WORKS';
  return `${pageTitle('בדיקת נסיעה', 'own')}<div class="scroll grow pages">
<div class="card"><span>כשהיא פועלת, הסרטים, ההקלדה והעיצוב סגורים בזמן נסיעה.</span><div class="trio">${Object.entries(CHECKS).map(([id, name]) => `<button class="one ${passenger.check === id ? 'on' : ''}" data-do="check" data-arg="${id}">${name}</button>`).join('')}</div><span class="muted">הביטול מיועד לנוסע. הנהג לא צופה ולא מקליד בנסיעה.</span></div>
<div class="card"><button class="row" role="switch" aria-checked="${passenger.others}" data-do="others"><span class="grow"><span style="display:block">גם באפליקציות אחרות</span><span class="muted">הן מקבלות את המיקום האמיתי עם מהירות 0. הניווט ומד המהירות של מסך הרכב לא משתנים. כשהניווט של מסך הרכב פועל ונמצא על המסך, גם הן מקבלות מהירות אמיתית, כדי שהקליטה לא תיפגע.</span></span>${pill(passenger.others)}</button>
${works ? `<div class="row"><span class="accent" style="display:flex">${icon(drive.live ? 'done' : 'satellite')}</span>${drive.live ? 'פועל. האפליקציות האחרות מקבלות מהירות 0.' : 'ממתין לקליטת GPS'}</div>` : ''}
${passenger.others ? `<div class="row"><span class="grow"><span style="display:block">מהירות אמיתית כשהן על המסך</span><span class="muted">${names || 'לא נבחרו אפליקציות'}</span></span>${btn('בחירת אפליקציות', 'apps', 'open', 'in', 'exempt')}</div>` : ''}</div></div>`;
}
/** In the car it writes down everything; here only the page itself is shown. */
function logScreen() {
  const line = (name, note, end) => `<div class="card"><div class="row"><span class="grow"><span class="big" style="display:block">${name}</span><span class="muted">${note}</span></span>${end}</div></div>`;
  return `${pageTitle('לוג ודוחות', 'own')}<div class="scroll grow pages">
<div class="card"><div class="row"><span class="${ui.log ? 'accent' : 'muted'}" style="display:flex">${icon('list', 44)}</span><span class="grow"><span class="big" style="display:block">${ui.log ? 'הלוג פועל' : 'הלוג כבוי'}</span><span class="muted">${ui.log ? 'נרשמו 0.1 מ״ב' : 'נרשמו 0.0 מ״ב'}</span></span>${btn(ui.log ? 'עצירה' : 'הפעלה', ui.log ? 'pause' : 'play', 'log', ui.log ? 'in' : 'primary')}${ui.log ? btn('שמירה לקובץ', 'save', 'elsewhere', 'primary', 'שמירת הלוג') : ''}</div><span class="muted">נרשמים הניווט והמיקומים, הקליטה, הרדיו, הטלפון, הנגנים, המפה, הזיכרון והתקלות. בלי שמות, מספרי טלפון ושמות קבצים. הלוג ממשיך גם אחרי כיבוי הרכב, ונשאר במכשיר עד ששומרים אותו.</span></div>
${ui.log ? line('סימון תקלה', 'נגיעה אחת רושמת שעכשיו משהו לא בסדר. אותו כפתור נמצא גם על המפה במסך הניווט, כל עוד הלוג פועל.', btn('סימון', 'flag', 'mark', 'in')) : ''}
${line('דוח רדיו וטלפון', 'קובץ עם תוכנות היצרן, לאיתור תקלות ברדיו ובטלפון. גדול יותר מהלוג.', btn('שמירת הדוח', 'save', 'elsewhere', 'in', 'דוח רדיו וטלפון'))}</div>`;
}
/** The apps for which the true speed comes back while they are on the screen. */
function exemptScreen() {
  return `${pageTitle('מהירות אמיתית', 'check')}<div class="card" style="flex:none">כשאפליקציה מסומנת נמצאת על המסך, כולן מקבלות את המהירות האמיתית. במעבר לאפליקציה אחרת היא חוזרת ל־0.</div>
<div class="grid2 scroll">${Object.entries(APPS).map(([id, [name, i]]) => `<button class="item" role="switch" aria-checked="${passenger.exempt.includes(id)}" style="padding:0 16px;gap:14px" data-do="exempt" data-arg="${id}"><span class="accent" style="display:flex">${icon(i)}</span><span class="one grow">${name}</span>${pill(passenger.exempt.includes(id))}</button>`).join('')}</div>`;
}

/** The film that explains the launcher. One and the same element through every drawing, so that it goes on from where it is. */
const guide = Object.assign(document.createElement('video'), { src: new URL('../film/car-launcher.mp4', import.meta.url).href, controls: true, playsInline: true, preload: 'none' });
guide.onplay = () => { film.playing = player.playing = radio.on = false; };
guide.onended = () => { if (page === 'guide') { page = 'own'; paint(); } };
guide.onerror = () => { if (page === 'guide') toast('הסרטון לא נטען. ייתכן שהרשת חוסמת אותו.'); };
function guideScreen() { return `${pageTitle('סרטון הסבר', 'own')}<div class="guide grow" data-guide>${driving() ? `<div class="hidden-film"><span class="accent">${icon('volume', 72)}</span><b>התמונה מוסתרת בזמן נסיעה. השמע ממשיך.</b>${notDriver()}</div>` : ''}</div>`; }
function showGuide(opened, went) {
  const place = $('[data-guide]', unit);
  if (!place) return;
  if (opened) guide.currentTime = 0;
  guide.style.visibility = driving() ? 'hidden' : '';
  place.prepend(guide);
  if (opened || went) guide.play().catch(() => {}); // Without a sound allowed yet, the buttons are there.
}

const PARTS = { 'נתוני המפה והדרכים': '© OpenStreetMap contributors, ODbL', 'אריחי המפה': 'Protomaps', 'תצוגת המפה': 'MapLibre, BSD-2-Clause', 'כתב המפה': 'Noto Sans Hebrew, OFL 1.1; Roboto, Apache-2.0', 'סרטונים': 'LibVLC, LGPL-2.1', 'מוזיקה': 'AndroidX Media3, Apache-2.0', 'המסכים': 'Jetpack Compose, Apache-2.0' };
function aboutScreen() {
  return `${pageTitle('אודות', 'own')}<div class="row grow" style="align-items:stretch;min-height:0">
<div class="card way"><div class="row" style="gap:18px"><img src="../icon.svg" width="84" height="84" alt=""><div><div class="big">מסך הרכב</div><div>גרסה ${version()}</div><div class="muted">סימולטור בדפדפן</div></div></div>
<div class="scroll lines"><span>מסך בית לרכב, בעברית, שעובד גם בלי אינטרנט: ניווט, מוזיקה, סרטונים, רדיו וטלפון.</span><h3>פרטיות</h3><span class="muted">המידע נשאר במכשיר. אין חשבון ואין פרסומות. האינטרנט משמש רק להורדת מפות וגרסאות חדשות, ורק בלחיצה שלך. כפתור Waze מוסר לה את היעד, ורק כשלוחצים עליו.</span><h3>האתר</h3><span class="muted" dir="ltr" style="text-align:right">trhtkgsh.github.io/car-launcher</span></div></div>
<div class="card way"><span class="big">ממה זה בנוי</span><div class="scroll lines">${Object.entries(PARTS).map(([what, by]) => `<div class="row fact"><span class="muted">${what}</span><bdo dir="ltr">${by}</bdo></div>`).join('')}</div></div></div>`;
}

const version = () => news[0]?.version ?? '';
/** What came with this version, and after it with those before it. */
const whatIsNew = () => `<div class="scroll lines grow">${news.map(n => `<h3>חדש בגרסה ${n.version}</h3>${n.lines.map(l => `<div class="new muted">${esc(l)}</div>`).join('')}`).join('')}</div>`;
/** Everything that can be renewed: the launcher with all that is in it, and the maps, from the network or from a file. */
function mapsScreen() {
  const s = roads.state, way = (name, inner) => `<div class="card way"><span class="big">${name}</span>${inner}</div>`, unknown = '<span class="muted">עוד לא נבדק אם יש חדש</span>', fine = text => `<div class="row"><span class="accent" style="display:flex">${icon('done')}</span>${text}</div>`;
  const installed = (name, i, note_, there = true) => `<div class="row"><span class="${there ? 'accent' : 'muted'}" style="display:flex">${icon(i, 40)}</span><div><div>${name}</div><div class="muted">${note_}</div></div></div>`, map = (name, i, date) => installed(name, i, roads.map ? `מתאריך ${date}` : 'לא מותקן', roads.map);
  const files = [['israel.pmtiles', 193], ['israel.nav', 47]].map(([name, size]) => `<div class="row"><div class="grow"><div dir="ltr" class="one" style="text-align:right">${name}</div><div class="muted" dir="ltr" style="text-align:right">${size} MB</div></div>${btn('התקנה', 'done', 'map-load', 'primary')}</div>`).join('');
  return `${pageTitle('עדכונים', ui.from, `<span class="muted">צריך Wi-Fi או שיתוף מהטלפון</span>${btn('בדיקת הכול', 'refresh', 'check-all', 'primary')}`)}
${s === 'load' ? `<div class="card" style="gap:12px;padding:12px 18px;flex:none"><div class="row"><span class="accent" style="display:flex">${icon('download')}</span><span class="grow">המפות: <span data-percent>${roads.percent}%</span>. אפשר להמשיך להשתמש במסך.</span>${btn('ביטול', 'close', 'map-cancel', 'in')}</div>${progress(roads.percent / 100).replace('<i', '<i data-percentbar')}</div>` : ''}
<div class="row grow" style="align-items:stretch;min-height:0">${way('מסך הרכב', `${installed(`גרסה ${version()}`, 'home', 'הניווט, הנגן, הרדיו והטלפון מתעדכנים איתה')}${roads.app === 'check' ? busy('בודק…') : roads.app === 'current' ? fine('מעודכן') : unknown}${whatIsNew()}`)}
${way('מפות', `${map('תצוגת המפה', 'map', roads.picture)}${map('מסלולים וחיפוש', 'route', roads.nav)}${s === 'load' ? '' : s === 'check' ? busy('בודק…') : !roads.map ? btn('הורדת המפות', 'download', 'map-fetch', 'primary wide') : s === 'offer' ? `<span>יש מפות מתאריך ${NEWER}, 240 מ"ב</span>${btn('הורדה', 'download', 'map-load', 'primary wide')}` : s === 'done' ? fine('המפה הותקנה') : s === 'current' ? fine('מעודכן') : unknown}`)}
${way('מפות מקובץ', `<span class="muted">העתק את קובצי המפה לכונן USB וחבר אותו</span>${btn('חפש בכוננים', 'drive', 'map-look', 'in wide')}${btn('בחר קובץ', 'folder', 'elsewhere', 'in wide', 'בחירת קובץ')}${ui.looked ? usb ? `<div class="scroll files">${files}</div>` : '<span class="muted">לא נמצאו קובצי מפה. חבר כונן בכפתור שמתחת למסך.</span>' : ''}`)}</div>`;
}

/** Only the place of the other app and what it is told. Its own screen is not imitated. */
const wazeFace = full => `<div class="other"><div class="row"><span class="accent" style="display:flex">${icon('traffic')}</span><b class="grow">Waze</b>${full ? btn('בית', 'home', 'home', 'in') : only('סגירת החלון', 'close', 'waze-close')}</div><div class="stack">${waze.target ? `<span class="muted">היעד שהועבר</span><span class="big">${esc(waze.target.name || 'תדלוק')}</span>` : ''}<span class="${waze.target ? 'muted' : ''}">ברכב נפתחת כאן Waze עצמה</span><span class="muted">המהירות שהיא מקבלת: <b data-told="waze"></b> קמ"ש</span></div></div>`;
/** Without reception nobody but the driver knows whether the car stands. */
function askParked() {
  const on = moving() && drive.live;
  return `<div class="ask" data-do="ask-no"><div class="card" data-do="nothing"><span class="big">${on ? 'הרכב בנסיעה' : 'האם הרכב עומד?'}</span><span class="muted">${on ? 'העיצוב מיועד לעמידה, או לנוסע שליד הנהג.' : 'אין קליטת GPS, ולכן זה לא ידוע. העיצוב מיועד לעמידה בלבד.'}</span><div class="row">${on ? '' : btn('כן, לעצב', 'edit', 'design', 'primary')}${btn('אני לא הנהג', 'passenger', 'ask-passenger', 'in')}${btn('לא עכשיו', 'close', 'ask-no', 'in')}</div></div></div>`;
}

function musicScreen() {
  const s = now(), all = songs(), KEYS = { folders: ['תיקיות', 'folder', 'folder'], albums: ['אלבומים', 'album', 'album'], artists: ['אמנים', 'artist', 'artist'], all: ['הכול', 'song', null] };
  const key = KEYS[ui.music][2], groups = key ? [...new Set(all.map(x => x[key]))] : [];
  const list = !key ? all : ui.inside ? all.filter(x => x[key] === ui.inside) : null;
  return `<div class="row">${btn('בית', 'home', 'home')}<span class="big grow">מוזיקה</span>${btn('אקולייזר', 'equalizer', 'elsewhere', '', 'אקולייזר')}</div>
<div class="row grow" style="align-items:stretch;min-height:0"><div style="flex:1.4;display:flex;flex-direction:column;gap:12px;min-width:0"><div class="tabs">${Object.entries(KEYS).map(([id, [name, i]]) => `<button class="tab ${ui.music === id ? 'on' : ''}" data-do="music-tab" data-arg="${id}">${icon(i)}${name}</button>`).join('')}</div><div class="scroll" style="display:flex;flex-direction:column;gap:8px">${list ? `${key ? btn(ui.inside, 'back', 'music-tab', 'wide', ui.music) : ''}${list.map(x => `<div class="item" style="flex:none"><button class="main" data-do="song" data-arg="${SONGS.indexOf(x)}"><span class="${x === s ? 'accent' : 'muted'}">${icon(x === s ? 'play' : 'song')}</span><span class="txt"><span class="one" style="display:block">${x.title}</span><span class="muted small">${x.artist}</span></span><span class="muted small">${minutes(x.length)}</span></button></div>`).join('')}` : groups.map(g => `<div class="item" style="flex:none"><button class="main" data-do="music-in" data-arg="${g}"><span class="accent">${icon(KEYS[ui.music][1])}</span><span class="txt">${g}</span><span class="muted small">${all.filter(x => x[key] === g).length} קבצים</span></button></div>`).join('')}</div></div>
<div class="card" style="flex:1;align-items:center;justify-content:center;text-align:center;min-width:0">${s ? `<div class="cover" style="width:190px;height:190px">${icon('song', 90)}</div><div class="big one" style="max-width:100%">${s.title}</div><div class="muted one" style="max-width:100%">${s.artist}, ${s.album}</div><div style="width:100%"><input id="seek" type="range" min="0" max="${s.length}" value="${player.at}" aria-label="מיקום בקובץ" dir="ltr"><div class="row small muted" style="justify-content:space-between" dir="ltr"><span id="played">${minutes(player.at)}</span><span>${minutes(s.length)}</span></div></div><div class="row" style="gap:4px">${only(player.repeat === 'one' ? 'חזרה על שיר אחד' : player.repeat === 'all' ? 'חזרה על הכול' : 'בלי חזרה', player.repeat === 'one' ? 'repeat_one' : 'repeat', 'repeat', '', player.repeat === 'off' ? 'muted' : 'accent')}${only('הבא', 'step_forward', 'next')}<button class="icon-btn" style="background:var(--accent);color:var(--on)" data-do="toggle" aria-label="${player.playing ? 'השהיה' : 'ניגון'}">${icon(player.playing ? 'pause' : 'play', 44)}</button>${only('הקודם', 'step_back', 'previous')}${only(player.shuffle ? 'ערבוב פעיל' : 'ערבוב כבוי', 'shuffle', 'shuffle', '', player.shuffle ? 'accent' : 'muted')}</div>` : `<span class="muted">${icon('song', 90)}</span><span class="muted">בחר תיקייה או שיר</span>`}</div></div>`;
}

const saved = () => data.stations.find(s => s.mhz === radio.mhz);
const stationName = () => saved()?.name || AIR.find(a => a[0] === radio.mhz)?.[1] || `FM ${radio.mhz.toFixed(1)}`;
function radioScreen() {
  const e = ui.station;
  if (e) return `<div class="row">${btn('ביטול', 'close', 'station-close')}<span class="big grow">${e.fixed ? 'FM ' + e.mhz : 'תחנה'}</span>${e.old ? btn('מחיקה', 'delete', 'station-remove') : ''}${btn('שמירה', 'done', 'station-save', 'primary')}</div><div class="row">${e.fixed ? '' : `<label class="field grow"><span class="muted">תדר FM:</span><input id="mhz" inputmode="decimal" value="${esc(e.mhz)}"></label>`}<label class="field" style="flex:2"><span class="muted">שם התחנה:</span><input id="sname" value="${esc(e.name)}"></label></div>`;
  return `<div class="row">${btn('בית', 'home', 'home')}<span class="big grow">רדיו</span>${btn('הוספת תחנה', 'keypad', 'station-add')}${btn('הרדיו המקורי', 'radio', 'elsewhere', '', 'הרדיו המקורי')}</div>
<div class="card" style="flex-direction:row;align-items:center;gap:12px"><div class="grow"><div class="big one">${stationName()}</div>${stationName().startsWith('FM') ? '' : `<div class="muted">FM ${radio.mhz.toFixed(1)}</div>`}</div>${saved() ? '' : btn('שמירה', 'save', 'station-keep', 'primary')}${btn('חיפוש קדימה', 'step_forward', 'seek', 'in', '1')}${btn('חיפוש אחורה', 'step_back', 'seek', 'in', '-1')}${radio.on ? btn('כיבוי', 'power', 'radio-off', 'in') : btn('הפעלה', 'play', 'radio-on', 'primary')}</div>
<div class="grid2 scroll">${data.stations.map((s, i) => `<div class="item"><button class="main" data-do="tune" data-arg="${s.mhz}"><span class="${s.mhz === radio.mhz ? 'accent' : 'muted'}">${icon(s.mhz === radio.mhz ? 'play' : 'radio')}</span><span class="txt"><span class="one" style="display:block">${esc(s.name)}</span><span class="muted">FM ${s.mhz.toFixed(1)}</span></span></button>${only('עריכת ' + s.name, 'edit', 'station-edit', i, 'muted')}</div>`).join('')}</div>`;
}

const T9 = { 2: 'דהו', 3: 'אבג', 4: 'מנ', 5: 'יכל', 6: 'זחט', 7: 'רשת', 8: 'צק', 9: 'סעפ' };
function phoneScreen() {
  const e = ui.contact;
  if (e) return `<div class="row">${btn('ביטול', 'close', 'contact-close')}<span class="big grow">איש קשר</span>${e.old ? btn('מחיקה', 'delete', 'contact-remove') : ''}${btn('שמירה', 'done', 'contact-save', 'primary')}</div><div class="row"><label class="field grow"><span class="muted">שם:</span><input id="cname" value="${esc(e.name)}"></label><label class="field grow"><span class="muted">מספר:</span><input id="cnumber" inputmode="tel" dir="ltr" value="${esc(e.number)}"></label></div>`;
  const row = (number, i, below, more = '') => `<div class="item"><button class="main" data-do="dial" data-arg="${number}"><span class="accent">${icon(i)}</span><span class="txt"><span class="one" style="display:block">${esc(title(number))}</span><span class="muted">${below}</span></span></button>${more}${only('כוכב', data.favourites.includes(number) ? 'star_full' : 'star', 'star', number, data.favourites.includes(number) ? 'accent' : 'muted')}</div>`;
  const edit = n => person(n) && !driving() ? only('עריכה', 'edit', 'contact-edit', n, 'muted') : '';
  const tabs = `<div class="tabs">${`<button class="tab" style="flex:.8" data-do="home">${icon('home')}בית</button>`}${[['fav', 'מועדפים', 'star'], ['dial', 'חייגן', 'keypad'], ['log', 'שיחות', 'recent'], ['people', 'אנשי קשר', 'contacts']].map(([id, name, i]) => `<button class="tab ${ui.tab === id ? 'on' : ''}" data-do="phone-tab" data-arg="${id}">${icon(i)}${name}</button>`).join('')}</div>`;
  if (ui.tab === 'fav') return tabs + (data.favourites.length ? `<div class="grid2 scroll">${data.favourites.map(n => row(n, 'phone', `<bdo dir="ltr">${n}</bdo>`, edit(n))).join('')}</div>` : '<div class="empty">אין עדיין מועדפים. לחץ על הכוכב ליד איש קשר או שיחה.</div>');
  if (ui.tab === 'log') { const list = data.log.filter(l => !ui.missed || l.kind === 'missed'); return tabs + `<div class="row">${btn('הכול', 'recent', 'missed', ui.missed ? '' : 'primary', '')}${btn('לא נענו', 'call_missed', 'missed', ui.missed ? 'primary' : '', '1')}<span class="grow"></span>${btn('ניקוי', 'delete', 'log-clear')}</div>${list.length ? `<div class="grid2 scroll">${list.map(l => row(l.number, { in: 'call_in', out: 'call_out', missed: 'call_missed' }[l.kind], `${{ in: 'נכנסת', out: 'יוצאת', missed: 'לא נענתה' }[l.kind]} ${Date.now() - l.at < day / 2 ? 'היום' : 'אתמול'} ${new Date(l.at).toTimeString().slice(0, 5)}`)).join('')}</div>` : '<div class="empty">אין עדיין שיחות</div>'}`; }
  if (ui.tab === 'people') { const list = data.contacts.filter(c => (c.name + c.number).includes(ui.find)); return tabs + (driving() ? `<div class="row"><span class="muted grow">חיפוש ועריכה זמינים כשהרכב עומד</span>${notDriver('')}</div>` : `<div class="row"><label class="field grow">${icon('search')}<input id="find" placeholder="חיפוש" aria-label="חיפוש" value="${esc(ui.find)}"></label>${btn('חדש', 'new', 'contact-new')}</div>`) + `<div class="grid2 scroll">${list.map(c => row(c.number, 'contacts', `<bdo dir="ltr">${c.number}</bdo>`, edit(c.number))).join('')}</div>`; }
  const match = ui.typed && data.contacts.filter(c => c.number.includes(ui.typed) || [...ui.typed].every((d, i) => { const l = c.name.replace(/ /g, '')[i]; return l && (T9[d] ?? '').includes({ ם: 'מ', ן: 'נ', ך: 'כ', ף: 'פ', ץ: 'צ' }[l] ?? l); })).slice(0, 4);
  return tabs + `<div class="row grow" style="align-items:stretch;min-height:0"><div style="flex:1;display:flex;flex-direction:column;gap:12px"><div class="card" style="flex-direction:row;align-items:center;min-height:88px;padding:0 0 0 0"><span class="grow ${ui.typed ? 'big' : 'muted'}" dir="${ui.typed ? 'ltr' : 'rtl'}" style="padding:0 18px;text-align:right">${ui.typed || 'הקש מספר, או שם לפי האותיות'}</span>${ui.typed ? only('מחיקת ספרה', 'erase', 'erase') : ''}</div><div class="scroll" style="display:flex;flex-direction:column;gap:8px;flex:1">${(match || []).map(c => row(c.number, 'contacts', `<bdo dir="ltr">${c.number}</bdo>`)).join('')}</div>${ui.typed ? btn('חיוג', 'phone', 'dial', 'primary wide', ui.typed) : data.log[0] ? btn('חיוג חוזר', 'recent', 'dial', 'wide', data.log[0].number) : ''}</div><div class="keys" dir="ltr">${[...'123456789*0#'].map(k => `<button data-do="key" data-arg="${k}">${k}<small>${T9[k] ?? '&nbsp;'}</small></button>`).join('')}</div></div>`;
}

function callBar() {
  if (!call) return '';
  const time = call.since ? `<span id="calltime" class="muted">${minutes((Date.now() - call.since) / 1000)}</span>` : `<span class="muted">${call.in ? 'שיחה נכנסת' : 'מחייג…'}</span>`;
  return `<div class="callbar ${page === 'home' ? 'over-home' : ''}"><span class="accent">${icon('phone', 44)}</span><div class="grow"><div class="big one">${esc(title(call.number))}</div>${time}</div>${call.in && !call.since ? btn('מענה', 'phone', 'answer', 'primary') : ''}${call.since ? btn(call.mute ? 'ביטול השתקה' : 'השתקה', call.mute ? 'microphone_off' : 'microphone', 'mute', 'in') + btn(call.out ? 'לרכב' : 'לטלפון', 'sound_move', 'call-out', 'in') : ''}${btn(call.in && !call.since ? 'דחייה' : 'ניתוק', 'phone_end', 'hang', 'red')}</div>`;
}

const mediaList = () => ui.kind === 'video' ? VIDEOS : SONGS.map(s => ({ name: s.title, folder: s.folder, length: s.length, at: 0, drive: s.drive, state: 'new', song: s }));
function mediaScreen() {
  const list = mediaList(), video_ = ui.kind === 'video', counts = s => list.filter(v => v.state === s && reachable(v)).length;
  const act = v => v.song ? `data-do="media-song" data-arg="${SONGS.indexOf(v.song)}"` : `data-do="play-video" data-arg="${VIDEOS.indexOf(v)}"`;
  const where = v => `${v.state === 'progress' ? `${minutes(v.at)} מתוך ${minutes(v.length)}` : minutes(v.length)} · ${v.drive} › ${v.folder}${reachable(v) ? '' : ' (לא מחובר)'}`;
  const face = v => v.song ? `<span class="thumb accent">${icon('song', 40)}</span>` : `<span class="thumb"><img src="${picture(v.film, false, HUES)}" alt="">${v.state === 'new' ? '<em>חדש</em>' : v.state === 'seen' ? `<em class="seen">${icon('done', 18)}</em>` : ''}${v.state === 'progress' ? `<span class="bar" dir="ltr"><i style="width:${v.at / v.length * 100}%"></i></span>` : ''}</span>`;
  const row = v => `<div class="item" style="flex:none;${reachable(v) ? '' : 'opacity:.55'}"><button class="main" ${act(v)}>${face(v)}<span class="txt"><span class="one" style="display:block">${v.name}</span><span class="muted small one" style="display:block">${where(v)}</span></span></button>${v.song ? '' : only(v.star ? 'הסרה מהמועדפים' : 'הוספה למועדפים', v.star ? 'star_full' : 'star', 'media-star', VIDEOS.indexOf(v), v.star ? 'accent' : 'muted') + only(v.state === 'seen' ? 'סימון כלא נצפה' : 'סימון כנצפה', 'done', 'media-seen', VIDEOS.indexOf(v), v.state === 'seen' ? 'accent' : 'muted')}</div>`;
  const cell = v => `<button class="cell" style="${reachable(v) ? '' : 'opacity:.55'}" ${act(v)}>${face(v)}<span class="one">${v.name}</span></button>`;
  const files = items => items.length ? ui.grid ? `<div class="cells">${items.map(cell).join('')}</div>` : items.map(row).join('') : '<div class="empty" style="min-height:200px">אין קבצים ברשימה הזו.</div>';
  const key = v => `${v.drive} › ${v.folder}`, places = [...new Set(list.map(key))];
  const body = ui.mediaFind !== null ? files(list.filter(v => ui.mediaFind.trim() && (v.name + v.folder).includes(ui.mediaFind.trim())))
    : ui.mediaTab === 'places' ? ui.inside ? `${btn(ui.inside, 'back', 'media-tab', 'wide', 'places')}${files(list.filter(v => key(v) === ui.inside))}` : places.map(k => { const [drive_, folder] = k.split(' › '); return `<div class="item" style="flex:none"><button class="main" data-do="media-in" data-arg="${k}"><span class="accent">${icon('folder')}</span><span class="txt"><span style="display:block">${folder}</span><span class="muted small">${drive_}${drive_ === 'כונן USB' && !usb ? ' (לא מחובר)' : ''}</span></span><span class="muted small">${list.filter(v => key(v) === k).length} קבצים</span></button></div>`; }).join('')
      : files(list.filter(v => ui.mediaTab === 'all' || (ui.mediaTab === 'fav' ? v.star : v.state === ui.mediaTab)));
  const tabs = video_ ? [['progress', 'בתהליך', 'play'], ['new', 'חדש', 'star'], ['seen', 'נצפו', 'done'], ['places', 'תיקיות', 'folder'], ['fav', 'מועדפים', 'star_full'], ['all', 'הכול', 'list']] : [['places', 'תיקיות', 'folder'], ['all', 'הכול', 'list']];
  return `<div class="row">${btn('בית', 'home', 'home')}${btn('וידאו', 'video', 'kind', video_ ? 'primary' : '', 'video')}${btn('שמע', 'media', 'kind', video_ ? '' : 'primary', 'audio')}<span class="grow"></span>${driving() ? '' : only('חיפוש', 'search', 'media-find', '', ui.mediaFind !== null ? 'chosen' : 'solid')}${only(ui.grid ? 'רשימה' : 'רשת', ui.grid ? 'list' : 'grid', 'media-grid', '', 'solid')}<span class="${scanning ? 'spinning' : ''}">${only('סריקת הכוננים', 'refresh', 'scan', '', 'solid')}</span>${driving() ? '' : only('הגדרות הנגן', 'settings', 'open', 'video-settings', 'solid')}</div>
${ui.mediaFind !== null ? `<label class="field">${icon('search')}<input id="mfind" placeholder="שם או תיקייה" aria-label="חיפוש בקבצים" autocomplete="off" value="${esc(ui.mediaFind)}"></label>` : ''}
<div class="row grow" style="align-items:stretch;min-height:0">${ui.mediaFind !== null ? '' : `<div class="rail">${tabs.map(([id, name, i]) => `<button class="tab ${ui.mediaTab === id ? 'on' : ''}" data-do="media-tab" data-arg="${id}">${icon(i)}<span class="grow">${name}</span>${['progress', 'new'].includes(id) && counts(id) ? `<span>${counts(id)}</span>` : ''}</button>`).join('')}</div>`}<div class="scroll grow" style="display:flex;flex-direction:column;gap:10px">${body}</div></div>`;
}

// ---- The video player. The films are drawn, and there is no sound.

const AFTER = { window: 'חלון צף', sound: 'ניגון ברקע', pause: 'השהיה' }, FILE_LOOP = { off: 'ללא', one: 'הקובץ', all: 'התיקייה' }, TEXTS = { off: 'ללא כתוביות', he: 'עברית', en: 'אנגלית' }, SOUNDS = ['עברית', 'אנגלית'], TINTS = { '#ffffff': 'לבן', '#ffeb3b': 'צהוב', '#ffa726': 'כתום', '#69f0ae': 'ירוק', '#40c4ff': 'תכלת' };
const queue = () => VIDEOS.filter(v => v.folder === shownFilm()?.folder && reachable(v)).sort((a, b) => a.name.localeCompare(b.name, 'he', { numeric: true }));
const beside = by => { const all = queue(); return all[all.indexOf(shownFilm()) + by]; };
function openVideo(i, library) {
  if (film.i !== i) Object.assign(film, { i, speed: 1, aspect: 0, sheet: null, locked: false });
  const v = VIDEOS[i];
  if (v.state === 'seen') v.at = 0;
  v.state = 'progress';
  Object.assign(film, { playing: true, controls: Date.now(), library });
  player.playing = radio.on = false;
}
function closeVideo() { Object.assign(film, { i: -1, playing: false, small: false, sheet: null, locked: false }); }
function leaveVideo() {
  Object.assign(film, { sheet: null, locked: false });
  if (!film.playing) return;
  const how = film.behind ? 'sound' : film.small ? 'window' : film.leaving;
  film.behind = false;
  if (how === 'window') film.small = true;
  if (how === 'pause') film.playing = false;
}
function stepVideo(by) {
  const next = beside(by);
  if (next) openVideo(VIDEOS.indexOf(next), film.library); else if (by < 0) shownFilm().at = 0;
}
function endVideo() {
  const v = shownFilm(), next = beside(1) ?? (film.repeat === 'all' ? queue()[0] : null);
  if (film.repeat === 'one') { v.at = 0; return; }
  Object.assign(v, { at: v.length, state: 'seen' });
  if (next) openVideo(VIDEOS.indexOf(next), film.library);
  else { closeVideo(); if (page === 'video') page = film.library ? 'media' : 'home'; }
  paint();
}
const say = (text, name) => { film.told = { text, name }; clearTimeout(film.telling); film.telling = setTimeout(() => { film.told = null; $('#told')?.remove(); }, 900); };
const FILM = {
  'play-video'(i) { if (!reachable(VIDEOS[i])) return toast('הקובץ נמצא בכונן USB. חבר אותו ונסה שוב.'); openVideo(+i, page === 'media'); page = 'video'; },
  'open-video'() { page = 'video'; film.controls = Date.now(); }, 'panel-video'() { if (film.playing) { film.playing = false; return; } film.playing = true; player.playing = radio.on = false; page = 'video'; film.controls = Date.now(); },
  'video-toggle'() { film.playing = !film.playing; if (film.playing) player.playing = radio.on = false; film.controls = Date.now(); },
  'video-next'() { stepVideo(1); }, 'video-previous'() { stepVideo(-1); },
  'video-skip'(s) { const v = shownFilm(); v.at = Math.max(0, Math.min(v.length - 1, v.at + +s)); film.controls = Date.now(); say(s > 0 ? '+10' : '-10', s > 0 ? 'skip_forward' : 'skip_back'); },
  'video-close'() { closeVideo(); }, 'video-back'() { page = film.library ? 'media' : 'home'; if (!film.playing) closeVideo(); }, 'video-window'() { page = film.library ? 'media' : 'home'; film.small = true; },
  'video-behind'() { film.behind = page === 'video'; if (film.behind) page = 'home'; Object.assign(film, { small: false, playing: true }); player.playing = radio.on = false; },
  'video-touch'() { film.controls = film.controls && Date.now() - film.controls < 4000 ? 0 : Date.now(); }, 'video-lock'() { film.locked = true; film.controls = 0; film.sheet = null; }, 'video-unlock'() { film.locked = false; film.controls = Date.now(); },
  'video-aspect'() { film.aspect = (film.aspect + 1) % 4; film.controls = Date.now(); say(ASPECTS[film.aspect], 'aspect'); }, 'video-sheet'(id) { film.sheet = film.sheet === id ? null : id; film.controls = Date.now(); },
  'video-set'(value, e) { const k = e.dataset.key; film[k] = ['speed', 'size', 'sound'].includes(k) ? +value : value; }, 'video-settings-back'() { page = ui.back ?? 'media'; },
};
const pickRow = (text, name, key, value, more = '') => `<button class="choice ${String(film[key]) === String(value) ? 'on' : ''}" data-do="video-set" data-key="${key}" data-arg="${value}">${icon(name)}<span class="grow">${text}</span>${more}</button>`;
const chips = (key, all) => `<div class="chips">${Object.entries(all).map(([v, name]) => `<button class="${String(film[key]) === v ? 'on' : ''}" data-do="video-set" data-key="${key}" data-arg="${v}">${name}</button>`).join('')}</div>`;
const tints = () => `<div class="chips">${Object.entries(TINTS).map(([c, name]) => `<button class="dot-pick ${film.colour === c ? 'on' : ''}" style="background:${c}" aria-label="${name}" title="${name}" data-do="video-set" data-key="colour" data-arg="${c}"></button>`).join('')}</div>`;
const SPEEDS = { 0.5: '×0.5', 1: '×1', 1.25: '×1.25', 1.5: '×1.5', 2: '×2' }, SIZES = { 80: '80%', 100: '100%', 130: '130%', 160: '160%' };
const VIDEO_SHEETS = {
  speed: ['מהירות', () => chips('speed', SPEEDS)],
  texts: ['כתוביות', () => `${pickRow(TEXTS.off, 'close', 'texts', 'off')}${pickRow(TEXTS.he, 'subtitles', 'texts', 'he')}${pickRow(TEXTS.en, 'subtitles', 'texts', 'en')}<h3>גודל</h3>${chips('size', SIZES)}<h3>צבע האותיות</h3>${tints()}`],
  sound: ['שמע', () => `${SOUNDS.map((name, i) => pickRow(name, 'volume', 'sound', i)).join('')}<h3>עוצמת הנגן · <span id="vvolumetext" dir="ltr">${film.volume}%</span></h3><input id="vvolume" type="range" dir="ltr" min="0" max="200" step="5" value="${film.volume}" aria-label="עוצמת הנגן">`],
  more: ['עוד', () => `<h3>חזרה</h3>${chips('repeat', FILE_LOOP)}<h3>פרטי הקובץ</h3><div>${shownFilm().name}</div><div class="muted small">${shownFilm().drive} › ${shownFilm().folder}</div><div class="muted small" dir="ltr" style="text-align:right">1920×1080</div>`],
};
function videoScreen() {
  const v = shownFilm(), hidden = driving(), up = !film.locked && (hidden || film.sheet || !film.playing || Date.now() - film.controls < 4000), key = (label, name, act, arg = '', kind = '', under = '') => `<button class="vkey ${kind}" data-do="${act}" data-arg="${arg}" aria-label="${label}" title="${label}">${icon(name, under ? 28 : 36)}${under ? `<small dir="ltr">${under}</small>` : ''}</button>`;
  const line = film.texts === 'off' || hidden ? '' : `<div class="subs ${up ? 'raised' : ''}" style="font-size:${34 * film.size / 100}px;color:${film.colour}" dir="${film.texts === 'he' ? 'rtl' : 'ltr'}"></div>`;
  return `<div class="film-room">${hidden ? `<div class="hidden-film"><span class="accent">${icon('volume', 72)}</span><b>התמונה מוסתרת בזמן נסיעה. השמע ממשיך.</b>${notDriver()}</div>` : `<canvas data-film width="960" height="540" class="fit${film.aspect}"></canvas>`}<button class="film-touch" data-do="video-touch" aria-label="הצגת הכפתורים"></button>${line}
${film.told ? `<div id="told">${icon(film.told.name, 44)}<b dir="${/^[+-]/.test(film.told.text) ? 'ltr' : 'rtl'}">${film.told.text}</b></div>` : ''}
${film.locked ? `<div class="unlock">${film.controls && Date.now() - film.controls < 4000 ? btn('ביטול הנעילה', 'unlock', 'video-unlock', 'primary') : ''}</div>` : ''}
${up ? `<div class="film-top row">${btn(film.library ? 'ספרייה' : 'בית', film.library ? 'back' : 'home', 'video-back')}<div class="film-name grow"><span class="one grow">${v.name}</span><b id="vclock"></b></div>${btn('ניגון ברקע', 'volume', 'video-behind')}${btn('חלון צף', 'window', 'video-window')}</div>
<div class="film-bar" dir="ltr"><div class="row"><span id="vat"></span><input id="vseek" type="range" min="0" max="${v.length}" value="${v.at}" aria-label="מיקום בקובץ"><span id="vleft"></span></div><div class="row" style="justify-content:space-between"><div class="row" style="gap:8px">${hidden ? '' : key('נעילת המסך', 'lock', 'video-lock') + key('מהירות', 'gauge', 'video-sheet', 'speed', film.sheet === 'speed' ? 'on' : '', SPEEDS[film.speed]) + key('יחס תמונה', 'aspect', 'video-aspect')}</div><div class="row" style="gap:8px">${key('הקודם', 'step_back', 'video-previous')}${key('10 שניות אחורה', 'skip_back', 'video-skip', -10)}${key(film.playing ? 'השהיה' : 'ניגון', film.playing ? 'pause' : 'play', 'video-toggle', '', 'on')}${key('10 שניות קדימה', 'skip_forward', 'video-skip', 10)}${key('הבא', 'step_forward', 'video-next', '', beside(1) ? '' : 'off')}</div><div class="row" style="gap:8px">${hidden ? '' : key('כתוביות', 'subtitles', 'video-sheet', 'texts', film.sheet === 'texts' ? 'on' : '') + key('שמע', 'equalizer', 'video-sheet', 'sound', film.sheet === 'sound' ? 'on' : '') + key('עוד', 'more', 'video-sheet', 'more', film.sheet === 'more' ? 'on' : '')}</div></div></div>` : ''}
${film.sheet && up ? `<div class="film-sheet scroll"><div class="row"><span class="big grow">${VIDEO_SHEETS[film.sheet][0]}</span>${only('סגירה', 'close', 'video-sheet', film.sheet, 'chosen-off')}</div>${VIDEO_SHEETS[film.sheet][1]()}</div>` : ''}</div>`;
}
function videoSettings() { return `<div class="row">${btn('חזרה', 'back', 'video-settings-back')}<span class="big grow">הגדרות הנגן</span></div><div class="row grow" style="align-items:stretch;min-height:0"><div class="card grow scroll"><h3>ביציאה מהמסך בזמן ניגון</h3>${chips('leaving', AFTER)}<h3>חזרה</h3>${chips('repeat', FILE_LOOP)}<h3>כתוביות</h3>${chips('texts', TEXTS)}<h3>גודל הכתוביות</h3>${chips('size', SIZES)}<h3>צבע האותיות</h3>${tints()}</div><div class="card" style="width:420px"><h3>כך נראות הכתוביות</h3><div class="sample"><span style="font-size:${22 * film.size / 100}px;color:${film.colour}">${film.texts === 'off' ? '' : LINES[film.texts][0]}</span></div></div></div>`; }
function smallWindow() {
  const v = shownFilm(), hidden = driving();
  return `<section class="small-film" style="left:${12 + film.x}px;bottom:${60 - film.y}px" aria-label="חלון הסרטון">${hidden ? '' : '<canvas data-film width="480" height="270"></canvas>'}<button class="small-name" data-do="open-video"><span class="accent">${icon('full', 28)}</span><span class="one grow">${v.name}</span></button><div class="keys3 five" dir="ltr">${only('הקודם', 'step_back', 'video-previous')}${only(film.playing ? 'השהיה' : 'ניגון', film.playing ? 'pause' : 'play', 'video-toggle', '', 'main')}${only('הבא', 'step_forward', 'video-next')}${only('ניגון ברקע', 'volume', 'video-behind')}${only('סגירת הסרטון', 'close', 'video-close')}</div></section>`;
}
function dragFilm(event) {
  const e = event.target.closest('.small-film'), from = { x: film.x, y: film.y }, high = e.offsetHeight;
  let far = false;
  const move_ = m => {
    const dx = (m.clientX - event.clientX) / scale, dy = (m.clientY - event.clientY) / scale;
    if (!far && Math.hypot(dx, dy) < 10) return;
    far = true;
    film.x = Math.max(0, Math.min(1256 - 384, from.x + dx));
    film.y = Math.max(-(720 - 72 - high), Math.min(48, from.y + dy));
    e.style.left = 12 + film.x + 'px';
    e.style.bottom = 60 - film.y + 'px';
  };
  const end = m => {
    for (const [t, f] of [['pointermove', move_], ['pointerup', end], ['pointercancel', end]]) removeEventListener(t, f);
    if (far) { held = true; setTimeout(() => { held = false; }, 50); } else if (m.type === 'pointerup' && m.target.tagName === 'CANVAS') { FILM['open-video'](); paint(); }
  };
  addEventListener('pointermove', move_);
  addEventListener('pointerup', end);
  addEventListener('pointercancel', end);
}
function drawFilm() {
  const canvas = $('[data-film]', unit), v = shownFilm();
  if (canvas && v) draw(canvas, v.film, false, HUES, v.at);
}
/** How far the file on the chosen tab of the media panel is. */
function placed(at) {
  const bar_ = $('#place'), text = $('#placed');
  if (bar_ && !bar_.matches(':active')) bar_.value = at;
  if (bar_ && text) text.textContent = minutes(at);
}
/** A moment of the film went by. */
function watch(passed) {
  const v = shownFilm();
  if (!v) return;
  if (film.playing) { v.at += passed * film.speed; if (v.at >= v.length) return endVideo(); drawFilm(); }
  if (settings.media === 'video') placed(v.at);
  if (page !== 'video') return;
  const bar_ = $('#vseek'), up = !!bar_, wanted = !film.locked && (driving() || !!film.sheet || !film.playing || Date.now() - film.controls < 4000), asks = film.locked && Date.now() - film.controls < 4000;
  if (up !== wanted || !!$('.unlock .btn') !== asks) return paint();
  if (bar_) {
    if (document.activeElement !== bar_) bar_.value = v.at;
    $('#vat').textContent = minutes(v.at);
    $('#vleft').textContent = `-${minutes(v.length - v.at)} / ${minutes(v.length)}`;
    $('#vclock').textContent = new Date().toTimeString().slice(0, 5);
  }
  const subs = $('.subs'), lines = LINES[film.texts];
  if (subs) subs.textContent = v.at % 5 < 4 ? lines[Math.floor(v.at / 5) % lines.length] : '';
}

let photo = null, spoken = null, before = 'home';
const backdrop = () => { const l = settings.look, image = l.background === 'photo' ? photo : l.background === 'plain' ? null : picture(l.background, dark(), hues(), 1280); return image ? `<div class="backdrop photo" style="background-image:url(${image})"></div>` : ''; };
const hues = () => { const c = colours(dark(), settings.look.accent, 1, settings.look.shell); return { bg: c['--bg'], accent: c['--accent'], text: c['--text'] }; };
function paint() {
  if (page !== 'home' || waze.open) ui.menu = false;
  const l = settings.look, over = page === 'home' && l.background !== 'plain', vars = colours(dark(), l.accent, over ? l.opacity / 100 : 1, l.shell), [, big, small] = CORNERS[l.corners];
  for (const [k, v] of Object.entries({ ...vars, '--r': big + 'px', '--rs': small + 'px', '--frame': { NONE: '0px solid', LINE: '2px solid color-mix(in srgb,var(--muted) 45%,transparent)', ACCENT: '2px solid var(--accent)' }[l.frame] })) unit.style.setProperty(k, v);
  if (before === 'video' && page !== 'video' && !page.startsWith('video')) leaveVideo();
  if (page === 'video') { film.small = false; if (film.i < 0) page = 'media'; }
  const opened = before !== page, went = !guide.paused;
  before = page;
  const focus = document.activeElement?.id, caret = document.activeElement?.selectionStart;
  const scrolls = [...unit.querySelectorAll('.scroll')].map(e => e.scrollTop), here = page + (page === 'edit' ? ui.part : ''), same = unit.dataset.page === here;
  drive.turns = settings.turns;
  const bar = callBar();
  drive.element.remove();
  drive.car.remove();
  guide.remove();
  unit.innerHTML = page === 'video' ? `${SCREENS.video()}${bar && `<div class="screen" style="position:absolute;inset:12px;height:auto;pointer-events:none">${bar}</div>`}` : `${over ? backdrop() : ''}<div class="screen">${page === 'home' ? '' : bar}${SCREENS[page]()}${page === 'home' ? bar : ''}</div>${film.small && film.i >= 0 && page !== 'edit' ? smallWindow() : ''}${ui.asking ? askParked() : ''}`;
  unit.classList.toggle('film', page === 'video');
  drawFilm();
  showGuide(opened, went);
  unit.dataset.page = here;
  if (same) unit.querySelectorAll('.scroll').forEach((e, i) => { e.scrollTop = scrolls[i] ?? 0; });
  // The chosen panel opens in the list, wherever it was touched.
  const open = page === 'edit' && $('.shown.on'), list = open && open.parentElement;
  if (open) list.scrollTop = Math.min(open.offsetTop - 14, Math.max(list.scrollTop, open.offsetTop + open.offsetHeight + 14 - list.clientHeight));
  const slot = $('[data-map]', unit);
  drive.slot = null;
  if (slot) drive.into(slot, slot.dataset.map === 'full');
  if (focus) { const e = document.getElementById(focus); if (e && unit.contains(e)) { e.focus(); try { e.setSelectionRange(caret, caret); } catch { /* A slider has no caret. */ } } }
  drive.look(dark(), vars['--accent']);
  paintOutside();
  tick();
}

function paintOutside() {
  put(outside, [['cruise', drive.moving ? 'עצירת הנסיעה' : 'התחלת נסיעה', drive.moving ? 'pause' : 'play', drive.moving], ['fast', 'נסיעה מואצת', 'step_forward', drive.fast], ['ring', 'שיחה נכנסת', 'call_in', false], ['usb', usb ? 'ניתוק כונן USB' : 'חיבור כונן USB', 'drive', usb], ['gps', drive.gps ? 'ניתוק GPS' : 'חיבור GPS', 'position', !drive.gps], ['map-switch', roads.map ? 'הסרת המפה' : 'התקנת המפה', 'map', !roads.map], ['full', 'מסך מלא', 'size', false], ['again', 'איפוס ההדגמה', 'reset', false]]
    .map(([act, name, i, on]) => `<button data-do="${act}" class="${on ? 'on' : ''}">${icon(i)}${name}</button>`).join(''));
}

function tick() {
  const t = new Date(), text = t.toTimeString().slice(0, 5);
  for (const c of unit.querySelectorAll('.clock')) {
    const s = t.getSeconds() + t.getMilliseconds() / 1000, line = $('.seconds i', c);
    for (const b of c.querySelectorAll('[data-time]')) b.textContent = b.dataset.time ? text.split(':')[b.dataset.time] : text;
    if ($('.hour', c)) {
      const m = t.getMinutes() + s / 60;
      for (const [hand, angle] of [['.hour', (t.getHours() % 12 + m / 60) * 30], ['.minute', m * 6], ['.second', s * 6]]) $(hand, c).setAttribute('transform', `rotate(${angle})`);
      continue;
    }
    if (line) line.style.width = `calc(var(--high) + (100% - var(--high)) * ${s / 60})`;
    if (!$('.arc', c)) continue;
    const a = s * 6, even = t.getMinutes() % 2 === 0, point = d => [50 + 46 * Math.sin(d * Math.PI / 180), 50 - 46 * Math.cos(d * Math.PI / 180)];
    const from = even ? 0 : a, to = even ? a : 359.99, [x1, y1] = point(from), [x2, y2] = point(to);
    $('.arc', c).setAttribute('d', `M${x1},${y1}A46,46 0 ${to - from > 180 ? 1 : 0} 1 ${x2},${y2}`);
    const [x, y] = point(a);
    $('.dot', c).setAttribute('cx', x);
    $('.dot', c).setAttribute('cy', y);
  }
  for (const g of unit.querySelectorAll('.gauge')) {
    const v = Math.round(drive.shown);
    $('b', g).textContent = drive.live ? v : '–';
    const unit_ = $('span', g), arc = $('.arc', g);
    if (unit_) unit_.textContent = drive.live ? 'קמ"ש' : 'אין GPS';
    if (!arc) continue;
    arc.setAttribute('stroke-dasharray', `${drive.live ? Math.min(100, v / 1.6) : 0} 200`);
    arc.style.opacity = drive.live && v ? 1 : 0;
  }
  for (const e of unit.querySelectorAll('[data-told]')) e.textContent = told(e.dataset.told);
  const needle = $('#needle');
  if (needle) needle.style.transform = `rotate(${drive.turns ? -drive.bearing : 0}deg)`;
}

let wasDriving = false, last = Date.now(), minute = new Date().getMinutes();
setInterval(() => {
  tick();
  const time = Date.now(), passed = (time - last) / 1000;
  last = time;
  const s = now();
  if (s && player.playing) {
    player.at += passed;
    if (player.at >= s.length) skip(1, true);
    const bar_ = $('#seek'), text = $('#played');
    if (bar_ && document.activeElement !== bar_) bar_.value = player.at;
    if (text) text.textContent = minutes(player.at);
    if (settings.media === 'audio') placed(player.at);
  }
  watch(passed);
  const talk = $('#calltime');
  if (talk && call?.since) talk.textContent = minutes((time - call.since) / 1000);
  // The date changes at midnight, and the Hebrew one at sunset.
  if (new Date().getMinutes() !== minute) { minute = new Date().getMinutes(); if (page === 'home' || page === 'edit') paint(); }
  if (driving() !== wasDriving) {
    wasDriving = driving();
    if (wasDriving && page === 'edit') { page = 'home'; toast('הנסיעה התחילה. השינויים נשמרו.'); }
    film.sheet = null;
    if (page !== 'nav' || drive.nav.stage === 'IDLE') paint();
  }
}, 100);

function toast(text) {
  $('#toast')?.remove();
  unit.insertAdjacentHTML('beforeend', `<div id="toast" role="status">${esc(text)}</div>`);
  clearTimeout(spoken);
  spoken = setTimeout(() => $('#toast')?.remove(), 3500);
}

// ---- What a touch does

function change(next) {
  ui.message = null;
  if (written({ ...settings, ...next }) === written(settings)) return;
  history.push(structuredClone(settings));
  Object.assign(settings, next);
  save();
  paint();
}
const arrange = (layout, refusal = NO_ROOM) => { if (layout) change({ layout }); else ui.message = refusal; };
/** The volume that came up in the place of the buttons goes away when it is left alone. */
function stay() { clearTimeout(ui.leaving); if (ui.loud) ui.leaving = setTimeout(() => { ui.loud = false; if (page === 'home') paint(); }, 4000); }
function bring(date) {
  roads.state = 'load'; roads.percent = 0;
  clearInterval(roads.timer);
  roads.timer = setInterval(() => {
    roads.percent += 4;
    if (roads.percent >= 100) { clearInterval(roads.timer); Object.assign(roads, { state: 'done', map: true, picture: date, nav: date }); return paint(); }
    for (const e of unit.querySelectorAll('[data-percent]')) e.textContent = roads.percent + '%';
    for (const e of unit.querySelectorAll('[data-percentbar]')) e.style.width = roads.percent + '%';
  }, 160);
}
function skip(by, ended) {
  if (!player.list.length) return;
  if (ended && player.repeat === 'one') { player.at = 0; return; }
  if (by < 0 && player.at > 3) { player.at = 0; return paint(); }
  const next = player.shuffle ? Math.floor(Math.random() * player.list.length) : player.i + by;
  if (ended && next >= player.list.length && player.repeat === 'off') player.playing = false;
  player.i = (next + player.list.length) % player.list.length;
  player.at = 0;
  paint();
}
function start(s, list) { film.playing = false; Object.assign(player, { list, i: list.indexOf(s), at: 0, playing: true }); radio.on = false; }
function tune(by) { const list = AIR.map(a => a[0]); const next = by > 0 ? list.find(m => m > radio.mhz) ?? list[0] : list.findLast(m => m < radio.mhz) ?? list.at(-1); radioOn(next); }
function radioOn(mhz) { film.playing = false; radio.on = true; radio.mhz = mhz; player.playing = false; }
function hang() { if (!call) return; clearTimeout(call.timer); data.log.unshift({ number: call.number, kind: !call.in ? 'out' : call.since || call.refused ? 'in' : 'missed', at: Date.now() }); call = null; }

const DO = {
  go(id) { if (id === 'media' && ui.kind === 'audio') { ui.kind = 'video'; ui.mediaTab = 'progress'; ui.inside = null; }
    if (id === 'waze') return DO.waze('full');
    if (APPS[id]) return DO.elsewhere(APPS[id][0]);
    if (id === 'edit' && passenger.check === 'WORKS' && (moving() || !drive.live)) { ui.asking = true; return; }
    if (id === 'edit') return DO.design();
    if (id === 'phone') ui.tab = data.favourites.length ? 'fav' : 'dial';
    history = []; page = id;
  },
  open(id) { if (id === 'video-settings') ui.back = page; page = id; }, home() { if (page === 'waze') waze.open = false; page = 'home'; ui.contact = ui.station = null; ui.app = ''; }, nothing() {},
  'ask-no'() { ui.asking = false; }, 'ask-passenger'() { DO.passenger(); DO.design(); },
  design() { Object.assign(ui, { part: 'panels', chosen: null, message: null, arranging: false, asking: false }); history = []; page = 'edit'; },
  /** Someone beside the driver holds the screen. The next ride begins with the check again. */
  passenger() { passenger.check = 'RIDE'; toast('בדיקת הנסיעה מבוטלת עד כיבוי הרכב. להחזרה: הגדרות אפליקציה, בדיקת נסיעה.'); },
  check(id) { passenger.check = id; save(); }, others() { passenger.others = !passenger.others; save(); }, exempt(id) { passenger.exempt = passenger.exempt.includes(id) ? passenger.exempt.filter(a => a !== id) : [...passenger.exempt, id]; save(); },
  /** The way goes on in the other app, to the same place. */
  waze(full) {
    const n = drive.nav, p = settings.layout.find(x => x.id === 'map'), at = p && spot(p);
    if (n.target && n.stage !== 'ARRIVED') { waze.target = n.target; drive.hand(); }
    waze.open = true;
    page = !full && at && Math.min(at.w, at.h) >= 300 ? 'home' : 'waze';
  },
  'waze-close'() { Object.assign(waze, { open: false, target: null }); },
  log() { ui.log = !ui.log; }, mark() { toast('התקלה סומנה בלוג'); },
  elsewhere(name) { toast(`רק ברכב עצמו: ${name}`); }, turns() { settings.turns = !settings.turns; save(); }, center() { drive.following = true; },
  undo() { settings = history.pop(); ui.message = null; save(); }, reset() { change(USUAL()); },
  part(id) { ui.part = id; }, choose(id) { ui.chosen = id || null; if (id) ui.part = 'panels'; },
  hide(id) { if (ui.chosen === id) ui.chosen = null; arrange(settings.layout.filter(p => p.id !== id)); },
  show(id) { ui.chosen = id; arrange(insert(settings.layout, DEFAULTS().layout.find(p => p.id === id) ?? place(id, 0, 0, ...SMALLEST[id])), FULL); },
  /** At the edge of the screen a panel grows to the other side. */
  grow(by, e) {
    const p = settings.layout.find(x => x.id === ui.chosen), wanted = { ...p, [e.dataset.key]: p[e.dataset.key] + +by };
    if (wanted.width < 1 || wanted.height < 1 || wanted.width > COLUMNS || wanted.height > ROWS) return;
    arrange(resize(settings.layout, { ...wanted, column: Math.min(wanted.column, COLUMNS - wanted.width), row: Math.min(wanted.row, ROWS - wanted.height) }));
  },
  display(value) { change({ display: value }); }, date(value, e) { const k = e.dataset.key; change({ date: { ...settings.date, [k]: k === 'kind' ? value : value === 'true' } }); }, turning() { change({ turns: !settings.turns }); },
  set(id) { change({ look: setOf(id) }); }, look(value, e) { change({ look: { ...settings.look, [e.dataset.key]: value } }); },
  shortcut(id) { if (id !== 'own') change({ shortcuts: settings.shortcuts.includes(id) ? settings.shortcuts.filter(s => s !== id) : [...settings.shortcuts, id] }); },
  arranging(on) { ui.arranging = !!on; }, grouping() { change({ grouped: !settings.grouped }); },
  volume(by) { volume.level = clamp(volume.level + +by, 0, volume.max); volume.muted = false; stay(); }, silence() { volume.muted = !volume.muted; stay(); }, loud() { ui.loud = true; stay(); },
  'app-clear'() { ui.app = ''; },
  menu() { ui.menu = !ui.menu; }, 'menu-do'(act) { ui.menu = false; DO[act](); }, 'menu-plan'(i) { DO.plan(i); DO.go('nav'); }, 'menu-quick'(k) { DO.go('nav'); ui.where = ''; ui.quick = k; },
  plan(i) { ui.where = ''; ui.quick = null; drive.plan(drive.places[i]); }, 'nav-go'() { drive.go(); }, 'nav-stop'() { drive.stop(); }, quick(k) { ui.quick = ui.quick === k ? null : k; ui.where = ''; }, 'where-clear'() { ui.where = ''; },
  keep(which) { drive.nav[which] = drive.nav[which] === drive.nav.target ? null : drive.nav.target; }, sound() { drive.nav.sound = !drive.nav.sound; if (drive.nav.sound) drive.say(drive.nav.progress?.step.text ?? ''); },
  maps() { ui.from = page; ui.looked = false; page = 'maps'; },
  /** What is on its way stays so. */
  'check-all'() { DO['app-check'](); if (!['check', 'load'].includes(roads.state)) DO['map-check'](); },
  'map-check'() { roads.state = 'check'; roads.timer = setTimeout(() => { roads.state = roads.picture === NEWER ? 'current' : 'offer'; paint(); }, 900); },
  /** Where nothing is installed yet, one touch looks for the maps and brings them. */
  'map-fetch'() { roads.state = 'check'; roads.timer = setTimeout(() => { bring(NEWER); paint(); }, 900); },
  'map-load'() { if (!['check', 'load'].includes(roads.state)) bring(roads.state === 'offer' ? NEWER : roads.picture); }, 'map-cancel'() { clearTimeout(roads.timer); roads.state = 'idle'; }, 'map-look'() { ui.looked = true; },
  'map-switch'() { DO['map-cancel'](); roads.map = !roads.map; if (!roads.map && drive.nav.stage !== 'IDLE') drive.stop(); },
  'app-check'() { roads.app = 'check'; setTimeout(() => { roads.app = 'current'; paint(); }, 900); },
  'music-tab'(id) { ui.music = id; ui.inside = null; }, 'music-in'(name) { ui.inside = name; },
  song(i) { const s = SONGS[i], key = { folders: 'folder', albums: 'album', artists: 'artist' }[ui.music]; start(s, songs().filter(x => !key || x[key] === s[key])); },
  toggle() { player.playing = !player.playing; if (player.playing) radio.on = film.playing = false; }, next() { skip(1); }, previous() { skip(-1); }, shuffle() { player.shuffle = !player.shuffle; }, repeat() { player.repeat = { off: 'all', all: 'one', one: 'off' }[player.repeat]; },
  'radio-on'() { radioOn(radio.mhz); }, 'radio-off'() { radio.on = false; }, tune(mhz) { radioOn(+mhz); }, seek(by) { tune(+by); },
  station(by) { const list = data.stations.map(s => s.mhz).sort((a, b) => a - b); if (!list.length) return tune(+by); radioOn(+by > 0 ? list.find(m => m > radio.mhz) ?? list[0] : list.findLast(m => m < radio.mhz) ?? list.at(-1)); },
  'station-add'() { ui.station = { mhz: '', name: '' }; }, 'station-keep'() { ui.station = { mhz: radio.mhz.toFixed(1), name: stationName().startsWith('FM') ? '' : stationName(), fixed: true }; }, 'station-edit'(i) { const s = data.stations[i]; ui.station = { mhz: s.mhz.toFixed(1), name: s.name, old: s }; }, 'station-close'() { ui.station = null; },
  'station-save'() { const e = ui.station, mhz = Math.round(parseFloat(String(e.mhz).replace(',', '.')) * 10) / 10; if (!(mhz >= 87.5 && mhz <= 108)) return toast('תדר FM הוא בין 87.5 ל-108, למשל 91.1'); data.stations = [...data.stations.filter(s => s !== e.old && s.mhz !== mhz), { mhz, name: e.name.trim() || `FM ${mhz.toFixed(1)}` }].sort((a, b) => a.mhz - b.mhz); ui.station = null; },
  'station-remove'() { data.stations = data.stations.filter(s => s !== ui.station.old); ui.station = null; },
  'phone-tab'(id) { ui.tab = id; }, dialler() { page = 'phone'; ui.tab = 'dial'; }, key(k) { if (ui.typed.length < 14) ui.typed += k; }, erase() { ui.typed = ui.typed.slice(0, -1); }, missed(v) { ui.missed = !!v; }, 'log-clear'() { data.log = []; },
  star(n) { data.favourites = data.favourites.includes(n) ? data.favourites.filter(f => f !== n) : [...data.favourites, n]; },
  dial(number) { if (call) return toast('יש כבר שיחה פעילה'); ui.typed = ''; call = { number }; call.timer = setTimeout(() => { if (call) { call.since = Date.now(); paint(); } }, 2500); },
  answer() { call.since = Date.now(); }, hang() { if (call?.in && !call.since) call.refused = true; hang(); }, mute() { call.mute = !call.mute; }, 'call-out'() { call.out = !call.out; },
  'contact-new'() { ui.contact = { name: '', number: '' }; }, 'contact-edit'(n) { ui.contact = { ...person(n), old: person(n) }; }, 'contact-close'() { ui.contact = null; },
  'contact-save'() { const { name, number, old } = ui.contact, n = number.replace(/[^\d+*#]/g, ''); if (!name.trim() || !n) return toast('צריך שם ומספר'); data.contacts = [...data.contacts.filter(c => c !== old && c.number !== n), { name: name.trim(), number: n }].sort((a, b) => a.name.localeCompare(b.name, 'he')); if (old) data.favourites = data.favourites.map(f => f === old.number ? n : f); ui.contact = null; },
  'contact-remove'() { const n = ui.contact.old.number; data.contacts = data.contacts.filter(c => c.number !== n); data.favourites = data.favourites.filter(f => f !== n); ui.contact = null; },
  'media-side'(kind) { settings.media = kind; ui.loud = false; }, 'panel-song'(i) { start(SONGS[i], songs().filter(x => x.folder === SONGS[i].folder)); page = 'home'; },
  'media-look'(by) { const kind = settings.media, all = mediaFiles(kind), at = ui.picked[kind] ?? (kind === 'video' ? all.indexOf(offered()) : -1); ui.picked[kind] = at < 0 ? +by > 0 ? 0 : all.length - 1 : (at + +by + all.length) % all.length; }, 'media-folders'(kind) { Object.assign(ui, { kind, mediaTab: 'places', inside: null, mediaFind: null }); page = 'media'; },
  'media-tab'(id) { ui.mediaTab = id; ui.inside = null; }, 'media-in'(key) { ui.inside = key; }, 'media-grid'() { ui.grid = !ui.grid; }, 'media-find'() { ui.mediaFind = ui.mediaFind === null ? '' : null; }, kind(k) { ui.kind = k; ui.inside = null; ui.mediaTab = k === 'audio' ? 'all' : 'progress'; }, scan() { if (scanning) return; scanning = true; setTimeout(() => { scanning = false; paint(); }, 1500); },
  'media-star'(i) { VIDEOS[i].star = !VIDEOS[i].star; }, 'media-seen'(i) { const v = VIDEOS[i]; v.state = v.state === 'seen' ? 'new' : 'seen'; v.at = 0; },
  ...FILM,
  'media-song'(i) { const s = SONGS[i]; if (s.drive === 'כונן USB' && !usb) return toast('הקובץ נמצא בכונן USB. חבר אותו ונסה שוב.'); start(s, songs().filter(x => x.folder === s.folder)); page = 'music'; },
  cruise() { if (drive.nav.stage === 'READY') drive.go(); else drive.cruise(!drive.moving); }, fast() { drive.fast = !drive.fast; }, ring() { if (!call) { call = { number: '0550000102', in: true }; call.timer = setTimeout(() => { if (call && !call.since) { hang(); paint(); } }, 20000); } },
  usb() { usb = !usb; if (!usb && shownFilm()?.drive === 'כונן USB') { closeVideo(); toast('הכונן לא מחובר. המקום בסרטון נשמר.'); } if (!usb && now()?.drive === 'כונן USB') { player.playing = false; toast('הכונן לא מחובר'); } }, gps() { drive.signal(!drive.gps); },
  full() { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.().catch(() => {}); },
  again() { settings = DEFAULTS(); data = DATA(); history = []; page = 'home'; DO['map-cancel'](); call = null; usb = false; radio.on = false; radio.mhz = 91.1; player.list = []; player.i = -1; player.playing = false; ui.contact = ui.station = null; ui.mediaFind = ui.inside = null; ui.mediaTab = 'progress'; ui.chosen = ui.message = null; ui.loud = ui.looked = ui.asking = ui.arranging = false; Object.assign(passenger, { check: 'WORKS', others: false, exempt: [] }); DO['waze-close'](); ui.app = ''; Object.assign(volume, { level: 14, muted: false }); closeVideo(); Object.assign(film, { x: 0, y: 0, speed: 1, aspect: 0, texts: 'he', size: 100, colour: '#ffffff', sound: 0, volume: 100, repeat: 'off', leaving: 'sound' }); drive.signal(true); drive.fast = false; drive.stop(); drive.nav.home = drive.nav.work = null; drive.nav.recent = []; Object.assign(roads, { map: true, app: 'idle', picture: '21.12.2026', nav: '21.12.2026' }); save(); },
};

document.addEventListener('click', event => {
  const e = event.target.closest('[data-do]');
  if (!e || held) return;
  DO[e.dataset.do](e.dataset.arg, e);
  const text = $('#toast');
  paint();
  if (text) unit.append(text);
});

unit.addEventListener('input', event => {
  const e = event.target;
  if (e.id === 'where') { ui.where = e.value; ui.quick = null; paint(); }
  if (e.id === 'find') { ui.find = e.value; paint(); }
  if (e.id === 'mhz') ui.station.mhz = e.value;
  if (e.id === 'sname') ui.station.name = e.value;
  if (e.id === 'cname') ui.contact.name = e.value;
  if (e.id === 'cnumber') ui.contact.number = e.value;
  if (e.id === 'seek') player.at = +e.value;
  if (e.id === 'vseek') { shownFilm().at = +e.value; film.controls = Date.now(); watch(0); }
  if (e.id === 'vvolume') { film.volume = +e.value; $('#vvolumetext').textContent = film.volume + '%'; }
  if (e.id === 'place') { if (settings.media === 'video') shownFilm().at = +e.value; else player.at = +e.value; placed(+e.value); }
  if (e.id === 'volume') { volume.level = +e.value; volume.muted = false; stay(); }
  if (e.id === 'app') { ui.app = e.value; paint(); }
  if (e.id === 'mfind') { ui.mediaFind = e.value; paint(); }
  if (e.id === 'opacity' || e.id === 'hue') {
    // What changes under a moving finger is one step to undo, when it is let go.
    const l = settings.look, seed = e.id === 'hue' ? ofHue(+e.value) : l.accent, seen = l.background === 'plain' ? 1 : (e.id === 'opacity' ? e.value : l.opacity) / 100;
    for (const [where, opacity] of [[unit, 1], [$('.mini'), seen]]) for (const [k, v] of Object.entries(colours(dark(), seed, opacity, l.shell))) where.style.setProperty(k, v);
  }
});
unit.addEventListener('change', event => {
  const e = event.target;
  if (e.id === 'opacity') change({ look: { ...settings.look, opacity: +e.value } });
  if (e.id === 'hue') change({ look: { ...settings.look, accent: ofHue(+e.value) } });
  if (e.id === 'volume') paint();
  if (e.id === 'photo' && e.files[0]) { if (photo) URL.revokeObjectURL(photo); photo = URL.createObjectURL(e.files[0]); change({ look: { ...settings.look, background: 'photo' } }); }
});
unit.addEventListener('keydown', event => {
  if (event.key !== 'Enter') return;
  if (event.target.id === 'where') { const [first] = drive.search(ui.where); if (first) { DO.plan(drive.places.indexOf(first)); paint(); } }
  if (['mhz', 'sname'].includes(event.target.id)) { DO['station-save'](); if (!ui.station) paint(); }
  if (['cname', 'cnumber'].includes(event.target.id)) { DO['contact-save'](); if (!ui.contact) paint(); }
});

// ---- Dragging panels, and a long press to begin

let held = false;
unit.addEventListener('pointerdown', event => {
  const e = event.target.closest('.panel'), again = event.target.closest('[data-again]');
  if (event.target.closest('.small-film')) return dragFilm(event);
  if (event.target.closest('.handle')) return dragRow(event, event.target.closest('.handle'));
  if (again) return repeat(again);
  if (page === 'home' && e) {
    const { clientX: x, clientY: y } = event;
    const timer = setTimeout(() => { held = true; DO.go('edit'); paint(); setTimeout(() => { held = false; }, 400); }, 700);
    const cancel = m => { if (m.type !== 'pointermove' || Math.hypot(m.clientX - x, m.clientY - y) > 12) { clearTimeout(timer); for (const t of ['pointermove', 'pointerup', 'pointercancel']) removeEventListener(t, cancel); } };
    for (const t of ['pointermove', 'pointerup', 'pointercancel']) addEventListener(t, cancel);
    return;
  }
  const hold = page === 'edit' && event.target.closest('.hold,.corner');
  if (hold) dragPanel(event, hold.matches('.corner'), hold.matches('.corner') ? ui.chosen : hold.dataset.panel);
});

/** Rows of one height, so the way of the finger alone tells the new place. */
function dragRow(event, handle) {
  const row = handle.parentElement, rows = [...row.parentElement.children], list = row.closest('.scroll'), from = +handle.dataset.at, all = groups(), group = all[handle.dataset.group], step = 72;
  const begun = list.scrollTop;
  let y = event.clientY, to = from;
  const lay = () => {
    const way = clamp((y - event.clientY) / scale + list.scrollTop - begun, -from * step, (rows.length - 1 - from) * step);
    to = from + Math.round(way / step);
    rows.forEach((r, i) => { r.style.transform = `translateY(${i === from ? way : i > from && i <= to ? -step : i < from && i >= to ? step : 0}px)`; });
  };
  event.preventDefault();
  row.classList.add('lift');
  // At the edge of what is seen the list goes on under the finger.
  const going = setInterval(() => { const box = list.getBoundingClientRect(), by = y < box.top + 40 ? -6 : y > box.bottom - 40 ? 6 : 0; if (by) { list.scrollTop += by; lay(); } }, 16);
  const drag = m => { y = m.clientY; lay(); };
  const drop = m => {
    clearInterval(going);
    for (const [t, f] of [['pointermove', drag], ['pointerup', drop], ['pointercancel', drop]]) removeEventListener(t, f);
    if (m.type === 'pointerup' && to !== from) { group.splice(to, 0, ...group.splice(from, 1)); change({ shortcuts: all.flat() }); }
    paint();
  };
  addEventListener('pointermove', drag);
  addEventListener('pointerup', drop);
  addEventListener('pointercancel', drop);
}

/** One touch is one step, and a finger that stays goes on. */
function repeat(button) {
  let going;
  const { key: k, arg } = button.dataset, begin = setTimeout(() => { held = true; going = setInterval(() => { DO.grow(arg, { dataset: { key: k } }); paint(); }, 90); }, 500);
  const end = () => { clearTimeout(begin); clearInterval(going); for (const t of ['pointerup', 'pointercancel']) removeEventListener(t, end); if (going) setTimeout(() => { held = false; }, 50); };
  for (const t of ['pointerup', 'pointercancel']) addEventListener(t, end);
}

function dragPanel(event, sizing, id) {
  const from = settings.layout.find(p => p.id === id), { x, y } = spot(from, REDUCED), target = document.createElement('div'), lifted = sizing ? [] : unit.querySelectorAll(`[data-panel=${id}]`);
  let next = null, far = false;
  const drag = m => {
    const dx = (m.clientX - event.clientX) / scale, dy = (m.clientY - event.clientY) / scale;
    if (!far && Math.hypot(dx, dy) < 6) return;
    far = true;
    for (const e of lifted) { e.classList.add('lift'); e.style.transform = `translate(${dx}px,${dy}px)`; }
    const cols = Math.round(-dx / x), rows = Math.round(dy / y);
    const wanted = sizing ? { ...from, width: clamp(from.width + cols, 1, COLUMNS - from.column), height: clamp(from.height + rows, 1, ROWS - from.row) } : { ...from, column: clamp(from.column + cols, 0, COLUMNS - from.width), row: clamp(from.row + rows, 0, ROWS - from.height) };
    next = (sizing ? resize : move)(settings.layout, wanted);
    target.className = 'target' + (next ? '' : ' no');
    target.style.cssText = `${css(spot(next?.find(p => p.id === id) ?? wanted, REDUCED))};--s:${REDUCED * SCALES[settings.display]}`;
    if (!target.isConnected) $('#grid').append(target);
    $('#hint').textContent = next ? HELP : NO_ROOM;
  };
  const drop = m => {
    for (const [t, f] of [['pointermove', drag], ['pointerup', drop], ['pointercancel', drop]]) removeEventListener(t, f);
    if (!far) return;
    held = true;
    setTimeout(() => { held = false; }, 50);
    DO.choose(id);
    if (m.type === 'pointerup') arrange(next);
    paint();
  };
  addEventListener('pointermove', drag);
  addEventListener('pointerup', drop);
  addEventListener('pointercancel', drop);
}

let scale = 1;
function fit() { scale = Math.min(stage.clientWidth / 1280, stage.clientHeight / 720); unit.style.transform = `translate(-50%,-50%) scale(${scale})`; }
new ResizeObserver(fit).observe(stage);
fit();
paint();
fetch(new URL('news.txt', import.meta.url)).then(r => r.text()).then(text => { news = text.trim().split(/\r?\n\r?\n/).map(b => { const [version, ...lines] = b.split(/\r?\n/); return { version, lines }; }); paint(); });
drive.start(dark(), colours(dark(), settings.look.accent, 1, settings.look.shell)['--accent']).then(show);

/** What the address asked for. */
async function show() {
  document.body.classList.toggle('bare', bare);
  if (SETS[asked.get('set')]) settings.look = setOf(asked.get('set'));
  const look = Object.fromEntries(['mode', 'background', 'shell', 'corners', 'frame', 'clock'].filter(k => asked.has(k)).map(k => [k, asked.get(k)]));
  Object.assign(settings.look, look);
  if (asked.has('accent')) settings.look.accent = '#' + asked.get('accent').replace(/[^0-9a-f]/gi, '').padEnd(6, '0').slice(0, 6);
  if (SCALES[asked.get('display')]) settings.display = asked.get('display');
  if (['HEBREW', 'BOTH'].includes(asked.get('date'))) settings.date.kind = asked.get('date');
  const want = asked.get('show');
  if (bare) { usb = true; start(SONGS[3], SONGS.slice(3, 6)); player.at = 96; }
  if (want === 'nav' || want === 'drive') {
    while (!drive.places.length) await new Promise(r => setTimeout(r, 100));
    drive.plan(drive.places.find(p => p.name === 'רחביה') ?? drive.places[0]);
    drive.go();
    if (bare) { drive.walked = 640; drive.speed = 52; drive.still = true; }
    page = want === 'nav' ? 'nav' : 'home';
    if (bare) { await new Promise(r => setTimeout(r, 1500)); drive.camera(); }
  } else if (want === 'look') { DO.go('edit'); ui.part = 'sets'; } else if (want === 'waze') {
    while (!drive.places.length) await new Promise(r => setTimeout(r, 100));
    drive.plan(drive.places.find(p => p.name === 'רחביה') ?? drive.places[0]);
    page = 'nav';
  } else if (want === 'maps') { ui.from = 'own'; page = 'maps'; } else if (SCREENS[want]) DO.go(want);
  if (TABS[asked.get('tab')]) ui.part = asked.get('tab');
  if (want === 'media' && bare) ui.mediaTab = 'all';
  if (want === 'video' || want === 'window') {
    usb = true;
    openVideo(want === 'video' ? 4 : 1, true);
    if (bare) { VIDEOS[4].at = 96; film.controls = Date.now() + 1e9; drive.speed = 0; }
    page = want === 'video' ? 'video' : 'home';
    film.small = want === 'window';
  }
  if (want === 'phone' && bare) { ui.tab = 'dial'; ui.typed = '3'; }
  paint();
}
// For the site's own test page and for the curious.
window.demo = { drive, film, roads, ui, volume, passenger, waze, get page() { return page; }, get settings() { return settings; } };
