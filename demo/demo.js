// An interactive copy of the launcher's screens. Nothing here reaches a real car, phone or radio.
import { ICONS } from './icons.js';
import { COLUMNS, ROWS, SMALLEST, move, resize, add, colours, sunIsUp } from './rules.js';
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

const PANELS = { map: ['מפה', 'map'], clock: ['שעון', 'clock'], media: ['מדיה', 'song'], radio: ['רדיו', 'radio'], phone: ['טלפון', 'phone'], speed: ['מהירות', 'gauge'], shortcuts: ['קיצורי דרך', 'apps'] };
const PLACES = { nav: ['ניווט', 'navigation'], phone: ['טלפון', 'phone'], music: ['מוזיקה', 'song'], radio: ['רדיו', 'radio'], media: ['וידאו', 'video'], settings: ['הגדרות', 'settings'], edit: ['עיצוב', 'edit'], apps: ['הכול', 'apps'] };
const COLOURS = { '#f0a83a': 'ענבר', '#e0be62': 'זהב', '#ffd93b': 'צהוב', '#ff8a3d': 'כתום', '#ff7f6b': 'אלמוג', '#f0504e': 'אדום', '#ff8fb8': 'ורוד', '#e06bd6': 'מג׳נטה', '#b48cff': 'סגול', '#8088ff': 'אינדיגו', '#6f9dff': 'כחול', '#45c4f5': 'תכלת', '#4cc9b0': 'טורקיז', '#7ccf6a': 'ירוק', '#b9db4a': 'ליים', '#d9d4c8': 'חול' };
const SHELL_NAMES = { SLATE: 'אפור כחלחל', BLACK: 'שחור מלא', MIDNIGHT: 'כחול לילה', GRAPHITE: 'חום חם', FOREST: 'ירוק יער', WINE: 'בורדו' };
const CORNERS = { SHARP: ['ישרות', 6, 4], ROUND: ['מעוגלות', 20, 14], SOFT: ['רכות', 34, 26] };
const FRAMES = { NONE: 'בלי', LINE: 'קו עדין', ACCENT: 'קו צבעוני' };
const CLOCKS = { RING: 'עיגול', BAR: 'פס', HANDS: 'מחוגים' };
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
  layout: [place('map', 0, 0, 5, 5), place('clock', 5, 0, 4, 3), place('radio', 5, 3, 2, 2), place('speed', 7, 3, 2, 2), place('media', 9, 0, 3, 5), place('shortcuts', 0, 5, 12, 1)],
  look: { ...LOOK }, shortcuts: ['nav', 'phone', 'music', 'media', 'edit', 'apps'], turns: true,
});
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
let settings = (bare ? null : load()) ?? DEFAULTS();
let data = DATA();
let page = 'home', history = [], sheet = null, call = null, usb = false, scanning = false;
const ui = { tab: 'fav', typed: '', missed: false, find: '', contact: null, station: null, where: '', quick: null, mediaTab: 'progress', kind: 'video', grid: false, mediaFind: null, look: 'sets', music: 'folders', inside: null, map: null };
const radio = { on: false, mhz: 91.1 };
const player = { list: [], i: -1, at: 0, playing: false, shuffle: false, repeat: 'off' };
/** The open video, and what the owner chose in the player. */
const film = { i: -1, playing: false, small: false, x: 0, y: 0, library: true, controls: 0, locked: false, sheet: null, speed: 1, aspect: 0, texts: 'he', size: 100, colour: '#ffffff', sound: 0, volume: 100, repeat: 'off', leaving: 'window', told: null };
const roads = { picture: '21.12.2026', nav: '22.12.2026', state: 'idle', percent: 0 };
const drive = new Drive(() => paint());
drive.turns = settings.turns;
drive.progressed = () => { for (const [q, html] of [['#guide', guideCard], ['#left', leftCard], ['#nextturn', nextTurn], ['#trip', tripCard]]) { const e = $(q); if (e) put(e, html()); } };

function load() { try { return JSON.parse(localStorage.getItem('car-demo-9')); } catch { return null; } }
function save() { if (bare) return; try { localStorage.setItem('car-demo-9', JSON.stringify(settings)); } catch { /* A private window keeps nothing. */ } }
const put = (e, html) => { if (e.shown !== html) { e.innerHTML = html; e.shown = html; } };
const dark = () => settings.look.mode === 'auto' ? !sunIsUp(Date.now(), 31.8, 35.2) : settings.look.mode === 'dark';
const driving = () => drive.speed >= 8;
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

const FACES = {
  map: () => `<div class="map" data-map="panel"></div><div class="over"><div class="row" style="gap:8px;align-items:flex-start"><div class="grow" id="nextturn">${nextTurn()}</div>${compass()}</div><div><div class="credit">© OpenStreetMap, המפה מתאריך ${roads.picture}</div>${drive.nav.stage === 'DRIVING' ? `<button class="card trip" id="trip" data-do="go" data-arg="nav" aria-label="נתוני הנסיעה">${tripCard()}</button>` : btn('פתח ניווט', 'navigation', 'go', 'primary wide', 'nav')}</div></div>`,
  clock: () => ({
    RING: '<div class="clock"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" fill="none" stroke="var(--track)" stroke-width="3"/><path class="arc" fill="none" stroke="var(--accent)" stroke-width="3"/><circle class="dot" r="2.7" fill="var(--text)"/></svg><div class="t"><b></b><span class="muted"></span></div></div>',
    BAR: '<div class="clock line"><div class="t"><b></b><span class="muted"></span></div><div class="seconds" dir="ltr"><i></i></div></div>',
    HANDS: `<div class="clock"><svg viewBox="-50 -50 100 100" aria-hidden="true">${Array.from({ length: 60 }, (_, i) => `<path d="M0,-47.500V${i % 5 ? -45.5 : -43.5}" transform="rotate(${i * 6})" stroke="var(--${i % 5 ? 'track' : 'accent'})" stroke-width="${i % 5 ? 0.6 : 1.1}" stroke-linecap="round"/>`).join('')}${Array.from({ length: 12 }, (_, i) => { const a = (i + 1) * Math.PI / 6; return `<text x="${36.5 * Math.sin(a)}" y="${3.6 - 36.5 * Math.cos(a)}" font-size="10" font-weight="500" text-anchor="middle" fill="var(--text)">${i + 1}</text>`; }).join('')}<text class="date" y="19" font-size="6.400" text-anchor="middle" fill="var(--muted)"></text><g stroke-linecap="round"><path class="hour" d="M0,5V-23" stroke="var(--text)" stroke-width="2.800"/><path class="minute" d="M0,5V-34" stroke="var(--text)" stroke-width="1.900"/><path class="second" d="M0,5V-40" stroke="var(--accent)" stroke-width="0.800"/></g><circle r="2.300" fill="var(--accent)"/></svg></div>`,
  })[settings.look.clock],
  speed: () => '<div class="gauge"><svg viewBox="0 0 100 100" aria-hidden="true"><path d="M18.9,81.1A44,44 0 1 1 81.1,81.1" fill="none" stroke="var(--track)" stroke-width="5" stroke-linecap="round"/><path class="arc" d="M18.9,81.1A44,44 0 1 1 81.1,81.1" pathLength="100" fill="none" stroke="var(--accent)" stroke-width="5" stroke-linecap="round" stroke-dasharray="0 200"/></svg><div class="t"><b style="font-size:64px"></b><span class="muted"></span></div></div>',
  media: () => {
    const tall = settings.layout.find(p => p.id === 'media').height >= 4, v = shownFilm(), s = now();
    // An open video that is paused gives way to a song that plays.
    const film_ = v && (film.playing || !(s && player.playing)), waits = VIDEOS.find(x => x !== v && x.state === 'progress' && reachable(x)) ?? VIDEOS.find(x => x !== v && x.state === 'new' && reachable(x));
    const fresh = VIDEOS.filter(x => x.state === 'new' && reachable(x)).length;
    const doors = `<div class="foot"><button data-do="go" data-arg="music"><span class="accent">${icon('song')}</span><span>שמע</span></button><button data-do="go" data-arg="media"><span class="accent">${icon('video')}</span><span>וידאו${fresh ? ` (${fresh})` : ''}</span></button></div>`;
    const line = (at, length) => `<span class="bar" dir="ltr" style="width:100%"><i id="mediabar" style="width:${at / length * 100}%"></i></span>`;
    const keys = (playing, back, on, next) => `<div class="keys3" dir="ltr">${only('הקודם', 'step_back', back)}${only(playing ? 'השהיה' : 'ניגון', playing ? 'pause' : 'play', on, '', 'main')}${only('הבא', 'step_forward', next)}</div>`;
    const offer = x => `<button class="offer" data-do="play-video" data-arg="${VIDEOS.indexOf(x)}"><img src="${picture(x.film, false, HUES)}" alt=""><span class="one">${x.name}</span><span class="muted small">${x.at ? `המשך מ־${minutes(x.at)}` : 'סרטון חדש'}</span></button>`;
    if (!film_ && !s) return `<div class="mediabox">${waits && tall ? `<button class="wait" data-do="play-video" data-arg="${VIDEOS.indexOf(waits)}"><img src="${picture(waits.film, false, HUES)}" alt=""><span class="one">${waits.name}</span><span class="muted small">${waits.at ? `המשך מ־${minutes(waits.at)}` : 'סרטון חדש'}</span>${line(waits.at, waits.length)}</button>` : waits ? offer(waits) : ''}</div>${doors}`;
    const main = film_ ? `<button class="playing" data-do="open-video">${tall ? `<img class="art" src="${picture(v.film, false, HUES)}" alt="">` : ''}<span class="one">${v.name}</span><span class="muted small one">${v.folder}</span>${line(v.at, v.length)}</button>${keys(film.playing, 'video-previous', 'panel-video', 'video-next')}`
      : `<button class="playing" data-do="go" data-arg="music">${tall ? `<span class="art cover">${icon('song', 60)}</span>` : ''}<span class="one">${s.title}</span><span class="muted small one">${s.artist}</span>${line(player.at, s.length)}</button>${keys(player.playing, 'previous', 'toggle', 'next')}`;
    return `<div class="mediabox">${main}${tall && waits ? offer(waits) : ''}</div>${tall ? doors : ''}`;
  },
  radio: () => `<button class="above" data-do="go" data-arg="radio"><span class="${radio.on ? 'accent' : 'muted'}">${icon('radio')}</span><span class="one" style="max-width:100%">${stationName()}</span><span class="muted">FM ${radio.mhz.toFixed(1)}</span></button><div class="foot">${radio.on ? only('התחנה הבאה', 'step_forward', 'station', '1') + only('התחנה הקודמת', 'step_back', 'station', '-1') : `<button data-do="radio-on">${icon('play')}<span>הפעלה</span></button>`}</div>`,
  phone: () => `<button class="above" data-do="go" data-arg="phone"><span class="accent">${icon('phone')}</span><span>${data.favourites.length ? title(data.favourites[0]) : 'טלפון'}</span></button><div class="foot"><button data-do="dialler">${icon('keypad')}<span>חייגן</span></button></div>`,
  shortcuts: () => `<div class="short">${settings.shortcuts.map(id => `<button data-do="go" data-arg="${id}"><span class="accent">${icon(PLACES[id][1])}</span><span class="one">${PLACES[id][0]}</span></button>`).join('')}</div>`,
};

const compass = () => `<button class="icon-btn solid" data-do="turns" aria-label="${drive.turns ? 'הצפון למעלה' : 'המפה מסתובבת עם הרכב'}" title="${drive.turns ? 'הצפון למעלה' : 'המפה מסתובבת עם הרכב'}"><span id="needle" class="${drive.turns ? 'accent' : ''}" style="display:flex">${icon('compass')}</span></button>`;
function nextTurn() {
  const p = drive.nav.progress;
  if (drive.nav.stage !== 'DRIVING' || !p) return `<span class="tag">${icon('position')}<span>${drive.live ? 'המיקום שלי' : 'אין קליטת GPS'}</span></span>`;
  return `<button class="row card" style="flex-direction:row;padding:8px 14px;width:100%" data-do="go" data-arg="nav">${turnSvg(p.step, 52)}<span class="grow"><span class="big${drive.live ? '' : ' muted'}" style="display:block">${kmText(p.left)}</span><span class="muted one" style="display:block">${drive.live ? p.step.road : 'אין קליטת GPS'}</span></span></button>`;
}
const guideCard = () => { const p = drive.nav.progress; return p ? `<div class="card"><div class="row" style="gap:18px">${turnSvg(p.step, 84)}<span class="${drive.live ? '' : 'muted'}" style="font-size:52px;font-weight:600">${kmText(p.left)}</span></div><div style="font-size:28px">${p.step.turn === 'ARRIVE' ? 'אל היעד' : p.step.text}</div></div>${p.then ? `<div class="tag" style="margin-top:8px;border-radius:var(--rs);padding:10px 18px"><span class="muted">ואחר כך</span>${turnSvg(p.then, 34)}</div>` : ''}` : ''; };
const clockAt = s => new Date(Date.now() + s * 1000).toTimeString().slice(0, 5);
const leftCard = () => { const p = drive.nav.progress; return p ? `<div class="row" style="justify-content:space-between"><span class="big">${clockAt(p.seconds)}</span><span class="muted">${timeText(p.seconds)}</span><span class="muted">${kmText(p.metres)}</span></div>` : ''; };

const tripCard = () => { const p = drive.nav.progress, r = drive.nav.route; return p && r ? `<span class="row" style="justify-content:space-between;width:100%"><span class="row" style="gap:8px"><span class="accent">${icon('flag', 30)}</span><b>${clockAt(p.seconds)}</b></span><span>${timeText(p.seconds)}</span><span class="muted">${kmText(p.metres)}</span></span><span class="bar" dir="ltr" style="width:100%"><i style="width:${Math.max(0, Math.min(100, (1 - p.metres / r.at.at(-1)) * 100))}%"></i></span>` : ''; };

const HUES = { bg: '#0d1117', accent: '#f0a83a', text: '#f2f4f7' };
const step = () => [(1280 - 24 + 12) / COLUMNS, 0];
function box(p, height) { const w = step()[0], h = (height + 12) / ROWS; return `right:${p.column * w}px;top:${p.row * h}px;width:${p.width * w - 12}px;height:${p.height * h - 12}px`; }

const SCREENS = {
  home: () => `<div id="grid">${settings.layout.map(p => panel(p, 696)).join('')}</div>`,
  edit: () => `<div class="row" style="height:76px">${btn('סיום', 'done', 'finish', 'primary')}<div class="grow" style="background:var(--panel);border-radius:var(--rs);padding:4px 14px" id="hint">גרור פנל להזזה. גרור את הפינה לשינוי גודל.</div>${history.length ? btn('ביטול', 'undo', 'undo') : ''}${btn('איפוס', 'reset', 'reset')}${btn('פנלים', 'panels', 'sheet', sheet === 'panels' ? 'primary' : '', 'panels')}${btn('מראה', 'palette', 'sheet', sheet === 'look' ? 'primary' : '', 'look')}</div><div id="grid">${settings.layout.map(p => panel(p, 608, true)).join('')}</div>${sheet ? `<div class="sheet scroll">${sheet === 'look' ? lookSheet() : panelSheet()}</div>` : ''}`,
  shortcuts: () => `<div class="row">${btn('סיום', 'done', 'open', 'primary', 'edit')}<span class="big grow">קיצורי דרך</span></div><div class="grid2 scroll">${Object.entries(PLACES).map(([id, [name, i]]) => `<button class="choice" style="background:var(--panel)" data-do="shortcut" data-arg="${id}"><span class="accent">${icon(i)}</span><span class="grow">${name}</span>${settings.shortcuts.includes(id) ? icon('done') : ''}</button>`).join('')}</div>`,
  nav: navScreen, maps: mapsScreen, music: musicScreen, radio: radioScreen, phone: phoneScreen, media: mediaScreen, video: videoScreen, 'video-settings': videoSettings,
  apps: () => `<div class="row">${btn('בית', 'home', 'home')}<span class="big grow">כל האפליקציות</span>${btn('עדכון מפה', 'map', 'open', '', 'maps')}</div><div class="apps scroll">${[...Object.entries(PLACES).filter(([id]) => id !== 'apps').map(([id, [name, i]]) => [name, i, 'go', id]), ['אקולייזר', 'equalizer'], ['קבצים', 'folder'], ['לוח עברי', 'star'], ['מזג אוויר', 'sun']].map(([name, i, act, arg]) => `<button data-do="${act ?? 'elsewhere'}" data-arg="${arg ?? name}"><span class="face">${icon(i)}</span><span class="one" style="max-width:100%">${name}</span></button>`).join('')}</div>`,
  settings: () => `<div class="row">${btn('בית', 'home', 'home')}<span class="big grow">הגדרות</span></div><div class="empty">ברכב נפתח כאן מסך ההגדרות של המכשיר עצמו.</div>`,
};

function panel(p, height, editing) {
  const round = p.id === 'clock' && !editing && settings.look.clock !== 'BAR' ? (() => { const w = p.width * step()[0] - 12, h = p.height * (height + 12) / ROWS - 12, d = Math.min(w, h); return `right:${p.column * step()[0] + (w - d) / 2}px;top:${p.row * (height + 12) / ROWS + (h - d) / 2}px;width:${d}px;height:${d}px`; })() : null;
  return `<section class="panel${round ? ' round' : ''}${editing ? ' edit' : ''}" data-panel="${p.id}" style="${round ?? box(p, height)}" aria-label="${PANELS[p.id][0]}"><div class="face"${editing ? ' inert' : ' style="height:100%"'}>${FACES[p.id]()}</div>${editing ? `<button class="hide" data-do="hide" data-arg="${p.id}" aria-label="הסתרת ${PANELS[p.id][0]}">${icon('hide')}</button><span class="size" title="שינוי גודל">${icon('size')}</span>` : ''}</section>`;
}

const PARTS = { sets: ['ערכות', 'star'], colours: ['צבעים', 'palette'], background: ['רקע', 'image'], panels: ['פנלים', 'panels'], clock: ['שעון', 'clock'] };
/** A little home screen in that look. */
function preview(look) {
  const night = look.mode !== 'light', c = colours(night, look.accent, 1, look.shell), r = CORNERS[look.corners][1] / 3.4;
  const line = look.frame === 'ACCENT' ? c['--accent'] : look.frame === 'LINE' ? c['--muted'] : 'transparent', back = look.background === 'plain' || look.background === 'photo' ? '' : `background-image:url(${picture(look.background, night, { bg: c['--bg'], accent: c['--accent'], text: c['--text'] })});`;
  const part = (x, y, w, h, more = '') => `<i style="right:${x}%;top:${y}%;width:${w}%;height:${h}%;border-radius:${r}px;background:${c['--panel']};border-color:${line}${more}"></i>`;
  return `<span class="mini-home" style="${back}background-color:${c['--bg']}">${part(5, 8, 40, 60)}${part(49, 8, 46, 60)}${part(5, 74, 90, 18)}<u style="right:58%;top:22%;background:${c['--accent']}"></u></span>`;
}
const card = (name, on, act, key, value, inner) => `<button class="pick ${on ? 'on' : ''}" data-do="${act}" data-key="${key}" data-arg="${value}">${inner}<span class="one">${name}</span></button>`;
function lookSheet() {
  const l = settings.look, mark = `<span class="mark">${icon('done', 24)}</span>`, three = inner => `<div class="picks">${inner}</div>`;
  const part = {
    sets: () => three(Object.entries(SETS).map(([id, [name]]) => card(name, JSON.stringify(setOf(id)) === JSON.stringify(l), 'set', '', id, preview(setOf(id)))).join('')),
    colours: () => `<h3>יום ולילה</h3>${three([['dark', 'כהה', 'moon'], ['light', 'בהיר', 'sun'], ['auto', 'לפי השקיעה', 'sunset']].map(([id, name, i]) => card(name, l.mode === id, 'look', 'mode', id, icon(i))).join(''))}
<h3>גוון המעטפת</h3>${three(Object.entries(SHELL_NAMES).map(([id, name]) => card(name, l.shell === id, 'look', 'shell', id, preview({ ...l, shell: id, background: 'plain', mode: dark() ? 'dark' : 'light' }))).join(''))}
<h3>צבע הדגשה</h3><div class="swatches">${Object.entries(COLOURS).map(([c, name]) => `<button aria-label="${name}" title="${name}" class="${l.accent === c ? 'on' : ''}" style="background-color:${c}" data-do="look" data-key="accent" data-arg="${c}">${l.accent === c ? mark : ''}</button>`).join('')}</div>
<label class="row"><span class="grow">צבע חופשי</span><input type="color" id="free" value="${l.accent}" style="width:120px;height:56px"></label>`,
    background: () => `${l.background === 'plain' ? '' : `<label><h3>אטימות הפנלים</h3><input id="opacity" type="range" min="80" max="100" value="${l.opacity}"></label>`}<label class="choice" style="cursor:pointer">${icon('image')}<span class="grow">תמונה מהמכשיר</span><input id="photo" type="file" accept="image/*" hidden></label>
${three(card('חלק', l.background === 'plain', 'look', 'background', 'plain', '<span class="mini-home" style="background:var(--bg)"></span>') + Object.entries(SCENES).map(([id, name]) => card(name, l.background === id, 'look', 'background', id, `<span class="mini-home" style="background-image:url(${picture(id, dark(), hues())})"></span>`)).join(''))}`,
    panels: () => `<h3>פינות</h3>${three(Object.entries(CORNERS).map(([id, [name]]) => card(name, l.corners === id, 'look', 'corners', id, preview({ ...l, corners: id }))).join(''))}<h3>מסגרת</h3>${three(Object.entries(FRAMES).map(([id, name]) => card(name, l.frame === id, 'look', 'frame', id, preview({ ...l, frame: id }))).join(''))}`,
    clock: () => three(Object.entries(CLOCKS).map(([id, name]) => card(name, l.clock === id, 'look', 'clock', id, { RING: '<svg viewBox="0 0 48 48" class="face3"><circle cx="24" cy="24" r="20"/><path d="M24,4A20,20 0 0 1 38,38" class="lit"/><text x="24" y="28">16:30</text></svg>', BAR: '<svg viewBox="0 0 48 48" class="face3"><text x="24" y="26" style="font-size:16px">16:30</text><path d="M5,37H43"/><path d="M5,37H28" class="lit"/></svg>', HANDS: '<svg viewBox="0 0 48 48" class="face3"><circle cx="24" cy="24" r="20"/><path d="M24,24V11M24,24L33,29" class="ink"/><path d="M24,24L13,34" class="lit"/></svg>' }[id])).join('')),
  }[ui.look]();
  return `<div class="parts">${Object.entries(PARTS).map(([id, [name, i]]) => tile(name, i, 'look-part', ui.look === id ? 'on' : 'in', id)).join('')}</div>${part}`;
}

function panelSheet() {
  const shown = id => settings.layout.some(p => p.id === id);
  return `<h3>פנלים מוצגים</h3>${Object.entries(PANELS).map(([id, [name, i]]) => `<button class="choice" data-do="${shown(id) ? 'hide' : 'show'}" data-arg="${id}">${icon(i)}<span class="grow">${name}</span>${shown(id) ? icon('done') : ''}</button>`).join('')}<h3>קיצורי דרך</h3>${btn('בחירת קיצורי הדרך', 'apps', 'open', 'in', 'shortcuts')}`;
}

function navScreen() {
  const n = drive.nav, KIND = { FUEL: 'fuel', PARKING: 'parking', SYNAGOGUE: 'synagogue', STREET: 'route', TOWN: 'map', QUARTER: 'map' };
  const rows = list => `<div class="places scroll">${list.map(p => `<button data-do="plan" data-arg="${drive.places.indexOf(p)}"><span class="accent">${icon(KIND[p.kind] ?? 'flag')}</span><span class="grow"><span class="one" style="display:block">${esc(p.name || 'תדלוק')}</span><span class="muted small one" style="display:block">${esc(p.detail)}</span></span><span class="muted small">${kmText(p.metres)}</span></button>`).join('')}</div>`;
  let side;
  if (n.stage === 'DRIVING') side = `<div id="guide">${guideCard()}</div><div class="card" style="margin-top:auto"><div id="left">${leftCard()}</div><div class="row" style="gap:8px">${tile('בית', 'home', 'home', 'in')}${tile(n.sound ? 'הקראה פועלת' : 'מושתק', n.sound ? 'volume' : 'volume_off', 'sound', 'in')}${tile('סיום', 'close', 'nav-stop', 'in')}</div></div>`;
  else if (n.stage !== 'IDLE') {
    const t = n.target, r = n.route;
    side = `<div class="card"><div class="row"><span class="accent">${icon(KIND[t.kind] ?? 'flag')}</span><div class="grow"><div class="big">${esc(t.name || 'תדלוק')}</div><div class="muted">${esc(t.detail)}</div></div></div>${n.stage === 'ARRIVED' ? `<div class="accent">הגעת ליעד</div>${btn('סגירה', 'done', 'nav-stop', 'primary wide')}` : `<div class="row" style="justify-content:space-between"><b style="font-size:40px;font-weight:600">${timeText(r.time.at(-1))}</b><span style="text-align:end"><div>${kmText(r.at.at(-1))}</div><div class="muted">הגעה ב־${clockAt(r.time.at(-1))}</div></span></div>${btn('התחל', 'navigation', 'nav-go', 'primary wide')}<div class="row" style="gap:8px">${tile('ביטול', 'close', 'nav-stop', 'in')}${tile('שמור כבית', 'home', 'keep', n.home === t ? 'on' : 'in', 'home')}${tile('שמור כעבודה', 'work', 'keep', n.work === t ? 'on' : 'in', 'work')}</div>`}</div>`;
  } else {
    const found = ui.quick ? drive.nearest(ui.quick) : ui.where.trim() ? drive.search(ui.where) : null;
    side = `${driving() ? '<div class="card muted">בנסיעה אפשר לבחור מהרשימה</div>' : `<div class="field" style="border-radius:var(--r);padding-left:0"><span class="accent">${icon('search')}</span><input id="where" class="big" placeholder="לאן?" aria-label="לאן?" autocomplete="off" value="${esc(ui.where)}">${ui.where ? only('מחיקה', 'close', 'where-clear') : ''}</div>`}
<div class="row" style="gap:8px">${[['FUEL', 'תדלוק', 'fuel'], ['PARKING', 'חניה', 'parking'], ['SYNAGOGUE', 'בתי כנסת', 'synagogue']].map(([k, name, i]) => tile(name, i, 'quick', ui.quick === k ? 'on' : '', k)).join('')}</div>
${found ? (found.length ? rows(found) : '<div class="card muted">לא נמצא. בהדגמה יש יעדים בירושלים בלבד, למשל: יפו, רחביה, הכותל.</div>') : `${n.home || n.work ? `<div class="row" style="gap:8px">${n.home ? btn('הביתה', 'home', 'plan', 'grow', drive.places.indexOf(n.home)) : ''}${n.work ? btn('לעבודה', 'work', 'plan', 'grow', drive.places.indexOf(n.work)) : ''}</div>` : ''}${rows(n.recent.length ? n.recent : drive.places.filter(p => !['FUEL', 'PARKING', 'SYNAGOGUE'].includes(p.kind)).slice(0, 6))}<div class="row" style="gap:8px">${tile('חזרה', 'back', 'home')}${tile('מפות', 'download', 'open', '', 'maps')}${tile('אפליקציה אחרת', 'apps', 'elsewhere', '', 'ניווט אחרת')}</div>`}`;
  }
  return `<div class="grow" style="position:relative;border-radius:var(--r);overflow:hidden;background:var(--panel)"><div class="map" data-map="full"></div><div class="side">${side}</div><div style="position:absolute;top:12px;left:12px;display:flex;flex-direction:column;gap:12px">${compass()}${drive.following ? '' : only('חזרה למיקום שלי', 'position', 'center', '', 'solid')}</div>${drive.live ? '' : `<span class="tag muted" style="position:absolute;bottom:12px;left:12px">${icon('position')}אין קליטת GPS</span>`}</div>`;
}

function mapsScreen() {
  const s = roads.state, installed = (name, i, date) => `<div class="card grow" style="flex-direction:row;align-items:center"><span class="accent">${icon(i, 44)}</span><div><div>${name}</div><div class="muted">מתאריך ${date}</div></div></div>`;
  return `<div class="row">${btn('חזרה', 'back', 'open', '', 'nav')}<span class="big grow">מפות</span><span class="muted" dir="ltr">© OpenStreetMap contributors</span></div>
<div class="row">${installed('תצוגת המפה', 'map', roads.picture)}${installed('חישוב מסלול וחיפוש', 'route', roads.nav)}</div>
${s === 'load' ? `<div class="card"><div class="row"><span class="accent">${icon('download')}</span><span class="grow" id="percent">${roads.percent}%. הקיימת ממשיכה לעבוד.</span>${btn('ביטול', 'close', 'map-cancel', 'in')}</div><div class="bar"><i id="percentbar" style="width:${roads.percent}%"></i></div></div>` : s === 'done' || s === 'current' ? `<div class="card" style="flex-direction:row"><span class="accent">${icon('done')}</span>${s === 'done' ? 'המפה הותקנה' : 'המפה מעודכנת'}</div>` : ''}
<div class="row grow" style="align-items:stretch"><div class="card grow"><span class="big">עדכון דרך הרשת</span><span class="muted">צריך Wi-Fi או שיתוף מהטלפון. שום דבר לא יורד לפני שתאשר.</span>${s === 'offer' ? `<span>יש מפה מתאריך 20.1.2027, 237 מ"ב</span>${btn('הורדה', 'download', 'map-load', 'primary wide')}` : btn(s === 'check' ? 'בודק…' : 'בדוק עדכון', 'refresh', 'map-check', 'primary wide')}</div>
<div class="card grow"><span class="big">עדכון מקובץ</span><span class="muted">העתק את קובצי המפה לכונן USB וחבר אותו</span><div class="row">${btn('חפש בכוננים', 'drive', 'map-look', 'in grow')}</div>${ui.map === 'looked' ? (usb ? ['israel.pmtiles 193', 'israel.nav 43'].map(f => { const [name, size] = f.split(' '); return `<div class="row"><div class="grow"><div dir="ltr" style="text-align:right">${name}</div><div class="muted" dir="ltr" style="text-align:right">${size} MB</div></div>${btn('התקנה', 'done', 'map-load', 'in')}</div>`; }).join('') : '<span class="muted">לא נמצאו קובצי מפה. חבר כונן בכפתור שמתחת למסך.</span>') : ''}</div></div>`;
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
  if (ui.tab === 'people') { const list = data.contacts.filter(c => (c.name + c.number).includes(ui.find)); return tabs + (driving() ? '<div class="muted">חיפוש ועריכה זמינים כשהרכב עומד</div>' : `<div class="row"><label class="field grow">${icon('search')}<input id="find" placeholder="חיפוש" aria-label="חיפוש" value="${esc(ui.find)}"></label>${btn('חדש', 'new', 'contact-new')}</div>`) + `<div class="grid2 scroll">${list.map(c => row(c.number, 'contacts', `<bdo dir="ltr">${c.number}</bdo>`, edit(c.number))).join('')}</div>`; }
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

const AFTER = { window: 'חלון קטן', sound: 'השמע ממשיך', pause: 'השהיה' }, FILE_LOOP = { off: 'ללא', one: 'הקובץ', all: 'התיקייה' }, TEXTS = { off: 'ללא כתוביות', he: 'עברית', en: 'אנגלית' }, SOUNDS = ['עברית', 'אנגלית'], TINTS = { '#ffffff': 'לבן', '#ffeb3b': 'צהוב', '#ffa726': 'כתום', '#69f0ae': 'ירוק', '#40c4ff': 'תכלת' };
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
  if (film.leaving === 'window') film.small = true;
  if (film.leaving === 'pause') film.playing = false;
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
  'video-close'() { closeVideo(); }, 'video-back'() { page = film.library ? 'media' : 'home'; closeVideo(); }, 'video-window'() { page = film.library ? 'media' : 'home'; film.small = true; },
  'video-touch'() { film.controls = film.controls && Date.now() - film.controls < 4000 ? 0 : Date.now(); }, 'video-lock'() { film.locked = true; film.controls = 0; film.sheet = null; }, 'video-unlock'() { film.locked = false; film.controls = Date.now(); },
  'video-aspect'() { film.aspect = (film.aspect + 1) % 4; film.controls = Date.now(); say(ASPECTS[film.aspect], 'aspect'); }, 'video-sheet'(id) { film.sheet = film.sheet === id ? null : id; film.controls = Date.now(); },
  'video-set'(value, e) { const k = e.dataset.key; film[k] = ['speed', 'size', 'sound'].includes(k) ? +value : value; }, 'video-settings-back'() { page = 'media'; },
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
  return `<div class="film-room">${hidden ? `<div class="hidden-film"><span class="accent">${icon('volume', 72)}</span><b>התמונה מוסתרת בזמן נסיעה. השמע ממשיך.</b></div>` : `<canvas data-film width="960" height="540" class="fit${film.aspect}"></canvas>`}<button class="film-touch" data-do="video-touch" aria-label="הצגת הכפתורים"></button>${line}
${film.told ? `<div id="told">${icon(film.told.name, 44)}<b dir="${/^[+-]/.test(film.told.text) ? 'ltr' : 'rtl'}">${film.told.text}</b></div>` : ''}
${film.locked ? `<div class="unlock">${film.controls && Date.now() - film.controls < 4000 ? btn('ביטול הנעילה', 'unlock', 'video-unlock', 'primary') : ''}</div>` : ''}
${up ? `<div class="film-top row">${btn(film.library ? 'ספרייה' : 'בית', film.library ? 'back' : 'home', 'video-back')}<div class="film-name grow"><span class="one grow">${v.name}</span><b id="vclock"></b></div>${btn('חלון קטן', 'window', 'video-window')}</div>
<div class="film-bar" dir="ltr"><div class="row"><span id="vat"></span><input id="vseek" type="range" min="0" max="${v.length}" value="${v.at}" aria-label="מיקום בקובץ"><span id="vleft"></span></div><div class="row" style="justify-content:space-between"><div class="row" style="gap:8px">${hidden ? '' : key('נעילת המסך', 'lock', 'video-lock') + key('מהירות', 'gauge', 'video-sheet', 'speed', film.sheet === 'speed' ? 'on' : '', SPEEDS[film.speed]) + key('יחס תמונה', 'aspect', 'video-aspect')}</div><div class="row" style="gap:8px">${key('הקודם', 'step_back', 'video-previous')}${key('10 שניות אחורה', 'skip_back', 'video-skip', -10)}${key(film.playing ? 'השהיה' : 'ניגון', film.playing ? 'pause' : 'play', 'video-toggle', '', 'on')}${key('10 שניות קדימה', 'skip_forward', 'video-skip', 10)}${key('הבא', 'step_forward', 'video-next', '', beside(1) ? '' : 'off')}</div><div class="row" style="gap:8px">${hidden ? '' : key('כתוביות', 'subtitles', 'video-sheet', 'texts', film.sheet === 'texts' ? 'on' : '') + key('שמע', 'equalizer', 'video-sheet', 'sound', film.sheet === 'sound' ? 'on' : '') + key('עוד', 'more', 'video-sheet', 'more', film.sheet === 'more' ? 'on' : '')}</div></div></div>` : ''}
${film.sheet && up ? `<div class="film-sheet scroll"><div class="row"><span class="big grow">${VIDEO_SHEETS[film.sheet][0]}</span>${only('סגירה', 'close', 'video-sheet', film.sheet, 'chosen-off')}</div>${VIDEO_SHEETS[film.sheet][1]()}</div>` : ''}</div>`;
}
function videoSettings() { return `<div class="row">${btn('חזרה', 'back', 'video-settings-back')}<span class="big grow">הגדרות הנגן</span></div><div class="row grow" style="align-items:stretch;min-height:0"><div class="card grow scroll"><h3>ביציאה מהמסך בזמן ניגון</h3>${chips('leaving', AFTER)}<h3>חזרה</h3>${chips('repeat', FILE_LOOP)}<h3>כתוביות</h3>${chips('texts', TEXTS)}<h3>גודל הכתוביות</h3>${chips('size', SIZES)}<h3>צבע האותיות</h3>${tints()}</div><div class="card" style="width:420px"><h3>כך נראות הכתוביות</h3><div class="sample"><span style="font-size:${22 * film.size / 100}px;color:${film.colour}">${film.texts === 'off' ? '' : LINES[film.texts][0]}</span></div></div></div>`; }
function smallWindow() {
  const v = shownFilm(), hidden = driving();
  return `<section class="small-film" style="left:${12 + film.x}px;bottom:${60 - film.y}px" aria-label="חלון הסרטון">${hidden ? '' : '<canvas data-film width="480" height="270"></canvas>'}<button class="small-name" data-do="open-video"><span class="accent">${icon('full', 28)}</span><span class="one grow">${v.name}</span></button><div class="keys3 four" dir="ltr">${only('הקודם', 'step_back', 'video-previous')}${only(film.playing ? 'השהיה' : 'ניגון', film.playing ? 'pause' : 'play', 'video-toggle', '', 'main')}${only('הבא', 'step_forward', 'video-next')}${only('סגירת הסרטון', 'close', 'video-close')}</div></section>`;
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
/** A moment of the film went by. */
function watch(passed) {
  const v = shownFilm();
  if (!v) return;
  if (film.playing) { v.at += passed * film.speed; if (v.at >= v.length) return endVideo(); drawFilm(); }
  const line = $('#mediabar');
  if (line && (film.playing || !player.playing)) line.style.width = v.at / v.length * 100 + '%';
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
const hues = () => { const c = colours(dark(), settings.look.accent, 1, settings.look.shell); return { bg: c['--bg'], accent: c['--accent'], text: c['--text'] }; };
function paint() {
  const l = settings.look, over = (page === 'home' || page === 'edit') && l.background !== 'plain', vars = colours(dark(), l.accent, over ? l.opacity / 100 : 1, l.shell), [, big, small] = CORNERS[l.corners];
  for (const [k, v] of Object.entries({ ...vars, '--r': big + 'px', '--rs': small + 'px', '--frame': { NONE: '0px solid', LINE: '2px solid color-mix(in srgb,var(--muted) 45%,transparent)', ACCENT: '2px solid var(--accent)' }[l.frame] })) unit.style.setProperty(k, v);
  if (before === 'video' && page !== 'video' && !page.startsWith('video')) leaveVideo();
  if (page === 'video') { film.small = false; if (film.i < 0) page = 'media'; }
  before = page;
  const focus = document.activeElement?.id, caret = document.activeElement?.selectionStart;
  const scrolls = [...unit.querySelectorAll('.scroll')].map(e => e.scrollTop), same = unit.dataset.page === page + sheet;
  const back = !over ? '' : l.background === 'photo' ? (photo ? `<div class="backdrop photo" style="background-image:url(${photo})"></div>` : '') : `<div class="backdrop photo" style="background-image:url(${picture(l.background, dark(), hues(), 1280)})"></div>`;
  const bar = callBar();
  drive.element.remove();
  drive.car.remove();
  unit.innerHTML = page === 'video' ? `${SCREENS.video()}${bar && `<div class="screen" style="position:absolute;inset:12px;height:auto;pointer-events:none">${bar}</div>`}` : `${back}<div class="screen">${page === 'home' ? '' : bar}${SCREENS[page]()}${page === 'home' ? bar : ''}</div>${film.small && film.i >= 0 && page !== 'edit' && page !== 'shortcuts' ? smallWindow() : ''}`;
  unit.classList.toggle('film', page === 'video');
  drawFilm();
  unit.dataset.page = page + sheet;
  if (same) unit.querySelectorAll('.scroll').forEach((e, i) => { e.scrollTop = scrolls[i] ?? 0; });
  const slot = $('[data-map]', unit);
  drive.slot = null;
  if (slot) drive.into(slot, slot.dataset.map === 'full');
  if (focus) { const e = document.getElementById(focus); if (e && unit.contains(e)) { e.focus(); try { e.setSelectionRange(caret, caret); } catch { /* A slider has no caret. */ } } }
  drive.look(dark(), vars['--accent']);
  paintOutside();
  tick();
}

function paintOutside() {
  put(outside, [['cruise', drive.moving ? 'עצירת הנסיעה' : 'התחלת נסיעה', drive.moving ? 'pause' : 'play', drive.moving], ['fast', 'נסיעה מואצת', 'step_forward', drive.fast], ['ring', 'שיחה נכנסת', 'call_in', false], ['usb', usb ? 'ניתוק כונן USB' : 'חיבור כונן USB', 'drive', usb], ['gps', drive.gps ? 'ניתוק GPS' : 'חיבור GPS', 'position', !drive.gps], ['full', 'מסך מלא', 'size', false], ['again', 'איפוס ההדגמה', 'reset', false]]
    .map(([act, name, i, on]) => `<button data-do="${act}" class="${on ? 'on' : ''}">${icon(i)}${name}</button>`).join(''));
}

const DATE = new Intl.DateTimeFormat('he', { weekday: 'long', day: 'numeric', month: 'long' });
function tick() {
  const t = new Date();
  for (const c of unit.querySelectorAll('.clock')) {
    const s = t.getSeconds() + t.getMilliseconds() / 1000, date = DATE.format(t).replace('יום ', '');
    if ($('.hour', c)) {
      const m = t.getMinutes() + s / 60;
      for (const [hand, angle] of [['.hour', (t.getHours() % 12 + m / 60) * 30], ['.minute', m * 6], ['.second', s * 6]]) $(hand, c).setAttribute('transform', `rotate(${angle})`);
      $('.date', c).textContent = date;
      continue;
    }
    if ($('.seconds', c)) {
      $('.seconds i', c).style.width = `calc(14px + (100% - 14px) * ${s / 60})`;
      $('b', c).style.fontSize = Math.min(c.clientWidth * 0.34, c.clientHeight * 0.48) + 'px';
      $('b', c).textContent = t.toTimeString().slice(0, 5);
      $('span', c).textContent = date;
      continue;
    }
    const a = s * 6, even = t.getMinutes() % 2 === 0, point = d => [50 + 46 * Math.sin(d * Math.PI / 180), 50 - 46 * Math.cos(d * Math.PI / 180)];
    const from = even ? 0 : a, to = even ? a : 359.99, [x1, y1] = point(from), [x2, y2] = point(to);
    $('.arc', c).setAttribute('d', `M${x1},${y1}A46,46 0 ${to - from > 180 ? 1 : 0} 1 ${x2},${y2}`);
    const [x, y] = point(a);
    $('.dot', c).setAttribute('cx', x);
    $('.dot', c).setAttribute('cy', y);
    const b = $('b', c);
    b.style.fontSize = Math.min(c.clientWidth, c.clientHeight) * 0.3 + 'px';
    b.textContent = t.toTimeString().slice(0, 5);
    $('span', c).textContent = date;
  }
  for (const g of unit.querySelectorAll('.gauge')) {
    const v = Math.round(drive.shown);
    $('b', g).textContent = drive.live ? v : '–';
    $('span', g).textContent = drive.live ? 'קמ"ש' : 'אין GPS';
    $('.arc', g).setAttribute('stroke-dasharray', `${drive.live ? Math.min(100, v / 1.4) : 0} 200`);
    $('.arc', g).style.opacity = drive.live && v ? 1 : 0;
  }
  const needle = $('#needle');
  if (needle) needle.style.transform = `rotate(${drive.turns ? -drive.bearing : 0}deg)`;
}

let wasDriving = false, last = Date.now();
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
    const line = $('#mediabar');
    if (line && !film.playing) line.style.width = player.at / s.length * 100 + '%';
  }
  watch(passed);
  const talk = $('#calltime');
  if (talk && call?.since) talk.textContent = minutes((time - call.since) / 1000);
  if (driving() !== wasDriving) {
    wasDriving = driving();
    if (wasDriving && (page === 'edit' || page === 'shortcuts')) { page = 'home'; sheet = null; toast('הנסיעה התחילה. השינויים נשמרו.'); }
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

function change(next) { history.push(structuredClone(settings)); Object.assign(settings, next); save(); paint(); }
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
    if (id === 'edit' && driving()) return toast('אפשר לעצב רק כשהרכב עומד');
    if (id === 'phone') ui.tab = data.favourites.length ? 'fav' : 'dial';
    history = []; sheet = null; page = id;
  },
  open(id) { page = id; sheet = null; }, home() { page = 'home'; ui.contact = ui.station = null; }, finish() { page = 'home'; sheet = null; },
  elsewhere(name) { toast(`ברכב נפתחת כאן: ${name}`); }, turns() { drive.turns = settings.turns = !settings.turns; save(); }, center() { drive.following = true; },
  sheet(id) { sheet = sheet === id ? null : id; }, undo() { settings = history.pop(); save(); }, reset() { change({ ...DEFAULTS(), look: settings.look }); },
  hide(id) { change({ layout: settings.layout.filter(p => p.id !== id) }); },
  show(id) { const wanted = DEFAULTS().layout.find(p => p.id === id) ?? place(id, 9, 3, ...SMALLEST[id]); const layout = add(settings.layout, wanted); if (layout) change({ layout }); else toast('אין מקום פנוי. הקטן או הסתר פנל אחר.'); },
  'look-part'(id) { ui.look = id; }, set(id) { change({ look: setOf(id) }); },
  look(value, e) { change({ look: { ...settings.look, [e.dataset.key]: value } }); },
  shortcut(id) { const on = settings.shortcuts.includes(id); if (on && settings.shortcuts.length === 1) return; change({ shortcuts: on ? settings.shortcuts.filter(s => s !== id) : [...settings.shortcuts, id] }); },
  plan(i) { ui.where = ''; ui.quick = null; drive.plan(drive.places[i]); }, 'nav-go'() { drive.go(); }, 'nav-stop'() { drive.stop(); }, quick(k) { ui.quick = ui.quick === k ? null : k; ui.where = ''; }, 'where-clear'() { ui.where = ''; },
  keep(which) { drive.nav[which] = drive.nav[which] === drive.nav.target ? null : drive.nav.target; }, sound() { drive.nav.sound = !drive.nav.sound; if (drive.nav.sound) drive.say(drive.nav.progress?.step.text ?? ''); },
  'map-check'() { if (roads.state === 'check') return; const current = roads.state === 'done' || roads.picture.endsWith('2027'); roads.state = 'check'; setTimeout(() => { roads.state = current ? 'current' : 'offer'; paint(); }, 900); },
  'map-load'() {
    const online = roads.state === 'offer';
    roads.state = 'load'; roads.percent = 0;
    clearInterval(roads.timer);
    roads.timer = setInterval(() => {
      roads.percent += 4;
      if (roads.percent >= 100) { clearInterval(roads.timer); roads.state = 'done'; if (online) roads.picture = roads.nav = '20.1.2027'; if (page === 'maps') paint(); return; }
      const t = $('#percent'), b = $('#percentbar');
      if (t) { t.textContent = `${roads.percent}%. הקיימת ממשיכה לעבוד.`; b.style.width = roads.percent + '%'; }
    }, 160);
  },
  'map-cancel'() { clearInterval(roads.timer); roads.state = 'idle'; }, 'map-look'() { ui.map = 'looked'; },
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
  'media-tab'(id) { ui.mediaTab = id; ui.inside = null; }, 'media-in'(key) { ui.inside = key; }, 'media-grid'() { ui.grid = !ui.grid; }, 'media-find'() { ui.mediaFind = ui.mediaFind === null ? '' : null; }, kind(k) { ui.kind = k; ui.inside = null; ui.mediaTab = k === 'audio' ? 'all' : 'progress'; }, scan() { if (scanning) return; scanning = true; setTimeout(() => { scanning = false; paint(); }, 1500); },
  'media-star'(i) { VIDEOS[i].star = !VIDEOS[i].star; }, 'media-seen'(i) { const v = VIDEOS[i]; v.state = v.state === 'seen' ? 'new' : 'seen'; v.at = 0; },
  ...FILM,
  'media-song'(i) { const s = SONGS[i]; if (s.drive === 'כונן USB' && !usb) return toast('הקובץ נמצא בכונן USB. חבר אותו ונסה שוב.'); start(s, songs().filter(x => x.folder === s.folder)); page = 'music'; },
  cruise() { if (drive.nav.stage === 'READY') drive.go(); else drive.cruise(!drive.moving); }, fast() { drive.fast = !drive.fast; }, ring() { if (!call) { call = { number: '0550000102', in: true }; call.timer = setTimeout(() => { if (call && !call.since) { hang(); paint(); } }, 20000); } },
  usb() { usb = !usb; if (!usb && shownFilm()?.drive === 'כונן USB') { closeVideo(); toast('הכונן לא מחובר. המקום בסרטון נשמר.'); } if (!usb && now()?.drive === 'כונן USB') { player.playing = false; toast('הכונן לא מחובר'); } }, gps() { drive.signal(!drive.gps); },
  full() { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.().catch(() => {}); },
  again() { settings = DEFAULTS(); data = DATA(); history = []; sheet = null; page = 'home'; call = null; usb = false; radio.on = false; radio.mhz = 91.1; player.list = []; player.i = -1; player.playing = false; ui.contact = ui.station = null; ui.mediaFind = ui.inside = null; ui.mediaTab = 'progress'; ui.look = 'sets'; closeVideo(); Object.assign(film, { x: 0, y: 0, speed: 1, aspect: 0, texts: 'he', size: 100, colour: '#ffffff', sound: 0, volume: 100, repeat: 'off', leaving: 'window' }); drive.turns = true; drive.signal(true); drive.fast = false; drive.stop(); drive.nav.home = drive.nav.work = null; drive.nav.recent = []; roads.state = 'idle'; roads.picture = '21.12.2026'; roads.nav = '22.12.2026'; save(); },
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
  if (e.id === 'mfind') { ui.mediaFind = e.value; paint(); }
  if (e.id === 'opacity' || e.id === 'free') { const vars = colours(dark(), e.id === 'free' ? e.value : settings.look.accent, settings.look.background === 'plain' ? 1 : (e.id === 'opacity' ? e.value : settings.look.opacity) / 100, settings.look.shell); for (const [k, v] of Object.entries(vars)) unit.style.setProperty(k, v); }
});
unit.addEventListener('change', event => {
  const e = event.target;
  if (e.id === 'opacity') change({ look: { ...settings.look, opacity: +e.value } });
  if (e.id === 'free') change({ look: { ...settings.look, accent: e.value } });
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
  const e = event.target.closest('.panel');
  if (event.target.closest('.small-film')) return dragFilm(event);
  if (page === 'home' && e && !event.target.closest('[data-map]')) {
    const { clientX: x, clientY: y } = event;
    const timer = setTimeout(() => { held = true; DO.go('edit'); paint(); setTimeout(() => { held = false; }, 400); }, 700);
    const cancel = m => { if (m.type !== 'pointermove' || Math.hypot(m.clientX - x, m.clientY - y) > 12) { clearTimeout(timer); for (const t of ['pointermove', 'pointerup', 'pointercancel']) removeEventListener(t, cancel); } };
    for (const t of ['pointermove', 'pointerup', 'pointercancel']) addEventListener(t, cancel);
    return;
  }
  if (page !== 'edit' || !e || event.target.closest('.hide')) return;
  event.preventDefault();
  const sizing = !!event.target.closest('.size'), from = settings.layout.find(p => p.id === e.dataset.panel), grid = $('#grid'), w = step()[0], h = (608 + 12) / ROWS;
  const target = document.createElement('div');
  let next = null;
  e.classList.add('lift');
  const drag = m => {
    const dx = (m.clientX - event.clientX) / scale, dy = (m.clientY - event.clientY) / scale;
    if (sizing) { e.style.width = Math.max(120, from.width * w - 12 - dx) + 'px'; e.style.height = Math.max(80, from.height * h - 12 + dy) + 'px'; } else e.style.transform = `translate(${dx}px,${dy}px)`;
    const cols = Math.round(-dx / w), rows = Math.round(dy / h), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    const wanted = sizing ? { ...from, width: clamp(from.width + cols, SMALLEST[from.id][0], COLUMNS - from.column), height: clamp(from.height + rows, SMALLEST[from.id][1], ROWS - from.row) }
      : { ...from, column: clamp(from.column + cols, 0, COLUMNS - from.width), row: clamp(from.row + rows, 0, ROWS - from.height) };
    next = (sizing ? resize : move)(settings.layout, wanted);
    target.className = 'target' + (next ? '' : ' no');
    target.style.cssText = box(wanted, 608);
    if (!target.isConnected) grid.append(target);
    $('#hint').textContent = next ? 'גרור פנל להזזה. גרור את הפינה לשינוי גודל.' : 'אין שם מקום. הקטן או הזז קודם פנל אחר.';
  };
  const drop = m => {
    for (const [t, f] of [['pointermove', drag], ['pointerup', drop], ['pointercancel', drop]]) removeEventListener(t, f);
    const same = !next || JSON.stringify(next.find(p => p.id === from.id)) === JSON.stringify(from);
    if (m.type === 'pointerup' && !same) change({ layout: next }); else paint();
  };
  addEventListener('pointermove', drag);
  addEventListener('pointerup', drop);
  addEventListener('pointercancel', drop);
});

let scale = 1;
function fit() { scale = Math.min(stage.clientWidth / 1280, stage.clientHeight / 720); unit.style.transform = `translate(-50%,-50%) scale(${scale})`; }
new ResizeObserver(fit).observe(stage);
fit();
paint();
drive.start(dark(), colours(dark(), settings.look.accent, 1, settings.look.shell)['--accent']).then(show);

/** What the address asked for. */
async function show() {
  document.body.classList.toggle('bare', bare);
  if (SETS[asked.get('set')]) settings.look = setOf(asked.get('set'));
  const look = Object.fromEntries(['mode', 'background', 'shell', 'corners', 'frame', 'clock'].filter(k => asked.has(k)).map(k => [k, asked.get(k)]));
  Object.assign(settings.look, look);
  if (asked.has('accent')) settings.look.accent = '#' + asked.get('accent').replace(/[^0-9a-f]/gi, '').padEnd(6, '0').slice(0, 6);
  const want = asked.get('show');
  if (bare) { usb = true; start(SONGS[3], SONGS.slice(3, 6)); player.at = 96; }
  if (want === 'nav' || want === 'drive') {
    while (!drive.places.length) await new Promise(r => setTimeout(r, 100));
    drive.plan(drive.places.find(p => p.name === 'רחביה') ?? drive.places[0]);
    drive.go();
    if (bare) { drive.walked = 640; drive.speed = 52; drive.still = true; }
    page = want === 'nav' ? 'nav' : 'home';
    if (bare) { await new Promise(r => setTimeout(r, 1500)); drive.camera(); }
  } else if (want === 'look') { page = 'edit'; sheet = 'look'; } else if (SCREENS[want]) DO.go(want);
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
window.demo = { drive, film, get page() { return page; }, get settings() { return settings; } };
