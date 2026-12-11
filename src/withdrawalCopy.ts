const messages = {
    en: {
        label: 'Delete loan request',
        busy: 'Deleting…',
        confirm: 'Delete this loan request from your profile and the lender’s queue?',
        done: 'Loan request deleted.',
        denied: 'Ownership could not be verified. Use the browser that submitted this request. Older requests may need support.',
        failed: 'Could not confirm deletion. Please try again.',
    },
    hi: {
        label: 'ऋण अनुरोध हटाएँ',
        busy: 'हटाया जा रहा है…',
        confirm: 'क्या आप यह ऋण अनुरोध अपनी प्रोफ़ाइल और ऋणदाता की सूची से हटाना चाहते हैं?',
        done: 'ऋण अनुरोध हटा दिया गया है।',
        denied: 'स्वामित्व की पुष्टि नहीं हो सकी। जिस ब्राउज़र से अनुरोध भेजा था, उसका उपयोग करें। पुराने अनुरोध के लिए सहायता लें।',
        failed: 'हटाने की पुष्टि नहीं हो सकी। फिर से प्रयास करें।',
    },
    kn: {
        label: 'ಸಾಲದ ವಿನಂತಿಯನ್ನು ಅಳಿಸಿ',
        busy: 'ಅಳಿಸಲಾಗುತ್ತಿದೆ…',
        confirm: 'ನಿಮ್ಮ ಪ್ರೊಫೈಲ್ ಮತ್ತು ಸಾಲದಾತರ ಪಟ್ಟಿಯಿಂದ ಈ ಸಾಲದ ವಿನಂತಿಯನ್ನು ಅಳಿಸಬೇಕೇ?',
        done: 'ಸಾಲದ ವಿನಂತಿಯನ್ನು ಅಳಿಸಲಾಗಿದೆ.',
        denied: 'ಮಾಲೀಕತ್ವವನ್ನು ದೃಢೀಕರಿಸಲಾಗಲಿಲ್ಲ. ವಿನಂತಿ ಸಲ್ಲಿಸಿದ ಬ್ರೌಸರ್ ಬಳಸಿ. ಹಳೆಯ ವಿನಂತಿಗಳಿಗೆ ಸಹಾಯ ಪಡೆಯಿರಿ.',
        failed: 'ವಿನಂತಿ ಅಳಿಸಲಾಗಿದೆ ಎಂದು ದೃಢೀಕರಿಸಲಾಗಲಿಲ್ಲ. ಮತ್ತೊಮ್ಮೆ ಪ್ರಯತ್ನಿಸಿ.',
    },
};

export function withdrawalCopy(language: string) {
    const code = language?.split('-')[0];
    return messages[code === 'hi' || code === 'kn' ? code : 'en'];
}
