import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { MLScoreResult } from '../types/credit';
import { validateOffer, type OfferTerms, type OfferKind } from '../utils/offerTerms';
import { formatINR } from '../utils/format';

const copy = {
  en: ['Configure loan offer','Loan amount (₹)','Tenure (months)','Annual interest (%)','Estimated monthly EMI','Estimated total repayment','Confirm and send offer','Cancel','Adjust the terms within the model limits.','Offer could not be saved.'],
  hi: ['ऋण प्रस्ताव की शर्तें','ऋण राशि (₹)','अवधि (महीने)','वार्षिक ब्याज (%)','अनुमानित मासिक किस्त','अनुमानित कुल भुगतान','प्रस्ताव भेजें','रद्द करें','मॉडल की सीमा के भीतर शर्तें चुनें।','प्रस्ताव सहेजा नहीं जा सका।'],
  kn: ['ಸಾಲದ ಕೊಡುಗೆಯ ಷರತ್ತುಗಳು','ಸಾಲದ ಮೊತ್ತ (₹)','ಅವಧಿ (ತಿಂಗಳು)','ವಾರ್ಷಿಕ ಬಡ್ಡಿ (%)','ಅಂದಾಜು ಮಾಸಿಕ ಕಂತು','ಅಂದಾಜು ಒಟ್ಟು ಮರುಪಾವತಿ','ಕೊಡುಗೆ ಕಳುಹಿಸಿ','ರದ್ದು ಮಾಡಿ','ಮಾದರಿಯ ಮಿತಿಯೊಳಗೆ ಷರತ್ತು ಆಯ್ಕೆ ಮಾಡಿ.','ಕೊಡುಗೆ ಉಳಿಸಲಾಗಲಿಲ್ಲ.'],
};
export function OfferEditor({ kind, policy, onCancel, onSubmit }: {
  kind: OfferKind; policy: MLScoreResult;
  onCancel: () => void; onSubmit: (terms: OfferTerms) => Promise<boolean>;
}) {
  const { i18n, t } = useTranslation();
  const lang = i18n.language?.slice(0, 2);
  const c = copy[lang === 'hi' || lang === 'kn' ? lang : 'en'];
  const p = policy.terms;
  const cap = Math.min(p.recommendedLoan, p.requestedLoan, kind === 'Starter Tranche Offered' ? 15000 : Infinity);
  const maxTenure = Math.min(p.tenureMonths, kind === 'Starter Tranche Offered' ? 12 : 24);
  const [amount, setAmount] = useState(String(cap));
  const [months, setMonths] = useState(String(maxTenure));
  const [apr, setApr] = useState(String((p.aprMin + p.aprMax) / 2));
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => { formRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, []);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const terms = { amount: Number(amount), tenureMonths: Number(months), apr: Number(apr) };
  let quote: ReturnType<typeof validateOffer> | undefined;
  let problem = '';
  try { quote = validateOffer(terms, policy, kind); } catch (err) {
    problem = lang === 'en' && err instanceof Error ? err.message : c[8];
  }
  return (
    <form ref={formRef} className="rounded-3xl border border-[#C8DDD2] bg-[#FFFDF9] p-6 text-[#14221B]"
      onSubmit={async e => {
        e.preventDefault();
        if (!quote || busy) return;
        setBusy(true); setFailed(false);
        try { setFailed(!(await onSubmit(terms))); } finally { setBusy(false); }
      }}>
      <h2 className="font-display text-lg font-bold">{c[0]}</h2>
      <p className="mb-4 text-sm">{kind === 'Starter Tranche Offered' ? t('lender.offerStarter') : t('lender.approveTerms')}</p>
      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { label: c[1], value: amount, set: setAmount, min: 5000, max: cap, step: 1 },
          { label: c[2], value: months, set: setMonths, min: 6, max: maxTenure, step: 1 },
          { label: c[3], value: apr, set: setApr, min: p.aprMin, max: p.aprMax, step: .01 },
        ].map(field => (
          <label key={field.label} className="text-xs font-semibold">
            {field.label}
            <input type="number" required min={field.min} max={field.max} step={field.step}
              value={field.value} onChange={e => field.set(e.target.value)}
              className="mt-1 block w-full rounded-xl border border-[#C8DDD2] bg-white p-3 text-sm"/>
            <span className="block mt-1 text-[#5A6B61]">{field.min} – {field.max}</span>
          </label>
        ))}
      </div>
      <p className="mt-3 text-xs">{t('lender.estRepayCap')}: {formatINR(p.maxSafeMonthlyRepayment)}/mo</p>
      {quote ? <div className="mt-4 rounded-xl bg-[#E7F0EC] p-4 text-sm">
        {c[4]}: <strong>{formatINR(quote.monthlyRepayment)}</strong>
        <p>{c[5]}: <strong>{formatINR(quote.monthlyRepayment * terms.tenureMonths)}</strong></p>
      </div> : <p role="alert" className="mt-3 text-sm text-[#A93B2F]">{problem}</p>}
      {failed && <p role="alert" className="mt-3 text-sm text-[#A93B2F]">{c[9]}</p>}
      <div className="mt-4 flex flex-wrap gap-3">
        <button disabled={!quote || busy} className="rounded-full bg-[#1B4D3E] px-5 py-2 text-sm font-semibold text-white disabled:opacity-40">{c[6]}</button>
        <button type="button" disabled={busy} onClick={onCancel} className="rounded-full border border-[#C8DDD2] px-5 py-2 text-sm">{c[7]}</button>
      </div>
    </form>
  );
}
