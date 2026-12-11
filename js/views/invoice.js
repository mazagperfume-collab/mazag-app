import { state, getOrder } from '../store.js';
import * as calc from '../calc.js';
import { esc, icon, num, money, fmtDate, toast, CURRENCY } from '../util.js';

export default {
  async render(ctx) {
    const { root, params, go } = ctx;
    const order = params && params.id ? getOrder(params.id) : null;

    if (!order) {
      root.innerHTML = `
        <div class="screen">
          <div class="empty" style="margin-top:24px">
            <div class="empty-title">الفاتورة مش موجودة</div>
            <p class="empty-text">يمكن الأوردر اتحذف.</p>
            <button class="btn btn-primary" type="button" data-go-orders="1">رجوع للأوردرات</button>
          </div>
        </div>`;
      root.querySelector('.screen').addEventListener('click', (event) => {
        if (event.target.closest('[data-go-orders]')) go('orders');
      });
      return;
    }

    const brand = state.brand || {};
    const subtotal = calc.orderSubtotal(order);
    const discount = Number(order.discount) || 0;
    const total = calc.orderTotal(order);

    const rows = (order.lines || [])
      .map((line) => {
        const lineSum = calc.lineTotal(line);
        return `<tr>
          <td>${esc(line.name || 'صنف')}</td>
          <td class="c-num">${num(line.qty)}</td>
          <td class="c-num">${num(line.price)}</td>
          <td class="c-num">${num(lineSum)}</td>
        </tr>`;
      })
      .join('');

    const contactBits = [brand.address, brand.phone, brand.taxNumber ? `س.ت ${brand.taxNumber}` : '']
      .filter(Boolean)
      .map((bit) => esc(bit))
      .join(' • ');

    root.innerHTML = `
      <div class="screen invoice-wrap">
        <div class="invoice-actions no-print">
          <button class="btn btn-primary" type="button" data-print="1">${icon('print')} طباعة</button>
          <button class="btn btn-quiet" type="button" data-print="1">${icon('download')} حفظ PDF</button>
        </div>
        <p class="note no-print" style="margin:0 0 14px">
          من نافذة الطباعة اختار «حفظ كـ PDF» بدل الطابعة لو عايز نسخة على الموبايل.
        </p>

        <div class="invoice-sheet" id="invoiceSheet">
          <div class="inv-head">
            <div>
              <div class="inv-brand">${esc(brand.name || 'مزاج')}</div>
              ${contactBits ? `<div class="inv-brand-sub">${contactBits}</div>` : ''}
            </div>
            <div class="inv-tag">
              <div class="inv-tag-title">فاتورة</div>
              <div class="inv-tag-num">#${esc(String(order.number || ''))}</div>
              <div class="inv-tag-num">${esc(fmtDate(order.date))}</div>
            </div>
          </div>

          <dl class="inv-meta">
            <div>
              <dt>العميل</dt>
              <dd>${esc(order.customerName || 'عميل نقدي')}</dd>
            </div>
            <div>
              <dt>التليفون</dt>
              <dd>${esc(order.customerPhone || '—')}</dd>
            </div>
            <div>
              <dt>عدد الأصناف</dt>
              <dd>${num(calc.orderQty(order))} زجاجة</dd>
            </div>
            <div>
              <dt>حالة الدفع</dt>
              <dd>${order.paid ? 'مدفوعة' : 'غير مدفوعة'}</dd>
            </div>
          </dl>

          <table class="inv-table">
            <thead>
              <tr>
                <th>الصنف</th>
                <th class="c-num">الكمية</th>
                <th class="c-num">السعر</th>
                <th class="c-num">الإجمالي</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>

          <div class="inv-totals">
            <div class="inv-total-row"><span>المجموع</span><span class="num">${num(
              subtotal
            )} ${CURRENCY}</span></div>
            ${
              discount > 0
                ? `<div class="inv-total-row"><span>خصم</span><span class="num">- ${num(
                    discount
                  )} ${CURRENCY}</span></div>`
                : ''
            }
            <div class="inv-total-row is-grand"><span>الإجمالي</span><span class="num">${num(
              total
            )} ${CURRENCY}</span></div>
          </div>

          <div class="inv-stamp ${order.paid ? 'is-paid' : 'is-unpaid'}">${
      order.paid ? 'مدفوعة' : 'غير مدفوعة'
    }</div>

          <div class="inv-foot">
            <span>${esc(brand.footer || 'شكراً لتعاملكم مع مزاج')}</span>
            <span>${esc(brand.name || 'مزاج')}</span>
          </div>
        </div>

        <div class="no-print" style="margin-top:16px">
          <button class="btn btn-quiet btn-block" type="button" data-edit="1">${icon(
            'edit'
          )} تعديل الأوردر</button>
        </div>
      </div>`;

    const screen = root.querySelector('.screen');

    screen.addEventListener('click', (event) => {
      if (event.target.closest('[data-print]')) {
        const isPdf = !!event.target.closest('.btn-quiet');
        if (isPdf) toast('اختار «حفظ كـ PDF» من نافذة الطباعة');
        setTimeout(() => window.print(), 180);
        return;
      }
      if (event.target.closest('[data-edit]')) {
        go('orders', { edit: order.id });
      }
    });
  },
};
