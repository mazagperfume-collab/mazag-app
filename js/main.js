/* ============================================================
   مزاج — التوجيه والواجهة العامة
   ============================================================ */

import { esc, icon, toast } from './util.js';
import * as store from './store.js';
import * as db from './db.js';
import home from './views/home.js';
import stock from './views/stock.js';
import blends from './views/blends.js';
import orders from './views/orders.js';
import customers from './views/customers.js';
import catalogue from './views/catalogue.js';
import oils from './views/oils.js';
import invoice from './views/invoice.js';
import settings from './views/settings.js';

const TABS = [
  { id: 'home', label: 'الرئيسية', icon: 'home' },
  { id: 'stock', label: 'المخزون', icon: 'box' },
  { id: 'blends', label: 'التركيبات', icon: 'flask' },
  { id: 'orders', label: 'الأوردرات', icon: 'receipt' },
  { id: 'catalogue', label: 'الكتالوج', icon: 'grid' },
  { id: 'oils', label: 'الزيوت', icon: 'drop' },
];

const ROUTES = {
  home: { view: home, title: 'مزاج', tab: 'home' },
  stock: { view: stock, title: 'المخزون', tab: 'stock' },
  blends: { view: blends, title: 'التركيبات', tab: 'blends' },
  orders: { view: orders, title: 'الأوردرات', tab: 'orders' },
  customers: { view: customers, title: 'العملاء', tab: null },
  catalogue: { view: catalogue, title: 'الكتالوج', tab: 'catalogue' },
  oils: { view: oils, title: 'زيوت الموردين', tab: 'oils' },
  invoice: { view: invoice, title: 'الفاتورة', tab: null },
  settings: { view: settings, title: 'الإعدادات', tab: null },
};

const viewEl = document.getElementById('view');
const innerEl = document.getElementById('viewInner');
const titleEl = document.getElementById('appTitle');
const actionsEl = document.getElementById('appbarActions');
const backEl = document.getElementById('backBtn');
const tabbarEl = document.getElementById('tabbar');

let internalNav = 0;
let lastKey = '';
let renderCount = 0;

/* ---------- التوجيه ---------- */

function parseHash() {
  const raw = String(location.hash || '').replace(/^#\/?/, '');
  const qIndex = raw.indexOf('?');
  const path = (qIndex >= 0 ? raw.slice(0, qIndex) : raw).trim();
  const query = qIndex >= 0 ? raw.slice(qIndex + 1) : '';
  const params = {};
  if (query) {
    query.split('&').forEach((pair) => {
      if (!pair) return;
      const [k, v] = pair.split('=');
      params[decodeURIComponent(k || '')] = decodeURIComponent((v || '').replace(/\+/g, ' '));
    });
  }
  return { name: path || 'home', params };
}

function go(name, params) {
  let next = `#/${name}`;
  if (params && Object.keys(params).length) {
    const qs = Object.keys(params)
      .filter((k) => params[k] !== undefined && params[k] !== null && params[k] !== '')
      .map((k) => `${encodeURIComponent(k)}=${encodeURIComponent(params[k])}`)
      .join('&');
    if (qs) next += `?${qs}`;
  }
  if (location.hash === next) {
    render();
    return;
  }
  internalNav += 1;
  location.hash = next;
}

function goBack() {
  if (internalNav > 0) {
    internalNav -= 1;
    history.back();
  } else {
    go('home');
  }
}

/* ---------- شريط التطبيق ---------- */

function setAppbar(route, name) {
  titleEl.textContent = route.title;
  const isTabRoot = !!route.tab;
  backEl.hidden = isTabRoot;
  actionsEl.innerHTML = '';
  document.title = route.title === 'مزاج' ? 'مزاج' : `${route.title} — مزاج`;
}

function setActions(actions) {
  actionsEl.innerHTML = '';
  (actions || []).forEach((action) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'icon-btn';
    btn.setAttribute('aria-label', action.label || 'إجراء');
    if (action.title) btn.title = action.title;
    btn.innerHTML = icon(action.icon || 'plus');
    btn.addEventListener('click', () => action.onClick());
    actionsEl.appendChild(btn);
  });
}

/* ---------- التبويبات ---------- */

function buildTabbar() {
  tabbarEl.innerHTML = TABS.map(
    (tab) =>
      `<button class="tab" type="button" data-tab="${tab.id}" aria-label="${esc(tab.label)}">${icon(
        tab.icon
      )}<span class="tab-label">${esc(tab.label)}</span></button>`
  ).join('');

  tabbarEl.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-tab]');
    if (!btn) return;
    go(btn.dataset.tab);
  });
}

function markTab(route) {
  tabbarEl.querySelectorAll('[data-tab]').forEach((btn) => {
    if (route.tab && btn.dataset.tab === route.tab) {
      btn.setAttribute('aria-current', 'page');
    } else {
      btn.removeAttribute('aria-current');
    }
  });
}

/* ---------- الرسم ---------- */

function errorCard(error) {
  const message = error && error.message ? error.message : 'خطأ غير معروف';
  return `<div class="empty" style="margin-top:24px">
      <div class="empty-title">حصلت مشكلة في الشاشة دي</div>
      <p class="empty-text">${esc(message)}</p>
      <button class="btn btn-primary" type="button" data-reload="1">إعادة المحاولة</button>
    </div>`;
}

async function render() {
  const { name, params } = parseHash();
  const route = ROUTES[name] || ROUTES.home;
  const key = `${name}|${JSON.stringify(params)}`;
  const sameView = key === lastKey;
  const savedScroll = sameView ? viewEl.scrollTop : 0;

  renderCount += 1;
  const myRender = renderCount;

  lastKey = key;

  setAppbar(route, name);
  markTab(route);

  try {
    await route.view.render({
      root: innerEl,
      params,
      go,
      refresh: render,
      setActions,
      name,
      setTitle: (text) => {
        titleEl.textContent = text;
      },
    });
  } catch (error) {
    console.error(error);
    innerEl.innerHTML = errorCard(error);
    innerEl.querySelector('[data-reload]')?.addEventListener('click', () => render());
  }

  if (myRender !== renderCount) return;
  viewEl.scrollTop = savedScroll;
  viewEl.setAttribute('data-route', name);
}

function onScroll() {
  const appbar = document.getElementById('appbar');
  if (!appbar) return;
  appbar.classList.toggle('is-scrolled', viewEl.scrollTop > 4);
}

/* ---------- بدء التشغيل ---------- */

async function boot() {
  buildTabbar();
  backEl.innerHTML = icon('arrowRight');
  backEl.addEventListener('click', goBack);
  viewEl.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('hashchange', render);
  document.addEventListener('mazag:installable', () => {
    if (parseHash().name === 'home') render();
  });

  if (!db.isSupported()) {
    innerEl.innerHTML = `<div class="empty" style="margin-top:24px">
        <div class="empty-title">المتصفح ده مش بيدعم التخزين على الجهاز</div>
        <p class="empty-text">جرّب تفتح التطبيق من Chrome أو Safari، أو من غير وضع التصفح المتخفي.</p>
      </div>`;
    return;
  }

  try {
    await store.init();
  } catch (error) {
    console.error(error);
    innerEl.innerHTML = `<div class="empty" style="margin-top:24px">
        <div class="empty-title">مش قادر أوصل لبيانات التطبيق</div>
        <p class="empty-text">${esc(error && error.message ? error.message : '')}</p>
        <button class="btn btn-primary" type="button" onclick="location.reload()">إعادة التحميل</button>
      </div>`;
    return;
  }

  store.subscribe(() => {
    render();
  });

  if (!location.hash) {
    location.replace('#/home');
  }
  await render();
}

boot();

/* ---------- Service Worker ---------- */

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('./sw.js', { scope: './' })
      .catch((error) => console.warn('تعذر تشغيل العمل أوفلاين:', error));
  });
}

/* ---------- أخطاء غير متوقعة ---------- */

window.addEventListener('unhandledrejection', (event) => {
  console.error('unhandled', event.reason);
});

export { go, render };
