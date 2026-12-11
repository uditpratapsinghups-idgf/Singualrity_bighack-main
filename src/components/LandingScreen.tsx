import { ArrowRight, Briefcase, Lock, ShieldCheck, Store } from 'lucide-react';
import { motion } from 'motion/react';
import { useTranslation } from 'react-i18next';

interface LandingScreenProps {
  isMobileFrame: boolean;
  isBorrowerAuthenticated: boolean;
  isLenderAuthenticated: boolean;
  queueCount: number;
  hasBorrowerSubmission: boolean;
  onSelectBorrower: () => void;
  onSelectLender: () => void;
}

const copy = {
  en: {
    problem: "Problem F2 · Credit for the credit-invisible",
    headline: "Cash-flow credit readiness for India's micro-businesses",
    intro: "Pravah Credit replaces manual self-reporting with revocable RBI Account Aggregator signals and 100% deterministic underwriting—sizing fair Periodic Instalments strictly to verified repayment capacity.",
    active: "Session Active",
    otp: "Mobile OTP · RBI AA",
    borrower: "Borrower Portal",
    borrowerSub: "For Micro-Businesses · Check Credit Readiness via RBI AA",
    borrowerBody: "Request working capital, approve 10-minute read-only Account Aggregator consent on your linked bank account, inspect your Stability Score, and submit directly to a partner lender.",
    privacy: "Single-applicant private workspace · zero visibility of other accounts",
    ratios: "Zero raw statement retention · derived financial ratios computed in memory",
    instalments: "Transparent Periodic Instalment sizing and Starter Tranche eligibility",
    resume: "Resume Borrower Portal",
    enter: "Enter Borrower Portal",
    lender: "Lender Portal",
    lenderSub: "For NBFC / FIU Partners · Deterministic Underwriting Desk",
    lenderBody: "Review incoming MSME applications, inspect 5 tamper-resistant bank & UPI signals, run live downside stress tests, audit explicit policy reason codes, and record credit decisions.",
    rules: "Hard Knock-Out Rules (NACH bounces > 2 or non-positive net surplus)",
    weights: "Cash-Heavy dynamic weighting & PM SVANidhi-modeled Starter Tranche",
    stress: "Live Stress-Test Simulator, Cash-Flow Chart & structuring guardrails",
    open: "Open Underwriting Queue",
    signIn: "Sign In as FIU Partner",
    live: "1 live",
    scoreTitle: "100% Deterministic Scoring",
    scoreBody: "Every score, knock-out cap, and Safe Repayment Capacity limit runs in pure TypeScript.",
    dataTitle: "Zero Raw Data Retention",
    dataBody: "Revocable 10-minute read-only RBI AA consent discards statements immediately after ratio extraction.",
    vendorTitle: "Cash-Heavy Vendor Inclusion",
    vendorBody: "Dynamic weighting shifts focus to NACH discipline & bank cash-deposit regularity.",
    queue: (count: number) => `${count} in queue`,
  },

  hi: {
    problem: "समस्या F2 · बिना क्रेडिट इतिहास वाले कारोबारों के लिए ऋण",
    headline: "भारत के सूक्ष्म उद्यम नकदी प्रवाह के आधार पर जानें अपनी ऋण पात्रता",
    intro: "Pravah Credit में वित्तीय विवरण खुद भरने की जगह RBI अकाउंट एग्रीगेटर से जानकारी साझा करने की सहमति दी जाती है। आप यह सहमति वापस ले सकते हैं। ऋण का आकलन पूरी तरह तय नियमों से होता है और हर किस्त की राशि केवल आपकी सत्यापित चुकौती क्षमता के आधार पर तय होती है।",
    active: "सत्र सक्रिय है",
    otp: "मोबाइल OTP · RBI AA",
    borrower: "ऋण आवेदक पोर्टल",
    borrowerSub: "सूक्ष्म उद्यमों के लिए · RBI AA से ऋण की तैयारी जाँचें",
    borrowerBody: "कार्यशील पूँजी के लिए आवेदन करें। अकाउंट एग्रीगेटर को अपने जुड़े बैंक खाते का विवरण 10 मिनट के लिए केवल पढ़ने की अनुमति दें। अपना स्थिरता स्कोर देखें और आवेदन सीधे साझेदार ऋणदाता को भेजें।",
    privacy: "हर आवेदक का निजी कार्यक्षेत्र · दूसरे खाते दिखाई नहीं देते",
    ratios: "मूल बैंक स्टेटमेंट सहेजे नहीं जाते · वित्तीय अनुपात की गणना मेमोरी में होती है",
    instalments: "जानें कि हर किस्त की राशि और ऋण की पहली खेप की पात्रता कैसे तय होती है",
    resume: "अपना आवेदन जारी रखें",
    enter: "ऋण आवेदक पोर्टल खोलें",
    lender: "ऋणदाता पोर्टल",
    lenderSub: "NBFC / FIU साझेदारों के लिए · नियम-आधारित ऋण मूल्यांकन",
    lenderBody: "नए MSME आवेदन देखें। बैंक और UPI के 5 छेड़छाड़-प्रतिरोधी संकेतकों की जाँच करें, प्रतिकूल परिस्थितियों का लाइव परीक्षण करें, नीतिगत निर्णयों के कारण कोड जाँचें और ऋण संबंधी निर्णय दर्ज करें।",
    rules: "अनिवार्य अस्वीकृति के नियम (2 से अधिक NACH भुगतान विफल हों या शुद्ध अधिशेष शून्य या उससे कम हो)",
    weights: "नकद-प्रधान कारोबारों के लिए संकेतकों का समायोजित भार और PM SVANidhi मॉडल पर आधारित शुरुआती ऋण राशि",
    stress: "लाइव दबाव परीक्षण, नकदी प्रवाह चार्ट और ऋण की शर्तें तय करने की सीमाएँ",
    open: "मूल्यांकन के लिए लंबित आवेदन खोलें",
    signIn: "FIU साझेदार के रूप में साइन इन करें",
    live: "1 सक्रिय",
    scoreTitle: "100% नियम-आधारित स्कोरिंग",
    scoreBody: "हर स्कोर, अस्वीकृति की सीमा और सुरक्षित चुकौती क्षमता की सीमा की गणना पूरी तरह TypeScript में होती है।",
    dataTitle: "मूल डेटा सहेजा नहीं जाता",
    dataBody: "RBI AA के ज़रिए दी गई 10 मिनट की केवल-पढ़ने की अनुमति वापस ली जा सकती है। वित्तीय अनुपात निकालते ही बैंक स्टेटमेंट हटा दिए जाते हैं।",
    vendorTitle: "मुख्यतः नकद लेनदेन करने वाले विक्रेताओं का समावेश",
    vendorBody: "ऐसे कारोबारों के मूल्यांकन में समय पर NACH भुगतान और बैंक में नियमित नकद जमा को अधिक महत्व दिया जाता है।",
    queue: (count: number) => `कतार में ${count}`,
  },

  kn: {
    problem: "ಸಮಸ್ಯೆ F2 · ಸಾಲದ ಇತಿಹಾಸವಿಲ್ಲದ ವ್ಯವಹಾರಗಳಿಗೆ ಸಾಲ",
    headline: "ಭಾರತದ ಸೂಕ್ಷ್ಮ ಉದ್ಯಮಗಳೇ, ನಗದು ಹರಿವಿನ ಆಧಾರದ ಮೇಲೆ ನಿಮ್ಮ ಸಾಲದ ಸಿದ್ಧತೆಯನ್ನು ತಿಳಿಯಿರಿ",
    intro: "Pravah Credit‌ನಲ್ಲಿ ಹಣಕಾಸಿನ ವಿವರಗಳನ್ನು ನೀವೇ ಭರ್ತಿ ಮಾಡುವ ಬದಲು RBI ಅಕೌಂಟ್ ಅಗ್ರಿಗೇಟರ್ ಮೂಲಕ ಮಾಹಿತಿ ಹಂಚಿಕೊಳ್ಳಲು ಸಮ್ಮತಿ ನೀಡುತ್ತೀರಿ. ಈ ಸಮ್ಮತಿಯನ್ನು ಹಿಂಪಡೆಯಬಹುದು. ಸಾಲದ ಮೌಲ್ಯಮಾಪನ ಸಂಪೂರ್ಣವಾಗಿ ನಿಗದಿತ ನಿಯಮಗಳ ಪ್ರಕಾರ ನಡೆಯುತ್ತದೆ. ಪ್ರತಿ ಕಂತಿನ ಮೊತ್ತವನ್ನು ನಿಮ್ಮ ದೃಢೀಕೃತ ಮರುಪಾವತಿ ಸಾಮರ್ಥ್ಯದ ಆಧಾರದಲ್ಲೇ ನಿಗದಿಪಡಿಸಲಾಗುತ್ತದೆ.",
    active: "ಸೆಷನ್ ಸಕ್ರಿಯವಾಗಿದೆ",
    otp: "ಮೊಬೈಲ್ OTP · RBI AA",
    borrower: "ಸಾಲ ಅರ್ಜಿದಾರರ ಪೋರ್ಟಲ್",
    borrowerSub: "ಸೂಕ್ಷ್ಮ ಉದ್ಯಮಗಳಿಗಾಗಿ · RBI AA ಮೂಲಕ ಸಾಲದ ಸಿದ್ಧತೆಯನ್ನು ಪರಿಶೀಲಿಸಿ",
    borrowerBody: "ಕಾರ್ಯನಿರತ ಬಂಡವಾಳಕ್ಕಾಗಿ ಅರ್ಜಿ ಸಲ್ಲಿಸಿ. ನಿಮ್ಮ ಲಿಂಕ್ ಮಾಡಿದ ಬ್ಯಾಂಕ್ ಖಾತೆಯ ವಿವರಗಳನ್ನು ಓದಲು ಮಾತ್ರ ಅಕೌಂಟ್ ಅಗ್ರಿಗೇಟರ್‌ಗೆ 10 ನಿಮಿಷಗಳ ಅನುಮತಿ ನೀಡಿ. ನಿಮ್ಮ ಸ್ಥಿರತೆಯ ಅಂಕವನ್ನು ಪರಿಶೀಲಿಸಿ, ಅರ್ಜಿಯನ್ನು ನೇರವಾಗಿ ಪಾಲುದಾರ ಸಾಲದಾತರಿಗೆ ಕಳುಹಿಸಿ.",
    privacy: "ಪ್ರತಿ ಅರ್ಜಿದಾರರಿಗೂ ಪ್ರತ್ಯೇಕ ಖಾಸಗಿ ಕಾರ್ಯಸ್ಥಳ · ಇತರರ ಖಾತೆಗಳು ಕಾಣಿಸುವುದಿಲ್ಲ",
    ratios: "ಮೂಲ ಬ್ಯಾಂಕ್ ಸ್ಟೇಟ್‌ಮೆಂಟ್‌ಗಳನ್ನು ಉಳಿಸಿಕೊಳ್ಳುವುದಿಲ್ಲ · ಹಣಕಾಸಿನ ಅನುಪಾತಗಳನ್ನು ಮೆಮೊರಿಯಲ್ಲೇ ಲೆಕ್ಕಹಾಕಲಾಗುತ್ತದೆ",
    instalments: "ಪ್ರತಿ ಕಂತಿನ ಮೊತ್ತ ಮತ್ತು ಸಾಲದ ಮೊದಲ ಭಾಗಕ್ಕೆ ಅರ್ಹತೆಯನ್ನು ಹೇಗೆ ನಿರ್ಧರಿಸಲಾಗುತ್ತದೆ ಎಂಬುದನ್ನು ತಿಳಿಯಿರಿ",
    resume: "ನಿಮ್ಮ ಅರ್ಜಿಯನ್ನು ಮುಂದುವರಿಸಿ",
    enter: "ಸಾಲ ಅರ್ಜಿದಾರರ ಪೋರ್ಟಲ್ ತೆರೆಯಿರಿ",
    lender: "ಸಾಲದಾತರ ಪೋರ್ಟಲ್",
    lenderSub: "NBFC / FIU ಪಾಲುದಾರರಿಗಾಗಿ · ನಿಯಮ ಆಧಾರಿತ ಸಾಲ ಮೌಲ್ಯಮಾಪನ",
    lenderBody: "ಹೊಸ MSME ಅರ್ಜಿಗಳನ್ನು ಪರಿಶೀಲಿಸಿ. ತಿರುಚಲು ಕಷ್ಟವಾದ 5 ಬ್ಯಾಂಕ್ ಮತ್ತು UPI ಸೂಚಕಗಳನ್ನು ಪರಿಶೀಲಿಸಿ, ಪ್ರತಿಕೂಲ ಪರಿಸ್ಥಿತಿಗಳ ಪರಿಣಾಮವನ್ನು ನೇರವಾಗಿ ಪರೀಕ್ಷಿಸಿ, ನೀತಿ ನಿರ್ಧಾರಗಳ ಕಾರಣ ಸಂಕೇತಗಳನ್ನು ಪರಿಶೀಲಿಸಿ ಮತ್ತು ಸಾಲದ ನಿರ್ಧಾರಗಳನ್ನು ದಾಖಲಿಸಿ.",
    rules: "ಕಡ್ಡಾಯ ತಿರಸ್ಕಾರದ ನಿಯಮಗಳು (2ಕ್ಕಿಂತ ಹೆಚ್ಚು NACH ಪಾವತಿಗಳು ವಿಫಲವಾದರೆ ಅಥವಾ ನಿವ್ವಳ ಮಿಗತೆ ಶೂನ್ಯ ಅಥವಾ ಅದಕ್ಕಿಂತ ಕಡಿಮೆ ಇದ್ದರೆ)",
    weights: "ನಗದು ವಹಿವಾಟು ಹೆಚ್ಚಿರುವ ಉದ್ಯಮಗಳಿಗೆ ಸೂಚಕಗಳ ತೂಕದ ಹೊಂದಾಣಿಕೆ ಮತ್ತು PM SVANidhi ಮಾದರಿಯ ಆರಂಭಿಕ ಸಾಲದ ಮೊತ್ತ",
    stress: "ನೇರ ಒತ್ತಡ ಪರೀಕ್ಷೆ, ನಗದು ಹರಿವಿನ ನಕ್ಷೆ ಮತ್ತು ಸಾಲದ ಷರತ್ತುಗಳನ್ನು ರೂಪಿಸುವ ಮಿತಿಗಳು",
    open: "ಮೌಲ್ಯಮಾಪನಕ್ಕೆ ಕಾಯುತ್ತಿರುವ ಅರ್ಜಿಗಳನ್ನು ತೆರೆಯಿರಿ",
    signIn: "FIU ಪಾಲುದಾರರಾಗಿ ಸೈನ್ ಇನ್ ಮಾಡಿ",
    live: "1 ಸಕ್ರಿಯ",
    scoreTitle: "100% ನಿಯಮ ಆಧಾರಿತ ಅಂಕ ನಿರ್ಧಾರ",
    scoreBody: "ಪ್ರತಿ ಅಂಕ, ತಿರಸ್ಕಾರದ ಮಿತಿ ಮತ್ತು ಸುರಕ್ಷಿತ ಮರುಪಾವತಿ ಸಾಮರ್ಥ್ಯದ ಮಿತಿಯನ್ನು ಸಂಪೂರ್ಣವಾಗಿ TypeScript‌ನಲ್ಲೇ ಲೆಕ್ಕಹಾಕಲಾಗುತ್ತದೆ.",
    dataTitle: "ಮೂಲ ದತ್ತಾಂಶವನ್ನು ಉಳಿಸಿಕೊಳ್ಳುವುದಿಲ್ಲ",
    dataBody: "RBI AA ಮೂಲಕ ನೀಡಿದ 10 ನಿಮಿಷಗಳ ಓದಲು ಮಾತ್ರದ ಅನುಮತಿಯನ್ನು ಹಿಂಪಡೆಯಬಹುದು. ಹಣಕಾಸಿನ ಅನುಪಾತಗಳನ್ನು ಲೆಕ್ಕಹಾಕಿದ ತಕ್ಷಣ ಸ್ಟೇಟ್‌ಮೆಂಟ್‌ಗಳನ್ನು ಅಳಿಸಲಾಗುತ್ತದೆ.",
    vendorTitle: "ಮುಖ್ಯವಾಗಿ ನಗದು ವಹಿವಾಟು ನಡೆಸುವ ವ್ಯಾಪಾರಿಗಳಿಗೂ ಅವಕಾಶ",
    vendorBody: "ಇಂತಹ ವ್ಯವಹಾರಗಳ ಮೌಲ್ಯಮಾಪನದಲ್ಲಿ ಸಮಯಕ್ಕೆ ಸರಿಯಾದ NACH ಪಾವತಿ ಮತ್ತು ಬ್ಯಾಂಕಿನಲ್ಲಿ ನಿಯಮಿತವಾಗಿ ನಗದು ಜಮೆ ಮಾಡುವುದಕ್ಕೆ ಹೆಚ್ಚಿನ ತೂಕ ನೀಡಲಾಗುತ್ತದೆ.",
    queue: (count: number) => `ಸರದಿಯಲ್ಲಿ ${count}`,
  },
};

export function LandingScreen({
  isMobileFrame,
  isBorrowerAuthenticated,
  isLenderAuthenticated,
  queueCount,
  hasBorrowerSubmission,
  onSelectBorrower,
  onSelectLender,
}: LandingScreenProps) {
  const { i18n } = useTranslation();
  const selected = i18n.language?.toLowerCase().split(/[-_]/)[0];
  const language = selected === 'hi' || selected === 'kn' ? selected : 'en';
  const c = copy[language];

  const cards = [
    {
      id: 'borrower',
      Icon: Store,
      title: c.borrower,
      subtitle: c.borrowerSub,
      description: c.borrowerBody,
      features: [c.privacy, c.ratios, c.instalments],
      status: isBorrowerAuthenticated ? c.active : c.otp,
      action: isBorrowerAuthenticated ? c.resume : c.enter,
      onSelect: onSelectBorrower,
      hover: 'hover:border-teal-600 hover:shadow-teal-900/5',
      iconColor:
        'bg-teal-700/10 text-teal-800 group-hover:bg-teal-700 group-hover:text-white',
      subtitleColor: 'text-teal-800',
      actionColor: 'text-teal-800',
    },
    {
      id: 'lender',
      Icon: Briefcase,
      title: c.lender,
      subtitle: c.lenderSub,
      description: c.lenderBody,
      features: [c.rules, c.weights, c.stress],
      status: hasBorrowerSubmission
        ? `${c.queue(queueCount)} · ${c.live}`
        : c.queue(queueCount),
      action: isLenderAuthenticated ? c.open : c.signIn,
      onSelect: onSelectLender,
      hover: 'hover:border-slate-900 hover:shadow-slate-900/5',
      iconColor:
        'bg-slate-900/8 text-slate-900 group-hover:bg-slate-900 group-hover:text-white',
      subtitleColor: 'text-slate-700',
      actionColor: 'text-slate-900',
    },
  ];

  const notes = [
    { Icon: ShieldCheck, title: c.scoreTitle, body: c.scoreBody },
    { Icon: Lock, title: c.dataTitle, body: c.dataBody },
    { Icon: Store, title: c.vendorTitle, body: c.vendorBody },
  ];

  return (
    <div
      lang={language}
      className={
        isMobileFrame
          ? 'space-y-5 py-1'
          : 'mx-auto max-w-[1040px] py-8 sm:py-12'
      }
    >
      <div className={isMobileFrame ? 'space-y-2' : 'max-w-2xl space-y-3'}>
        <p className="text-xs font-semibold text-teal-800">{c.problem}</p>

        <h1
          className={`font-bold tracking-tight text-slate-900 text-balance ${isMobileFrame ? 'text-xl' : 'text-3xl sm:text-4xl'
            }`}
        >
          {c.headline}
        </h1>

        <p
          className={`leading-relaxed text-slate-600 ${isMobileFrame ? 'text-xs' : 'text-sm sm:text-base'
            }`}
        >
          {c.intro}
        </p>
      </div>

      <div
        className={`grid gap-4 ${isMobileFrame
            ? 'mt-6 grid-cols-1'
            : 'mt-8 grid-cols-1 items-stretch md:grid-cols-2 md:gap-6'
          }`}
      >
        {cards.map(({ Icon, ...card }) => (
          <motion.button
            key={card.id}
            type="button"
            onClick={card.onSelect}
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.99 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className={`group flex min-w-0 flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 text-left transition-colors hover:shadow-md sm:p-6 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2 ${card.hover}`}
          >
            <div>
              <div className="flex items-center justify-between gap-3">
                <div
                  aria-hidden="true"
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg transition-colors ${card.iconColor}`}
                >
                  <Icon className="h-5 w-5" />
                </div>

                <span className="text-right font-mono text-[11px] font-medium text-slate-500 tabular-nums">
                  {card.status}
                </span>
              </div>

              <h2 className="mt-4 text-lg font-bold tracking-tight text-slate-900">
                {card.title}
              </h2>

              <p className={`mt-1 text-xs font-medium ${card.subtitleColor}`}>
                {card.subtitle}
              </p>

              <p className="mt-2.5 text-xs leading-relaxed text-slate-600">
                {card.description}
              </p>

              <ul className="mt-4 space-y-1.5 border-t border-slate-100 pt-3.5 text-xs text-slate-600">
                {card.features.map((feature) => (
                  <li key={feature}>{feature}</li>
                ))}
              </ul>
            </div>

            <div
              className={`mt-5 flex items-center justify-between gap-2 border-t border-slate-100 pt-4 text-xs font-semibold ${card.actionColor}`}
            >
              <span>{card.action}</span>
              <ArrowRight
                aria-hidden="true"
                className="h-4 w-4 shrink-0 transition-transform duration-150 group-hover:translate-x-1"
              />
            </div>
          </motion.button>
        ))}
      </div>

      <div
        className={`grid gap-4 border-t border-slate-200 pt-5 ${isMobileFrame
            ? 'mt-6 grid-cols-1'
            : 'mt-10 grid-cols-1 sm:grid-cols-3'
          }`}
      >
        {notes.map(({ Icon, title, body }) => (
          <div key={title} className="flex items-start gap-2.5">
            <Icon
              aria-hidden="true"
              className="mt-0.5 h-4 w-4 shrink-0 text-teal-700"
            />

            <div>
              <p className="text-xs font-semibold text-slate-900">{title}</p>
              <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500">
                {body}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}