import test from 'node:test';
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
