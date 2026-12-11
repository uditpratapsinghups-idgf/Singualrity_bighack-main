type Language = 'en' | 'hi' | 'kn';

type TranslationEntry = {
    hi: string;
    kn: string;
};

const translations: Record<string, TranslationEntry> = {

    // Repayment frequency

    'Daily': {
        hi: 'प्रतिदिन',
        kn: 'ಪ್ರತಿದಿನ',
    },

    'Weekly': {
        hi: 'साप्ताहिक',
        kn: 'ವಾರಕ್ಕೊಮ್ಮೆ',
    },

    'Monthly': {
        hi: 'मासिक',
        kn: 'ತಿಂಗಳಿಗೊಮ್ಮೆ',
    },

    // Financial health

    'Strong': {
        hi: 'मजबूत',
        kn: 'ಉತ್ತಮ',
    },

    'Moderate': {
        hi: 'मध्यम',
        kn: 'ಮಧ್ಯಮ',
    },

    'Watchlist': {
        hi: 'निगरानी आवश्यक',
        kn: 'ಮೇಲ್ವಿಚಾರಣೆ ಅಗತ್ಯ',
    },

    'Strong Financial Health': {
        hi: 'मजबूत वित्तीय स्थिति',
        kn: 'ಉತ್ತಮ ಆರ್ಥಿಕ ಸ್ಥಿತಿ',
    },

    'Steady Financial Health': {
        hi: 'स्थिर वित्तीय स्थिति',
        kn: 'ಸ್ಥಿರ ಆರ್ಥಿಕ ಸ್ಥಿತಿ',
    },

    'Steady incoming money and a comfortable monthly cushion.': {
        hi: 'नियमित आय और हर महीने पर्याप्त बचत।',
        kn: 'ನಿಯಮಿತ ಆದಾಯ ಮತ್ತು ಪ್ರತಿ ತಿಂಗಳು ಸಾಕಷ್ಟು ಉಳಿತಾಯ.',
    },

    'Reliable income rhythm with manageable month-to-month swings.': {
        hi: 'नियमित आय और मासिक उतार-चढ़ाव को संभालने की क्षमता।',
        kn: 'ನಿಯಮಿತ ಆದಾಯ ಮತ್ತು ಮಾಸಿಕ ಏರಿಳಿತಗಳನ್ನು ನಿಭಾಯಿಸುವ ಸಾಮರ್ಥ್ಯ.',
    },

    // Financial information

    'Money In': {
        hi: 'प्राप्त राशि',
        kn: 'ಬಂದ ಹಣ',
    },

    'Money Out': {
        hi: 'खर्च की गई राशि',
        kn: 'ಖರ್ಚಾದ ಹಣ',
    },

    'Left Monthly': {
        hi: 'मासिक बचत',
        kn: 'ಮಾಸಿಕ ಉಳಿತಾಯ',
    },

    'Indicative Rate & Terms': {
        hi: 'अनुमानित ब्याज दर और शर्तें',
        kn: 'ಅಂದಾಜು ಬಡ್ಡಿ ದರ ಮತ್ತು ಷರತ್ತುಗಳು',
    },

    'Loan Amount': {
        hi: 'ऋण राशि',
        kn: 'ಸಾಲದ ಮೊತ್ತ',
    },

    'Interest Rate': {
        hi: 'ब्याज दर',
        kn: 'ಬಡ್ಡಿ ದರ',
    },

    'Monthly Income': {
        hi: 'मासिक आय',
        kn: 'ಮಾಸಿಕ ಆದಾಯ',
    },

    'Monthly Expenses': {
        hi: 'मासिक खर्च',
        kn: 'ಮಾಸಿಕ ವೆಚ್ಚ',
    },

    'Repayment Capacity': {
        hi: 'ऋण चुकाने की क्षमता',
        kn: 'ಸಾಲ ಮರುಪಾವತಿ ಸಾಮರ್ಥ್ಯ',
    },

    'Cash Flow': {
        hi: 'नकदी प्रवाह',
        kn: 'ನಗದು ಹರಿವು',
    },

    // Application status

    'Approved Terms': {
        hi: 'स्वीकृत शर्तें',
        kn: 'ಅನುಮೋದಿತ ಷರತ್ತುಗಳು',
    },

    'Pending Review': {
        hi: 'समीक्षा लंबित',
        kn: 'ಪರಿಶೀಲನೆ ಬಾಕಿ ಇದೆ',
    },

    'Starter Tranche Offered': {
        hi: 'प्रारंभिक ऋण राशि की पेशकश',
        kn: 'ಆರಂಭಿಕ ಸಾಲದ ಮೊತ್ತದ ಪ್ರಸ್ತಾವನೆ',
    },

    'Watchlist Hold': {
        hi: 'निगरानी के लिए रोका गया',
        kn: 'ಮೇಲ್ವಿಚಾರಣೆಗಾಗಿ ತಡೆಹಿಡಿಯಲಾಗಿದೆ',
    },

    // Underwriting decisions

    'Eligible — Standard AA Track': {
        hi: 'पात्र — सामान्य अकाउंट एग्रीगेटर प्रक्रिया',
        kn: 'ಅರ್ಹ — ಸಾಮಾನ್ಯ ಅಕೌಂಟ್ ಅಗ್ರಿಗೇಟರ್ ಪ್ರಕ್ರಿಯೆ',
    },

    'Eligible — Right-Sized by Repayment Capacity': {
        hi: 'पात्र — भुगतान क्षमता के अनुसार ऋण राशि निर्धारित',
        kn: 'ಅರ್ಹ — ಮರುಪಾವತಿ ಸಾಮರ್ಥ್ಯಕ್ಕೆ ಅನುಗುಣವಾಗಿ ಸಾಲದ ಮೊತ್ತ ನಿಗದಿಪಡಿಸಲಾಗಿದೆ',
    },

    'Eligible — Starter Tranche Ladder': {
        hi: 'पात्र — चरणबद्ध प्रारंभिक ऋण योजना',
        kn: 'ಅರ್ಹ — ಹಂತ ಹಂತದ ಆರಂಭಿಕ ಸಾಲ ಯೋಜನೆ',
    },

    'Watchlist — Knock-Out Exposure Cap': {
        hi: 'निगरानी आवश्यक — जोखिम के कारण ऋण सीमा निर्धारित',
        kn: 'ಮೇಲ್ವಿಚಾರಣೆ ಅಗತ್ಯ — ಅಪಾಯದ ಕಾರಣ ಸಾಲದ ಮಿತಿ ನಿಗದಿಪಡಿಸಲಾಗಿದೆ',
    },

    'Watchlist — Starter Pilot Only': {
        hi: 'निगरानी आवश्यक — केवल प्रारंभिक परीक्षण ऋण',
        kn: 'ಮೇಲ್ವಿಚಾರಣೆ ಅಗತ್ಯ — ಆರಂಭಿಕ ಪ್ರಾಯೋಗಿಕ ಸಾಲ ಮಾತ್ರ',
    },

    'Decline — Non-Positive Surplus': {
        hi: 'अस्वीकृत — खर्च के बाद कोई अतिरिक्त राशि उपलब्ध नहीं है',
        kn: 'ತಿರಸ್ಕರಿಸಲಾಗಿದೆ — ಖರ್ಚಿನ ನಂತರ ಹೆಚ್ಚುವರಿ ಹಣ ಉಳಿದಿಲ್ಲ',
    },

    // Repayment explanations

    'High daily UPI payer velocity supports low-friction daily micro-repayments from merchant settlements.': {
        hi: 'नियमित UPI भुगतान के कारण व्यापारी को प्राप्त राशि से रोज़ छोटी किस्तों में ऋण चुकाना आसान हो सकता है।',
        kn: 'ನಿಯಮಿತ UPI ಪಾವತಿಗಳಿಂದ ವ್ಯಾಪಾರಿಗೆ ಬರುವ ಹಣದಲ್ಲಿ ಪ್ರತಿದಿನ ಸಣ್ಣ ಕಂತುಗಳಲ್ಲಿ ಸಾಲ ಮರುಪಾವತಿಸಲು ಅನುಕೂಲವಾಗಬಹುದು.',
    },

    'Low cash-flow volatility and batch receivable cycles suit a predictable monthly repayment schedule.': {
        hi: 'स्थिर नकदी प्रवाह और एक साथ मिलने वाले भुगतानों के कारण मासिक किस्तें उपयुक्त हैं।',
        kn: 'ಸ್ಥಿರ ನಗದು ಹರಿವು ಮತ್ತು ಒಟ್ಟಿಗೆ ಬರುವ ಪಾವತಿಗಳಿಂದ ಮಾಸಿಕ ಕಂತುಗಳು ಸೂಕ್ತವಾಗಿವೆ.',
    },

    // Risk categories

    'Low Risk': {
        hi: 'कम जोखिम',
        kn: 'ಕಡಿಮೆ ಅಪಾಯ',
    },

    'Moderate Risk': {
        hi: 'मध्यम जोखिम',
        kn: 'ಮಧ್ಯಮ ಅಪಾಯ',
    },

    'High Risk': {
        hi: 'अधिक जोखिम',
        kn: 'ಹೆಚ್ಚಿನ ಅಪಾಯ',
    },

    'Eligible': {
        hi: 'पात्र',
        kn: 'ಅರ್ಹ',
    },

    'Not Eligible': {
        hi: 'अपात्र',
        kn: 'ಅನರ್ಹ',
    },

    'Personal Loan': {
        hi: 'व्यक्तिगत ऋण',
        kn: 'ವೈಯಕ್ತಿಕ ಸಾಲ',
    },

    'Business Loan': {
        hi: 'व्यावसायिक ऋण',
        kn: 'ವ್ಯಾಪಾರ ಸಾಲ',
    },
};

export function translateFinancial(
    text: string | null | undefined,
    language: string
): string {
    if (!text) return '';

    const lang = language
        .toLowerCase()
        .split(/[-_]/)[0] as Language;

    if (lang !== 'hi' && lang !== 'kn') {
        return text;
    }

    const key = text.trim();

    return translations[key]?.[lang] ?? text;
}