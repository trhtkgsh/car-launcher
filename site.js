import { ICONS } from './demo/icons.js';

const draw = from => { for (const e of from.querySelectorAll('[data-icon]')) { e.innerHTML = ICONS[e.dataset.icon]; e.setAttribute('aria-hidden', 'true'); } };
draw(document);

const NAMES = { 'israel.pmtiles': 'תצוגת המפה', 'israel.nav': 'חישוב מסלול וחיפוש' };
const box = document.getElementById('files');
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
