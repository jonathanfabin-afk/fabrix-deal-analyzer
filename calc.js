// Pure deal math. No DOM. Tested by calc.test.mjs (node calc.test.mjs).

export const pmt = (rM, n, pv) => (n <= 0 || pv <= 0) ? 0 : rM === 0 ? pv / n : pv * rM / (1 - (1 + rM) ** -n);

// Unpaid balance after k payments.
export function balance(pv, rM, pay, k) {
  if (pv <= 0) return 0;
  const b = rM === 0 ? pv - pay * k : pv * (1 + rM) ** k - pay * ((1 + rM) ** k - 1) / rM;
  return Math.max(0, b);
}

export function amortization(pv, annualRate, months, interestOnly = false) {
  const rM = annualRate / 1200, pay = interestOnly ? pv * rM : pmt(rM, months, pv), rows = [];
  let b = pv;
  for (let m = 1; m <= months && b > 0.005; m++) {
    const int = b * rM, prin = interestOnly ? 0 : Math.min(pay - int, b);
    rows.push({ m, begin: b, pay: int + prin, int, prin, end: b - prin });
    b -= prin;
  }
  return rows;
}

// IRR by bisection. flows[0] is the (negative) investment.
export function irr(flows) {
  const npv = r => flows.reduce((s, f, t) => s + f / (1 + r) ** t, 0);
  let lo = -0.99, hi = 10;
  if (npv(lo) * npv(hi) > 0) return null;
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2;
    if (npv(lo) * npv(mid) <= 0) hi = mid; else lo = mid;
  }
  return (lo + hi) / 2;
}

// Find x in [lo,hi] where f(x) = target, f monotone decreasing in x. Returns null if out of range.
export function solveDown(f, target, lo, hi) {
  if (f(lo) < target) return null;
  if (f(hi) >= target) return hi;
  for (let i = 0; i < 100; i++) {
    const mid = (lo + hi) / 2;
    if (f(mid) >= target) lo = mid; else hi = mid;
  }
  return lo;
}

function loanTerms(i, amount) {
  const rM = i.rate / 1200, n = i.years * 12;
  const pay = amount <= 0 ? 0 : i.interestOnly ? amount * rM : pmt(rM, n, amount);
  return { rM, n, pay };
}

function operating(i, years = 0) {
  const g = (p) => (1 + p / 100) ** years;
  const gross = (i.rent + i.otherIncome) * 12 * g(i.rentGrowth);
  const vacancy = gross * i.vacancyPct / 100;
  const egi = gross - vacancy;
  const mgmt = egi * i.mgmtPct / 100;           // fix: management is charged on collected rent
  const maint = gross * i.maintPct / 100;
  const capex = gross * i.capexPct / 100;
  const fixed = (i.taxes + i.insurance + (i.hoa + i.utilities) * 12) * g(i.expenseGrowth);
  const opex = mgmt + maint + capex + fixed;
  return { gross, vacancy, egi, mgmt, maint, capex, fixed, opex, noi: egi - opex };
}

// Buy & hold rental. financing: 'cash' | 'loan' | 'seller'
export function rental(i) {
  const financed = i.financing !== 'cash';
  const loanAmt = financed ? i.price * (1 - i.downPct / 100) : 0;
  const { rM, pay } = loanTerms(i, loanAmt);
  const points = loanAmt * i.points / 100;
  const costs = i.rehab + i.closing + i.inspection + i.otherCosts + i.acqFee + (i.guide || 0) + points;
  const allIn = i.price + costs;
  const cashIn = allIn - loanAmt;                // fix: fee is part of cash in (Excel excluded it from ROI)
  const op = operating(i);
  const debt = pay * 12, cf = op.noi - debt;
  const balloonMonths = i.financing === 'seller' && i.balloonYears > 0 ? i.balloonYears * 12 : 0;

  // Projection + IRR over hold period
  const hold = Math.max(1, Math.round(i.holdYears)), proj = [], flows = [-cashIn];
  for (let y = 1; y <= hold; y++) {
    const o = operating(i, y - 1), c = o.noi - debt;
    const value = i.arv * (1 + i.appreciation / 100) ** y;
    const bal = balance(loanAmt, rM, pay, y * 12);
    proj.push({ y, gross: o.gross, opex: o.opex, noi: o.noi, debt, cf: c, value, bal, equity: value - bal });
    flows.push(c + (y === hold ? value * (1 - i.sellPct / 100) - bal : 0));
  }
  const totalProfit = flows.slice(1).reduce((a, b) => a + b, 0) - cashIn;

  return {
    ...op, loanAmt, pay, points, allIn, cashIn, debt, cf,
    capRate: i.price ? op.noi / i.price : 0,
    capOnCost: allIn ? op.noi / allIn : 0,
    coc: cashIn > 0 ? cf / cashIn : null,
    dscr: debt ? op.noi / debt : null,
    equity: i.arv - allIn,
    belowArv: i.arv ? (i.arv - allIn) / i.arv : 0,
    onePct: (i.price + i.rehab) ? i.rent / (i.price + i.rehab) : 0,
    grm: op.gross ? i.price / op.gross : 0,
    breakEvenOcc: op.gross ? (op.opex + debt - op.vacancy) / op.gross : 0,
    balloonMonths, balloonUpb: balloonMonths ? balance(loanAmt, rM, pay, balloonMonths) : 0,
    proj, irr: irr(flows), totalProfit,
  };
}

// BRRRR: buy (cash or hard money), rehab, rent, refinance at ARV.
export function brrrr(i) {
  const hm = i.hmPct > 0 ? (i.price + i.rehab) * i.hmPct / 100 : 0;
  const hmInterest = hm * i.hmRate / 1200 * i.rehabMonths;
  const hmPoints = hm * i.hmPoints / 100;
  const holding = i.holdingMonthly * i.rehabMonths;
  const project = i.price + i.rehab + i.closing + i.inspection + i.otherCosts + i.acqFee + holding + hmInterest + hmPoints;
  const cashInitial = project - hm;
  const newLoan = i.arv * i.refiLtv / 100;
  const cashOut = newLoan - i.refiCosts - hm;
  const cashLeft = cashInitial - cashOut;
  const r = rental({ ...i, financing: 'loan', price: newLoan, downPct: 0, rate: i.refiRate, years: i.refiYears, points: 0, interestOnly: false,
    rehab: 0, closing: 0, inspection: 0, otherCosts: 0, acqFee: 0, guide: 0 });
  return {
    hm, hmInterest, hmPoints, holding, project, cashInitial, newLoan, cashOut, cashLeft,
    pay: r.pay, noi: r.noi, opex: r.opex, egi: r.egi, gross: r.gross, debt: r.debt, cf: r.cf, dscr: r.dscr,
    coc: cashLeft > 0 ? r.cf / cashLeft : null,     // null = all cash recovered (infinite return)
    equity: i.arv - newLoan, capRate: i.arv ? r.noi / i.arv : 0,
  };
}

// Fix & flip with optional hard money. ponytail: interest on the full loan from day 1 (no draw schedule).
export function flip(i) {
  const loan = i.price * i.flipLoanPct / 100 + i.rehab * i.flipRehabPct / 100;
  const interest = loan * i.flipRate / 1200 * i.flipMonths;
  const points = loan * i.flipPoints / 100;
  const holding = i.holdingMonthly * i.flipMonths;
  const selling = i.arv * i.sellPct / 100;
  const totalCost = i.price + i.rehab + i.closing + i.inspection + i.otherCosts + i.acqFee + holding + interest + points + selling;
  const profit = i.arv - totalCost;
  const cashIn = totalCost - selling - loan;
  const roi = cashIn > 0 ? profit / cashIn : null;
  return {
    loan, interest, points, holding, selling, totalCost, profit, cashIn, roi,
    annualized: roi !== null && roi > -1 && i.flipMonths > 0 ? (1 + roi) ** (12 / i.flipMonths) - 1 : null,
    margin: i.arv ? profit / i.arv : 0,
    mao70: i.arv * 0.7 - i.rehab,
  };
}

// Principal resale / wholesale: you lock the deal, resell to an investor at contract + your costs + margin.
export function resale(i) {
  const yourCosts = i.exit === 'double' ? i.resaleClosingA + i.resaleClosingB : i.exit === 'assign' ? i.resaleClosingA : 0; // direct: investor buys, no closings on our side
  const buyerPrice = i.contract + yourCosts + i.margin;
  const buyerAllIn = buyerPrice + i.rehab + i.buyerClosing;
  const equity = i.arv - buyerAllIn;
  const belowArv = i.arv ? equity / i.arv : 0;
  const maxContract = i.arv * (1 - i.targetBelowArv / 100) - i.rehab - i.buyerClosing - yourCosts - i.margin;
  const negotiated = i.asking > 0 ? i.asking - i.contract : 0;
  const r = rental({ ...i, price: buyerPrice, closing: i.buyerClosing, inspection: 0, otherCosts: 0, acqFee: 0, guide: 0 });
  return { yourCosts, buyerPrice, buyerAllIn, equity, belowArv, passes: belowArv >= i.targetBelowArv / 100, maxContract, negotiated,
    yourProfit: i.margin, buyer: r };
}

// What happens to cash flow when things go wrong.
export function stress(i) {
  const loan = i.financing !== 'cash';
  const bad = { rent: i.rent * 0.9, vacancyPct: i.vacancyPct + 5, rehab: i.rehab * 1.2, ...(loan ? { rate: i.rate + 1 } : {}) };
  const cases = [
    ['Rent 10% lower', { rent: bad.rent }],
    ['Vacancy +5 points', { vacancyPct: bad.vacancyPct }],
    ['Rehab 20% over budget', { rehab: bad.rehab }],
    ...(loan ? [['Rate +1 point', { rate: bad.rate }]] : []),
    ['All of the above', bad],
  ];
  return cases.map(([name, d]) => { const r = rental({ ...i, ...d }); return { name, cf: r.cf, coc: r.coc }; });
}

// Max purchase price that still hits a target. metric: 'coc' | 'cap' | 'cf' (monthly cash flow) | 'below' (all-in % below value)
export function maxOffer(i, metric, target) {
  const f = (price) => {
    const r = rental({ ...i, price });
    return metric === 'coc' ? (r.coc ?? -Infinity) : metric === 'cap' ? r.capRate : metric === 'below' ? r.belowArv : r.cf / 12;
  };
  const hi = Math.max(i.arv, i.price, 1) * 3, p = solveDown(f, target, 1, hi);
  return p === hi ? Infinity : p; // target holds at any price (e.g. cash flow on a cash purchase): no ceiling
}

export function maxFlipOffer(i, targetProfit) {
  return solveDown(p => flip({ ...i, price: p }).profit, targetProfit, 0, Math.max(i.arv, 1));
}

// Partners. Fee optionally paid by partner 2 to partner 1 (as in the original sheet).
export function partners(cashIn, annualCf, i) {
  const fee = i.feeToP1 ? i.acqFee : 0;
  const base = cashIn - fee;
  const p1 = base * i.p1Capital / 100;
  const p2 = base * (100 - i.p1Capital) / 100 + fee;
  const p1Cf = annualCf * i.p1Earnings / 100, p2Cf = annualCf - p1Cf;
  // Earnings share partner 2 needs to hit their wanted ROI on their cash
  const p2Needed = annualCf > 0 ? (i.p2WantedRoi / 100) * p2 / annualCf : null;
  return { p1, p2, p1Cf, p2Cf, p1Roi: p1 > 0 ? p1Cf / p1 : null, p2Roi: p2 > 0 ? p2Cf / p2 : null, p2Needed };
}

export const median = a => { const x = [...a].sort((p, q) => p - q), m = x.length >> 1; return x.length ? (x.length % 2 ? x[m] : (x[m - 1] + x[m]) / 2) : null; };
// Rent from same-bed rentals in the zip; widened to +-1 bed, then all, until there are at least 3.
export function rentFromComps(rents, beds) {
  let p = [];
  for (const ok of [b => b === beds, b => Math.abs(b - beds) <= 1, () => true]) {
    p = rents.filter(([b]) => beds == null || ok(b)).map(([, price]) => price);
    if (p.length >= 3) break;
  }
  return p.length ? { rent: median(p), n: p.length, low: Math.min(...p), high: Math.max(...p) } : null;
}

// Rent the listing says the house already earns ("Renting for $1,200", "leased at $950/mo"); null when it says none.
export function leaseRent(text) {
  const m = String(text || '').match(/\b(?:rent(?:ed|ing|s)?|lease[ds]?)\b[^$.]{0,40}\$\s?(\d{1,2},\d{3}|\d{3,5})(?![\d,])/i);
  const n = m ? +m[1].replace(',', '') : 0;
  return n >= 300 && n <= 10000 ? n : null;
}

// Fabrix reads at most 20 photos. Listings lead with exteriors, so pick by realtor's room tag: kitchen and baths first,
// then the other rooms, round-robin so every room gets seen, untagged after that, and at most 3 exteriors.
const ROOM_ORDER = ['kitchen', 'bathroom', 'bedroom', 'living_room', 'dining_room', 'basement', 'laundry_room', 'garage', 'unknown', 'exterior'];
export function pickPhotos(photos, n = 20) {
  const label = p => (p.tags || []).reduce((b, t) => (t.probability > (b?.probability ?? -1) ? t : b), null)?.label || 'unknown';
  const groups = new Map();
  for (const p of photos) { const l = label(p); groups.set(l, [...(groups.get(l) || []), p]); }
  if (groups.has('exterior')) groups.set('exterior', groups.get('exterior').slice(0, 3));
  // Untagged photos are in listing order (exteriors first): spread the pick across the whole listing instead of its head.
  const un = groups.get('unknown');
  if (un && un.length > n) groups.set('unknown', [...Array(n)].map((_, i) => un[Math.floor(i * un.length / n)]));
  const order = [...ROOM_ORDER.filter(l => groups.has(l) && l !== 'unknown' && l !== 'exterior'),
    ...[...groups.keys()].filter(l => !ROOM_ORDER.includes(l)), 'unknown', 'exterior'].filter(l => groups.has(l));
  const out = [];
  for (let i = 0; out.length < n && order.some(l => groups.get(l)[i]); i++)
    for (const l of order) if (groups.get(l)[i] && out.length < n) out.push(groups.get(l)[i]);
  return out;
}
