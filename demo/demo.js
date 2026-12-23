// An interactive copy of the launcher's screens. Nothing here reaches a real car, phone or radio.
import { ICONS } from './icons.js';
import { COLUMNS, ROWS, SMALLEST, move, resize, add, colours, sunIsUp } from './rules.js';
import { Drive, kmText, timeText, markerPicture } from './drive.js';

const $ = (q, from = document) => from.querySelector(q);
const unit = $('#unit'), stage = $('#stage'), outside = $('#outside');
const esc = text => String(text ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const icon = (name, size) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"${size ? ` style="width:${size}px;height:${size}px"` : ''}>${ICONS[name]}</svg>`;
const btn = (text, name, act, kind = '', arg = '') => `<button class="btn ${kind}" data-do="${act}" data-arg="${esc(arg)}">${icon(name)}<span class="one">${esc(text)}</span></button>`;
const tile = (text, name, act, kind = '', arg = '') => `<button class="tile ${kind}" data-do="${act}" data-arg="${esc(arg)}">${icon(name)}<span class="one">${esc(text)}</span></button>`;
const only = (label, name, act, arg = '', kind = '') => `<button class="icon-btn ${kind}" aria-label="${esc(label)}" title="${esc(label)}" data-do="${act}" data-arg="${esc(arg)}">${icon(name)}</button>`;
const minutes = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

const PANELS = { map: ['מפה', 'map'], clock: ['שעון', 'clock'], music: ['מוזיקה', 'song'], media: ['המשך צפייה', 'video'], radio: ['רדיו', 'radio'], phone: ['טלפון', 'phone'], speed: ['מהירות', 'gauge'], shortcuts: ['קיצורי דרך', 'apps'] };
const PLACES = { nav: ['ניווט', 'navigation'], phone: ['טלפון', 'phone'], music: ['מוזיקה', 'song'], radio: ['רדיו', 'radio'], media: ['ספריית מדיה', 'video'], settings: ['הגדרות', 'settings'], edit: ['עיצוב', 'edit'], apps: ['הכול', 'apps'] };
const COLOURS = { '#f0a83a': 'ענבר', '#4cc9b0': 'טורקיז', '#6f9dff': 'כחול', '#b48cff': 'סגול', '#ff7f6b': 'אלמוג', '#7ccf6a': 'ירוק', '#ff8fb8': 'ורוד', '#d9d4c8': 'חול' };
const MARKERS = { arrow: 'חץ', civic: 'סיוויק', jazz: "ג'אז" };
const SCENES = {
  hills: ['הרים', ['#a9cdea', '#f4dfc5', '#8fa9bd', '#6d8a86'], ['#16233c', '#3b4a66', '#1a2740', '#0e1626']],
  dusk: ['ערב', ['#f3c9a5', '#f7e9d2', '#cf9d8c', '#a87a78'], ['#2a1633', '#9a4a43', '#331c36', '#190f1f']],
  sea: ['ים', ['#cdeef0', '#eaf7f2', '#86c3c4', '#5a9ea3'], ['#04222b', '#0d4d57', '#07333d', '#031a20']],
};
const place = (id, column, row, width, height) => ({ id, column, row, width, height });
const DEFAULTS = () => ({
  layout: [place('map', 0, 0, 5, 5), place('clock', 5, 0, 4, 3), place('music', 9, 0, 3, 3), place('media', 5, 3, 3, 2), place('radio', 8, 3, 2, 2), place('speed', 10, 3, 2, 2), place('shortcuts', 0, 5, 12, 1)],
  look: { mode: 'dark', accent: '#f0a83a', background: 'plain', opacity: 90, marker: 'arrow' }, shortcuts: ['nav', 'phone', 'music', 'settings', 'edit', 'apps'], turns: true,
});
const song = (title, artist, album, folder, length, drive = 'זיכרון המכשיר') => ({ title, artist, album, folder, length, drive });
const SONGS = [
  song('שלום עליכם', 'מקהלת הדוגמה', 'ניגוני שבת', 'שבת', 214), song('לכה דודי', 'מקהלת הדוגמה', 'ניגוני שבת', 'שבת', 268), song('מנוחה ושמחה', 'מקהלת הדוגמה', 'ניגוני שבת', 'שבת', 191),
  song('ניגון לדרך', 'כינור וחליל', 'כלי זמר', 'נסיעה', 243), song('ניגון שקט', 'כינור וחליל', 'כלי זמר', 'נסיעה', 305), song('שמחת הלב', 'כינור וחליל', 'כלי זמר', 'נסיעה', 178),
  song('הדף היומי, חלק א', 'שיעורים', 'דף יומי', 'שיעורים', 1840, 'כונן USB'), song('הדף היומי, חלק ב', 'שיעורים', 'דף יומי', 'שיעורים', 1765, 'כונן USB'), song('פרשת השבוע', 'שיעורים', 'פרשה', 'שיעורים', 1510, 'כונן USB'),
];
const video = (name, folder, length, at, drive, state) => ({ name, folder, length, at, drive, state });
const VIDEOS = [
  video('שיעור בהלכה 12', 'שיעורים', 2710, 1220, 'כונן USB', 'progress'), video('טיול בגליל', 'משפחה', 640, 300, 'זיכרון המכשיר', 'progress'), video('שיעור בהלכה 13', 'שיעורים', 2590, 0, 'כונן USB', 'new'),
  video('שיעור בהלכה 14', 'שיעורים', 2650, 0, 'כונן USB', 'new'), video('תיקון גלגל בדרך', 'רכב', 415, 0, 'זיכרון המכשיר', 'new'), video('שיעור בהלכה 11', 'שיעורים', 2480, 2480, 'כונן USB', 'seen'),
];
const AIR = [[88.2, ''], [91.1, 'תחנת דוגמה'], [93.0, ''], [95.0, 'קול הדרך'], [98.4, 'אחרי השקיעה'], [101.3, ''], [104.5, 'צליל נקי']];
const day = 864e5;
const DATA = () => ({
  contacts: [['אבא', '0550000101'], ['אמא', '0550000102'], ['בית', '0250000103'], ['גרר ותיקונים', '0550000104'], ['דוד', '0550000105'], ['מוסך', '0250000106'], ['משרד', '0250000107'], ['רופא משפחה', '0250000108'], ['שכן', '0550000109']].map(([name, number]) => ({ name, number })),
  favourites: ['0250000103', '0550000101', '0550000102', '0250000107'],
  log: [{ number: '0550000102', kind: 'in', at: Date.now() - 4e6 }, { number: '0250000106', kind: 'missed', at: Date.now() - 9e6 }, { number: '0250000103', kind: 'out', at: Date.now() - day }],
  stations: [{ mhz: 91.1, name: 'תחנת דוגמה' }, { mhz: 95.0, name: 'קול הדרך' }, { mhz: 104.5, name: 'צליל נקי' }],
});

// ?show=nav&car=civic opens a screen directly; &bare=1 is only the unit's own screen, as for the site's pictures.
const asked = new URLSearchParams(location.search), bare = asked.has('bare');
let settings = (bare ? null : load()) ?? DEFAULTS();
let data = DATA();
let page = 'home', history = [], sheet = null, call = null, usb = false, scanning = false;
const ui = { tab: 'fav', typed: '', missed: false, find: '', contact: null, station: null, where: '', quick: null, mediaTab: 'progress', kind: 'video', music: 'folders', inside: null, map: null };
const radio = { on: false, mhz: 91.1 };
const player = { list: [], i: -1, at: 0, playing: false, shuffle: false, repeat: 'off' };
const roads = { picture: '21.12.2026', nav: '22.12.2026', state: 'idle', percent: 0 };
const drive = new Drive(() => paint());
drive.turns = settings.turns;
drive.progressed = () => { for (const [q, html] of [['#guide', guideCard], ['#left', leftCard], ['#nextturn', nextTurn]]) { const e = $(q); if (e) put(e, html()); } };

function load() { try { return JSON.parse(localStorage.getItem('car-demo')); } catch { return null; } }
function save() { if (bare) return; try { localStorage.setItem('car-demo', JSON.stringify(settings)); } catch { /* A private window keeps nothing. */ } }
const put = (e, html) => { if (e.shown !== html) { e.innerHTML = html; e.shown = html; } };
const dark = () => settings.look.mode === 'auto' ? !sunIsUp(Date.now(), 31.8, 35.2) : settings.look.mode === 'dark';
const driving = () => drive.speed >= 8;
const person = number => data.contacts.find(c => c.number === number);
const title = number => person(number)?.name ?? number;
const songs = () => SONGS.filter(s => usb || s.drive !== 'כונן USB');
const now = () => player.list[player.i];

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

function scene(id, night) {
  const [, day_, night_] = SCENES[id], c = night ? night_ : day_;
  return `<svg class="backdrop" viewBox="0 0 1024 600" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="g-${id}" x2="0" y2="1"><stop stop-color="${c[0]}"/><stop offset="1" stop-color="${c[1]}"/></linearGradient></defs><rect width="1024" height="600" fill="url(#g-${id})"/><path d="M0,600V420L170,260L290,370L470,190L660,400L800,280L1024,440V600z" fill="${c[2]}"/><path d="M0,600V510L210,400L410,490L640,370L820,470L1024,440V600z" fill="${c[3]}"/></svg>`;
}

const FACES = {
  map: () => `<div class="map" data-map="panel"></div><div class="over"><div class="row" style="gap:8px;align-items:flex-start"><div class="grow" id="nextturn">${nextTurn()}</div>${compass()}</div><div><div class="credit">© OpenStreetMap, המפה מתאריך ${roads.picture}</div>${drive.nav.stage === 'DRIVING' ? '' : btn('פתח ניווט', 'navigation', 'go', 'primary wide', 'nav')}</div></div>`,
  clock: () => '<div class="clock"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" fill="none" stroke="var(--track)" stroke-width="3"/><path class="arc" fill="none" stroke="var(--accent)" stroke-width="3"/><circle class="dot" r="2.7" fill="var(--text)"/></svg><div class="t"><b></b><span class="muted"></span></div></div>',
  speed: () => '<div class="gauge"><svg viewBox="0 0 100 100" aria-hidden="true"><path d="M18.9,81.1A44,44 0 1 1 81.1,81.1" fill="none" stroke="var(--track)" stroke-width="5" stroke-linecap="round"/><path class="arc" d="M18.9,81.1A44,44 0 1 1 81.1,81.1" pathLength="100" fill="none" stroke="var(--accent)" stroke-width="5" stroke-linecap="round" stroke-dasharray="0 200"/></svg><div class="t"><b style="font-size:64px"></b><span class="muted"></span></div></div>',
  music: () => {
    const s = now();
    if (!s) return `<button class="stack" data-do="go" data-arg="music"><span class="accent">${icon('song', 44)}</span><span>בחירת מוזיקה</span></button>`;
    return `<button class="above" data-do="go" data-arg="music"><span class="accent">${icon('song', 44)}</span><span class="one" style="max-width:100%">${s.title}</span><span class="muted small one" style="max-width:100%">${s.artist}</span></button><div class="foot">${only('הבא', 'step_forward', 'next')}${only(player.playing ? 'השהיה' : 'ניגון', player.playing ? 'pause' : 'play', 'toggle')}${only('הקודם', 'step_back', 'previous')}</div>`;
  },
  media: () => {
    const v = VIDEOS.find(v => v.state === 'progress' && (usb || v.drive !== 'כונן USB'));
    return `<button class="above" style="align-items:stretch;text-align:start" data-do="play-video" data-arg="${VIDEOS.indexOf(v)}"><span class="row accent" style="gap:8px">${icon('play', 28)}<span class="muted">המשך</span></span><span class="one">${v.name}</span><span class="bar" style="margin-top:8px"><i style="width:${v.at / v.length * 100}%"></i></span></button><div class="foot"><button data-do="go" data-arg="media">${icon('video')}<span>ספריית מדיה</span></button></div>`;
  },
  radio: () => `<button class="above" data-do="go" data-arg="radio"><span class="${radio.on ? 'accent' : 'muted'}">${icon('radio')}</span><span class="one" style="max-width:100%">${stationName()}</span><span class="muted">FM ${radio.mhz.toFixed(1)}</span></button><div class="foot">${radio.on ? only('התחנה הבאה', 'step_forward', 'station', '1') + only('התחנה הקודמת', 'step_back', 'station', '-1') : `<button data-do="radio-on">${icon('play')}<span>הפעלה</span></button>`}</div>`,
  phone: () => `<button class="above" data-do="go" data-arg="phone"><span class="accent">${icon('phone')}</span><span>${data.favourites.length ? title(data.favourites[0]) : 'טלפון'}</span></button><div class="foot"><button data-do="dialler">${icon('keypad')}<span>חייגן</span></button></div>`,
  shortcuts: () => `<div class="short">${settings.shortcuts.map(id => `<button data-do="go" data-arg="${id}"><span class="accent">${icon(PLACES[id][1])}</span><span class="one">${PLACES[id][0]}</span></button>`).join('')}</div>`,
};

const compass = () => `<button class="icon-btn solid" data-do="turns" aria-label="${drive.turns ? 'הצפון למעלה' : 'המפה מסתובבת עם הרכב'}" title="${drive.turns ? 'הצפון למעלה' : 'המפה מסתובבת עם הרכב'}"><span id="needle" class="${drive.turns ? 'accent' : ''}" style="display:flex">${icon('compass')}</span></button>`;
function nextTurn() {
  const p = drive.nav.progress;
  if (drive.nav.stage !== 'DRIVING' || !p) return `<span class="tag">${icon('position')}<span>${drive.gps ? 'המיקום שלי' : 'אין קליטת GPS'}</span></span>`;
  return `<button class="row card" style="flex-direction:row;padding:8px 14px;width:100%" data-do="go" data-arg="nav">${turnSvg(p.step, 52)}<span class="grow"><span class="big" style="display:block">${kmText(p.left)}</span><span class="muted one" style="display:block">${p.step.road}</span></span></button>`;
}
const guideCard = () => { const p = drive.nav.progress; return p ? `<div class="card"><div class="row" style="gap:18px">${turnSvg(p.step, 84)}<span style="font-size:52px;font-weight:600">${kmText(p.left)}</span></div><div style="font-size:28px">${p.step.turn === 'ARRIVE' ? 'אל היעד' : p.step.text}</div></div>${p.then ? `<div class="tag" style="margin-top:8px;border-radius:14px;padding:10px 18px"><span class="muted">ואחר כך</span>${turnSvg(p.then, 34)}</div>` : ''}` : ''; };
const clockAt = s => new Date(Date.now() + s * 1000).toTimeString().slice(0, 5);
const leftCard = () => { const p = drive.nav.progress; return p ? `<div class="row" style="justify-content:space-between"><span class="big">${clockAt(p.seconds)}</span><span class="muted">${timeText(p.seconds)}</span><span class="muted">${kmText(p.metres)}</span></div>` : ''; };

const step = () => [(1280 - 24 + 12) / COLUMNS, 0];
function box(p, height) { const w = step()[0], h = (height + 12) / ROWS; return `right:${p.column * w}px;top:${p.row * h}px;width:${p.width * w - 12}px;height:${p.height * h - 12}px`; }

const SCREENS = {
  home: () => `<div id="grid">${settings.layout.map(p => panel(p, 696)).join('')}</div>`,
  edit: () => `<div class="row" style="height:76px">${btn('סיום', 'done', 'finish', 'primary')}<div class="grow" style="background:var(--panel);border-radius:14px;padding:4px 14px" id="hint">גרור פנל להזזה. גרור את הפינה לשינוי גודל.</div>${history.length ? btn('ביטול', 'undo', 'undo') : ''}${btn('איפוס', 'reset', 'reset')}${btn('פנלים', 'panels', 'sheet', sheet === 'panels' ? 'primary' : '', 'panels')}${btn('מראה', 'palette', 'sheet', sheet === 'look' ? 'primary' : '', 'look')}</div><div id="grid">${settings.layout.map(p => panel(p, 608, true)).join('')}</div>${sheet ? `<div class="sheet scroll">${sheet === 'look' ? lookSheet() : panelSheet()}</div>` : ''}`,
  shortcuts: () => `<div class="row">${btn('סיום', 'done', 'open', 'primary', 'edit')}<span class="big grow">קיצורי דרך</span></div><div class="grid2 scroll">${Object.entries(PLACES).map(([id, [name, i]]) => `<button class="choice" style="background:var(--panel)" data-do="shortcut" data-arg="${id}"><span class="accent">${icon(i)}</span><span class="grow">${name}</span>${settings.shortcuts.includes(id) ? icon('done') : ''}</button>`).join('')}</div>`,
  nav: navScreen, maps: mapsScreen, music: musicScreen, radio: radioScreen, phone: phoneScreen, media: mediaScreen,
  apps: () => `<div class="row">${btn('בית', 'home', 'home')}<span class="big grow">כל האפליקציות</span>${btn('עדכון מפה', 'map', 'open', '', 'maps')}</div><div class="apps scroll">${[...Object.entries(PLACES).filter(([id]) => id !== 'apps').map(([id, [name, i]]) => [name, i, 'go', id]), ['אקולייזר', 'equalizer'], ['קבצים', 'folder'], ['נגן וידאו', 'play'], ['לוח עברי', 'star'], ['מזג אוויר', 'sun']].map(([name, i, act, arg]) => `<button data-do="${act ?? 'elsewhere'}" data-arg="${arg ?? name}"><span class="face">${icon(i)}</span><span class="one" style="max-width:100%">${name}</span></button>`).join('')}</div>`,
  settings: () => `<div class="row">${btn('בית', 'home', 'home')}<span class="big grow">הגדרות</span></div><div class="empty">ברכב נפתח כאן מסך ההגדרות של המכשיר עצמו.</div>`,
};

function panel(p, height, editing) {
  const round = p.id === 'clock' && !editing ? (() => { const w = p.width * step()[0] - 12, h = p.height * (height + 12) / ROWS - 12, d = Math.min(w, h); return `right:${p.column * step()[0] + (w - d) / 2}px;top:${p.row * (height + 12) / ROWS + (h - d) / 2}px;width:${d}px;height:${d}px`; })() : null;
  return `<section class="panel${round ? ' round' : ''}${editing ? ' edit' : ''}" data-panel="${p.id}" style="${round ?? box(p, height)}" aria-label="${PANELS[p.id][0]}"><div class="face"${editing ? ' inert' : ' style="height:100%"'}>${FACES[p.id]()}</div>${editing ? `<button class="hide" data-do="hide" data-arg="${p.id}" aria-label="הסתרת ${PANELS[p.id][0]}">${icon('hide')}</button><span class="size" title="שינוי גודל">${icon('size')}</span>` : ''}</section>`;
}

function lookSheet() {
  const l = settings.look, mark = `<span class="mark">${icon('done', 24)}</span>`;
  return `<h3>מעטפת</h3>${[['dark', 'כהה', 'moon'], ['light', 'בהירה', 'sun'], ['auto', 'אוטומטית לפי השקיעה', 'sunset']].map(([id, name, i]) => `<button class="choice" data-do="look" data-key="mode" data-arg="${id}">${icon(i)}<span class="grow">${name}</span>${l.mode === id ? icon('done') : ''}</button>`).join('')}
<h3>הסימון במפה</h3><div class="markers">${Object.entries(MARKERS).map(([id, name]) => `<button data-do="look" data-key="marker" data-arg="${id}" class="${(l.marker ?? 'arrow') === id ? 'on' : ''}"><span class="marker"><i></i><span>${markerPicture(id)}</span></span>${name}</button>`).join('')}</div>
<h3>צבע</h3><div class="swatches">${Object.entries(COLOURS).map(([c, name]) => `<button aria-label="${name}" title="${name}" class="${l.accent === c ? 'on' : ''}" style="background-color:${c}" data-do="look" data-key="accent" data-arg="${c}">${l.accent === c ? mark : ''}</button>`).join('')}</div>
<label class="row"><span class="grow">צבע חופשי</span><input type="color" id="free" value="${l.accent}" style="width:120px;height:56px"></label>
<h3>רקע</h3><div class="pics"><button data-do="look" data-key="background" data-arg="plain" class="${l.background === 'plain' ? 'on' : ''}" style="background:var(--bg)"><span>חלק</span></button>${Object.entries(SCENES).map(([id, [name]]) => `<button data-do="look" data-key="background" data-arg="${id}" class="${l.background === id ? 'on' : ''}">${scene(id, dark())}<span>${name}</span></button>`).join('')}</div>
<label class="choice" style="cursor:pointer">${icon('image')}<span class="grow">תמונה מהמכשיר</span><input id="photo" type="file" accept="image/*" hidden></label>
<label><h3>אטימות הפנלים</h3><input id="opacity" type="range" min="80" max="100" value="${l.opacity}"></label>`;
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
    side = `<div class="card"><div class="row"><span class="accent">${icon(KIND[t.kind] ?? 'flag')}</span><div class="grow"><div class="big">${esc(t.name || 'תדלוק')}</div><div class="muted">${esc(t.detail)}</div></div></div>${n.stage === 'ARRIVED' ? `<div class="accent">הגעת ליעד</div>${btn('סגירה', 'done', 'nav-stop', 'primary wide')}` : n.stage === 'PROBLEM' ? `<div class="muted">אין קליטת GPS, ולכן אין מאיפה לצאת</div>${btn('ביטול', 'close', 'nav-stop', 'in')}` : `<div class="row" style="justify-content:space-between"><b style="font-size:40px;font-weight:600">${timeText(r.time.at(-1))}</b><span style="text-align:end"><div>${kmText(r.at.at(-1))}</div><div class="muted">הגעה ב־${clockAt(r.time.at(-1))}</div></span></div>${btn('התחל', 'navigation', 'nav-go', 'primary wide')}<div class="row" style="gap:8px">${tile('ביטול', 'close', 'nav-stop', 'in')}${tile('שמור כבית', 'home', 'keep', n.home === t ? 'on' : 'in', 'home')}${tile('שמור כעבודה', 'work', 'keep', n.work === t ? 'on' : 'in', 'work')}</div>`}</div>`;
  } else {
    const found = ui.quick ? drive.nearest(ui.quick) : ui.where.trim() ? drive.search(ui.where) : null;
    side = `${driving() ? '<div class="card muted">בנסיעה אפשר לבחור מהרשימה</div>' : `<div class="field" style="border-radius:20px;padding-left:0"><span class="accent">${icon('search')}</span><input id="where" class="big" placeholder="לאן?" aria-label="לאן?" autocomplete="off" value="${esc(ui.where)}">${ui.where ? only('מחיקה', 'close', 'where-clear') : ''}</div>`}
<div class="row" style="gap:8px">${[['FUEL', 'תדלוק', 'fuel'], ['PARKING', 'חניה', 'parking'], ['SYNAGOGUE', 'בתי כנסת', 'synagogue']].map(([k, name, i]) => tile(name, i, 'quick', ui.quick === k ? 'on' : '', k)).join('')}</div>
${found ? (found.length ? rows(found) : '<div class="card muted">לא נמצא. בהדגמה יש יעדים בירושלים בלבד, למשל: יפו, רחביה, הכותל.</div>') : `${n.home || n.work ? `<div class="row" style="gap:8px">${n.home ? btn('הביתה', 'home', 'plan', 'grow', drive.places.indexOf(n.home)) : ''}${n.work ? btn('לעבודה', 'work', 'plan', 'grow', drive.places.indexOf(n.work)) : ''}</div>` : ''}${rows(n.recent.length ? n.recent : drive.places.filter(p => !['FUEL', 'PARKING', 'SYNAGOGUE'].includes(p.kind)).slice(0, 6))}<div class="row" style="gap:8px">${tile('חזרה', 'back', 'home')}${tile('מפות', 'download', 'open', '', 'maps')}${tile('אפליקציה אחרת', 'apps', 'elsewhere', '', 'ניווט אחרת')}</div>`}`;
  }
  return `<div class="grow" style="position:relative;border-radius:20px;overflow:hidden;background:var(--panel)"><div class="map" data-map="full"></div><div class="side">${side}</div><div style="position:absolute;top:12px;left:12px;display:flex;flex-direction:column;gap:12px">${compass()}${drive.following ? '' : only('חזרה למיקום שלי', 'position', 'center', '', 'solid')}</div>${drive.gps ? '' : `<span class="tag muted" style="position:absolute;bottom:12px;left:12px">${icon('position')}אין קליטת GPS</span>`}</div>`;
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

function mediaScreen() {
  const list = ui.kind === 'video' ? VIDEOS : SONGS.map(s => ({ name: s.title, folder: s.folder, length: s.length, at: 0, drive: s.drive, state: 'new', song: s }));
  const here = v => usb || v.drive !== 'כונן USB', counts = s => list.filter(v => v.state === s).length;
  const row = v => `<div class="item" style="${here(v) ? '' : 'opacity:.55'}"><button class="main" data-do="${v.song ? 'media-song' : 'play-video'}" data-arg="${v.song ? SONGS.indexOf(v.song) : VIDEOS.indexOf(v)}"><span class="accent">${icon(here(v) ? 'play' : 'drive')}</span><span class="txt"><span class="one" style="display:block">${v.name}</span><span class="muted small">${v.drive} › ${v.folder}</span></span>${v.state === 'progress' ? `<span style="width:200px"><span class="muted small">${minutes(v.at)} מתוך ${minutes(v.length)}</span><span class="bar" style="display:block"><i style="width:${v.at / v.length * 100}%"></i></span></span>` : `<span class="muted small">${minutes(v.length)}</span>`}</button></div>`;
  const drives = [...new Set(list.map(v => v.drive))];
  const body = ui.mediaTab === 'places' ? drives.map(d => `<div class="row" style="margin-top:4px"><span class="accent">${icon('drive')}</span><span>${d}${d === 'כונן USB' && !usb ? ' (לא מחובר)' : ''}</span></div>${[...new Set(list.filter(v => v.drive === d).map(v => v.folder))].map(f => `<div class="muted small">${f}</div>` + list.filter(v => v.drive === d && v.folder === f).map(row).join('')).join('')}`).join('') : list.filter(v => v.state === ui.mediaTab).map(row).join('') || '<div class="empty">אין קבצים ברשימה הזו.</div>';
  return `<div class="row">${btn('בית', 'home', 'home')}<span class="big grow">ספריית מדיה</span>${btn(scanning ? 'סורק…' : 'סריקה', 'refresh', 'scan', scanning ? 'scanning' : '')}${btn('וידאו', 'video', 'kind', ui.kind === 'video' ? 'primary' : '', 'video')}${btn('שמע', 'media', 'kind', ui.kind === 'audio' ? 'primary' : '', 'audio')}</div>
<div class="tabs">${[['progress', 'בתהליך', 'play'], ['new', 'חדש', 'star'], ['seen', 'נצפה', 'done'], ['places', 'מיקומים', 'drive']].map(([id, name, i]) => `<button class="tab ${ui.mediaTab === id ? 'on' : ''}" data-do="media-tab" data-arg="${id}">${icon(i)}${name}${id === 'places' ? '' : ` (${counts(id)})`}</button>`).join('')}</div><div class="scroll grow" style="display:flex;flex-direction:column;gap:10px">${body}</div>`;
}

let photo = null, spoken = null;
function paint() {
  const l = settings.look, over = (page === 'home' || page === 'edit') && l.background !== 'plain', vars = colours(dark(), l.accent, over ? l.opacity / 100 : 1);
  for (const [k, v] of Object.entries(vars)) unit.style.setProperty(k, v);
  const focus = document.activeElement?.id, caret = document.activeElement?.selectionStart;
  const scrolls = [...unit.querySelectorAll('.scroll')].map(e => e.scrollTop), same = unit.dataset.page === page + sheet;
  const back = !over ? '' : l.background === 'photo' ? (photo ? `<div class="backdrop photo" style="background-image:url(${photo})"></div>` : '') : scene(l.background, dark());
  const bar = callBar();
  drive.element.remove();
  drive.car.remove();
  unit.innerHTML = `${back}<div class="screen">${page === 'home' ? '' : bar}${SCREENS[page]()}${page === 'home' ? bar : ''}</div>`;
  unit.dataset.page = page + sheet;
  if (same) unit.querySelectorAll('.scroll').forEach((e, i) => { e.scrollTop = scrolls[i] ?? 0; });
  const slot = $('[data-map]', unit);
  drive.slot = null;
  if (slot) drive.into(slot, slot.dataset.map === 'full');
  if (focus) { const e = document.getElementById(focus); if (e && unit.contains(e)) { e.focus(); try { e.setSelectionRange(caret, caret); } catch { /* A slider has no caret. */ } } }
  drive.mark(l.marker ?? 'arrow');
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
    const s = t.getSeconds() + t.getMilliseconds() / 1000, a = s * 6, even = t.getMinutes() % 2 === 0, point = d => [50 + 46 * Math.sin(d * Math.PI / 180), 50 - 46 * Math.cos(d * Math.PI / 180)];
    const from = even ? 0 : a, to = even ? a : 359.99, [x1, y1] = point(from), [x2, y2] = point(to);
    $('.arc', c).setAttribute('d', `M${x1},${y1}A46,46 0 ${to - from > 180 ? 1 : 0} 1 ${x2},${y2}`);
    const [x, y] = point(a);
    $('.dot', c).setAttribute('cx', x);
    $('.dot', c).setAttribute('cy', y);
    const b = $('b', c);
    b.style.fontSize = Math.min(c.clientWidth, c.clientHeight) * 0.3 + 'px';
    b.textContent = t.toTimeString().slice(0, 5);
    $('span', c).textContent = DATE.format(t).replace('יום ', '');
  }
  for (const g of unit.querySelectorAll('.gauge')) {
    const v = Math.round(drive.speed);
    $('b', g).textContent = drive.gps ? v : '–';
    $('span', g).textContent = drive.gps ? 'קמ"ש' : 'אין GPS';
    $('.arc', g).setAttribute('stroke-dasharray', `${drive.gps ? Math.min(100, v / 1.4) : 0} 200`);
    $('.arc', g).style.opacity = drive.gps && v ? 1 : 0;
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
  }
  const talk = $('#calltime');
  if (talk && call?.since) talk.textContent = minutes((time - call.since) / 1000);
  if (driving() !== wasDriving) {
    wasDriving = driving();
    if (wasDriving && (page === 'edit' || page === 'shortcuts')) { page = 'home'; sheet = null; toast('הנסיעה התחילה. השינויים נשמרו.'); }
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
function start(s, list) { Object.assign(player, { list, i: list.indexOf(s), at: 0, playing: true }); radio.on = false; }
function tune(by) { const list = AIR.map(a => a[0]); const next = by > 0 ? list.find(m => m > radio.mhz) ?? list[0] : list.findLast(m => m < radio.mhz) ?? list.at(-1); radioOn(next); }
function radioOn(mhz) { radio.on = true; radio.mhz = mhz; player.playing = false; }
function hang() { if (!call) return; clearTimeout(call.timer); data.log.unshift({ number: call.number, kind: !call.in ? 'out' : call.since || call.refused ? 'in' : 'missed', at: Date.now() }); call = null; }

const DO = {
  go(id) {
    if (id === 'edit' && driving()) return toast('אפשר לעצב רק כשהרכב עומד');
    if (id === 'phone') ui.tab = data.favourites.length ? 'fav' : 'dial';
    history = []; sheet = null; page = id;
  },
  open(id) { page = id; sheet = null; }, home() { page = 'home'; ui.contact = ui.station = null; }, finish() { page = 'home'; sheet = null; },
  elsewhere(name) { toast(`ברכב נפתחת כאן: ${name}`); }, turns() { drive.turns = settings.turns = !settings.turns; save(); }, center() { drive.following = true; },
  sheet(id) { sheet = sheet === id ? null : id; }, undo() { settings = history.pop(); save(); }, reset() { change({ ...DEFAULTS(), look: settings.look }); },
  hide(id) { change({ layout: settings.layout.filter(p => p.id !== id) }); },
  show(id) { const wanted = DEFAULTS().layout.find(p => p.id === id) ?? place(id, 9, 3, ...SMALLEST[id]); const layout = add(settings.layout, wanted); if (layout) change({ layout }); else toast('אין מקום פנוי. הקטן או הסתר פנל אחר.'); },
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
  toggle() { player.playing = !player.playing; if (player.playing) radio.on = false; }, next() { skip(1); }, previous() { skip(-1); }, shuffle() { player.shuffle = !player.shuffle; }, repeat() { player.repeat = { off: 'all', all: 'one', one: 'off' }[player.repeat]; },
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
  'media-tab'(id) { ui.mediaTab = id; }, kind(k) { ui.kind = k; if (k === 'audio') ui.mediaTab = 'new'; }, scan() { if (scanning) return; scanning = true; setTimeout(() => { scanning = false; paint(); }, 1500); },
  'play-video'(i) { const v = VIDEOS[i]; if (v.drive === 'כונן USB' && !usb) return toast('הקובץ נמצא בכונן USB. חבר אותו ונסה שוב.'); toast(`ברכב הנגן ממשיך מ־${minutes(v.at)}: ${v.name}`); },
  'media-song'(i) { const s = SONGS[i]; if (s.drive === 'כונן USB' && !usb) return toast('הקובץ נמצא בכונן USB. חבר אותו ונסה שוב.'); start(s, songs().filter(x => x.folder === s.folder)); page = 'music'; },
  cruise() { if (drive.nav.stage === 'READY') drive.go(); else drive.cruise(!drive.moving); }, fast() { drive.fast = !drive.fast; }, ring() { if (!call) { call = { number: '0550000102', in: true }; call.timer = setTimeout(() => { if (call && !call.since) { hang(); paint(); } }, 20000); } },
  usb() { usb = !usb; if (!usb && now()?.drive === 'כונן USB') { player.playing = false; toast('הכונן לא מחובר'); } }, gps() { drive.gps = !drive.gps; },
  full() { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.().catch(() => {}); },
  again() { settings = DEFAULTS(); data = DATA(); history = []; sheet = null; page = 'home'; call = null; usb = false; radio.on = false; radio.mhz = 91.1; player.list = []; player.i = -1; player.playing = false; ui.contact = ui.station = null; drive.turns = drive.gps = true; drive.fast = false; drive.stop(); drive.nav.home = drive.nav.work = null; drive.nav.recent = []; roads.state = 'idle'; roads.picture = '21.12.2026'; roads.nav = '22.12.2026'; save(); },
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
  if (e.id === 'opacity' || e.id === 'free') { const vars = colours(dark(), e.id === 'free' ? e.value : settings.look.accent, settings.look.background === 'plain' ? 1 : (e.id === 'opacity' ? e.value : settings.look.opacity) / 100); for (const [k, v] of Object.entries(vars)) unit.style.setProperty(k, v); }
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
drive.start(dark(), colours(dark(), settings.look.accent, 1)['--accent']).then(show);

/** What the address asked for. */
async function show() {
  document.body.classList.toggle('bare', bare);
  const look = Object.fromEntries(['mode', 'background', 'marker'].filter(k => asked.has(k)).map(k => [k, asked.get(k)]));
  if (MARKERS[look.marker] || !look.marker) Object.assign(settings.look, look);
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
  if (want === 'media') ui.mediaTab = 'places';
  if (want === 'phone' && bare) { ui.tab = 'dial'; ui.typed = '3'; }
  paint();
}
// For the site's own test page and for the curious.
window.demo = { drive, get page() { return page; }, get settings() { return settings; } };
