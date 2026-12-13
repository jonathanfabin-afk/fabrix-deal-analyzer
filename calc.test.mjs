import assert from 'node:assert/strict';
import { pickPhotos, leaseRent, median, rentFromComps, pmt, balance, amortization, irr, rental, brrrr, flip, resale, maxOffer, partners, stress } from './calc.js';

const near = (a, b, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol, `${a} != ${b}`);

near(pmt(0.07 / 12, 360, 100000), 665.30);
const rows = amortization(100000, 7, 360);
assert.equal(rows.length, 360);
near(rows[59].end, balance(100000, 0.07 / 12, pmt(0.07 / 12, 360, 100000), 60));
near(rows.at(-1).end, 0);
near(irr([-100, 110]), 0.10, 1e-6);

const base = {
  price: 100000, arv: 130000, rehab: 10000, closing: 2000, inspection: 500, otherCosts: 0, acqFee: 0,
  rent: 1200, otherIncome: 0, taxes: 1200, insurance: 1200, hoa: 0, utilities: 0,
  mgmtPct: 10, maintPct: 8, vacancyPct: 5, capexPct: 5,
  financing: 'cash', downPct: 25, rate: 7, years: 30, points: 0, interestOnly: false, balloonYears: 0,
  holdYears: 5, appreciation: 3, rentGrowth: 3, expenseGrowth: 3, sellPct: 7,
};

// Cash rental by hand: gross 14400, vac 720, egi 13680, mgmt 1368, maint 1152, capex 720, fixed 2400
const r = rental(base);
near(r.noi, 13680 - 1368 - 1152 - 720 - 2400);
near(r.cashIn, 112500);
near(r.coc, r.noi / 112500);
assert.equal(r.dscr, null);

// Financed: loan 75000, payment from pmt
const f = rental({ ...base, financing: 'loan' });
near(f.loanAmt, 75000);
near(f.pay, pmt(7 / 1200, 360, 75000));
near(f.cashIn, 112500 - 75000);

// Seller finance balloon UPB matches amortization row
const s = rental({ ...base, financing: 'seller', balloonYears: 5 });
near(s.balloonUpb, amortization(75000, 7, 360)[59].end);

// Max offer hits its target
const p = maxOffer(base, 'coc', 0.08);
near(rental({ ...base, price: p }).coc, 0.08, 1e-4);
near(rental({ ...base, price: maxOffer(base, 'below', 0.15) }).belowArv, 0.15, 1e-4);
if (maxOffer({ ...base, financing: 'cash', rent: 5000 }, 'cf', 100) !== Infinity) throw new Error('cash cash-flow target should have no ceiling');

// Resale: the deal-sheet example (95K + 2x1.5K closings + 10K margin + 12K rehab vs 150K ARV)
const rs = resale({ ...base, contract: 95000, asking: 108000, exit: 'double', resaleClosingA: 1500, resaleClosingB: 1500,
  margin: 10000, rehab: 12000, buyerClosing: 0, arv: 150000, targetBelowArv: 15 });
near(rs.buyerPrice, 108000);
near(rs.buyerAllIn, 120000);
near(rs.equity, 30000);
near(rs.belowArv, 0.2);
assert.equal(rs.passes, true);
near(rs.negotiated, 13000);
near(rs.maxContract, 150000 * 0.85 - 12000 - 3000 - 10000);

// Flip: no loan
const fl = flip({ ...base, holdingMonthly: 300, flipMonths: 6, flipLoanPct: 0, flipRehabPct: 0, flipRate: 0, flipPoints: 0 });
near(fl.profit, 130000 - (100000 + 10000 + 2000 + 500 + 1800 + 130000 * 0.07));

// BRRRR: all cash, refi 75% of ARV
const b = brrrr({ ...base, hmPct: 0, hmRate: 0, hmPoints: 0, rehabMonths: 4, holdingMonthly: 0, refiLtv: 75, refiRate: 7, refiYears: 30, refiCosts: 3000 });
near(b.cashLeft, 112500 - (97500 - 3000));

// Partners: fee moves from partner 2 to partner 1
const pr = partners(100000, 10000, { acqFee: 10000, feeToP1: true, p1Capital: 50, p1Earnings: 50, p2WantedRoi: 10 });
near(pr.p1, 45000); near(pr.p2, 55000);

// Stress: every scenario is worse than base, "all" is the worst
const st = stress({ ...base, financing: 'loan' });
assert.equal(st.length, 5);
st.forEach(x => assert.ok(x.cf <= f.cf));
assert.ok(st.at(-1).cf <= Math.min(...st.map(x => x.cf)));
assert.equal(stress(base).length, 4); // no rate case for cash

// Direct purchase: no closing costs on our side
near(resale({ ...base, contract: 95000, exit: 'direct', resaleClosingA: 1500, resaleClosingB: 1500, margin: 10000, rehab: 12000, buyerClosing: 3000, arv: 150000, targetBelowArv: 15 }).buyerAllIn, 120000);

console.log('calc ok');

// Rent from rental comps: same beds first, widened until 3, else whatever exists
const R = [[2, 895], [2, 1000], [2, 1125], [3, 1400], [3, 1500], [1, 700]];
near(rentFromComps(R, 2).rent, 1000); near(rentFromComps(R, 5).n, 6);
near(rentFromComps([[2, 900]], 2).rent, 900);
if (rentFromComps([], 2) !== null || median([3, 1, 2, 10]) !== 2.5) throw new Error('rent comps');
// Lease rent from listing text: a real lease figure, never the list price
if (leaseRent('Excellent Turn-Key! Renting for $1,200.00 per month.') !== 1200) throw new Error('lease 1');
if (leaseRent('Currently leased at $950/mo') !== 950) throw new Error('lease 2');
if (leaseRent('Rent-ready home listed at $129,900') !== null || leaseRent('Great house') !== null) throw new Error('lease 3');
// Photo pick: 25 exteriors up front must not crowd out the 3 interior shots
const ph = (l, i) => ({ href: l + i, tags: [{ label: l, probability: 0.9 }] });
const pick = pickPhotos([...Array(25)].map((_, i) => ph('exterior', i)).concat([ph('kitchen', 0), ph('bathroom', 0), ph('bedroom', 0)]));
if (pick.length !== 6 || pick[0].href !== 'kitchen0' || pick.filter(p => p.href.startsWith('exterior')).length !== 3) throw new Error('pickPhotos');
// Untagged listing of 40: the pick spans the whole listing, not the first 20
const un40 = pickPhotos([...Array(40)].map((_, i) => ({ href: 'p' + i })));
if (un40.length !== 20 || un40[19].href !== 'p38') throw new Error('untagged spread');
near(rental({ ...base, guide: 5000 }).cashIn - rental(base).cashIn, 5000); // optional guidance counts in the cash the investor brings
