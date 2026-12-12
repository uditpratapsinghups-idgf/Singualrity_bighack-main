import { useLayoutEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ShieldCheck } from 'lucide-react';

// Facts checked December 2026. Confirm against the current CGTMSE circular before real use.
const TEXT = {
  en: {
    title: 'CGTMSE Credit Guarantee',
    intro: 'A government-backed trust guarantees part of a collateral-free loan, so lenders can lend to small businesses with less risk.',
    when: 'When to use it',
    whenText: 'When giving a new or increased term loan or working capital without full collateral.',
    how: 'How to use it',
    steps: ['Check eligibility and Udyam registration', 'Appraise and sanction the loan', 'Apply on the CGTMSE portal and pay the fee'],
    stats: [['₹10 Cr', 'bank ceiling'], ['75–90%', 'cover'], ['0.37–1.20%', 'yearly fee']],
    note: 'The guarantee protects the lender. The borrower must still repay, and approval is not automatic.',
  },
  hi: {
    title: 'CGTMSE क्रेडिट गारंटी',
    intro: 'सरकार समर्थित ट्रस्ट बिना गिरवी वाले लोन के एक हिस्से की गारंटी देता है, जिससे छोटे व्यवसायों को लोन देने का जोखिम घटता है।',
    when: 'कब उपयोग करें',
    whenText: 'पूरी गिरवी के बिना नया या बढ़ाया गया टर्म लोन या कार्यशील पूँजी देते समय।',
    how: 'कैसे उपयोग करें',
    steps: ['पात्रता और उद्यम पंजीकरण जाँचें', 'लोन का आकलन कर मंज़ूरी दें', 'CGTMSE पोर्टल पर आवेदन करें और शुल्क भरें'],
    stats: [['₹10 करोड़', 'बैंक सीमा'], ['75–90%', 'कवर'], ['0.37–1.20%', 'वार्षिक शुल्क']],
    note: 'गारंटी ऋणदाता की सुरक्षा करती है। उधारकर्ता को फिर भी लोन चुकाना होगा, और मंज़ूरी अपने आप नहीं मिलती।',
  },
  kn: {
    title: 'CGTMSE ಸಾಲ ಖಾತರಿ',
    intro: 'ಸರ್ಕಾರ ಬೆಂಬಲಿತ ಟ್ರಸ್ಟ್ ಅಡಮಾನರಹಿತ ಸಾಲದ ಒಂದು ಭಾಗಕ್ಕೆ ಖಾತರಿ ನೀಡುತ್ತದೆ, ಇದರಿಂದ ಸಣ್ಣ ವ್ಯವಹಾರಗಳಿಗೆ ಸಾಲ ನೀಡುವ ಅಪಾಯ ಕಡಿಮೆಯಾಗುತ್ತದೆ.',
    when: 'ಯಾವಾಗ ಬಳಸಬೇಕು',
    whenText: 'ಪೂರ್ಣ ಅಡಮಾನವಿಲ್ಲದೆ ಹೊಸ ಅಥವಾ ಹೆಚ್ಚಿಸಿದ ಅವಧಿ ಸಾಲ ಅಥವಾ ದುಡಿಯುವ ಬಂಡವಾಳ ನೀಡುವಾಗ.',
    how: 'ಹೇಗೆ ಬಳಸಬೇಕು',
    steps: ['ಅರ್ಹತೆ ಮತ್ತು ಉದ್ಯಮ್ ನೋಂದಣಿ ಪರಿಶೀಲಿಸಿ', 'ಸಾಲವನ್ನು ಮೌಲ್ಯಮಾಪನ ಮಾಡಿ ಮಂಜೂರು ಮಾಡಿ', 'CGTMSE ಪೋರ್ಟಲ್‌ನಲ್ಲಿ ಅರ್ಜಿ ಹಾಕಿ ಶುಲ್ಕ ಪಾವತಿಸಿ'],
    stats: [['₹10 ಕೋಟಿ', 'ಬ್ಯಾಂಕ್ ಮಿತಿ'], ['75–90%', 'ವ್ಯಾಪ್ತಿ'], ['0.37–1.20%', 'ವಾರ್ಷಿಕ ಶುಲ್ಕ']],
    note: 'ಖಾತರಿ ಸಾಲದಾತರನ್ನು ರಕ್ಷಿಸುತ್ತದೆ. ಸಾಲಗಾರರು ಸಾಲ ತೀರಿಸಲೇಬೇಕು, ಮತ್ತು ಅನುಮೋದನೆ ತಾನಾಗಿ ಸಿಗುವುದಿಲ್ಲ.',
  },
};

export function CgtmsePanel() {
  const { i18n } = useTranslation();
  const t = TEXT[i18n.language?.slice(0, 2) as keyof typeof TEXT] ?? TEXT.en;
  const [noLogo, setNoLogo] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  // Stretch every wrapper up to the two-column layout so the panel fills the blank space.
  useLayoutEffect(() => {
    const chain: HTMLElement[] = [];
    let el: HTMLElement | null = ref.current;
    while (el?.parentElement && chain.length < 5) {
      chain.push(el);
      const style = getComputedStyle(el.parentElement);
      if (style.display === 'grid' || (style.display === 'flex' && style.flexDirection === 'row')) {
        chain.forEach((node, i) => {
          node.style.flex = '1 1 auto';
          if (i > 0) {
            node.style.display = 'flex';
            node.style.flexDirection = 'column';
          }
        });
        return;
      }
      el = el.parentElement;
    }
  }, []);

  const sections = [[t.when, t.whenText]];

  return (
    <div ref={ref} className="mt-3 flex flex-1 flex-col rounded-2xl bg-[#E8DCC8] p-2">
      <div className="flex flex-1 flex-col justify-between gap-4 rounded-xl bg-[#6D28F5] p-5 text-[#F3EAD3]">
        <div className="flex items-center gap-3">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-[#F3EAD3] p-1.5 text-[#6D28F5]">
            {noLogo ? (
              <ShieldCheck size={30} />
            ) : (
              <img src="/cgtmse-logo.png" alt="CGTMSE" className="max-h-full max-w-full object-contain" onError={() => setNoLogo(true)} />
            )}
          </div>
          <h3 className="text-xl font-bold">{t.title}</h3>
        </div>
        <p className="text-sm leading-relaxed">{t.intro}</p>
        <div className="grid grid-cols-3 gap-2 text-center">
          {t.stats.map(([value, label]) => (
            <div key={label} className="rounded-lg border border-[#F3EAD3]/40 bg-[#F3EAD3]/10 px-1 py-3">
              <p className="text-sm font-bold">{value}</p>
              <p className="text-[11px]">{label}</p>
            </div>
          ))}
        </div>
        {sections.map(([heading, body]) => (
          <div key={heading} className="border-t border-[#F3EAD3]/30 pt-3">
            <h4 className="text-sm font-bold">{heading}</h4>
            <p className="mt-1 text-xs leading-relaxed">{body}</p>
          </div>
        ))}
        <div className="border-t border-[#F3EAD3]/30 pt-3">
          <h4 className="text-sm font-bold">{t.how}</h4>
          <ol className="mt-2 space-y-2 text-xs">
            {t.steps.map((step, i) => (
              <li key={step} className="flex items-center gap-2">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#F3EAD3] font-bold text-[#6D28F5]">{i + 1}</span>
                {step}
              </li>
            ))}
          </ol>
        </div>
        <p className="rounded-lg bg-[#F3EAD3]/15 p-3 text-[11px] leading-relaxed">{t.note}</p>
      </div>
    </div>
  );
}
