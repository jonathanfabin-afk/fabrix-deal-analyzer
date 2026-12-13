import * as C from './calc.js?v=14';

// ---------- field schema ----------
// [id, label, default, kind ($ % n yr mo sel chk), hint?]
const GROUPS = [
  { t: 'רכישה', types: 'rental brrrr flip', f: [
    ['price', 'מחיר רכישה', 120000, '$'],
    ['arv', 'שווי השוק (אחרי שיפוץ, אם יש)', 150000, '$', 'שווי השוק של הבית. אם אין שיפוץ: השווי כמו שהוא היום. אם יש: השווי אחרי השיפוץ. המילוי האוטומטי שם כאן הערכה למצב הנוכחי.'],
    ['rehab', 'תקציב שיפוץ', 12000, '$'],
    ['closing', 'עלויות סגירה', 3000, '$'],
    ['inspection', 'בדיקת נכס', 500, '$'],
    ['otherCosts', 'עלויות אחרות', 0, '$'],
    ['acqFee', 'איתור, בדיקה והכנת הבית', 0, '$'],
    ['guide', 'ליווי לשנה הראשונה (רשות)', 0, '$'],
  ]},
  { t: 'העסקה', types: 'resale', f: [
    ['asking', 'מחיר מבוקש', 108000, '$'],
    ['contract', 'מחיר הרכישה (אחרי משא ומתן)', 95000, '$'],
    ['exit', 'מבנה', 'direct', 'sel', '', [['direct', 'המשקיע קונה ישירות'], ['assign', 'הסבת חוזה (Assignment)'], ['double', 'סגירה כפולה (Double close)']]],
    ['resaleClosingA', 'עלויות סגירה שלי, A ל-B', 1500, '$'],
    ['resaleClosingB', 'עלויות סגירה שלי, B ל-C', 1500, '$'],
    ['margin', 'דמי האיתור שלי', 10000, '$'],
  ]},
  { t: 'הצד של המשקיע', types: 'resale', f: [
    ['arv', 'שווי השוק (אחרי שיפוץ, אם יש)', 150000, '$'],
    ['rehab', 'תקציב שיפוץ', 12000, '$'],
    ['buyerClosing', 'עלויות סגירה של המשקיע', 0, '$'],
    ['targetBelowArv', 'מינימום % מתחת לשווי (ההבטחה שלך)', 15, '%'],
  ]},
  { t: 'דף העסקה: מה נעשה בפועל', types: 'resale', f: [
    ['didVisit', 'הצוות בשטח ביקר בנכס', false, 'chk'],
    ['didInspect', 'בדיקה מקצועית (דוח מצורף)', false, 'chk'],
    ['didBid', 'הצעת מחיר מקבלן לשיפוץ', false, 'chk'],
    ['didRent', 'שכירות שוק אומתה מול חברת ניהול', false, 'chk'],
  ]},
  { t: 'הכנסות', types: 'rental brrrr resale', f: [
    ['rent', 'שכירות חודשית', 1350, '$'],
    ['otherIncome', 'הכנסה חודשית אחרת', 0, '$'],
  ]},
  { t: 'הוצאות תפעול', types: 'rental brrrr resale', f: [
    ['taxes', 'מס נכס לשנה', 1000, '$'],
    ['insurance', 'ביטוח לשנה', 1500, '$'],
    ['hoa', 'ועד בית (HOA) לחודש', 0, '$'],
    ['utilities', 'חשבונות על הבעלים לחודש', 0, '$', 'גז, מים וביוב, חשמל'],
    ['mgmtPct', 'ניהול (% מהשכירות שנגבתה)', 10, '%'],
    ['maintPct', 'תחזוקה (% מהשכירות)', 8, '%'],
    ['vacancyPct', 'תקופות ריקות (% מהשכירות)', 7, '%'],
    ['capexPct', 'רזרבה להחלפות גדולות (% מהשכירות)', 5, '%', 'גג, מיזוג, דוד מים'],
  ]},
  { t: 'מימון', types: 'rental resale', f: [
    ['financing', 'סוג מימון', 'cash', 'sel', '', [['cash', 'מזומן מלא'], ['loan', 'הלוואה (בנק / DSCR)'], ['seller', 'מימון מהמוכר']]],
    ['downPct', 'מקדמה (% מהמחיר)', 25, '%'],
    ['rate', 'ריבית', 7.5, '%'],
    ['years', 'תקופה (שנים)', 30, 'n'],
    ['points', 'עמלת פתיחה (נקודות)', 0, '%'],
    ['interestOnly', 'ריבית בלבד', false, 'chk'],
    ['balloonYears', 'בלון אחרי (שנים, 0 = בלי)', 5, 'n'],
  ]},
  { t: 'שיפוץ ומחזור', types: 'brrrr', f: [
    ['rehabMonths', 'חודשים עד מחזור', 4, 'n'],
    ['holdingMonthly', 'עלויות החזקה לחודש', 300, '$', 'מס, ביטוח וחשבונות בזמן שהבית ריק'],
    ['hmPct', 'הלוואת גישור (% ממחיר + שיפוץ, 0 = מזומן)', 0, '%'],
    ['hmRate', 'ריבית הלוואת גישור', 11, '%'],
    ['hmPoints', 'עמלת הלוואת גישור', 2, '%'],
    ['refiLtv', 'מימון במחזור (% מהשווי)', 75, '%'],
    ['refiRate', 'ריבית במחזור', 7.5, '%'],
    ['refiYears', 'תקופת המחזור (שנים)', 30, 'n'],
    ['refiCosts', 'עלויות סגירה במחזור', 3500, '$'],
  ]},
  { t: 'פליפ', types: 'flip', f: [
    ['flipMonths', 'חודשים עד מכירה', 6, 'n'],
    ['holdingMonthly', 'עלויות החזקה לחודש', 300, '$', 'מס, ביטוח וחשבונות'],
    ['flipLoanPct', 'הלוואה (% מהמחיר, 0 = מזומן)', 0, '%'],
    ['flipRehabPct', 'מימון השיפוץ', 0, '%'],
    ['flipRate', 'ריבית ההלוואה', 11, '%'],
    ['flipPoints', 'עמלת פתיחה (נקודות)', 2, '%'],
    ['sellPct', 'עלויות מכירה (% מהשווי)', 7, '%'],
  ]},
  { t: 'החזקה ומכירה', types: 'rental resale', f: [
    ['holdYears', 'תקופת החזקה (שנים)', 5, 'n'],
    ['appreciation', 'עליית ערך לשנה', 3, '%'],
    ['rentGrowth', 'עליית שכירות לשנה', 3, '%'],
    ['expenseGrowth', 'עליית הוצאות לשנה', 3, '%'],
    ['sellPct', 'עלויות מכירה (% מהשווי)', 7, '%'],
  ]},
  { t: 'שותפים', types: 'rental', f: [
    ['partnersOn', 'חלוקה בין שני שותפים', false, 'chk'],
    ['p1Capital', 'חלק שותף 1 בהון', 50, '%'],
    ['p1Earnings', 'חלק שותף 1 ברווחים', 50, '%'],
    ['feeToP1', 'דמי האיתור משולמים על ידי שותף 2 לשותף 1', true, 'chk'],
    ['p2WantedRoi', 'התשואה ששותף 2 רוצה על ההון', 10, '%'],
  ]},
];
const SHOW = {
  downPct: s => s.financing !== 'cash', rate: s => s.financing !== 'cash', years: s => s.financing !== 'cash',
  points: s => s.financing === 'loan', interestOnly: s => s.financing !== 'cash', balloonYears: s => s.financing === 'seller',
  resaleClosingB: s => s.exit === 'double',
  p1Capital: s => s.partnersOn, p1Earnings: s => s.partnersOn, feeToP1: s => s.partnersOn, p2WantedRoi: s => s.partnersOn,
  hmRate: s => s.hmPct > 0, hmPoints: s => s.hmPct > 0,
  flipRehabPct: s => s.flipLoanPct > 0, flipRate: s => s.flipLoanPct > 0, flipPoints: s => s.flipLoanPct > 0,
};
const TYPES = { rental: 'קנייה להשכרה', brrrr: 'שיפוץ ומחזור', flip: 'פליפ', resale: 'עסקה למשקיע' };
const PTYPE = { single_family: 'בית פרטי', multi_family: 'רב משפחתי', condos: 'דירה בבניין', condo: 'דירה בבניין', townhomes: 'בית טורי', townhouse: 'בית טורי', mobile: 'בית טרומי', apartment: 'דירה', land: 'מגרש', farm: 'חווה' };

const DEFAULTS = {};
GROUPS.forEach(g => g.f.forEach(([id, , d]) => { if (!(id in DEFAULTS)) DEFAULTS[id] = d; }));

// ---------- state ----------
let S = { type: 'rental', address: '', v: { ...DEFAULTS }, auto: [], prop: null };
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } },
};
// Deal links: the whole deal lives in the URL hash (never sent to a server), deflated + base64url.
// #d= read-only deal page, #e= editable copy, #s= legacy plain base64.
const b64u = { enc: b => btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''),
  dec: s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)) };
async function pack(obj) {
  const stream = new Blob([JSON.stringify(obj)]).stream().pipeThrough(new CompressionStream('deflate-raw'));
  return b64u.enc(new Uint8Array(await new Response(stream).arrayBuffer()));
}
async function unpack(str) {
  const stream = new Blob([b64u.dec(str)]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return JSON.parse(await new Response(stream).text());
}
function dealPayload() {
  const v = Object.fromEntries(Object.entries(S.v).filter(([k, x]) => x !== DEFAULTS[k])); // only what differs keeps links short
  const p = S.prop?.prop;
  const facts = p && { bedrooms: p.bedrooms, bathrooms: p.bathrooms, squareFootage: p.squareFootage, yearBuilt: p.yearBuilt, propertyType: p.propertyType };
  return { type: S.type, address: S.address, v, ...(facts ? { prop: { prop: facts } } : {}), at: Date.now() };
}
const VIEW = location.hash.startsWith('#d=');
async function load() {
  const m = location.hash.match(/^#([dse])=(.+)$/);
  let saved = null;
  if (m) {
    try { saved = m[1] === 's' ? JSON.parse(decodeURIComponent(escape(atob(m[2])))) : await unpack(m[2]); } catch { /* bad link */ }
    if (m[1] !== 'd') history.replaceState(null, '', location.pathname); // an edit link becomes your own draft
  }
  saved ||= VIEW ? null : store.get('deal');
  if (saved) S = { ...S, ...saved, v: { ...DEFAULTS, ...saved.v } };
}

// ---------- formatting ----------
const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ISO = x => '\u2066' + x + '\u2069'; // keep numbers left-to-right inside Hebrew text
const usd = n => n == null || !isFinite(n) ? '—' : ISO((n < 0 ? '-$' : '$') + Math.round(Math.abs(n)).toLocaleString('en-US'));
const pct = (n, d = 1) => n == null || !isFinite(n) ? '∞' : ISO((n * 100).toFixed(d) + '%');
const num = (n, d = 2) => n == null || !isFinite(n) ? '—' : n.toFixed(d);
const parse = v => { const n = parseFloat(String(v).replace(/[,$%\s]/g, '')); return isFinite(n) ? n : 0; };
const fmtIn = (n, kind) => kind === '$' ? Math.round(n).toLocaleString('en-US') : String(n);

// ---------- inputs ----------
function buildInputs() {
  const host = $('#inputs');
  host.innerHTML = GROUPS.map((g, gi) => `
    <section class="card grp" data-types="${g.types}">
      <h3>${g.t}</h3>
      <div class="fields">${g.f.map(([id, label, , kind, hint, opts]) => {
        const key = `${id}-${gi}`;
        if (kind === 'chk') return `<label class="f chk" data-id="${id}"><input type="checkbox" data-k="${id}" id="${key}"><span>${label}</span></label>`;
        if (kind === 'sel') return `<label class="f" data-id="${id}" for="${key}"><span>${label}</span><select data-k="${id}" id="${key}">${opts.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select></label>`;
        const unit = kind === '$' ? '<i>$</i>' : kind === '%' ? '<b>%</b>' : '';
        return `<label class="f" data-id="${id}" for="${key}"><span>${label}<em class="badge">אוטומטי</em></span>
          <div class="in ${kind === '%' ? 'r' : ''}">${unit}<input type="text" inputmode="decimal" autocomplete="off" data-k="${id}" id="${key}"></div>
          ${hint ? `<small>${hint}</small>` : ''}</label>`;
      }).join('')}</div>
    </section>`).join('');

  host.addEventListener('input', e => {
    const k = e.target.dataset.k; if (!k) return;
    S.v[k] = e.target.type === 'checkbox' ? e.target.checked : e.target.tagName === 'SELECT' ? e.target.value : parse(e.target.value);
    S.auto = S.auto.filter(a => a !== k);
    syncInputs(e.target); update();
  });
  host.addEventListener('focusout', e => { if (e.target.dataset.k && e.target.type === 'text') syncInputs(); });
}
function kindOf(id) { for (const g of GROUPS) for (const f of g.f) if (f[0] === id) return f[3]; }
function syncInputs(except) {
  document.querySelectorAll('#inputs [data-k]').forEach(el => {
    const k = el.dataset.k, v = S.v[k];
    if (el !== except) {
      if (el.type === 'checkbox') el.checked = !!v;
      else if (el.tagName === 'SELECT') el.value = v;
      else if (document.activeElement !== el) el.value = fmtIn(v, kindOf(k));
      else if (parse(el.value) !== v) el.value = fmtIn(v, kindOf(k)); // keep twin fields (same id in two groups) in sync
    }
    el.closest('.f').classList.toggle('is-auto', S.auto.includes(k));
  });
  document.querySelectorAll('#inputs .grp').forEach(g => { g.hidden = !g.dataset.types.split(' ').includes(S.type); });
  document.querySelectorAll('#inputs .f').forEach(f => { const fn = SHOW[f.dataset.id]; f.hidden = fn ? !fn(S.v) : false; });
  document.querySelectorAll('.tabs button').forEach(b => b.setAttribute('aria-selected', b.dataset.t === S.type));
}

// ---------- results ----------
const kpi = (label, value, tone = '', cls = '') => `<div class="kpi ${tone} ${cls}"><span>${label}</span><b>${value}</b></div>`;
const tone = (ok, warn) => ok ? 'good' : warn ? 'warn' : 'bad';
const row = (a, b, cls = '') => `<tr class="${cls}"><td>${a}</td><td>${b}</td></tr>`;
const checks = list => `<ul class="checks">${list.map(([ok, t]) => `<li class="${ok == null ? 'info' : ok ? 'ok' : 'no'}">${t}</li>`).join('')}</ul>`;

function opTable(r) {
  return `<table class="t">${row('שכירות ברוטו (שנה)', usd(r.gross))}${row('תקופות ריקות', usd(-r.vacancy))}${row('הכנסה בפועל', usd(r.egi), 'sub')}
    ${row('ניהול', usd(-r.mgmt))}${row('תחזוקה', usd(-r.maint))}${row('רזרבה להחלפות', usd(-r.capex))}
    ${row('מס, ביטוח, ועד בית, חשבונות', usd(-r.fixed))}${row('הכנסה תפעולית נטו (NOI)', usd(r.noi), 'sub')}
    ${row('החזר הלוואה', usd(-r.debt))}${row('תזרים (שנה)', usd(r.cf), 'tot')}</table>`;
}

// Loan or seller financing: terms + yearly amortization (cut at the balloon, if any).
function financeCard(v, r, price) {
  if (!r.loanAmt) return '';
  const seller = v.financing === 'seller', am = C.amortization(r.loanAmt, v.rate, v.years * 12, v.interestOnly);
  const last = r.balloonMonths ? Math.min(v.years, r.balloonMonths / 12) : v.years, yearly = [];
  for (let y = 1; y <= last; y++) {
    const s = am.slice((y - 1) * 12, y * 12); if (!s.length) break;
    yearly.push({ y, int: s.reduce((a, x) => a + x.int, 0), prin: s.reduce((a, x) => a + x.prin, 0), end: s.at(-1).end });
  }
  return `<section class="card fin"><h3>${seller ? 'מימון מהמוכר' : 'הלוואה'}</h3><table class="t">
    ${price != null ? row('מקדמה', `${usd(price - r.loanAmt)} <small>(${ISO(v.downPct + '%')})</small>`) : ''}${row(seller ? 'סכום שהמוכר מממן' : 'סכום ההלוואה', usd(r.loanAmt))}
    ${row('ריבית', ISO(v.rate + '%'))}${row('פריסה', `${v.years} שנים${v.interestOnly ? ', ריבית בלבד' : ''}`)}
    ${row('החזר חודשי', usd(r.pay), 'tot')}${r.balloonUpb ? row(`תשלום בלון בסוף שנה ${v.balloonYears}`, usd(r.balloonUpb), 'sub') : ''}</table>
    ${seller ? `<p class="note">המוכר מקבל את המחיר בתשלומים, במקום בנק. ${r.balloonUpb ? `בסוף שנה ${v.balloonYears} יתרת החוב (${usd(r.balloonUpb)}) נפרעת בבת אחת, בדרך כלל במחזור להלוואה בנקאית.` : 'בלי בלון: התשלומים נמשכים עד סוף הפריסה.'}</p>` : ''}
    <details open><summary>לוח סילוקין לפי שנה</summary><div class="scroll"><table class="t num"><tr><th>שנה</th><th>ריבית</th><th>קרן</th><th>יתרת חוב</th></tr>
      ${yearly.map(y => `<tr><td>${y.y}</td><td>${usd(y.int)}</td><td>${usd(y.prin)}</td><td>${usd(y.end)}</td></tr>`).join('')}
      ${r.balloonUpb ? `<tr class="tot"><td>בלון</td><td></td><td>${usd(r.balloonUpb)}</td><td>${usd(0)}</td></tr>` : ''}</table></div></details></section>`;
}

function renderRental(v) {
  const r = C.rental(v);
  const offerTarget = S.offer ?? { metric: 'coc', target: 8 };
  const best = C.maxOffer(v, offerTarget.metric, offerTarget.metric === 'cf' ? offerTarget.target : offerTarget.target / 100);
  let partnersHtml = '';
  if (v.partnersOn) {
    const p = C.partners(r.cashIn, r.cf, v);
    partnersHtml = `<section class="card"><h3>שותפים</h3><table class="t">
      <tr><th></th><th>הון שהושקע</th><th>תזרים לשנה</th><th>תשואה על ההון</th></tr>
      <tr><td>שותף 1</td><td>${usd(p.p1)}</td><td>${usd(p.p1Cf)}</td><td>${pct(p.p1Roi)}</td></tr>
      <tr><td>שותף 2</td><td>${usd(p.p2)}</td><td>${usd(p.p2Cf)}</td><td>${pct(p.p2Roi)}</td></tr></table>
      <p class="note">כדי ששותף 2 ירוויח ${ISO(v.p2WantedRoi + '%')} על ${usd(p.p2)}, הוא צריך <b>${p.p2Needed == null ? 'קודם תזרים חיובי' : pct(p.p2Needed) + ' מהרווחים'}</b>.</p></section>`;
  }
  return `
    <div class="kpis">
      ${kpi('תזרים חודשי', usd(r.cf / 12), tone(r.cf > 100 * 12, r.cf > 0))}
      ${kpi('תשואה על ההון', pct(r.coc), tone(r.coc >= 0.08, r.coc > 0))}
      ${kpi('תשואה נטו (Cap rate)', pct(r.capRate), tone(r.capRate >= 0.08, r.capRate >= 0.06))}
      ${kpi('הון עצמי ביום הראשון', usd(r.equity), tone(r.belowArv >= 0.15, r.equity > 0))}
    </div>
    <section class="card"><h3>בדיקות מהירות</h3>${checks([
      [r.cf > 0, `תזרים חיובי (${usd(r.cf / 12)} לחודש)`],
      // A turnkey rental bought on the market closes near value; the return is the cash flow. The 15%-below target lives in
      // the flip / BRRRR / investor-deal tabs, where renovation or a negotiated buy creates the margin.
      [v.price <= v.arv, `מחיר הרכישה ${usd(v.price)} מול שווי ${usd(v.arv)}: ${v.arv ? (v.price <= v.arv ? pct(1 - v.price / v.arv) + ' מתחת לשווי' : pct(v.price / v.arv - 1) + ' מעל השווי') : ''} (יעד: לא לשלם מעל השווי)`],
      // ponytail: informational only - the 1% rule fails most homes above ~$120K that still cash-flow
      [null, `השכירות היא ${pct(r.onePct, 2)} ממחיר + שיפוץ (לידיעה: כלל ה-${ISO('1%')} מתקיים בעיקר בבתים זולים)`],
      ...(r.dscr != null ? [[r.dscr >= 1.25, `יחס כיסוי חוב (DSCR) ${ISO(num(r.dscr))} (מלווים רוצים ${ISO('1.25+')})`]] : []),
      [r.breakEvenOcc <= 0.85, `תפוסת איזון ${pct(r.breakEvenOcc)}`],
    ])}</section>
    <section class="card"><h3>כמה כסף נכנס</h3><table class="t">
      ${row('מחיר רכישה', usd(v.price))}${r.loanAmt ? row('הלוואה', usd(-r.loanAmt)) : ''}
      ${row('שיפוץ', usd(v.rehab))}${row('סגירה + בדיקה + אחר', usd(v.closing + v.inspection + v.otherCosts))}
      ${v.acqFee ? row('איתור, בדיקה והכנת הבית (תשלום קבוע)', usd(v.acqFee)) : ''}${v.guide ? row('ליווי אישי לשנה הראשונה (לבחירתכם)', usd(v.guide)) : ''}${r.points ? row('עמלת פתיחה', usd(r.points)) : ''}
      ${row('סך ההון שלכם', usd(r.cashIn), 'tot')}${row('עלות כוללת', usd(r.allIn))}</table>
    </section>
    ${metricsCard(v, r)}
    ${financeCard(v, r, v.price)}
    <section class="card"><h3>תפעול (שנה ראשונה)</h3>${opTable(r)}
      <p class="note">מכפיל שכירות ${ISO(num(r.grm, 1))} · תשואה נטו על העלות הכוללת ${pct(r.capOnCost)}</p></section>
    ${stressCard(v)}
    <section class="card"><h3>הצעה מקסימלית (MAO)</h3>
      <div class="offer">המחיר הגבוה ביותר שעדיין נותן
        <select id="om"><option value="coc">תשואה על ההון של</option><option value="cap">תשואה נטו של</option><option value="cf">תזרים חודשי של</option><option value="below">הנחה מהשווי של</option></select>
        <input id="ot" type="text" inputmode="decimal" value="${offerTarget.target}"> <span>${offerTarget.metric === 'cf' ? '$' : '%'}</span></div>
      <p class="big">${best == null ? 'לא ניתן להגיע בשום מחיר' : best === Infinity ? 'אין תקרה' : usd(best)}</p>
      ${best === Infinity ? '<p class="note">היעד הזה מתקיים בכל מחיר, ולכן הוא לא קובע תקרה. בקנייה במזומן התזרים לא תלוי במחיר: בחרו תשואה על ההון או הנחה מהשווי.</p>' : ''}
      ${best != null && best !== Infinity ? `<button class="pill a sm" data-use="${Math.floor(best)}">השתמשו במחיר הזה</button>` : ''}
    </section>
    ${projCard(v, r)}
    ${partnersHtml}`;
}

// Every number an investor asks about, with what it means.
function metricsCard(v, r, allIn = false) {
  const cap = allIn ? r.capOnCost : r.capRate;
  const mult = r.cashIn > 0 ? (r.totalProfit + r.cashIn) / r.cashIn : null;
  const m = (name, val, ok, warn, what) => `<div class="m ${ok == null ? '' : tone(ok, warn)}"><b>${name}</b><span>${val}</span><small>${what}</small></div>`;
  return `<section class="card"><h3>המדדים של העסקה</h3><div class="mets">
    ${m('תשואה על ההון (CoC)', r.coc == null ? '—' : pct(r.coc), r.coc >= 0.08, r.coc > 0, `התזרים השנתי חלקי ההון שהבאתם. על כל ${usd(100)} שהשקעתם נכנסים ${usd((r.coc || 0) * 100)} בשנה. יעד: ${ISO('8%')} ומעלה.`)}
    ${m('תשואה שנתית כוללת (IRR)', r.irr == null ? '—' : pct(r.irr), r.irr >= 0.12, r.irr > 0, `התשואה השנתית הממוצעת על ${v.holdYears} שנים, כולל תזרים, עליית ערך, פירעון ההלוואה ומכירה. יעד: ${ISO('12%')} ומעלה.`)}
    ${m('תשואה נטו (Cap rate)', pct(cap), cap >= 0.08, cap >= 0.06, `ההכנסה הנקייה חלקי ${allIn ? 'כל מה ששילמתם (כולל שיפוץ וסגירה)' : 'מחיר הנכס'}, בלי קשר למימון. כך משווים נכס לנכס.`)}
    ${m('מכפיל הון (Equity multiple)', mult == null ? '—' : ISO(num(mult) + 'x'), mult >= 1.8, mult > 1, `כמה פעמים הכסף שלכם חוזר עד המכירה בשנה ${v.holdYears}. ${ISO('2x')} פירושו שהכפלתם את ההון.`)}
    ${m('רווח כולל', usd(r.totalProfit), r.totalProfit > 0, false, `כל התזרים לאורך התקופה ועוד הרווח במכירה, אחרי שההון שלכם חזר אליכם.`)}
    ${m('הון עצמי ביום הראשון', usd(r.equity), r.belowArv >= 0.15, r.equity > 0, `השווי אחרי שיפוץ פחות כל מה ששילמתם. ${pct(r.belowArv)} מתחת לשווי.`)}
    ${m('הכנסה תפעולית נטו (NOI)', usd(r.noi), r.noi > 0, false, `השכירות בשנה אחרי כל ההוצאות (ניהול, תחזוקה, מס, ביטוח, ריקות), לפני החזר ההלוואה.`)}
    ${r.dscr != null ? m('יחס כיסוי חוב (DSCR)', ISO(num(r.dscr)), r.dscr >= 1.25, r.dscr >= 1, `כמה פעמים ההכנסה הנקייה מכסה את החזר ההלוואה. בנקים דורשים ${ISO('1.25')} ומעלה.`) : ''}
    ${m('תפוסת איזון', pct(r.breakEvenOcc), r.breakEvenOcc <= 0.85, r.breakEvenOcc <= 0.95, `אחוז התפוסה שמתחתיו הנכס כבר לא מכסה את עצמו. נמוך יותר, בטוח יותר.`)}
    ${m('כלל ה-1%', pct(r.onePct, 2), null, null, `שכירות חודשית חלקי מחיר + שיפוץ. כלל אצבע מהיר: ${ISO('1%')} ומעלה מתקיים בעיקר בבתים זולים. התזרים והתשואה על ההון הם המדד האמיתי.`)}
    ${m('מכפיל שכירות (GRM)', ISO(num(r.grm, 1)), null, null, `מחיר הנכס חלקי השכירות השנתית. נמוך יותר פירושו שהנכס זול ביחס לשכירות.`)}
  </div></section>`;
}
function projCard(v, r) {
  return `<section class="card"><h3>תחזית ל-${v.holdYears} שנים</h3>
      <div class="scroll"><table class="t num"><tr><th>שנה</th><th>הכנסה נטו</th><th>תזרים</th><th>שווי</th><th>יתרת חוב</th><th>הון עצמי</th></tr>
      ${r.proj.map(p => `<tr><td>${p.y}</td><td>${usd(p.noi)}</td><td>${usd(p.cf)}</td><td>${usd(p.value)}</td><td>${usd(p.bal)}</td><td>${usd(p.equity)}</td></tr>`).join('')}</table></div>
      <p class="note">מכירה בסוף שנה ${v.holdYears}, לפי השווי עם עליית ערך של ${ISO(v.appreciation + '%')} לשנה, פחות ${ISO(v.sellPct + '%')} עלויות מכירה. שכירות והוצאות עולות ב-${ISO(v.rentGrowth + '%')} ו-${ISO(v.expenseGrowth + '%')} לשנה.</p></section>`;
}

function renderBrrrr(v) {
  const r = C.brrrr(v);
  return `
    <div class="kpis">
      ${kpi('הון שנשאר בעסקה', usd(Math.max(0, r.cashLeft)), tone(r.cashLeft <= 0, r.cashLeft < r.cashInitial * 0.25))}
      ${kpi('תזרים חודשי', usd(r.cf / 12), tone(r.cf > 1200, r.cf > 0))}
      ${kpi('תשואה על ההון', r.coc == null ? '∞' : pct(r.coc), tone(r.coc == null || r.coc >= 0.15, r.coc > 0))}
      ${kpi('הון עצמי אחרי מחזור', usd(r.equity))}
    </div>
    <section class="card"><h3>בדיקות מהירות</h3>${checks([
      [r.cashLeft <= 0, r.cashLeft <= 0 ? `כל ההון חוזר, ועוד ${usd(-r.cashLeft)}` : `${usd(r.cashLeft)} נשארים בעסקה`],
      [r.cf > 0, `תזרים חיובי אחרי המחזור (${usd(r.cf / 12)} לחודש)`],
      [r.dscr >= 1.25, `יחס כיסוי חוב (DSCR) ${ISO(num(r.dscr))} (מלווים רוצים ${ISO('1.25+')})`],
    ])}</section>
    <section class="card"><h3>שלב 1: קנייה ושיפוץ</h3><table class="t">
      ${row('מחיר + שיפוץ + סגירה + אחר', usd(v.price + v.rehab + v.closing + v.inspection + v.otherCosts + v.acqFee))}
      ${row(`החזקה (${v.rehabMonths} חודשים)`, usd(r.holding))}
      ${r.hm ? row('הלוואת גישור', usd(-r.hm)) + row('ריבית ועמלות הלוואת גישור', usd(r.hmInterest + r.hmPoints)) : ''}
      ${row('הון נדרש', usd(r.cashInitial), 'tot')}</table></section>
    <section class="card"><h3>שלב 2: מחזור</h3><table class="t">
      ${row(`הלוואה חדשה (${ISO(v.refiLtv + '%')} מ-${usd(v.arv)})`, usd(r.newLoan))}${row('עלויות מחזור', usd(-v.refiCosts))}
      ${r.hm ? row('פירעון הלוואת הגישור', usd(-r.hm)) : ''}${row('כסף שחוזר אליכם', usd(r.cashOut), 'sub')}
      ${row('הון שנשאר בעסקה', usd(r.cashLeft), 'tot')}</table>
      <p class="note">החזר חדש <b>${usd(r.pay)}</b> לחודש · תשואה נטו על השווי ${pct(r.capRate)}</p></section>
    ${financeCard({ ...v, financing: 'loan', rate: v.refiRate, years: v.refiYears, interestOnly: false }, { loanAmt: r.newLoan, pay: r.pay }, null).replace('<h3>הלוואה</h3>', '<h3>הלוואת המחזור</h3>')}
    <section class="card"><h3>שלב 3: השכרה</h3>${opTable({ ...r, ...C.rental({ ...v, financing: 'loan', price: r.newLoan, downPct: 0, rate: v.refiRate, years: v.refiYears, points: 0, interestOnly: false }) })}</section>`;
}

function renderFlip(v) {
  const r = C.flip(v);
  const target = S.flipTarget ?? 25000, best = C.maxFlipOffer(v, target);
  return `
    <div class="kpis">
      ${kpi('רווח', usd(r.profit), tone(r.profit >= 25000, r.profit > 0))}
      ${kpi('תשואה על ההון', pct(r.roi), tone(r.roi >= 0.2, r.roi > 0))}
      ${kpi('תשואה שנתית', r.annualized == null ? '—' : pct(r.annualized))}
      ${kpi('רווח מתוך השווי', pct(r.margin), tone(r.margin >= 0.12, r.margin > 0))}
    </div>
    <section class="card"><h3>בדיקות מהירות</h3>${checks([
      [v.price <= r.mao70, `כלל ה-${ISO('70%')}: מקסימום ${usd(r.mao70)} (שווי כפול ${ISO('70%')} פחות שיפוץ)`],
      [r.margin >= 0.12, `הרווח הוא ${pct(r.margin)} מהשווי (${ISO('12%+')} זה מרווח ביטחון)`],
    ])}</section>
    <section class="card"><h3>עלויות</h3><table class="t">
      ${row('רכישה', usd(v.price))}${row('שיפוץ', usd(v.rehab))}${row('סגירה + בדיקה + אחר + דמי איתור', usd(v.closing + v.inspection + v.otherCosts + v.acqFee))}
      ${row(`החזקה (${v.flipMonths} חודשים)`, usd(r.holding))}${r.loan ? row('ריבית ועמלות', usd(r.interest + r.points)) : ''}
      ${row(`מכירה (${ISO(v.sellPct + '%')})`, usd(r.selling))}${row('עלות כוללת', usd(r.totalCost), 'sub')}
      ${row('מחיר מכירה (שווי)', usd(v.arv))}${row('רווח', usd(r.profit), 'tot')}</table>
      <p class="note">הון נדרש: <b>${usd(r.cashIn)}</b>${r.loan ? ` · הלוואה ${usd(r.loan)}` : ''}</p></section>
    <section class="card"><h3>הצעה מקסימלית (MAO)</h3>
      <div class="offer">המחיר הגבוה ביותר שעדיין משאיר רווח של <span>$</span><input id="ft" type="text" inputmode="decimal" value="${target.toLocaleString('en-US')}"></div>
      <p class="big">${best == null ? 'לא ניתן להגיע' : usd(best)}</p>
      ${best != null ? `<button class="pill a sm" data-use="${Math.floor(best)}">השתמשו במחיר הזה</button>` : ''}</section>`;
}


function stressCard(v) {
  const rows = C.stress(v);
  return `<section class="card"><h3>מבחן לחץ</h3><table class="t"><tr><th>אם…</th><th>תזרים חודשי</th><th>תשואה על ההון</th></tr>
    ${rows.map(x => `<tr class="${x.name.startsWith('All') ? 'sub' : ''}"><td>${STRESS[x.name] || x.name}</td><td class="${x.cf < 0 ? 'neg' : ''}">${usd(x.cf / 12)}</td><td>${pct(x.coc)}</td></tr>`).join('')}</table>
    <p class="note">עסקה ששווה לקנות עדיין מייצרת תזרים בשורה האחרונה.</p></section>`;
}
const STRESS = { 'Rent 10% lower': 'השכירות נמוכה ב-10%', 'Vacancy +5 points': 'תקופות ריקות גבוהות ב-5 נקודות', 'Rehab 20% over budget': 'השיפוץ חורג ב-20%', 'Rate +1 point': 'הריבית עולה בנקודה', 'All of the above': 'כל אלה ביחד' };

function renderResale(v) {
  const r = C.resale(v), b = r.buyer;
  const done = [
    r.negotiated > 0 && `משא ומתן על המחיר: מבוקש ${usd(v.asking)}, סוכם ${usd(v.contract)}`,
    v.didVisit && 'הצוות שלנו בשטח ביקר בנכס', v.didInspect && 'בדיקה מקצועית (דוח מצורף)', v.didBid && 'הצעת מחיר מקבלן לשיפוץ',
    v.didRent && `שכירות שוק אומתה: ${usd(v.rent)} לחודש`,
    `המחיר נקבע כך שהמספרים עובדים: תשואה נטו ${pct(b.capOnCost)}, ${pct(r.belowArv)} מתחת לשווי`,
  ].filter(Boolean);
  const fin = b.loanAmt ? `${row(v.financing === 'seller' ? 'מימון מהמוכר' : 'הלוואה', `${usd(b.loanAmt)} <small>(${ISO(v.rate + '%')}, ${v.years} שנים)</small>`)}
      ${row('החזר חודשי', usd(b.pay))}${b.balloonUpb ? row(`בלון בסוף שנה ${v.balloonYears}`, usd(b.balloonUpb)) : ''}${row('הון שתצטרכו להביא', usd(b.cashIn), 'sub')}` : '';
  const sheet = `<h3>דף עסקה למשקיע</h3>
    ${S.address ? `<p class="addr" dir="ltr">${esc(S.address)}</p>` : ''}
    <table class="t sheet">
      ${row('שווי אחרי שיפוץ (ARV)', usd(v.arv))}
      ${row('המחיר שלך, כולל הכול', usd(r.buyerAllIn))}
      ${row('הון עצמי ביום הראשון', `${usd(r.equity)} <small>(${pct(r.belowArv)} מתחת לשווי)</small>`, 'tot')}
      ${fin}${row('תזרים חודשי משוער', usd(b.cf / 12))}${row('תשואה על ההון (CoC)', b.coc == null ? '—' : pct(b.coc))}
      ${row('תשואה נטו (Cap rate) על המחיר שלך', pct(b.capOnCost))}${row(`תשואה שנתית כוללת (IRR) על ${v.holdYears} שנים`, b.irr == null ? '—' : pct(b.irr))}</table>
    <h4>מה נעשה לפני שראית את העסקה</h4>
    <ul class="checks">${done.map(t => `<li class="ok">${t}</li>`).join('')}</ul>
    <h4>איך הגענו ל-${usd(r.buyerAllIn)}</h4>
    <table class="t">${row('רכישה', usd(v.contract))}${row('שיפוץ', usd(v.rehab))}${row('עלויות סגירה', usd(r.yourCosts + v.buyerClosing))}
      ${row('דמי האיתור שלי', usd(v.margin))}${row('סה"כ', usd(r.buyerAllIn), 'tot')}</table>
    <p class="note">הערכות לפי המידע הקיים היום. יש לאמת לפני רכישה.</p>`;
  return `
    <div class="kpis">
      ${kpi('הרווח שלי', usd(r.yourProfit), tone(r.yourProfit >= 10000, r.yourProfit > 0), 'priv')}
      ${kpi('הון עצמי של המשקיע ביום הראשון', usd(r.equity), tone(r.passes, r.equity > 0))}
      ${kpi('מתחת לשווי', pct(r.belowArv), tone(r.passes, r.belowArv > 0))}
      ${kpi('תזרים חודשי למשקיע', usd(b.cf / 12), tone(b.cf > 1200, b.cf > 0))}
    </div>
    <section class="card priv"><h3>בדיקות מהירות</h3>${checks([
      [r.passes, `המשקיע קונה ${pct(r.belowArv)} מתחת לשווי (ההבטחה שלך: ${ISO(v.targetBelowArv + '%+')})`],
      [v.contract <= r.maxContract, `מחיר רכישה מקסימלי שעומד בהבטחה: ${usd(r.maxContract)}`],
      [b.cf > 0, `תזרים למשקיע ${usd(b.cf / 12)} לחודש, תשואה נטו על העלות הכוללת ${pct(b.capOnCost)}`],
    ])}${r.passes ? '' : '<p class="note warn">מתחת להבטחה: לנהל משא ומתן מחדש, להוריד את דמי האיתור, או לא להציע את העסקה.</p>'}</section>
    <section class="card priv"><h3>הצד שלי</h3><table class="t">
      ${row('מחיר הרכישה', usd(v.contract))}${r.yourCosts ? row(v.exit === 'double' ? 'שתי סגירות' : 'סגירת הסבה', usd(r.yourCosts)) : ''}
      ${row('דמי האיתור שלי', usd(v.margin))}${row('עלות למשקיע', usd(r.buyerPrice), 'tot')}</table>
      <p class="note">${v.exit === 'double' ? 'סגירה כפולה: דמי האיתור לא מופיעים בדוח הסגירה של המוכר. שתי עמלות סגירה.' : v.exit === 'assign' ? 'הסבת חוזה: דמי האיתור מופיעים בדוח הסגירה (ALTA), גלויים למוכר ולקונה.' : 'המשקיע קונה ישירות ומקבל את הנכס בבעלות מלאה.'} את מבנה דמי האיתור יש לאשר מול עורך דין באלבמה לפני העסקה הראשונה.</p></section>
    <section class="card dealsheet">${sheet}
      <button class="pill g sm pdfbtn" type="button">הורדת PDF</button></section>
    ${stressCard({ ...v, price: r.buyerPrice, closing: v.buyerClosing, inspection: 0, otherCosts: 0, acqFee: 0, guide: 0 })}
    ${metricsCard(v, b, true)}
    ${financeCard(v, b, r.buyerPrice)}
    <section class="card"><h3>מספרי התפעול של המשקיע</h3>${opTable(b)}</section>
    ${projCard(v, b)}`;
}

const RENDER = { rental: renderRental, brrrr: renderBrrrr, flip: renderFlip, resale: renderResale };

function update() {
  $('#results').innerHTML = RENDER[S.type](S.v);
  $('#rtitle').textContent = TYPES[S.type];
  if (VIEW) { document.title = (S.address || TYPES[S.type]) + ' · דף עסקה'; return; }
  store.set('deal', { type: S.type, address: S.address, v: S.v, auto: S.auto, prop: S.prop, offer: S.offer, flipTarget: S.flipTarget });
}

// results-panel controls (max offer)
document.addEventListener('change', e => {
  if (e.target.id === 'om') { S.offer = { metric: e.target.value, target: e.target.value === 'cf' ? 200 : e.target.value === 'below' ? 15 : 8 }; update(); $('#om').value = S.offer.metric; }
});
document.addEventListener('input', e => {
  if (e.target.id === 'ot') { S.offer = { metric: $('#om').value, target: parse(e.target.value) }; refreshKeepFocus('#ot'); }
  if (e.target.id === 'ft') { S.flipTarget = parse(e.target.value); refreshKeepFocus('#ft'); }
});
function refreshKeepFocus(sel) {
  const el = $(sel), pos = el.selectionStart, val = el.value, m = $('#om')?.value;
  update(); const n = $(sel); n.value = val; n.focus(); n.setSelectionRange(pos, pos); if (m && $('#om')) $('#om').value = m;
}
document.addEventListener('click', e => {
  const u = e.target.closest('[data-use]');
  if (u) { S.v.price = +u.dataset.use; S.auto = S.auto.filter(a => a !== 'price'); syncInputs(); update(); }
  if (e.target.closest('.pdfbtn')) downloadPdf(e.target.closest('.pdfbtn'));
  const ld = e.target.closest('[data-load]'), dl = e.target.closest('[data-del]');
  if (ld) { const d = deals()[+ld.dataset.load]; S = { ...S, ...d, v: { ...DEFAULTS, ...d.v }, auto: [] }; $('#addr').value = S.address; $('#savedlg').close(); syncInputs(); renderProp(); update(); }
  if (dl) { const list = deals(); const d = list[+dl.dataset.del]; if (confirm(`למחוק את "${d.name}"?`)) { list.splice(+dl.dataset.del, 1); store.set('deals', list); renderSaved(); } }
});

// ---------- PDF: the investor-facing deal page, rendered in the browser ----------
const PDF_LIB = 'https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js';
async function downloadPdf(btn) {
  const label = btn.textContent; btn.textContent = 'מכין PDF…'; btn.disabled = true;
  const wasView = document.body.classList.contains('view');
  try {
    if (!window.html2pdf) await new Promise((ok, fail) => { const s = document.createElement('script'); s.src = PDF_LIB; s.onload = ok; s.onerror = fail; document.head.appendChild(s); });
    setViewHeader();
    document.body.classList.add('view', 'pdf'); // same layout as the deal page: no inputs, no internal numbers
    const name = (S.address || TYPES[S.type]).replace(/[^\w\- ,]+/g, '').trim() || 'deal';
    await html2pdf().set({
      margin: [8, 8], filename: `${name} - deal.pdf`, image: { type: 'jpeg', quality: 0.95 },
      html2canvas: { scale: 2, useCORS: true, backgroundColor: '#f8f5f0' },
      jsPDF: { unit: 'mm', format: 'letter' }, pagebreak: { mode: ['css', 'avoid-all'] },
    }).from($('main')).save();
  } catch { alert('לא הצלחתי ליצור PDF. בדקו את החיבור ונסו שוב.'); }
  finally { document.body.classList.remove('pdf'); if (!wasView) document.body.classList.remove('view'); btn.textContent = label; btn.disabled = false; }
}
function setViewHeader() {
  $('#vtitle').textContent = S.address ? ISO(S.address) : TYPES[S.type];
  $('#vmeta').textContent = TYPES[S.type] + ' · ' + new Date(S.at || Date.now()).toLocaleDateString('he-IL', { year: 'numeric', month: 'short', day: 'numeric' });
}

// ---------- saved deals (this browser only) ----------
const deals = () => store.get('deals') || [];
function renderSaved() {
  const list = deals();
  $('#savedlist').innerHTML = list.length ? list.map((d, i) => `<li><button type="button" class="lnk" data-load="${i}"><b>${esc(d.name)}</b>
    <span>${TYPES[d.type] || ''} · ${new Date(d.at).toLocaleDateString('he-IL')}</span></button>
    <button type="button" class="x" data-del="${i}" aria-label="מחיקת ${esc(d.name)}">×</button></li>`).join('') : '<li class="empty">אין עדיין עסקאות שמורות.</li>';
}
function saveDeal() {
  const name = $('#savename').value.trim() || S.address || 'עסקה ללא שם';
  const list = deals().filter(d => d.name !== name);
  list.unshift({ name, at: Date.now(), type: S.type, address: S.address, v: S.v, prop: S.prop });
  store.set('deals', list); $('#savename').value = ''; renderSaved();
}

// ---------- autofill (realtor.com) ----------
// Suggest answers the browser directly (CORS allows this origin); the property query has no CORS, so it goes
// through the Apps Script relay (apply-backend.gs doGet): one property per call, its details + the rentals in its zip.
const SUGGEST = 'https://parser-external.geo.moveaws.com/suggest';
const RELAY = 'https://script.google.com/macros/s/AKfycbxZ46XY3MjAc3br7QCux3ZhXmlx1mO3zUBeAgXtpPd7m6Ww_4AQ0Un58nY25xJWfOY/exec';
const suggested = new Map(); // datalist label -> realtor property id
async function suggest(text, limit = 6) {
  const res = await fetch(`${SUGGEST}?input=${encodeURIComponent(text)}&client_id=rdc-home&limit=${limit}&area_types=address`);
  const rows = res.ok ? (await res.json()).autocomplete || [] : [];
  return rows.filter(r => r.mpr_id).map(r => ({ label: `${r.line}, ${r.city}, ${r.state_code} ${r.postal_code}`, id: r.mpr_id }));
}
async function autofill(input) {
  const msg = $('#fillmsg');
  msg.textContent = 'מאתר את הכתובת…';
  let id = suggested.get(input), address = input;
  try {
    if (!id) { const [hit] = await suggest(input, 1); if (hit) ({ id, label: address } = hit); }
    if (!id) { msg.textContent = 'הכתובת לא נמצאה. נסו לבחור אותה מהרשימה שנפתחת בזמן ההקלדה.'; return; }
    msg.textContent = 'מושך נתוני נכס, מס, שווי ושכירות…';
    const cacheKey = 'rdc2:' + id; // rdc2: all photos with room tags; older cached lookups are refetched
    let data = store.get(cacheKey);
    if (!data) {
      data = await (await fetch(`${RELAY}?id=${id}`)).json();
      if (!data.ok) { msg.textContent = data.error === 'cap' ? 'הגעתם לתקרת השליפות היומית. נסו מחר או מלאו ידנית.' : 'לא נמצאו נתונים לנכס הזה. הזינו את המספרים ידנית.'; return; }
      store.set(cacheKey, data); // ponytail: cached forever per property in this browser; clear site data to refresh
    }
    applyRealtor(data, address);
    estimateRehab(id, data.home?.photos || [], listingText(data.home));
  } catch { msg.textContent = 'אין חיבור לשירות הנתונים. נסו שוב בעוד רגע.'; }
}
// Fabrix reads the listing photos and prices a turnkey make-ready (goal 'rental': durable, tenant-ready, systems kept
// unless clearly failed). Called straight from the browser: the edge function is public and rate-limits per IP (3/day).
const FABRIX = 'https://bgwwocpbmyfwkzpxoowb.supabase.co/functions/v1/analyze-rehab-photos';
const UNIT = { sqft: 'רגל רבוע', sf: 'רגל רבוע', lf: 'רגל אורך', ea: 'יחידות', each: 'יחידות', ls: 'קומפלט', lump: 'קומפלט', room: 'חדרים', rooms: 'חדרים', sq: 'ריבועי גג' };
const TURNKEY = 'any cosmetic refresh or upgrade. This is a TURNKEY rental the investor buys as-is: price ONLY clear visible defects, damage or items a tenant could not live with. Anything in acceptable, rentable condition gets no line. If the home looks move-in ready, return an empty scope';
const bigPhoto = u => u.replace(/s\.jpg$/, 'od-w1024_h768.jpg'); // realtor's href is a 4KB thumbnail
// ponytail: Google's public translate endpoint (no key, CORS open); on any failure the English text stays.
async function toHebrew(texts) {
  try {
    const q = texts.map(t => String(t).replace(/\n/g, ' ')).join('\n');
    const d = await (await fetch('https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=he&dt=t&q=' + encodeURIComponent(q))).json();
    const out = d[0].map(seg => seg[0]).join('').split('\n').map(t => t.trim());
    return out.length === texts.length ? out : [];
  } catch { return []; }
}
// The seller's description + the condition-relevant MLS fields (systems, roof, construction), for what photos can't show.
const DETAIL_CATS = /heating|cooling|building|construction|exterior|roof|utilit|interior/i;
const listingText = h => [h?.description?.text, ...(h?.details || []).filter(d => DETAIL_CATS.test(d.category)).map(d => `${d.category}: ${(d.text || []).join('; ')}`)]
  .filter(Boolean).join('\n').slice(0, 2500);
const LISTING_NOTE = ".\n\nLISTING TEXT (the seller's own words and MLS fields, may be optimistic): use it to resolve known_unknowns (roof, HVAC, water heater, plumbing, electrical) and do NOT price an item the listing says was recently replaced or updated; if it says photos are old or a tenant is in place, weigh the photos accordingly.\n";
const FABRIX_ERR = { cap: ' Fabrix: נוצלו 3 הערכות התמונות של היום, הזינו שיפוץ ידנית.', fail: ' Fabrix לא הצליח להעריך מהתמונות, הזינו שיפוץ ידנית.' };
async function callFabrix(urls, listing) {
  const res = await fetch(FABRIX, { method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ photo_urls: urls, user_intent: { goal: 'rental', skip_categories: [TURNKEY + (listing ? LISTING_NOTE + listing : '')] } }) });
  const est = await res.json().catch(() => ({}));
  if (!res.ok || !(est.range_p50 >= 0)) throw new Error(res.status === 429 ? 'cap' : 'fail');
  est.he = await toHebrew([...(est.scope || []).map(l => l.description), ...(est.known_unknowns || [])]);
  return est;
}
async function estimateRehab(id, photos, listing = '') {
  const msg = $('#fillmsg'), base = msg.textContent;
  if (!photos.length) { msg.textContent = base + ' אין תמונות במודעה: אפשר להעלות תמונות משלכם.'; return; }
  let est = store.get('fbx5:' + id); // fbx5: photos picked by room from a fresh lookup; older cached estimates are ignored
  if (!est) {
    msg.textContent = base + ' Fabrix מעריך שיפוץ מהתמונות (עד דקה)…';
    try { est = await callFabrix(C.pickPhotos(photos).map(p => bigPhoto(p.href)), listing); store.set('fbx5:' + id, est); }
    catch (e) { msg.textContent = base + (FABRIX_ERR[e.message] || ' אין חיבור ל-Fabrix, הזינו שיפוץ ידנית.'); return; }
  }
  if (S.prop?.id !== id) return; // another address was picked meanwhile
  await applyEst(est, est.photo_urls || [], base);
}
async function applyEst(est, shown, base) {
  const he = est.he || [], n = (est.scope || []).length;
  const lines = (est.scope || []).map((l, i) => ({ ...l, description: he[i] || l.description }));
  // Budget = only what Fabrix marks "high" (clearly visible damage or need). "med"/"low" are listed, not counted.
  const firm = lines.filter(l => l.confidence === 'high'), maybe = lines.filter(l => l.confidence !== 'high');
  const sum = (ls, k) => ls.reduce((t, l) => t + (l.qty || 0) * (l[k] || 0), 0);
  S.v.rehab = Math.round(sum(firm, 'unit_cost_p50'));
  S.auto = [...new Set([...S.auto, 'rehab'])];
  S.prop.rehab = { p50: sum(firm, 'unit_cost_p50'), p90: sum(firm, 'unit_cost_p90'), photos: shown, scope: firm, maybe,
    unknowns: (est.known_unknowns || []).map((u, i) => he[n + i] || u) };
  const desc = S.prop.desc || '';
  if (desc && !S.prop.descHe) S.prop.descHe = (await toHebrew([desc]))[0] || desc;
  const what = firm.length ? 'תקציב השיפוץ הוא מה ש-Fabrix ראה בתמונות כנזק או צורך ברור' : 'Fabrix לא ראה בתמונות שום דבר שחייב תיקון, אז תקציב השיפוץ הוא 0';
  $('#fillmsg').textContent = base.includes('תקציב השיפוץ הוא 0') ? base.replace('תקציב השיפוץ הוא 0', what) : `${base} ${what}.`;
  syncInputs(); renderProp(); update();
}
// The user's own photos: shrunk in the browser to JPEG data URLs (Fabrix accepts them), sent with the listing's photos
// and text when an address was picked. Shown from blob: URLs so nothing heavy is saved with the deal.
const shrink = file => new Promise((ok, fail) => {
  const img = new Image();
  img.onload = () => {
    const k = Math.min(1, 1024 / Math.max(img.width, img.height)), c = document.createElement('canvas');
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    ok(c.toDataURL('image/jpeg', 0.7));
  };
  img.onerror = fail;
  img.src = URL.createObjectURL(file);
});
async function rehabFromUploads(files) {
  const msg = $('#fillmsg');
  const imgs = [...files].filter(f => f.type.startsWith('image/')).slice(0, 12); // ponytail: 12 keeps the request ~2MB
  if (!imgs.length) return;
  msg.textContent = 'מכין את התמונות…';
  try {
    const data = await Promise.all(imgs.map(shrink));
    const listed = (S.prop?.photoHrefs || []).map(bigPhoto).slice(0, 20 - data.length);
    msg.textContent = `Fabrix מעריך שיפוץ מ-${data.length} התמונות שלכם${listed.length ? ` ועוד ${listed.length} מהמודעה` : ''} (עד דקה)…`;
    const est = await callFabrix([...data, ...listed], S.prop?.listing || '');
    S.prop ||= { prop: {}, id: null };
    await applyEst(est, [...imgs.map(f => URL.createObjectURL(f)), ...listed], 'הערכת שיפוץ מהתמונות שהעליתם:');
  } catch (e) { msg.textContent = (FABRIX_ERR[e.message] || ' לא הצלחתי לקרוא את התמונות (קובץ HEIC? צלמו או המירו ל-JPG).').trim(); }
}
function applyRealtor({ home: h, rents }, address) {
  const filled = [], set = (k, val) => { if (val > 0) { S.v[k] = Math.round(val); filled.push(k); } };
  const d = h.description || {}, ad = h.location?.address || {};
  const est = (h.estimates?.current_values || []).map(e => e.estimate).filter(x => x > 0);
  const forSale = h.status === 'for_sale' && h.list_price > 0;
  if (forSale) { set('price', h.list_price); set('asking', h.list_price); }
  set('arv', C.median(est));
  const r = C.rentFromComps(rents || [], d.beds);
  const lease = C.leaseRent(h.description?.text); // a rent the listing says is already being paid beats the zip median
  set('rent', lease || r?.rent);
  set('insurance', 12 * ((h.mortgage?.estimate?.monthly_payment_details || []).find(x => x.type === 'home_insurance')?.amount || 0));
  const tax = (h.tax_history || []).filter(t => t.tax > 0).sort((p, q) => q.year - p.year)[0];
  set('taxes', tax?.tax);
  set('hoa', h.hoa?.fee);
  // Demo defaults belong to no house: after a lookup they would drive the checks, so reset them to this property.
  if (!forSale && est.length) S.v.price = Math.round(C.median(est)); // off-market: no asking price, the offer starts at value
  S.v.rehab = 0; // until Fabrix prices the photos (estimateRehab); stays 0 when there are none
  S.v.closing = Math.round(S.v.price * 0.02); // ponytail: buyer closing as 2% of price, a rule of thumb; edit when the title quote arrives
  if (S.type === 'rental') S.v.acqFee = 10000; // the program's fixed fee, so the investor's returns already include it
  S.auto = filled;
  S.prop = { prop: { bedrooms: d.beds, bathrooms: d.baths, squareFootage: d.sqft, yearBuilt: d.year_built, propertyType: d.type, lastSalePrice: h.last_sold_price },
    value: est.length ? { priceRangeLow: Math.min(...est), priceRangeHigh: Math.max(...est), n: est.length } : null,
    rent: r && { rentRangeLow: r.low, rentRangeHigh: r.high, n: r.n }, listing: forSale ? { price: h.list_price } : null, taxYear: tax?.year, id: h.property_id, lease, photoHrefs: C.pickPhotos(h.photos || []).map(p => p.href), listing: listingText(h), desc: h.description?.text || '' };
  S.address = ad.line ? `${ad.line}, ${ad.city}, ${ad.state_code} ${ad.postal_code}` : address;
  $('#addr').value = S.address;
  $('#fillmsg').textContent = !filled.length ? 'לא נמצאו נתונים לנכס. הזינו את המספרים ידנית.'
    : `מולאו ${filled.length} שדות מהנתונים (מסומנים). ${forSale ? '' : 'הבית לא מוצע למכירה כרגע, אז מחיר הרכישה הוזן לפי השווי: עדכנו אותו להצעה שלכם. '}תקציב השיפוץ הוא 0 ועלויות הסגירה 2% מהמחיר.`;
  syncInputs(); renderProp(); update();
}

function renderProp() {
  const host = $('#prop');
  if (!S.prop) { host.hidden = true; return; }
  const { prop: p = {}, value: val, rent, listing } = S.prop;
  const q = encodeURIComponent(S.address);
  const fact = (l, v) => v ? `<div><span>${l}</span><b>${esc(v)}</b></div>` : '';
  host.hidden = false;
  host.innerHTML = `<div class="ph"><div><h3 dir="ltr" style="text-align:right">${esc(S.address)}</h3>
      <div class="facts">${fact('חדרי שינה', p.bedrooms)}${fact('חדרי רחצה', p.bathrooms)}${fact('רגל רבוע', p.squareFootage?.toLocaleString('en-US'))}${fact('שנת בנייה', p.yearBuilt)}${fact('סוג', PTYPE[p.propertyType] || String(p.propertyType || '').replace(/_/g, ' '))}
      ${fact('מכירה אחרונה', p.lastSalePrice ? usd(p.lastSalePrice) + (p.lastSaleDate ? ' · ' + p.lastSaleDate.slice(0, 10) : '') : '')}
      ${fact('מוצע למכירה', listing?.price ? usd(listing.price) + (listing.daysOnMarket != null ? ` · ${listing.daysOnMarket} ימים` : '') : '')}
      ${fact('טווח שווי', val?.priceRangeLow ? usd(val.priceRangeLow) + ' – ' + usd(val.priceRangeHigh) : '')}
      ${fact('טווח שכירות', rent?.rentRangeLow ? usd(rent.rentRangeLow) + ' – ' + usd(rent.rentRangeHigh) : '')}</div></div>
    <div class="links"><a class="pill g sm" target="_blank" rel="noopener" href="https://www.zillow.com/homes/${q}_rb/">Zillow ↗</a>
      <a class="pill g sm" target="_blank" rel="noopener" href="https://www.google.com/search?q=${q}+realtor.com">Realtor ↗</a>
      <a class="pill g sm" target="_blank" rel="noopener" href="https://www.google.com/search?q=${q}+redfin">Redfin ↗</a>
      <a class="pill g sm" target="_blank" rel="noopener" href="https://www.google.com/maps/search/${q}">מפה ↗</a></div></div>
    ${S.prop.desc ? `<details><summary>תיאור המודעה</summary><p class="note">${esc(S.prop.descHe || S.prop.desc)}</p></details>` : ''}
    ${S.prop.rehab ? `<details><summary>${S.prop.rehab.scope.length ? `תיקונים נדרשים לפי Fabrix: ${usd(S.prop.rehab.p50)} (עד ${usd(S.prop.rehab.p90)})` : 'Fabrix: לא נראה בתמונות שום דבר שחייב תיקון'}${S.prop.rehab.maybe?.length ? ` · עוד ${S.prop.rehab.maybe.length} אפשריים, לא בתקציב` : ''}</summary>
      <div class="scroll"><table class="t num"><tr><th>פריט</th><th>תמונות</th><th>כמות</th><th>עלות</th></tr>
      ${S.prop.rehab.scope.map(l => `<tr><td class="l">${esc(l.description)}</td><td>${[...new Set((l.evidence || []).map(e => e.photo_index + 1))].join(', ') || '—'}</td><td>${ISO(esc(l.qty))} ${esc(UNIT[String(l.unit).toLowerCase()] || l.unit)}</td><td>${usd(l.qty * l.unit_cost_p50)}</td></tr>`).join('')}</table></div>
      ${S.prop.rehab.maybe?.length ? `<p class="note"><b>אפשרי, לא נכלל בתקציב</b> (Fabrix לא בטוח שצריך):</p><div class="scroll"><table class="t num">${S.prop.rehab.maybe.map(l => `<tr><td class="l">${esc(l.description)}</td><td>${[...new Set((l.evidence || []).map(e => e.photo_index + 1))].join(', ') || '—'}</td><td>${ISO(esc(l.qty))} ${esc(UNIT[String(l.unit).toLowerCase()] || l.unit)}</td><td>${usd(l.qty * l.unit_cost_p50)}</td></tr>`).join('')}</table></div>` : ''}
      ${S.prop.rehab.photos.length ? `<div class="rphotos">${S.prop.rehab.photos.map((u, i) => `<a href="${esc(u)}" target="_blank" rel="noopener"><img src="${esc(u)}" loading="lazy" alt="תמונה ${i + 1}" onerror="this.parentNode.remove()"><span>${i + 1}</span></a>`).join('')}</div>` : ''}
      ${S.prop.rehab.unknowns.length ? `<p class="note">לא ניתן לראות בתמונות: ${esc(S.prop.rehab.unknowns.join(' · '))}</p>` : ''}</details>` : ''}
    ${S.prop.id ? `<p class="note">נתונים: realtor.com. השווי הוא חציון ${val?.n || ''} הערכות אוטומטיות למצב הנוכחי (עדכנו לפי השיפוץ). ${S.prop.lease ? `השכירות היא ${usd(S.prop.lease)}, מה שהמודעה אומרת שהבית מושכר בו היום (חציון האזור בטווח שלמעלה).` : `השכירות היא חציון ${rent?.n || ''} דירות להשכרה באותו מיקוד.`} הביטוח הוא הערכת realtor לבית מגורים: ביטוח משכיר יוצא בדרך כלל קצת יותר. מס הנכס הוא של ${S.prop.taxYear || 'השנה האחרונה'} אצל הבעלים הנוכחי: באלבמה בית להשכרה נישום ב-20% במקום 10% לבית מגורים של בעליו, כך שהמס שלכם יכול לצאת כפול.</p>` : ''}`;
}

// ---------- boot ----------
await load();
if (VIEW) {
  document.body.classList.add('view');
  setViewHeader();
  $('#editcopy').addEventListener('click', async () => { location.hash = 'e=' + await pack(dealPayload()); location.reload(); });
}
buildInputs();
// The investor-resale screen shows my fee and profit: owner's browser only.
const OWNER = new URLSearchParams(location.search).has('me') || !!store.get('owner');
if (!OWNER && S.type === 'resale') { if (VIEW) $('#editcopy').remove(); else S.type = 'rental'; }
$('.tabs').innerHTML = Object.entries(TYPES).filter(([t]) => OWNER || t !== 'resale').map(([t, l]) => `<button role="tab" data-t="${t}">${l}</button>`).join('');
$('.tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { S.type = b.dataset.t; syncInputs(); update(); } });
$('#addr').value = S.address;
// ponytail: owner gate is a remembered ?me flag, not auth; the relay's daily cap is what actually limits use.
if (new URLSearchParams(location.search).has('me')) store.set('owner', true);
if (!store.get('owner')) {
  $('#fill').style.display = $('.fillrow').style.display = 'none';
  $('.lead').textContent = 'הזינו את מספרי העסקה וראו תזרים, תשואה ואת המחיר הגבוה ביותר שעוד עובד. קיבלתם ממני ניתוח מוכן? הוא נפתח כאן עם כל המספרים.';
}
// A Zillow link carries the address in its slug: /homedetails/123-Main-St-Birmingham-AL-35209/123_zpid/
const fromZillow = s => {
  const m = s.match(/zillow\.com\/homedetails\/([^/?#]+)/i);
  if (!m) return s;
  const p = decodeURIComponent(m[1]).split('-'), zip = p.pop(), st = p.pop();
  if (!/^\d{5}$/.test(zip) || !/^[A-Z]{2}$/i.test(st)) return s;
  // ponytail: street/city split on the last street-type word; a street without one (e.g. "Broadway") keeps no comma
  const cut = p.findLastIndex(w => /^(st|rd|ave|dr|ln|ct|cir|way|blvd|pl|pkwy|trl|ter|hwy|loop|run|pt|sq|xing)$/i.test(w)) + 1;
  return cut > 0 ? `${p.slice(0, cut).join(' ')}, ${p.slice(cut).join(' ')}, ${st.toUpperCase()} ${zip}` : `${p.join(' ')}, ${st.toUpperCase()} ${zip}`;
};
$('#fill').addEventListener('submit', e => { e.preventDefault(); const a = fromZillow($('#addr').value.trim()); $('#addr').value = a; if (a) { S.address = a; autofill(a); } });
$('#addr').addEventListener('change', e => { S.address = e.target.value.trim(); update(); });
let sugT;
$('#addr').addEventListener('input', e => {
  const v = e.target.value.trim();
  if (suggested.has(v)) { autofill(v); return; } // picked from the list
  clearTimeout(sugT);
  if (v.length < 4 || /zillow\.com/i.test(v)) return;
  sugT = setTimeout(async () => {
    const rows = await suggest(v).catch(() => []);
    rows.forEach(r => suggested.set(r.label, r.id));
    $('#addrs').innerHTML = rows.map(r => `<option value="${esc(r.label)}">`).join('');
  }, 250);
});
$('#upl input').addEventListener('change', e => { rehabFromUploads(e.target.files); e.target.value = ''; });
$('#share').addEventListener('click', async () => {
  const url = location.origin + location.pathname + '#d=' + await pack(dealPayload());
  window.open(url, '_blank', 'noopener');
  try { await navigator.clipboard.writeText(url); $('#share').textContent = 'הקישור הועתק'; } catch { prompt('העתיקו את הקישור:', url); }
  setTimeout(() => { $('#share').textContent = 'יצירת דף עסקה'; }, 2500);
});
$('#reset').addEventListener('click', () => { S = { type: S.type, address: '', v: { ...DEFAULTS }, auto: [], prop: null }; $('#addr').value = ''; history.replaceState(null, '', location.pathname); syncInputs(); renderProp(); update(); });
$('#savedbtn').addEventListener('click', () => { renderSaved(); $('#savename').placeholder = S.address || 'שם העסקה'; $('#savedlg').showModal(); });
$('#savebtn').addEventListener('click', saveDeal);
syncInputs(); renderProp(); update();
