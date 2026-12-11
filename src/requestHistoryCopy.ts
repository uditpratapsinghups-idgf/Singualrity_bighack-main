const messages = {
  en: {
    history: 'Previous requests',
    startNew: 'Start a new request',
    empty: 'You have no submitted requests in this browser.',
  },
  hi: {
    history: 'पिछले अनुरोध',
    startNew: 'नया अनुरोध शुरू करें',
    empty: 'इस ब्राउज़र में आपका कोई जमा किया हुआ अनुरोध नहीं है।',
  },
  kn: {
    history: 'ಹಿಂದಿನ ವಿನಂತಿಗಳು',
    startNew: 'ಹೊಸ ವಿನಂತಿ ಪ್ರಾರಂಭಿಸಿ',
    empty: 'ಈ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ನೀವು ಸಲ್ಲಿಸಿದ ಯಾವುದೇ ವಿನಂತಿಗಳಿಲ್ಲ.',
  },
};

export function requestHistoryCopy(language: string) {
  const code = language?.split('-')[0];
  return messages[code === 'hi' || code === 'kn' ? code : 'en'];
}
