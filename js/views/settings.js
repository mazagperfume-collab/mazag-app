import { state, saveBrand, exportData, importData, clearAllData, seedDemo } from '../store.js';
import { esc, icon, num, toast, confirmDialog, todayISO } from '../util.js';
import { canPrompt, promptInstall, isInstalled, isIOSSafariHint } from '../install.js';

const VERSION = '1.0.0';

function exportBackup() {
  try {
    const payload = exportData();
    const text = JSON.stringify(payload, null, 2);
    const blob = new Blob([text], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `mazag-backup-${todayISO()}.json`;
    link.rel = 'noopener';
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    toast('تم تنزيل نسخة احتياطية');
  } catch (error) {
    console.error(error);
    toast('مش قادر أعمل النسخة الاحتياطية', 'error');
  }
}

async function handleImportFile(file, ctx) {
  if (!file) return;
  try {
    const text = await file.text();
    const parsed = JSON.parse(text);
    const counts = {
      items: Array.isArray((parsed.data || parsed).items) ? (parsed.data || parsed).items.length : 0,
      orders: Array.isArray((parsed.data || parsed).orders) ? (parsed.data || parsed).orders.length : 0,
    };
    const ok = await confirmDialog({
      title: 'استيراد نسخة احتياطية؟',
      message: `الاستيراد هيستبدل البيانات الحالية باللي في الملف (${num(
        counts.items
      )} صنف، ${num(counts.orders)} أوردر). خد نسخة من الحالية الأول لو محتاجها.`,
      confirmLabel: 'استورد',
    });
    if (!ok) return;
    const result = await importData(parsed);
    toast(`تم الاستيراد: ${num(result.orders)} أوردر و ${num(result.items)} صنف`);
    ctx.refresh();
  } catch (error) {
    console.error(error);
    toast(error && error.message ? error.message : 'الملف مش صالح', 'error');
  }
}

export default {
  async render(ctx) {
    const { root, refresh } = ctx;
    const brand = state.brand || {};
    const installed = isInstalled();
    const canInstall = canPrompt();

    const counts = [
      { label: 'أصناف المخزون', value: state.items.length },
      { label: 'التركيبات', value: state.blends.length },
      { label: 'الأوردرات', value: state.orders.length },
      { label: 'العملاء', value: state.customers.length },
    ];

    root.innerHTML = `
      <div class="screen">
        <section class="section" style="margin-top:10px">
          <div class="section-head"><h2 class="section-title">بيانات البراند</h2></div>
          <form class="card card-pad form-grid" id="brandForm">
            <label class="field">
              <span class="label">اسم البراند</span>
              <input name="name" type="text" value="${esc(brand.name || '')}" autocomplete="off">
            </label>
            <label class="field">
              <span class="label">سطر تحت الاسم</span>
              <input name="tagline" type="text" value="${esc(brand.tagline || '')}" autocomplete="off">
            </label>
            <div class="two-col">
              <label class="field">
                <span class="label">التليفون</span>
                <input name="phone" type="tel" inputmode="tel" value="${esc(brand.phone || '')}">
              </label>
              <label class="field">
                <span class="label">الرقم الضريبي</span>
                <input name="taxNumber" type="text" inputmode="numeric" value="${esc(
                  brand.taxNumber || ''
                )}">
              </label>
            </div>
            <label class="field">
              <span class="label">العنوان</span>
              <input name="address" type="text" value="${esc(brand.address || '')}" autocomplete="off">
            </label>
            <label class="field">
              <span class="label">جملة آخر الفاتورة</span>
              <input name="footer" type="text" value="${esc(brand.footer || '')}" autocomplete="off">
            </label>
            <button class="btn btn-primary btn-block" type="submit">${icon('check')} حفظ البيانات</button>
          </form>
        </section>

        <section class="section">
          <div class="section-head"><h2 class="section-title">التطبيق</h2></div>
          <div class="card card-pad">
            ${
              installed
                ? `<div class="note">مزاج متثبت على جهازك وبيشتغل من غير نت.</div>`
                : canInstall
                ? `<div class="note" style="margin-bottom:12px">ثبّت التطبيق على الشاشة الرئيسية عشان يفتح زي أي تطبيق ويشتغل أوفلاين.</div>
                   <button class="btn btn-primary btn-block" type="button" data-install="1">${icon(
                     'download'
                   )} تثبيت التطبيق</button>`
                : isIOSSafariHint()
                ? `<div class="note">على الآيفون: افتح التطبيق من Safari، اضغط زر المشاركة، وبعدين «إضافة إلى الشاشة الرئيسية».</div>`
                : `<div class="note">التطبيق شغال في المتصفح. معظم المتصفحات بتعرض «تثبيت» أو «إضافة للشاشة الرئيسية» من قائمة المتصفح.</div>`
            }
          </div>
        </section>

        <section class="section">
          <div class="section-head">
            <h2 class="section-title">البيانات</h2>
            <span class="note">${num(counts.reduce((sum, c) => sum + c.value, 0))} سجل</span>
          </div>

          <div class="card card-pad">
            <div class="note" style="margin-bottom:14px">
              كل البيانات محفوظة على الموبايل نفسه، مفيش سيرفر. اعمل نسخة احتياطية من وقت للتاني عشان تضمن بياناتك.
            </div>

            <div class="stat-grid" style="margin-top:0">
              ${counts
                .map(
                  (count) => `<div class="stat">
                    <div class="stat-label">${esc(count.label)}</div>
                    <div class="stat-value num">${num(count.value)}</div>
                  </div>`
                )
                .join('')}
            </div>

            <div class="stack" style="margin-top:14px">
              <button class="btn btn-primary btn-block" type="button" data-export="1">${icon(
                'download'
              )} تصدير نسخة احتياطية (JSON)</button>
              <button class="btn btn-quiet btn-block" type="button" data-import="1">${icon(
                'upload'
              )} استيراد من نسخة احتياطية</button>
              <input type="file" id="importFile" accept="application/json,.json" hidden>
            </div>

            <div class="note" style="margin-top:10px">
              النسخة بتتحمل كملف JSON في «التنزيلات». احتفظ بيها على Drive أو واتساب لنفسك.
            </div>
          </div>
        </section>

        <section class="section">
          <div class="section-head"><h2 class="section-title">أدوات</h2></div>
          <div class="card card-pad">
            <div class="stack">
              <button class="btn btn-quiet btn-block" type="button" data-demo="1">${icon(
                'sparkle'
              )} إضافة بيانات تجريبية</button>
              <button class="btn btn-ghost btn-block" type="button" data-clear="1" style="color:var(--red)">${icon(
                'trash'
              )} مسح كل البيانات</button>
            </div>
            <div class="note" style="margin-top:10px">
              البيانات التجريبية بتتضاف جنب بياناتك (مش بتمسحها) عشان تجرب الشاشات بسرعة.
            </div>
          </div>
        </section>

        <section class="section">
          <div class="section-head"><h2 class="section-title">عن التطبيق</h2></div>
          <div class="card card-pad">
            <div class="note">
              مزاج — إصدار ${esc(VERSION)}<br>
              تطبيق ويب مثبت (PWA) بيشتغل أوفلاين وبيحفظ البيانات على الجهاز.<br>
              مفيش حسابات ولا سيرفر: لو مسحت بيانات المتصفح أو غيّرت الموبايل، البيانات بتروح — عشان كده النسخة الاحتياطية مهمة.
            </div>
          </div>
        </section>
      </div>`;

    const screen = root.querySelector('.screen');

    screen.querySelector('#brandForm').addEventListener('submit', async (event) => {
      event.preventDefault();
      const form = event.currentTarget;
      const data = {};
      ['name', 'tagline', 'phone', 'taxNumber', 'address', 'footer'].forEach((key) => {
        const input = form.elements[key];
        data[key] = input ? input.value.trim() : '';
      });
      if (!data.name) data.name = 'مزاج';
      await saveBrand(data);
      toast('تم حفظ بيانات البراند');
    });

    screen.addEventListener('click', async (event) => {
      if (event.target.closest('[data-export]')) {
        exportBackup();
        return;
      }
      if (event.target.closest('[data-import]')) {
        screen.querySelector('#importFile').click();
        return;
      }
      if (event.target.closest('[data-install]')) {
        const result = await promptInstall();
        if (result === 'accepted') {
          toast('تم التثبيت');
          refresh();
        } else if (result === 'unavailable') {
          toast('التثبيت مش متاح من المتصفح ده', 'error');
        }
        return;
      }
      if (event.target.closest('[data-demo]')) {
        const ok = await confirmDialog({
          title: 'إضافة بيانات تجريبية؟',
          message: 'هيتم إضافة أصناف وتركيبات وأوردرات تجريبية جنب بياناتك الحالية.',
          confirmLabel: 'ضيف',
          danger: false,
        });
        if (!ok) return;
        await seedDemo();
        toast('تمت إضافة بيانات تجريبية');
        return;
      }
      if (event.target.closest('[data-clear]')) {
        const ok = await confirmDialog({
          title: 'مسح كل البيانات؟',
          message: 'هيتم مسح المخزون والتركيبات والأوردرات والعملاء نهائي من الجهاز. الخطوة دي مش بترجع.',
          confirmLabel: 'امسح كل حاجة',
        });
        if (!ok) return;
        const sure = await confirmDialog({
          title: 'تأكيد أخير',
          message: 'متأكد؟ الأفضل تعمل نسخة احتياطية الأول.',
          confirmLabel: 'أيوه امسح',
        });
        if (!sure) return;
        await clearAllData();
        toast('تم مسح البيانات');
      }
    });

    const fileInput = screen.querySelector('#importFile');
    fileInput.addEventListener('change', async () => {
      const file = fileInput.files && fileInput.files[0];
      fileInput.value = '';
      await handleImportFile(file, ctx);
    });
  },
};
