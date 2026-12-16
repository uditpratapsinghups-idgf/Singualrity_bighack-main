export type OfferKind = 'Approved Terms' | 'Starter Tranche Offered';
export type OfferTerms = { amount: number; tenureMonths: number; apr: number };
type Policy = {
  isCashHeavyProfile: boolean;
  terms: {
    requestedLoan: number; recommendedLoan: number; tenureMonths: number;
    aprMin: number; aprMax: number; maxSafeMonthlyRepayment: number;
  };
};

export function monthlyEMI(amount: number, months: number, apr: number) {
  const r = apr / 1200;
  return Math.ceil(r === 0 ? amount / months :
    amount * r / -Math.expm1(-months * Math.log1p(r)));
}

export function validateOffer(input: unknown, policy: Policy, kind: OfferKind) {
  const o = input as Partial<OfferTerms> | null;
  const t = policy.terms;
  const starter = kind === 'Starter Tranche Offered';
  if (starter !== policy.isCashHeavyProfile)
    throw new Error('Use the loan type indicated by the model.');
  if (!o || !Number.isInteger(o.amount) || !Number.isInteger(o.tenureMonths) ||
      typeof o.apr !== 'number' || !Number.isFinite(o.apr))
    throw new Error('Enter valid numeric loan terms.');
  const { amount, tenureMonths, apr } = o as OfferTerms;
  const cap = Math.min(t.requestedLoan, t.recommendedLoan, starter ? 15000 : Infinity);
  const maxTenure = Math.min(t.tenureMonths, starter ? 12 : 24);
  if (amount < 5000 || amount > cap)
    throw new Error('Amount must be between ₹5,000 and the model limit.');
  if (tenureMonths < 6 || tenureMonths > maxTenure)
    throw new Error('Tenure exceeds the model policy.');
  if (apr < t.aprMin || apr > t.aprMax || Math.abs(apr * 100 - Math.round(apr * 100)) > 1e-7)
    throw new Error('Interest must be within the model range, with at most two decimals.');
  const monthlyRepayment = monthlyEMI(amount, tenureMonths, apr);
  if (!Number.isFinite(monthlyRepayment) || monthlyRepayment > t.maxSafeMonthlyRepayment)
    throw new Error('EMI exceeds safe repayment capacity. Reduce the amount or adjust tenure/rate.');
  return { amount, tenureMonths, apr, monthlyRepayment };
}
