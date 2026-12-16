import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { LoanApplication, LoanOffer } from '../types/credit';
import { formatINR } from '../utils/format';

const copy = {
  en: { title: 'Loan offered', starter: 'Starter tranche offered', from: 'Offered by lender', ref: 'Request', amount: 'Amount', tenure: 'Tenure', months: 'months', rate: 'Interest rate', monthly: 'Estimated monthly EMI', total: 'Estimated total repayment', accept: 'Accept the terms', reject: 'Reject the offer', accepted: 'You accepted this offer', rejected: 'Offer closed', failed: 'Could not save your response. Please try again.', note: 'Synthetic demo offer. No money is disbursed.' },
  hi: { title: 'ऋण की पेशकश', starter: 'शुरुआती ऋण राशि की पेशकश', from: 'ऋणदाता', ref: 'आवेदन', amount: 'राशि', tenure: 'अवधि', months: 'महीने', rate: 'ब्याज दर', monthly: 'अनुमानित मासिक किस्त', total: 'अनुमानित कुल भुगतान', accept: 'शर्तें स्वीकार करें', reject: 'पेशकश अस्वीकार करें', accepted: 'आपने यह पेशकश स्वीकार की', rejected: 'पेशकश बंद', failed: 'आपका जवाब सहेजा नहीं जा सका। फिर कोशिश करें।', note: 'यह डेमो पेशकश है। कोई राशि जारी नहीं होती।' },
  kn: { title: 'ಸಾಲದ ಕೊಡುಗೆ', starter: 'ಆರಂಭಿಕ ಸಾಲದ ಕೊಡುಗೆ', from: 'ಸಾಲದಾತ', ref: 'ಅರ್ಜಿ', amount: 'ಮೊತ್ತ', tenure: 'ಅವಧಿ', months: 'ತಿಂಗಳು', rate: 'ಬಡ್ಡಿ ದರ', monthly: 'ಅಂದಾಜು ಮಾಸಿಕ ಕಂತು', total: 'ಅಂದಾಜು ಒಟ್ಟು ಮರುಪಾವತಿ', accept: 'ಷರತ್ತುಗಳನ್ನು ಒಪ್ಪಿ', reject: 'ಕೊಡುಗೆಯನ್ನು ತಿರಸ್ಕರಿಸಿ', accepted: 'ನೀವು ಈ ಕೊಡುಗೆಯನ್ನು ಒಪ್ಪಿದ್ದೀರಿ', rejected: 'ಕೊಡುಗೆ ಮುಚ್ಚಲಾಗಿದೆ', failed: 'ನಿಮ್ಮ ಉತ್ತರವನ್ನು ಉಳಿಸಲಾಗಲಿಲ್ಲ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.', note: 'ಇದು ಡೆಮೊ ಕೊಡುಗೆ. ಯಾವುದೇ ಹಣ ವಿತರಿಸಲಾಗುವುದಿಲ್ಲ.' },
};

export function LoanOffers({ applications, onChanged }: { applications: LoanApplication[]; onChanged: () => void | Promise<void> }) {
  const { i18n } = useTranslation();
  const lang = i18n.language?.slice(0, 2);
  const c = copy[lang === 'hi' || lang === 'kn' ? lang : 'en'];
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const respond = async (id: string, partnerId: string, offerVersion: string, response: LoanOffer['response']) => {
    setBusy(true);
    setFailed(false);
    try {
      const res = await fetch(`/api/applications/${encodeURIComponent(id)}/offer-response`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ partnerId, offerVersion, response }),
      });
      if (!res.ok) setFailed(true);
    } catch {
      setFailed(true);
    }
    await onChanged();
    setBusy(false);
  };

  const items = applications.flatMap(app => (app.offers ?? []).map(offer => ({ app, offer })));
  if (items.length === 0) return null;

  return (
    <section aria-live="polite" className="mx-auto mb-4 max-w-[1040px] space-y-3">
      {items.map(({ app, offer }) => (
        <article key={app.id + offer.partnerId} className="rounded-3xl border border-[#8B5CF6]/45 bg-[#E8DCC4] p-5 text-[#1F3D2B]">
          <h2 className="font-display text-lg font-bold">{offer.type === 'Approved Terms' ? c.title : c.starter}</h2>
          <div className="mt-3 rounded-xl border border-[#1F3D2B]/20 bg-[#1F3D2B] p-3 text-[#E8DCC4]">
      <span className="block text-xs font-medium">
        {c.from}
      </span>
      <strong className="block text-lg font-bold tracking-wide">
        {offer.partnerId}
      </strong>
      <span className="text-xs opacity-75">
        {c.ref}: {app.referenceCode}
      </span>
    </div>
          <dl className="mt-3 grid grid-cols-2 gap-3 text-xs sm:grid-cols-5">
            {[
              [c.amount, formatINR(offer.amount)],
              [c.tenure, `${offer.tenureMonths} ${c.months}`],
              [c.rate, `${offer.apr.toFixed(2)}% p.a.`],
              [c.monthly, formatINR(offer.monthlyRepayment)],
              [c.total, formatINR(offer.monthlyRepayment * offer.tenureMonths)],
            ].map(([label, value]) => (
              <div key={label}>
                <dt className="text-[#3B5B47]">{label}</dt>
                <dd className="font-mono font-bold">{value}</dd>
              </div>
            ))}
          </dl>
          {offer.response === 'pending' ? (
            <div className="mt-4 flex flex-wrap gap-3">
              <button type="button" disabled={busy} onClick={() => void respond(app.id, offer.partnerId, offer.offerId ?? offer.offeredAt, 'accepted')}
                className="rounded-full bg-[#1B4D3E] px-4 py-2 text-xs font-semibold text-white disabled:opacity-50">{c.accept}</button>
              <button type="button" disabled={busy} onClick={() => void respond(app.id, offer.partnerId, offer.offerId ?? offer.offeredAt, 'rejected')}
                className="rounded-full border border-[#A93B2F] px-4 py-2 text-xs font-semibold text-[#A93B2F] disabled:opacity-50">{c.reject}</button>
            </div>
          ) : (
            <p className="mt-4 text-sm font-semibold">{offer.response === 'accepted' ? c.accepted : c.rejected}</p>
          )}
        </article>
      ))}
      {failed && <p role="alert" className="text-sm text-[#E8DCC4]">{c.failed}</p>}
      <p className="text-[11px] text-[#E8DCC4]/70">{c.note}</p>
    </section>
  );
}
