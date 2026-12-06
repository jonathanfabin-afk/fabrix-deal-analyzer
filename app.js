import * as C from './calc.js?v=4';

// ---------- field schema ----------
// [id, label, default, kind ($ % n yr mo sel chk), hint?]
const GROUPS = [
  { t: 'Purchase', types: 'rental brrrr flip', f: [
    ['price', 'Purchase price', 120000, '$'],
    ['arv', 'After-repair value (ARV)', 150000, '$', 'Value after rehab. Autofill puts the AVM estimate here: adjust it.'],
    ['rehab', 'Rehab budget', 12000, '$'],
    ['closing', 'Closing costs', 3000, '$'],
    ['inspection', 'Inspection', 500, '$'],
    ['otherCosts', 'Other costs', 0, '$'],
    ['acqFee', "Acquisition / finder's fee", 0, '$'],
  ]},
  { t: 'The deal you lock', types: 'resale', f: [
    ['asking', 'Seller / wholesaler asking', 108000, '$'],
    ['contract', 'Your contract price', 95000, '$'],
    ['exit', 'Structure', 'double', 'sel', '', [['double', 'Double close (A-B / B-C)'], ['assign', 'Assignment']]],
    ['resaleClosingA', 'Your closing costs, A to B', 1500, '$'],
    ['resaleClosingB', 'Your closing costs, B to C', 1500, '$'],
    ['margin', 'Your margin', 10000, '$'],
  ]},
  { t: "Investor's side", types: 'resale', f: [
    ['arv', 'After-repair value (ARV)', 150000, '$'],
    ['rehab', 'Rehab budget', 12000, '$'],
    ['buyerClosing', "Investor's closing costs", 0, '$'],
    ['targetBelowArv', 'Minimum % below ARV (your promise)', 15, '%'],
  ]},
  { t: 'Deal sheet: what you actually did', types: 'resale', f: [
    ['didVisit', 'Our local team visited the property', false, 'chk'],
    ['didInspect', 'Professional inspection (report attached)', false, 'chk'],
    ['didBid', 'Contractor bid for the rehab', false, 'chk'],
    ['didRent', 'Market rent verified with a property manager', false, 'chk'],
    ['sheetLang', 'Deal sheet language', 'en', 'sel', '', [['en', 'English'], ['he', 'עברית']]],
  ]},
  { t: 'Income', types: 'rental brrrr resale', f: [
    ['rent', 'Monthly rent', 1350, '$'],
    ['otherIncome', 'Other monthly income', 0, '$'],
  ]},
  { t: 'Operating expenses', types: 'rental brrrr resale', f: [
    ['taxes', 'Property taxes / year', 1000, '$'],
    ['insurance', 'Insurance / year', 1500, '$'],
    ['hoa', 'HOA / month', 0, '$'],
    ['utilities', 'Owner-paid utilities / month', 0, '$', 'Gas, water/sewer, electricity'],
    ['mgmtPct', 'Management (% of collected rent)', 10, '%'],
    ['maintPct', 'Maintenance (% of rent)', 8, '%'],
    ['vacancyPct', 'Vacancy (% of rent)', 7, '%'],
    ['capexPct', 'CapEx reserve (% of rent)', 5, '%', 'Roof, HVAC, water heater. Was missing in the Excel.'],
  ]},
  { t: 'Financing', types: 'rental resale', f: [
    ['financing', 'Type', 'cash', 'sel', '', [['cash', 'All cash'], ['loan', 'Bank / DSCR loan'], ['seller', 'Owner (seller) finance']]],
    ['downPct', 'Down payment', 25, '%'],
    ['rate', 'Interest rate', 7.5, '%'],
    ['years', 'Term (years)', 30, 'n'],
    ['points', 'Points', 0, '%'],
    ['interestOnly', 'Interest only', false, 'chk'],
    ['balloonYears', 'Balloon after (years, 0 = none)', 5, 'n'],
  ]},
  { t: 'Rehab & refinance', types: 'brrrr', f: [
    ['rehabMonths', 'Months until refinance', 4, 'n'],
    ['holdingMonthly', 'Holding costs / month', 300, '$', 'Taxes, insurance, utilities while vacant'],
    ['hmPct', 'Hard money (% of price + rehab, 0 = cash)', 0, '%'],
    ['hmRate', 'Hard money rate', 11, '%'],
    ['hmPoints', 'Hard money points', 2, '%'],
    ['refiLtv', 'Refinance LTV', 75, '%'],
    ['refiRate', 'Refinance rate', 7.5, '%'],
    ['refiYears', 'Refinance term (years)', 30, 'n'],
    ['refiCosts', 'Refinance closing costs', 3500, '$'],
  ]},
  { t: 'Flip', types: 'flip', f: [
    ['flipMonths', 'Months to sell', 6, 'n'],
    ['holdingMonthly', 'Holding costs / month', 300, '$', 'Taxes, insurance, utilities'],
    ['flipLoanPct', 'Loan (% of price, 0 = cash)', 0, '%'],
    ['flipRehabPct', 'Rehab financed', 0, '%'],
    ['flipRate', 'Loan rate', 11, '%'],
    ['flipPoints', 'Points', 2, '%'],
    ['sellPct', 'Selling costs (% of ARV)', 7, '%'],
  ]},
  { t: 'Hold & exit', types: 'rental', f: [
    ['holdYears', 'Hold period (years)', 5, 'n'],
    ['appreciation', 'Appreciation / year', 3, '%'],
    ['rentGrowth', 'Rent growth / year', 3, '%'],
    ['expenseGrowth', 'Expense growth / year', 3, '%'],
    ['sellPct', 'Selling costs (% of value)', 7, '%'],
  ]},
  { t: 'Partners', types: 'rental', f: [
    ['partnersOn', 'Split between two partners', false, 'chk'],
    ['p1Capital', 'Partner 1 share of capital', 50, '%'],
    ['p1Earnings', 'Partner 1 share of earnings', 50, '%'],
    ['feeToP1', "Finder's fee paid by partner 2 to partner 1", true, 'chk'],
    ['p2WantedRoi', 'Partner 2 wanted cash-on-cash', 10, '%'],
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
const TYPES = { rental: 'Buy & hold', brrrr: 'BRRRR', flip: 'Fix & flip', resale: 'Resale / wholesale' };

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
const usd = n => n == null || !isFinite(n) ? '—' : (n < 0 ? '-$' : '$') + Math.round(Math.abs(n)).toLocaleString('en-US');
const pct = (n, d = 1) => n == null || !isFinite(n) ? '∞' : (n * 100).toFixed(d) + '%';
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
        return `<label class="f" data-id="${id}" for="${key}"><span>${label}<em class="badge">auto</em></span>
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
const checks = list => `<ul class="checks">${list.map(([ok, t]) => `<li class="${ok ? 'ok' : 'no'}">${t}</li>`).join('')}</ul>`;

function opTable(r) {
  return `<table class="t">${row('Gross rent (year)', usd(r.gross))}${row('Vacancy', '-' + usd(r.vacancy))}${row('Effective income', usd(r.egi), 'sub')}
    ${row('Management', '-' + usd(r.mgmt))}${row('Maintenance', '-' + usd(r.maint))}${row('CapEx reserve', '-' + usd(r.capex))}
    ${row('Taxes, insurance, HOA, utilities', '-' + usd(r.fixed))}${row('Net operating income (NOI)', usd(r.noi), 'sub')}
    ${row('Debt service', '-' + usd(r.debt))}${row('Cash flow (year)', usd(r.cf), 'tot')}</table>`;
}

function renderRental(v) {
  const r = C.rental(v);
  const offerTarget = S.offer ?? { metric: 'coc', target: 8 };
  const best = C.maxOffer(v, offerTarget.metric, offerTarget.metric === 'cf' ? offerTarget.target : offerTarget.target / 100);
  const yearly = [];
  if (r.loanAmt > 0) {
    const am = C.amortization(r.loanAmt, v.rate, v.years * 12, v.interestOnly);
    for (let y = 1; y <= v.years; y++) {
      const s = am.slice((y - 1) * 12, y * 12); if (!s.length) break;
      yearly.push({ y, int: s.reduce((a, x) => a + x.int, 0), prin: s.reduce((a, x) => a + x.prin, 0), end: s.at(-1).end });
    }
  }
  let partnersHtml = '';
  if (v.partnersOn) {
    const p = C.partners(r.cashIn, r.cf, v);
    partnersHtml = `<section class="card"><h3>Partners</h3><table class="t">
      <tr><th></th><th>Cash in</th><th>Cash flow / yr</th><th>Cash-on-cash</th></tr>
      <tr><td>Partner 1</td><td>${usd(p.p1)}</td><td>${usd(p.p1Cf)}</td><td>${pct(p.p1Roi)}</td></tr>
      <tr><td>Partner 2</td><td>${usd(p.p2)}</td><td>${usd(p.p2Cf)}</td><td>${pct(p.p2Roi)}</td></tr></table>
      <p class="note">For partner 2 to earn ${v.p2WantedRoi}% on ${usd(p.p2)}, they need <b>${p.p2Needed == null ? 'positive cash flow first' : pct(p.p2Needed) + ' of earnings'}</b>.</p></section>`;
  }
  return `
    <div class="kpis">
      ${kpi('Cash flow / month', usd(r.cf / 12), tone(r.cf > 100 * 12, r.cf > 0))}
      ${kpi('Cash-on-cash', pct(r.coc), tone(r.coc >= 0.08, r.coc > 0))}
      ${kpi('Cap rate', pct(r.capRate), tone(r.capRate >= 0.08, r.capRate >= 0.06))}
      ${kpi('Equity day 1', usd(r.equity), tone(r.belowArv >= 0.15, r.equity > 0))}
    </div>
    <section class="card"><h3>Quick checks</h3>${checks([
      [r.cf > 0, `Positive cash flow (${usd(r.cf / 12)}/mo)`],
      [r.belowArv >= 0.15, `All-in is ${pct(r.belowArv)} below ARV (target 15%+)`],
      [r.onePct >= 0.01, `Rent is ${pct(r.onePct, 2)} of price + rehab (1% rule)`],
      ...(r.dscr != null ? [[r.dscr >= 1.25, `DSCR ${num(r.dscr)} (lenders want 1.25+)`]] : []),
      [r.breakEvenOcc <= 0.85, `Break-even occupancy ${pct(r.breakEvenOcc)}`],
    ])}</section>
    <section class="card"><h3>Money in</h3><table class="t">
      ${row('Purchase price', usd(v.price))}${r.loanAmt ? row('Loan', '-' + usd(r.loanAmt)) : ''}
      ${row('Rehab', usd(v.rehab))}${row('Closing + inspection + other', usd(v.closing + v.inspection + v.otherCosts))}
      ${v.acqFee ? row("Acquisition / finder's fee", usd(v.acqFee)) : ''}${r.points ? row('Points', usd(r.points)) : ''}
      ${row('Total cash in', usd(r.cashIn), 'tot')}${row('All-in cost', usd(r.allIn))}</table>
      ${r.loanAmt ? `<p class="note">Monthly payment <b>${usd(r.pay)}</b>${r.balloonUpb ? ` · Balloon due after ${v.balloonYears} years: <b>${usd(r.balloonUpb)}</b>` : ''}</p>` : ''}
    </section>
    <section class="card"><h3>Operating (year 1)</h3>${opTable(r)}
      <p class="note">GRM ${num(r.grm, 1)} · Cap rate on all-in cost ${pct(r.capOnCost)}</p></section>
    ${stressCard(v)}
    <section class="card priv"><h3>Max offer</h3>
      <div class="offer">Highest price that still gives
        <select id="om"><option value="coc">cash-on-cash of</option><option value="cap">cap rate of</option><option value="cf">monthly cash flow of</option></select>
        <input id="ot" type="text" inputmode="decimal" value="${offerTarget.target}"> <span>${offerTarget.metric === 'cf' ? '$' : '%'}</span></div>
      <p class="big">${best == null ? 'Not reachable at any price' : usd(best)}</p>
      ${best != null ? `<button class="pill a sm" data-use="${Math.floor(best)}">Use this price</button>` : ''}
    </section>
    <section class="card"><h3>${v.holdYears}-year projection</h3>
      <div class="kpis three">${kpi('IRR', r.irr == null ? '—' : pct(r.irr), tone(r.irr >= 0.12, r.irr > 0))}${kpi('Total profit', usd(r.totalProfit))}${kpi('Equity multiple', r.cashIn > 0 ? num((r.totalProfit + r.cashIn) / r.cashIn) + 'x' : '—')}</div>
      <div class="scroll"><table class="t num"><tr><th>Year</th><th>NOI</th><th>Cash flow</th><th>Value</th><th>Loan</th><th>Equity</th></tr>
      ${r.proj.map(p => `<tr><td>${p.y}</td><td>${usd(p.noi)}</td><td>${usd(p.cf)}</td><td>${usd(p.value)}</td><td>${usd(p.bal)}</td><td>${usd(p.equity)}</td></tr>`).join('')}</table></div>
      <p class="note">Sale at end of year ${v.holdYears} at ARV grown ${v.appreciation}%/yr, minus ${v.sellPct}% selling costs.</p></section>
    ${yearly.length ? `<section class="card"><details><summary>Amortization by year</summary><div class="scroll"><table class="t num"><tr><th>Year</th><th>Interest</th><th>Principal</th><th>Balance</th></tr>
      ${yearly.map(y => `<tr><td>${y.y}</td><td>${usd(y.int)}</td><td>${usd(y.prin)}</td><td>${usd(y.end)}</td></tr>`).join('')}</table></div></details></section>` : ''}
    ${partnersHtml}`;
}

function renderBrrrr(v) {
  const r = C.brrrr(v);
  return `
    <div class="kpis">
      ${kpi('Cash left in deal', usd(Math.max(0, r.cashLeft)), tone(r.cashLeft <= 0, r.cashLeft < r.cashInitial * 0.25))}
      ${kpi('Cash flow / month', usd(r.cf / 12), tone(r.cf > 1200, r.cf > 0))}
      ${kpi('Cash-on-cash', r.coc == null ? '∞' : pct(r.coc), tone(r.coc == null || r.coc >= 0.15, r.coc > 0))}
      ${kpi('Equity after refi', usd(r.equity))}
    </div>
    <section class="card"><h3>Quick checks</h3>${checks([
      [r.cashLeft <= 0, r.cashLeft <= 0 ? `All cash back, plus ${usd(-r.cashLeft)}` : `${usd(r.cashLeft)} stays in the deal`],
      [r.cf > 0, `Positive cash flow after refinance (${usd(r.cf / 12)}/mo)`],
      [r.dscr >= 1.25, `DSCR ${num(r.dscr)} (DSCR lenders want 1.25+)`],
    ])}</section>
    <section class="card"><h3>Phase 1: buy & rehab</h3><table class="t">
      ${row('Price + rehab + closing + other', usd(v.price + v.rehab + v.closing + v.inspection + v.otherCosts + v.acqFee))}
      ${row(`Holding (${v.rehabMonths} mo)`, usd(r.holding))}
      ${r.hm ? row('Hard money loan', '-' + usd(r.hm)) + row('Hard money interest + points', usd(r.hmInterest + r.hmPoints)) : ''}
      ${row('Cash needed', usd(r.cashInitial), 'tot')}</table></section>
    <section class="card"><h3>Phase 2: refinance</h3><table class="t">
      ${row(`New loan (${v.refiLtv}% of ${usd(v.arv)})`, usd(r.newLoan))}${row('Refinance costs', '-' + usd(v.refiCosts))}
      ${r.hm ? row('Pay off hard money', '-' + usd(r.hm)) : ''}${row('Cash back to you', usd(r.cashOut), 'sub')}
      ${row('Cash left in deal', usd(r.cashLeft), 'tot')}</table>
      <p class="note">New payment <b>${usd(r.pay)}</b>/mo · Cap rate on ARV ${pct(r.capRate)}</p></section>
    <section class="card"><h3>Phase 3: rent</h3>${opTable({ ...r, ...C.rental({ ...v, financing: 'loan', price: r.newLoan, downPct: 0, rate: v.refiRate, years: v.refiYears, points: 0, interestOnly: false }) })}</section>`;
}

function renderFlip(v) {
  const r = C.flip(v);
  const target = S.flipTarget ?? 25000, best = C.maxFlipOffer(v, target);
  return `
    <div class="kpis">
      ${kpi('Profit', usd(r.profit), tone(r.profit >= 25000, r.profit > 0))}
      ${kpi('ROI on cash', pct(r.roi), tone(r.roi >= 0.2, r.roi > 0))}
      ${kpi('Annualized', r.annualized == null ? '—' : pct(r.annualized))}
      ${kpi('Margin on ARV', pct(r.margin), tone(r.margin >= 0.12, r.margin > 0))}
    </div>
    <section class="card"><h3>Quick checks</h3>${checks([
      [v.price <= r.mao70, `70% rule: max ${usd(r.mao70)} (ARV × 70% − rehab)`],
      [r.margin >= 0.12, `Profit is ${pct(r.margin)} of ARV (12%+ is a safety buffer)`],
    ])}</section>
    <section class="card"><h3>Costs</h3><table class="t">
      ${row('Purchase', usd(v.price))}${row('Rehab', usd(v.rehab))}${row('Closing + inspection + other + fee', usd(v.closing + v.inspection + v.otherCosts + v.acqFee))}
      ${row(`Holding (${v.flipMonths} mo)`, usd(r.holding))}${r.loan ? row('Loan interest + points', usd(r.interest + r.points)) : ''}
      ${row(`Selling (${v.sellPct}%)`, usd(r.selling))}${row('Total cost', usd(r.totalCost), 'sub')}
      ${row('Sale price (ARV)', usd(v.arv))}${row('Profit', usd(r.profit), 'tot')}</table>
      <p class="note">Cash needed: <b>${usd(r.cashIn)}</b>${r.loan ? ` · Loan ${usd(r.loan)}` : ''}</p></section>
    <section class="card priv"><h3>Max offer</h3>
      <div class="offer">Highest price that still leaves a profit of <span>$</span><input id="ft" type="text" inputmode="decimal" value="${target.toLocaleString('en-US')}"></div>
      <p class="big">${best == null ? 'Not reachable' : usd(best)}</p>
      ${best != null ? `<button class="pill a sm" data-use="${Math.floor(best)}">Use this price</button>` : ''}</section>`;
}

const SHEET = {
  en: { title: 'Investor deal sheet', arv: 'After-repair value (ARV)', price: 'Your price, all-in', equity: 'Equity on day 1', below: p => `${p} below value`,
    cf: 'Estimated cash flow / month', cap: 'Cap rate on your price', done: 'What was done before you saw this deal',
    neg: (a, c) => `Negotiated the purchase: asking ${a}, closed at ${c}`, visit: 'Our local team visited the property', inspect: 'Professional inspection (report attached)',
    bid: 'Contractor bid for the rehab', rent: r => `Market rent verified: ${r}/mo`, set: (c, b) => `Price set so the numbers work: cap rate ${c}, ${b} below value`,
    how: t => `How we got to ${t}`, purchase: 'Purchase', rehab: 'Rehab', closings: 'Closing costs', fee: 'Our acquisition fee', total: 'Total',
    fine: 'Estimates based on the information available today. Verify before you buy.' },
  he: { title: 'דף עסקה למשקיע', arv: 'שווי אחרי שיפוץ (ARV)', price: 'המחיר שלך, כולל הכול', equity: 'הון עצמי ביום הראשון', below: p => `${p} מתחת לשווי`,
    cf: 'תזרים חודשי משוער', cap: 'Cap rate על המחיר שלך', done: 'מה נעשה לפני שראית את העסקה',
    neg: (a, c) => `משא ומתן על הרכישה: מבוקש ${a}, נסגר ב-${c}`, visit: 'הצוות שלנו בשטח ביקר בנכס', inspect: 'בדיקה מקצועית (דוח מצורף)',
    bid: 'הצעת מחיר מקבלן לשיפוץ', rent: r => `שכירות שוק אומתה: ${r} לחודש`, set: (c, b) => `המחיר נקבע כך שהמספרים עובדים: cap rate ${c}, ${b} מתחת לשווי`,
    how: t => `איך הגענו ל-${t}`, purchase: 'רכישה', rehab: 'שיפוץ', closings: 'עלויות סגירה', fee: 'דמי האיתור שלנו', total: 'סה"כ',
    fine: 'הערכות לפי המידע הקיים היום. יש לאמת לפני רכישה.' },
};

function stressCard(v) {
  const rows = C.stress(v);
  return `<section class="card"><h3>Stress test</h3><table class="t"><tr><th>If…</th><th>Cash flow / mo</th><th>Cash-on-cash</th></tr>
    ${rows.map(x => `<tr class="${x.name.startsWith('All') ? 'sub' : ''}"><td>${x.name}</td><td class="${x.cf < 0 ? 'neg' : ''}">${usd(x.cf / 12)}</td><td>${pct(x.coc)}</td></tr>`).join('')}</table>
    <p class="note">A deal worth buying still cash flows in the last row.</p></section>`;
}

function renderResale(v) {
  const r = C.resale(v), b = r.buyer, L = SHEET[v.sheetLang] || SHEET.en;
  const done = [
    r.negotiated > 0 && L.neg(usd(v.asking), usd(v.contract)),
    v.didVisit && L.visit, v.didInspect && L.inspect, v.didBid && L.bid, v.didRent && L.rent(usd(v.rent)),
    L.set(pct(b.capOnCost), pct(r.belowArv)),
  ].filter(Boolean);
  const sheet = `<div dir="${v.sheetLang === 'he' ? 'rtl' : 'ltr'}" lang="${v.sheetLang}"><h3>${L.title}</h3>
    ${S.address ? `<p class="addr" dir="ltr">${esc(S.address)}</p>` : ''}
    <table class="t sheet">
      ${row(L.arv, usd(v.arv))}
      ${row(L.price, usd(r.buyerAllIn))}
      ${row(L.equity, `${usd(r.equity)} <small>(${L.below(pct(r.belowArv))})</small>`, 'tot')}
      ${row(L.cf, usd(b.cf / 12))}${row(L.cap, pct(b.capOnCost))}</table>
    <h4>${L.done}</h4>
    <ul class="checks">${done.map(t => `<li class="ok">${t}</li>`).join('')}</ul>
    <h4>${L.how(usd(r.buyerAllIn))}</h4>
    <table class="t">${row(L.purchase, usd(v.contract))}${row(L.rehab, usd(v.rehab))}${row(L.closings, usd(r.yourCosts + v.buyerClosing))}
      ${row(L.fee, usd(v.margin))}${row(L.total, usd(r.buyerAllIn), 'tot')}</table>
    <p class="note">${L.fine}</p></div>`;
  return `
    <div class="kpis">
      ${kpi('Your profit', usd(r.yourProfit), tone(r.yourProfit >= 10000, r.yourProfit > 0), 'priv')}
      ${kpi('Investor equity day 1', usd(r.equity), tone(r.passes, r.equity > 0))}
      ${kpi('Below ARV', pct(r.belowArv), tone(r.passes, r.belowArv > 0))}
      ${kpi('Investor cash flow / mo', usd(b.cf / 12), tone(b.cf > 1200, b.cf > 0))}
    </div>
    <section class="card priv"><h3>Quick checks</h3>${checks([
      [r.passes, `Investor buys ${pct(r.belowArv)} below ARV (your promise: ${v.targetBelowArv}%+)`],
      [v.contract <= r.maxContract, `Max contract price to keep the promise: ${usd(r.maxContract)}`],
      [b.cf > 0, `Investor cash flow ${usd(b.cf / 12)}/mo, cap rate on all-in ${pct(b.capOnCost)}`],
    ])}${r.passes ? '' : '<p class="note warn">Below your promise: renegotiate, lower the margin, or don\'t offer this one.</p>'}</section>
    <section class="card priv"><h3>Your side</h3><table class="t">
      ${row('Contract price', usd(v.contract))}${row(v.exit === 'double' ? 'Two closings' : 'Assignment closing', usd(r.yourCosts))}
      ${row('Your margin', usd(v.margin))}${row('Price to investor', usd(r.buyerPrice), 'tot')}</table>
      <p class="note">${v.exit === 'double' ? 'Double close: the margin is not shown on the seller\'s statement. Two closing fees.' : 'Assignment: your fee appears on the ALTA statement, seen by seller and buyer.'} Alabama (Ala. Code 8-42-2) requires written disclosures in both. Confirm with your attorney.</p></section>
    <section class="card dealsheet">${sheet}
      <button class="pill g sm pdfbtn" type="button">Download PDF</button></section>
    ${stressCard({ ...v, price: r.buyerPrice, closing: v.buyerClosing, inspection: 0, otherCosts: 0, acqFee: 0 })}
    <section class="card"><h3>Investor's operating numbers</h3>${opTable(b)}</section>`;
}

const RENDER = { rental: renderRental, brrrr: renderBrrrr, flip: renderFlip, resale: renderResale };

function update() {
  $('#results').innerHTML = RENDER[S.type](S.v);
  $('#rtitle').textContent = TYPES[S.type];
  if (VIEW) { document.title = (S.address || TYPES[S.type]) + ' · Fabrix deal'; return; }
  store.set('deal', { type: S.type, address: S.address, v: S.v, auto: S.auto, prop: S.prop, offer: S.offer, flipTarget: S.flipTarget });
}

// results-panel controls (max offer)
document.addEventListener('change', e => {
  if (e.target.id === 'om') { S.offer = { metric: e.target.value, target: e.target.value === 'cf' ? 200 : e.target.value === 'cap' ? 8 : 8 }; update(); $('#om').value = S.offer.metric; }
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
  if (dl) { const list = deals(); const d = list[+dl.dataset.del]; if (confirm(`Delete "${d.name}"?`)) { list.splice(+dl.dataset.del, 1); store.set('deals', list); renderSaved(); } }
});

// ---------- PDF: the investor-facing deal page, rendered in the browser ----------
const PDF_LIB = 'https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js';
async function downloadPdf(btn) {
  const label = btn.textContent; btn.textContent = 'Preparing PDF…'; btn.disabled = true;
  const wasView = document.body.classList.contains('view');
  try {
    if (!window.html2pdf) await new Promise((ok, fail) => { const s = document.createElement('script'); s.src = PDF_LIB; s.onload = ok; s.onerror = fail; document.head.appendChild(s); });
    setViewHeader();
    document.body.classList.add('view', 'pdf'); // same layout as the deal page: no inputs, no internal numbers
    const name = (S.address || TYPES[S.type]).replace(/[^\w\- ,]+/g, '').trim() || 'deal';
    await html2pdf().set({
      margin: [8, 8], filename: `${name} - Fabrix deal.pdf`, image: { type: 'jpeg', quality: 0.95 },
      html2canvas: { scale: 2, useCORS: true, backgroundColor: '#f8f5f0' },
      jsPDF: { unit: 'mm', format: 'letter' }, pagebreak: { mode: ['css', 'avoid-all'] },
    }).from($('main')).save();
  } catch { alert('Could not create the PDF. Check the connection and try again.'); }
  finally { document.body.classList.remove('pdf'); if (!wasView) document.body.classList.remove('view'); btn.textContent = label; btn.disabled = false; }
}
function setViewHeader() {
  $('#vtitle').textContent = S.address || TYPES[S.type] + ' deal';
  $('#vmeta').textContent = TYPES[S.type] + ' · ' + new Date(S.at || Date.now()).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

// ---------- saved deals (this browser only) ----------
const deals = () => store.get('deals') || [];
function renderSaved() {
  const list = deals();
  $('#savedlist').innerHTML = list.length ? list.map((d, i) => `<li><button type="button" class="lnk" data-load="${i}"><b>${esc(d.name)}</b>
    <span>${TYPES[d.type] || ''} · ${new Date(d.at).toLocaleDateString()}</span></button>
    <button type="button" class="x" data-del="${i}" aria-label="Delete ${esc(d.name)}">×</button></li>`).join('') : '<li class="empty">No saved deals yet.</li>';
}
function saveDeal() {
  const name = $('#savename').value.trim() || S.address || 'Untitled deal';
  const list = deals().filter(d => d.name !== name);
  list.unshift({ name, at: Date.now(), type: S.type, address: S.address, v: S.v, prop: S.prop });
  store.set('deals', list); $('#savename').value = ''; renderSaved();
}

// ---------- autofill (RentCast) ----------
const RC = 'https://api.rentcast.io/v1/';
async function rc(path, params, key) {
  const res = await fetch(RC + path + '?' + new URLSearchParams(params), { headers: { 'X-Api-Key': key, accept: 'application/json' } });
  if (res.status === 401 || res.status === 403) throw new Error('key');
  if (res.status === 429) throw new Error('limit');
  if (!res.ok) return null;
  return res.json();
}
async function autofill(address) {
  const key = store.get('rcKey');
  if (!key) { $('#keydlg').showModal(); return; }
  const msg = $('#fillmsg');
  msg.textContent = 'Pulling public records, value and rent estimates…';
  const cacheKey = 'rc:' + address.toLowerCase().trim();
  let data = store.get(cacheKey);
  try {
    if (!data) {
      const [prop, value, rent, listing] = await Promise.all([
        rc('properties', { address }, key), rc('avm/value', { address, compCount: 5 }, key),
        rc('avm/rent/long-term', { address, compCount: 5 }, key), rc('listings/sale', { address, status: 'Active' }, key),
      ]);
      data = { prop: Array.isArray(prop) ? prop[0] : prop, value, rent, listing: Array.isArray(listing) ? listing[0] : listing };
      store.set(cacheKey, data); // ponytail: cached forever per address, saves the 50/month free calls
    }
  } catch (err) {
    msg.textContent = err.message === 'key' ? 'RentCast rejected the API key. Update it in Settings.' : err.message === 'limit' ? 'RentCast monthly limit reached.' : 'Could not reach RentCast. Check the connection and try again.';
    return;
  }
  const filled = [], set = (k, val) => { if (val > 0) { S.v[k] = Math.round(val); filled.push(k); } };
  const p = data.prop || {};
  if (data.listing?.price) { set('price', data.listing.price); set('asking', data.listing.price); }
  set('arv', data.value?.price);
  set('rent', data.rent?.rent);
  const taxYears = Object.values(p.propertyTaxes || {}).sort((a, b) => b.year - a.year);
  set('taxes', taxYears[0]?.total);
  set('hoa', p.hoa?.fee);
  S.auto = filled;
  S.prop = { ...data, address };
  S.address = p.formattedAddress || address;
  msg.textContent = filled.length ? `Filled ${filled.length} fields. Blue fields came from the data: check them, then edit freely.` : 'No data found for this address. Enter the numbers manually.';
  syncInputs(); renderProp(); update();
}

function renderProp() {
  const host = $('#prop');
  if (!S.prop) { host.hidden = true; return; }
  const { prop: p = {}, value: val, rent, listing } = S.prop;
  const q = encodeURIComponent(S.address);
  const fact = (l, v) => v ? `<div><span>${l}</span><b>${esc(v)}</b></div>` : '';
  const comps = (val?.comparables || []).slice(0, 5);
  host.hidden = false;
  host.innerHTML = `<div class="ph"><div><h3>${esc(S.address)}</h3>
      <div class="facts">${fact('Beds', p.bedrooms)}${fact('Baths', p.bathrooms)}${fact('Sq ft', p.squareFootage?.toLocaleString('en-US'))}${fact('Built', p.yearBuilt)}${fact('Type', p.propertyType)}
      ${fact('Last sale', p.lastSalePrice ? usd(p.lastSalePrice) + (p.lastSaleDate ? ' · ' + p.lastSaleDate.slice(0, 10) : '') : '')}
      ${fact('Listed', listing?.price ? usd(listing.price) + (listing.daysOnMarket != null ? ` · ${listing.daysOnMarket} days` : '') : '')}
      ${fact('Value range', val?.priceRangeLow ? usd(val.priceRangeLow) + ' – ' + usd(val.priceRangeHigh) : '')}
      ${fact('Rent range', rent?.rentRangeLow ? usd(rent.rentRangeLow) + ' – ' + usd(rent.rentRangeHigh) : '')}</div></div>
    <div class="links"><a class="pill g sm" target="_blank" rel="noopener" href="https://www.zillow.com/homes/${q}_rb/">Zillow ↗</a>
      <a class="pill g sm" target="_blank" rel="noopener" href="https://www.google.com/search?q=${q}+realtor.com">Realtor ↗</a>
      <a class="pill g sm" target="_blank" rel="noopener" href="https://www.google.com/search?q=${q}+redfin">Redfin ↗</a>
      <a class="pill g sm" target="_blank" rel="noopener" href="https://www.google.com/maps/search/${q}">Map ↗</a></div></div>
    ${comps.length ? `<details><summary>Value comparables (${comps.length})</summary><div class="scroll"><table class="t num"><tr><th>Address</th><th>Price</th><th>Sq ft</th><th>Beds</th><th>Miles</th></tr>
      ${comps.map(c => `<tr><td class="l">${esc(c.formattedAddress)}</td><td>${usd(c.price)}</td><td>${esc(c.squareFootage ?? '—')}</td><td>${esc(c.bedrooms ?? '—')}</td><td>${c.distance != null ? num(c.distance, 1) : '—'}</td></tr>`).join('')}</table></div></details>` : ''}
    <p class="note">Data: RentCast public records and automated estimates. ARV is an as-is estimate: adjust it for the rehab.</p>`;
}

// ---------- boot ----------
await load();
if (VIEW) {
  document.body.classList.add('view');
  setViewHeader();
  $('#editcopy').addEventListener('click', async () => { location.hash = 'e=' + await pack(dealPayload()); location.reload(); });
}
buildInputs();
$('.tabs').innerHTML = Object.entries(TYPES).map(([t, l]) => `<button role="tab" data-t="${t}">${l}</button>`).join('');
$('.tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { S.type = b.dataset.t; syncInputs(); update(); } });
$('#addr').value = S.address;
$('#fill').addEventListener('submit', e => { e.preventDefault(); const a = $('#addr').value.trim(); if (a) { S.address = a; autofill(a); } });
$('#addr').addEventListener('change', e => { S.address = e.target.value.trim(); update(); });
$('#keybtn').addEventListener('click', () => { $('#keyin').value = store.get('rcKey') || ''; $('#keydlg').showModal(); });
$('#keyform').addEventListener('submit', e => { if (e.submitter?.value !== 'ok') return; store.set('rcKey', $('#keyin').value.trim()); const a = $('#addr').value.trim(); if (a && $('#keyin').value.trim()) autofill(a); });
$('#share').addEventListener('click', async () => {
  const url = location.origin + location.pathname + '#d=' + await pack(dealPayload());
  window.open(url, '_blank', 'noopener');
  try { await navigator.clipboard.writeText(url); $('#share').textContent = 'Link copied'; } catch { prompt('Copy this link:', url); }
  setTimeout(() => { $('#share').textContent = 'Create deal page'; }, 2500);
});
$('#reset').addEventListener('click', () => { S = { type: S.type, address: '', v: { ...DEFAULTS }, auto: [], prop: null }; $('#addr').value = ''; history.replaceState(null, '', location.pathname); syncInputs(); renderProp(); update(); });
$('#savedbtn').addEventListener('click', () => { renderSaved(); $('#savename').placeholder = S.address || 'Deal name'; $('#savedlg').showModal(); });
$('#savebtn').addEventListener('click', saveDeal);
syncInputs(); renderProp(); update();
