// Шаблон интерфейса «Ромашка» (ядро 0.12.0, 06-ui-shell.md, Ин-66…Ин-70, Ин-76): навигация по адресам, меню из
// GET /apps, экраны приложений во вложенных рамках через библиотеку моста ядра (/core/yadro.js).
import { connectShell } from '/core/yadro.js';

const $ = (s) => document.querySelector(s);
let apps = [];
let loaded = false;
let current = null;

const toast = (t) => { $('#toast').textContent = t; setTimeout(() => { if ($('#toast').textContent === t) $('#toast').textContent = ''; }, 2500); };
const shell = connectShell({
  onLocation: (p) => { if (loaded) route(p); },
  onTheme: (d) => { $('#theme').textContent = d ? 'тема: тёмная' : 'тема: светлая'; },
});
const go = (p, replace = false) => { shell.go(p, replace); route(p); };

function link(href, text) {
  const a = document.createElement('a');
  a.href = href; a.textContent = text; a.className = 'y-btn y-btn--ghost';
  a.addEventListener('click', (e) => { e.preventDefault(); go(href); });
  return a;
}

async function menu() {
  apps = (await shell.json('GET', '/apps')).items;
  const nav = $('#menu');
  nav.textContent = '';
  nav.append(link('/', 'Главная'));
  for (const a of apps) for (const m of a.menu) nav.append(link(`/a/${a.code}/${m.path.replace(/^\//, '')}`, m.title));
}

async function route(full) {
  const u = new URL(full, 'http://x');
  let hash = '';
  try { hash = decodeURI(u.hash.slice(1)); } catch { hash = ''; }
  const main = $('#main');
  const a = /^\/a\/([a-z][a-z0-9]{1,15})\/(.*)$/.exec(u.pathname);
  if (a) {
    const key = `${a[1]}/${a[2]}`;
    // Тот же экран — шаг внутри него: «Назад» и «Вперёд» (Ин-68).
    if (current && current.key === key) { current.m.setPath(hash || '/'); return; }
    current?.m.destroy();
    main.textContent = '';
    const it = apps.find((x) => x.code === a[1])?.menu.find((m) => m.path.replace(/^\//, '') === a[2]);
    const box = document.createElement('div');
    box.className = it?.mode === 'fill' ? 'fill' : '';
    main.append(box);
    const m = shell.mountScreen(box, {
      app: a[1], file: a[2], path: hash, mode: it?.mode ?? 'auto', title: it?.title ?? a[1],
      onPath: (p) => shell.go(`/a/${a[1]}/${a[2]}#${p}`),
      onNavigate: (p) => go(p),
      onOpen: (id) => go(`/r/${id}`),
      onToast: (t) => toast(t),
      onError: (code, reason) => { main.textContent = reason === 'paused' ? 'Приложение выключено' : `Ошибка экрана: ${code}`; },
    });
    current = { key, m };
    shell.title(`Ромашка — ${it?.title ?? a[1]}`);
    return;
  }
  current?.m.destroy();
  current = null;
  main.textContent = '';
  const h = document.createElement('h1');
  h.className = 'y-title';
  const p = document.createElement('p');
  main.append(h, p);
  const r = /^\/r\/([0-9a-f-]{36})$/.exec(u.pathname);
  if (r) {
    h.textContent = 'Запись в шаблоне';
    const rec = await shell.json('GET', `/records/${r[1]}`).catch(() => null);
    p.textContent = rec ? `Запись ${rec.id}` : 'Нет доступа';
    shell.title('Ромашка — запись');
    return;
  }
  if (u.pathname === '/') {
    h.textContent = 'Главная шаблона';
    const me = await shell.json('GET', '/me');
    p.textContent = `Вы: ${me.title} через ${me.via}`;
    shell.title('Ромашка');
    return;
  }
  h.textContent = 'Нет такой страницы в шаблоне';
  p.textContent = u.pathname;
}

$('#account').addEventListener('click', () => shell.go('/account'));
$('#config').addEventListener('click', () => shell.go('/config_core'));
$('#logout').addEventListener('click', () => shell.logout());
shell.ready.then(menu).then(() => { loaded = true; return route(shell.location); });
