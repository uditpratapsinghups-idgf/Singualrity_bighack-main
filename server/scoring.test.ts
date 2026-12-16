import test from 'node:test';
import { validateOffer } from '../src/utils/offerTerms';
import assert from 'node:assert/strict';
import { loadModel, predictFromFeatures, scoreBorrower, validateRequest, ValidationError } from './scoring';

test('Node reproduces the Python golden example exactly', () => {
  const m = loadModel();
  const g = m.golden_test;
  const out = predictFromFeatures(g.input, m);
  assert.ok(Math.abs(out.pd - g.expected_pd) < 1e-9, `PD ${out.pd} != ${g.expected_pd}`);
  assert.equal(out.score, g.expected_score);
  assert.equal(out.tier, g.expected_tier);
});

test('healthy borrower scores better than a stressed one', () => {
  const good = scoreBorrower({
    requestedLoan: 60000,
    signals: { uniqueUpiPayersPerMonth: 120, nachBounces6m: 0, inflowOutflowCv: 0.18,
      minToAvgBalanceRatio: 0.45, avgMonthlyInflow: 150000, avgMonthlyOutflow: 105000,
      negativeBalanceDays: 0, businessAgeMonths: 60, upiSharePercent: 70 },
  });
  const bad = scoreBorrower({
    requestedLoan: 60000,
    signals: { uniqueUpiPayersPerMonth: 40, nachBounces6m: 4, inflowOutflowCv: 0.6,
      minToAvgBalanceRatio: 0.1, avgMonthlyInflow: 90000, avgMonthlyOutflow: 80000,
      negativeBalanceDays: 12, businessAgeMonths: 10, upiSharePercent: 30 },
  });
  assert.ok(good.score > bad.score);
  assert.ok(good.probabilityOfDefault < bad.probabilityOfDefault);
});

test('knock-out: more than 2 bounces caps exposure and forces pilot', () => {
  const r = scoreBorrower({
    requestedLoan: 200000,
    signals: { uniqueUpiPayersPerMonth: 100, nachBounces6m: 3, inflowOutflowCv: 0.2,
      minToAvgBalanceRatio: 0.4, avgMonthlyInflow: 200000, avgMonthlyOutflow: 120000 },
  });
  assert.equal(r.knockOuts.find((k) => k.code === 'KO_NACH_BOUNCES_GT_2')?.triggered, true);
  assert.ok(r.terms.recommendedLoan <= 40000);
  assert.equal(r.decision, 'Pilot Only');
  assert.equal(r.terms.maxRepaymentRatioPercent, 18);
});

test('knock-out: non-positive surplus gives zero exposure and decline', () => {
  const r = scoreBorrower({
    requestedLoan: 50000,
    signals: { uniqueUpiPayersPerMonth: 100, nachBounces6m: 0, inflowOutflowCv: 0.2,
      minToAvgBalanceRatio: 0.4, avgMonthlyInflow: 80000, avgMonthlyOutflow: 90000 },
  });
  assert.equal(r.terms.recommendedLoan, 0);
  assert.equal(r.decision, 'Decline');
});

test('cash-heavy profile is capped at the 15,000 starter tranche', () => {
  const r = scoreBorrower({
    requestedLoan: 100000,
    signals: { uniqueUpiPayersPerMonth: 15, nachBounces6m: 0, inflowOutflowCv: 0.2,
      minToAvgBalanceRatio: 0.4, avgMonthlyInflow: 100000, avgMonthlyOutflow: 60000 },
  });
  assert.ok(r.terms.recommendedLoan <= 15000);
  assert.equal(r.isCashHeavyProfile, true);
});

test('missing optional fields are reported as imputed', () => {
  const r = scoreBorrower({
    requestedLoan: 50000,
    signals: { uniqueUpiPayersPerMonth: 100, nachBounces6m: 0, inflowOutflowCv: 0.2,
      minToAvgBalanceRatio: 0.4, avgMonthlyInflow: 100000, avgMonthlyOutflow: 70000 },
  });
  assert.ok(r.imputedFields.some((f) => f.startsWith('negativeBalanceDays')));
});

test('validation rejects bad input', () => {
  assert.throws(() => validateRequest({}), ValidationError);
  assert.throws(() => validateRequest({ requestedLoan: 1000, signals: { nachBounces6m: 'x' } }), ValidationError);
});

test('offer policy: cap, APR, tenure, affordability and loan type', () => {
  const signals = { uniqueUpiPayersPerMonth: 15, nachBounces6m: 0,
    inflowOutflowCv: .2, minToAvgBalanceRatio: .4,
    avgMonthlyInflow: 100000, avgMonthlyOutflow: 60000 };
  const model = scoreBorrower({ requestedLoan: 100000, signals });
  const t = model.terms;
  const valid = { amount: t.recommendedLoan, tenureMonths: t.tenureMonths, apr: (t.aprMin+t.aprMax)/2 };
  assert.ok(validateOffer(valid, model, 'Starter Tranche Offered').monthlyRepayment <= t.maxSafeMonthlyRepayment);
  for (const invalid of [{...valid, amount:15001}, {...valid, apr:99},
      {...valid, tenureMonths:13}, {...valid, amount:NaN}]) {
    assert.throws(() => validateOffer(invalid, model, 'Starter Tranche Offered'));
  }
  assert.throws(() => validateOffer(valid, model, 'Approved Terms'));
  assert.throws(() => validateOffer(valid, {...model, terms: {...t, maxSafeMonthlyRepayment:1}}, 'Starter Tranche Offered'));
  const digital = scoreBorrower({ requestedLoan: 100000, signals: {...signals, uniqueUpiPayersPerMonth:100} });
  assert.throws(() => validateOffer(valid, digital, 'Starter Tranche Offered'));
  const highBounce = scoreBorrower({ requestedLoan:100000, signals: {...signals, nachBounces6m:3} });
  assert.ok(highBounce.terms.recommendedLoan <= 15000);
  assert.equal(highBounce.terms.tenureMonths,6);
  for (let surplus=0; surplus<12000; surplus+=17) {
    for (const upi of [15,100]) {
      for (const bounces of [0,3]) {
        const m = scoreBorrower({requestedLoan:100000,signals:{...signals,
          uniqueUpiPayersPerMonth:upi,nachBounces6m:bounces,avgMonthlyOutflow:100000-surplus}});
        const p=m.terms;
        if(p.recommendedLoan>0) validateOffer({amount:p.recommendedLoan,tenureMonths:p.tenureMonths,
          apr:(p.aprMin+p.aprMax)/2},m,m.isCashHeavyProfile?'Starter Tranche Offered':'Approved Terms');
      }
    }
  }
});
