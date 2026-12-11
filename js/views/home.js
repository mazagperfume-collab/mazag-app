import { state } from '../store.js';
import * as calc from '../calc.js';
import { esc, icon, money, num, fmtDateShort, monthLabel } from '../util.js';
import { shouldOfferInstall, promptInstall, dismissBanner, canPrompt, isIOSSafariHint } from '../install.js';

export default {
  async render(ctx) {
    const { root, go, refresh } = ctx;

    const sales = calc.monthSales(state.orders);
    const unpaid = calc.unpaidTotal(state.orders);
    const stockValue = calc.stockValue(state.items);
    const low = calc.lowStock(state.items);
    const recent = calc.sortOrdersDesc(state.orders).slice(0, 4);
    const blendsCount = state.blends.length;

    const lowRows = low
      .slice(0, 4)
      .map(
        (item) => `
        <div class="row">
          <div class="row-thumb is-alt">${icon('box')}</div>
          <div class="row-main">
            <div class="row-title">${esc(item.name)}</div>
            <div class="row-sub">${num(item.qty)} ${esc(item.unit)} • حد التنبيه ${num(item.low)}</div>
          </div>
          <div class="row-end"><span class="badge badge-low">ناقص</span></div>
        </div>`
      )
      .join('');

    const orderRows = recent
      .map((order) => {
        const total = calc.orderTotal(order);
        return `
        <button class="row" type="button" data-order="${esc(order.id)}">
          <div class="row-thumb is-num">${esc(String(order.number || ''))}</div>
          <div class="row-main">
            <div class="row-title">${esc(order.customerName || 'عميل')}</div>
            <div class="row-sub">${esc(fmtDateShort(order.date))} • ${num(calc.orderQty(order))} زجاجة</div>
          </div>
          <div class="row-end">
            <div class="row-amount">${num(total)}<span class="cur">ج.م</span></div>
            <span class="badge ${order.paid ? 'badge-paid' : 'badge-unpaid'}">${
          order.paid ? 'مدفوع' : 'غير مدفوع'
        }</span>
          </div>
        </button>`;
      })
      .join('');

    const showInstall = shouldOfferInstall();
    const iosHint = isIOSSafariHint();
    const installBanner = showInstall
      ? `<div class="banner" id="installBanner">
          <div class="banner-text">${
            canPrompt()
              ? 'ثبّت «مزاج» على شاشتك عشان تفتحه زي أي تطبيق.'
              : 'تثبيت على الآيفون: اضغط زر المشاركة في Safari ثم «إضافة إلى الشاشة الرئيسية».'
          }</div>
          ${
            canPrompt()
              ? '<button class="btn btn-primary btn-sm" type="button" data-install="1">تثبيت</button>'
              : ''
          }
          <button class="icon-btn" type="button" data-dismiss="1" aria-label="إخفاء">${icon('x')}</button>
        </div>`
      : '';

    root.innerHTML = `
      <div class="screen">
        <section class="hero">
          <div class="hero-label">مبيعات ${esc(monthLabel())}</div>
          <div class="hero-value"><span class="num">${num(sales.total)}</span><span class="cur">ج.م</span></div>
          <div class="hero-sub">${
            sales.count
              ? `${num(sales.count)} أوردر • اتحصّل ${money(sales.paid)}`
              : 'مفيش أوردرات الشهر ده لحد الآن'
          }</div>
          <div class="hero-foot">
            <div>مستحقات عليك تحصيلها<b>${num(unpaid.total)} ج.م</b></div>
            <div>قيمة المخزون<b>${num(stockValue)} ج.م</b></div>
          </div>
        </section>

        ${installBanner}

        <div class="quick-grid">
          <button class="quick" type="button" data-go="orders" data-new="1">${icon('receipt')}أوردر جديد</button>
          <button class="quick" type="button" data-go="blends" data-new="1">${icon('flask')}تركيبة جديدة</button>
          <button class="quick" type="button" data-go="stock" data-new="1">${icon('box')}صنف جديد</button>
        </div>

        <section class="section">
          <div class="section-head">
            <h2 class="section-title">محتاج تشتري</h2>
            <button class="section-link" type="button" data-go="stock">المخزون كله</button>
          </div>
          ${
            lowRows
              ? `<div class="list">${lowRows}</div>`
              : `<div class="note-card">كل الأصناف فوق حد التنبيه.${
                  state.items.length === 0 ? ' لسه مضفتش أصناف للمخزون.' : ''
                }</div>`
          }
        </section>

        <section class="section">
          <div class="section-head">
            <h2 class="section-title">آخر الأوردرات</h2>
            <button class="section-link" type="button" data-go="orders">كل الأوردرات</button>
          </div>
          ${
            orderRows
              ? `<div class="list">${orderRows}</div>`
              : `<div class="empty">
                  <div class="empty-title">مفيش أوردرات لسه</div>
                  <p class="empty-text">أول أوردر بتعمله هيتسجل هنا مع الفاتورة.</p>
                  <button class="btn btn-primary" type="button" data-go="orders" data-new="1">${icon(
                    'plus'
                  )} أضف أوردر</button>
                </div>`
          }
        </section>

        <section class="section">
          <div class="list">
            <button class="row" type="button" data-go="customers">
              <div class="row-thumb is-alt">${icon('users')}</div>
              <div class="row-main">
                <div class="row-title">العملاء</div>
                <div class="row-sub">${num(state.customers.length)} عميل • ${num(blendsCount)} تركيبة</div>
              </div>
              <div class="row-chev">${icon('chevron')}</div>
            </button>
            <button class="row" type="button" data-go="settings">
              <div class="row-thumb is-alt">${icon('settings')}</div>
              <div class="row-main">
                <div class="row-title">الإعدادات والنسخ الاحتياطي</div>
                <div class="row-sub">بيانات البراند • تصدير واستيراد البيانات</div>
              </div>
              <div class="row-chev">${icon('chevron')}</div>
            </button>
          </div>
        </section>
      </div>`;

    const screen = root.querySelector('.screen');

    screen.addEventListener('click', async (event) => {
      const goBtn = event.target.closest('[data-go]');
      if (goBtn) {
        const target = goBtn.dataset.go;
        const params = goBtn.dataset.new ? { new: '1' } : undefined;
        go(target, params);
        return;
      }
      const orderBtn = event.target.closest('[data-order]');
      if (orderBtn) {
        go('invoice', { id: orderBtn.dataset.order });
        return;
      }
      if (event.target.closest('[data-install]')) {
        const result = await promptInstall();
        if (result === 'accepted') refresh();
        if (result === 'unavailable') {
          refresh();
        }
        return;
      }
      if (event.target.closest('[data-dismiss]')) {
        dismissBanner();
        const banner = screen.querySelector('#installBanner');
        if (banner) banner.remove();
      }
    });
  },
};
