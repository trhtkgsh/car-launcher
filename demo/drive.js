// The map, the pretended drive and the guidance along a route. The routes were made by the launcher's own engine.
import * as maplibre from './vendor/maplibre-gl.mjs';

const here = file => new URL(file, import.meta.url).href;
const START = [35.2020, 31.7886];
export const kmText = m => m < 950 ? `${Math.max(10, Math.round(m / 10) * 10)} מ'` : m < 9950 ? `${(m / 1000).toFixed(1)} ק"מ` : `${Math.round(m / 1000)} ק"מ`;
export const timeText = s => { const m = Math.max(1, Math.round(s / 60)); return m === 1 ? 'דקה' : m < 60 ? `${m} דק'` : `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')} שע'`; };
const spoken = m => m < 950 ? `${Math.max(50, Math.round(m / 50) * 50)} מטר` : m < 1250 ? 'קילומטר' : m < 1750 ? 'קילומטר וחצי' : m < 2500 ? 'שני קילומטרים' : `${Math.round(m / 1000)} קילומטרים`;

export const markerPicture = marker => marker === 'arrow'
  ? '<svg viewBox="0 0 84 84" width="84" height="84"><path d="M42 17l17 44-17-8-17 8z" fill="var(--accent)" stroke="#fff" stroke-width="5" stroke-linejoin="round"/></svg>'
  : `<img src="${here(`car-${marker}.svg`)}" alt="" height="88">`;

export class Drive {
  constructor(changed) {
    this.changed = changed;
    this.places = [];
    this.nav = { stage: 'IDLE', target: null, home: null, work: null, recent: [], sound: false };
    this.at = START;
    this.bearing = 45;
    this.speed = 0;
    this.moving = false;
    this.gps = true;
    this.turns = true;
    this.fast = false;
    this.following = true;
    this.element = document.createElement('div');
    this.element.id = 'map';
    this.car = document.createElement('div');
    this.car.id = 'car';
    this.car.innerHTML = '<i></i><span></span>';
    this.mark('arrow');
    fetch(here('routes.json')).then(r => r.json()).then(list => { this.places = list; this.changed(); });
    this.then = performance.now();
    setInterval(() => this.tick(), 50);
  }

  /** An arrow, or a car seen from above. */
  mark(marker) {
    if (marker === this.marker) return;
    this.marker = marker;
    this.car.lastChild.innerHTML = markerPicture(marker);
  }

  async start(dark, accent) {
    try {
      maplibre.addProtocol('pmtiles', new window.pmtiles.Protocol().tile);
      maplibre.setWorkerUrl(here('vendor/maplibre-gl-worker.mjs'));
      maplibre.setRTLTextPlugin(here('vendor/rtl-text.js'), false).catch(e => console.warn('Hebrew labels', e));
      this.map = new maplibre.Map({
        container: this.element, style: await this.style(dark, accent), center: START, zoom: 15, attributionControl: false, dragRotate: false, touchPitch: false, keyboard: false,
      });
      this.map.touchZoomRotate.disableRotation();
      this.map.on('dragstart', () => { this.following = false; this.away = performance.now(); this.changed(); });
      this.map.on('load', () => this.line());
    } catch (e) { // No WebGL here: everything else still works.
      console.warn('the map cannot be shown', e);
      this.element.innerHTML = '<div class="empty" style="height:100%">הדפדפן הזה לא מציג מפות</div>';
    }
  }

  async style(dark, accent) {
    const style = await (await fetch(here(dark ? 'style-dark.json' : 'style-light.json'))).json();
    style.sources.map.url = 'pmtiles://' + here('map.pmtiles');
    style.glyphs = here('glyphs/Map/').replace('Map/', '') + '{fontstack}/{range}.pbf';
    for (const layer of style.layers) {
      if (layer.id === 'route') layer.paint['line-color'] = accent;
      if (layer.id === 'target') layer.paint['circle-color'] = accent;
    }
    return style;
  }

  async look(dark, accent) {
    const key = dark + accent;
    if (!this.map || key === this.key) return;
    this.key = key;
    this.map.setStyle(await this.style(dark, accent), { diff: false });
    this.map.once('styledata', () => this.line());
  }

  line() {
    const route = this.nav.route;
    this.map?.getSource('route')?.setData({ type: 'FeatureCollection', features: route ? [{ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: route.points } }] : [] });
    this.map?.getSource('target')?.setData({ type: 'FeatureCollection', features: this.nav.target ? [{ type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: this.nav.target.point } }] : [] });
  }

  /** Puts the one map into whichever screen shows it now. */
  into(slot, free) {
    slot.prepend(this.element, this.car);
    this.slot = slot;
    this.free = free;
    if (!this.map) { this.car.hidden = true; return; }
    this.map.resize();
    for (const way of ['dragPan', 'scrollZoom', 'doubleClickZoom', 'touchZoomRotate']) this.map[way][free ? 'enable' : 'disable']();
    if (!free) this.following = true;
    if (this.nav.stage === 'READY' && free) this.whole(); else this.camera();
  }

  whole() {
    const box = new maplibre.LngLatBounds();
    for (const p of this.nav.route.points) box.extend(p);
    this.car.hidden = true;
    this.map?.fitBounds(box, { padding: { top: 80, bottom: 80, left: 100, right: 500 }, bearing: 0, duration: 700 });
  }

  camera() {
    const preview = this.nav.stage === 'READY' && this.free;
    this.car.hidden = !this.map || !this.following || preview || !this.gps;
    if (!this.map || !this.following || preview || !this.slot) return;
    const height = this.slot.clientHeight;
    this.car.style.top = (this.turns ? 66 : 50) + '%';
    this.car.lastChild.style.transform = `rotate(${this.turns ? 0 : this.bearing}deg)`;
    this.map.jumpTo({ center: this.at, bearing: this.turns ? this.bearing : 0, zoom: this.nav.stage === 'DRIVING' ? 16.4 : 15, padding: { top: this.turns ? height * 0.32 : 0, bottom: 0, left: 0, right: 0 } });
  }

  nearest(kind) { return this.places.filter(p => p.kind === kind).sort((a, b) => a.metres - b.metres).slice(0, 8); }

  search(text) {
    const words = text.replace(/["'׳״]/g, '').split(/[\s,.-]+/).filter(Boolean);
    if (words.join('').length < 2) return [];
    return this.places.filter(p => { const all = `${p.name} ${p.detail}`.replace(/["'׳״]/g, '').split(/\s+/); return p.name && words.every(w => all.some(a => a.startsWith(w) || a.startsWith('ה' + w))); });
  }

  plan(place) {
    if (!this.gps) return this.set({ stage: 'PROBLEM', target: place, route: null });
    // Every route in the demo begins at the same place, so the car is put back there.
    this.moving = false;
    this.speed = 0;
    this.path = null;
    this.at = START;
    this.following = true;
    this.set({ stage: 'READY', target: place, route: place, progress: null });
    this.whole();
  }

  go() {
    const n = this.nav;
    this.set({ stage: 'DRIVING', recent: [n.target, ...n.recent.filter(p => p !== n.target)].slice(0, 12) });
    this.follow(n.route);
    this.said = '';
  }

  follow(route) { this.path = route; this.walked = 0; this.moving = true; this.following = true; }

  stop() { this.moving = this.moving && !this.path; this.path = null; this.speed = 0; this.moving = false; this.set({ stage: 'IDLE', target: null, route: null, progress: null }); }

  /** Driving about without a destination. */
  cruise(on) {
    if (on && !this.path) this.follow(this.places.reduce((a, b) => b.at.at(-1) > a.at.at(-1) ? b : a));
    this.moving = on;
    this.changed();
  }

  set(change) { Object.assign(this.nav, change); this.line(); this.changed(); }

  tick() {
    const now = performance.now(), passed = Math.min(0.25, (now - this.then) / 1000);
    this.then = now;
    const wanted = this.moving && this.path ? this.pace() : 0;
    this.speed += Math.max(-30 * passed, Math.min(14 * passed, wanted - this.speed));
    if (this.speed < 0.3 && !wanted) this.speed = 0;
    if (!this.following && this.nav.stage === 'DRIVING' && now - this.away > 9000) { this.following = true; this.changed(); }
    if (!this.path || !this.speed) return;
    this.walked += this.speed / 3.6 * passed * (this.still ? 0 : this.fast ? 6 : 1.5);
    const { at, points } = this.path;
    if (this.walked >= at.at(-1)) {
      this.at = points.at(-1);
      this.moving = false;
      this.speed = 0;
      this.path = null;
      if (this.nav.stage === 'DRIVING') { this.say('הגעת ליעד'); this.set({ stage: 'ARRIVED', route: null, progress: null }); } else this.changed();
      return this.camera();
    }
    const [spot, way] = this.place(this.walked);
    this.at = spot;
    // The map turns softly, the way the launcher's does between two fixes.
    const turn = ((way - this.bearing + 540) % 360) - 180;
    this.bearing = (this.bearing + turn * Math.min(1, passed * 4) + 360) % 360;
    if (this.nav.stage === 'DRIVING') this.guide();
    if (this.slot?.isConnected) this.camera();
  }

  /** Slower before a turn. */
  pace() {
    const next = this.path.steps.find(s => s.at > this.walked);
    const left = next ? next.at - this.walked : 999;
    return left < 40 ? 22 : left < 120 ? 34 : 52;
  }

  place(walked) {
    const { at, points } = this.path;
    let i = at.findIndex(m => m > walked) - 1;
    if (i < 0) i = 0;
    const [a, b] = [points[i], points[i + 1]], part = (walked - at[i]) / Math.max(1, at[i + 1] - at[i]);
    const way = Math.atan2((b[0] - a[0]) * Math.cos(a[1] * Math.PI / 180), b[1] - a[1]) * 180 / Math.PI;
    this.time = this.path.time[i] + (this.path.time[i + 1] - this.path.time[i]) * part;
    return [[a[0] + (b[0] - a[0]) * part, a[1] + (b[1] - a[1]) * part], (way + 360) % 360];
  }

  guide() {
    const { steps, at, time } = this.path;
    const i = Math.max(0, steps.findIndex(s => s.at > this.walked - 12)), step = steps[i], after = steps[i + 1];
    const left = Math.max(0, step.at - this.walked);
    this.nav.progress = { step, left, then: after && after.at - step.at < 160 && after.turn !== 'ARRIVE' ? after : null, metres: at.at(-1) - this.walked, seconds: time.at(-1) - this.time };
    const stage = left < 45 ? 2 : left < 230 ? 1 : 0, mark = i + ':' + stage;
    if (stage && this.said !== mark) { this.said = mark; if (step.turn !== 'ARRIVE') this.say(stage === 2 ? step.text : `בעוד ${spoken(left)}, ${step.text}`); }
    this.progressed?.();
  }

  say(text) {
    if (!this.nav.sound || !window.speechSynthesis) return;
    const words = new SpeechSynthesisUtterance(text);
    words.lang = 'he-IL';
    words.voice = speechSynthesis.getVoices().find(v => v.lang.startsWith('he')) ?? null;
    speechSynthesis.cancel();
    speechSynthesis.speak(words);
  }
}
