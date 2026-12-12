import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { MessageCircle, Send, X } from 'lucide-react';

type Lang = 'en' | 'hi' | 'kn';
type Msg = { role: 'user' | 'model'; text: string };

const UI: Record<Lang, { title: string; hint: string; placeholder: string; thinking: string; error: string; clear: string; chips: string[] }> = {
  en: {
    title: 'Help assistant',
    hint: 'Ask me about this app or the ACRIS score.',
    placeholder: 'Type your question',
    thinking: 'Thinking...',
    error: 'Sorry, I could not answer right now. Please try again.',
    clear: 'Clear chat',
    chips: ['What is the ACRIS score?', 'How can I improve my score?', 'What does the stress test do?', 'What does Explain this score do?'],
  },
  hi: {
    title: 'सहायता',
    hint: 'इस ऐप या ACRIS स्कोर के बारे में पूछें।',
    placeholder: 'अपना सवाल लिखें',
    thinking: 'सोच रहा हूँ...',
    error: 'माफ़ कीजिए, अभी जवाब नहीं दे पाया। कृपया फिर कोशिश करें।',
    clear: 'चैट साफ़ करें',
    chips: ['ACRIS स्कोर क्या है?', 'मैं अपना स्कोर कैसे सुधारूँ?', 'स्ट्रेस टेस्ट क्या करता है?', '"Explain this score" क्या करता है?'],
  },
  kn: {
    title: 'ಸಹಾಯ',
    hint: 'ಈ ಆ್ಯಪ್ ಅಥವಾ ACRIS ಸ್ಕೋರ್ ಬಗ್ಗೆ ಕೇಳಿ.',
    placeholder: 'ನಿಮ್ಮ ಪ್ರಶ್ನೆ ಬರೆಯಿರಿ',
    thinking: 'ಯೋಚಿಸುತ್ತಿದ್ದೇನೆ...',
    error: 'ಕ್ಷಮಿಸಿ, ಈಗ ಉತ್ತರಿಸಲು ಆಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.',
    clear: 'ಚಾಟ್ ತೆರವುಗೊಳಿಸಿ',
    chips: ['ACRIS ಸ್ಕೋರ್ ಎಂದರೇನು?', 'ನನ್ನ ಸ್ಕೋರ್ ಹೇಗೆ ಸುಧಾರಿಸಲಿ?', 'ಸ್ಟ್ರೆಸ್ ಟೆಸ್ಟ್ ಏನು ಮಾಡುತ್ತದೆ?', '"Explain this score" ಏನು ಮಾಡುತ್ತದೆ?'],
  },
};

export function ChatWidget({ screen = '' }: { screen?: string }) {
  const { i18n } = useTranslation();
  const lang = (['en', 'hi', 'kn'].includes(i18n.language?.slice(0, 2)) ? i18n.language.slice(0, 2) : 'en') as Lang;
  const ui = UI[lang];
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [msgs, busy, open]);

  async function send(text: string) {
    const message = text.trim();
    if (!message || busy) return;
    const history = msgs.slice(-6);
    setMsgs((m) => [...m, { role: 'user', text: message }]);
    setInput('');
    setBusy(true);
    try {
      const r = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message, history, language: lang, screen }),
      });
      const data = await r.json().catch(() => ({}));
      if (!r.ok || !data.reply) throw new Error(data.error || 'failed');
      setMsgs((m) => [...m, { role: 'model', text: data.reply }]);
    } catch {
      setMsgs((m) => [...m, { role: 'model', text: ui.error }]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed bottom-4 right-4 z-50">
      {open && (
        <div className="mb-3 flex h-[28rem] max-h-[75vh] w-[20rem] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border border-[#E6DFD1] bg-[#FFFDF9] shadow-xl">
          <div className="flex items-center justify-between bg-[#1B4D3E] px-4 py-3 text-[#FFFDF9]">
            <p className="text-sm font-semibold">{ui.title}</p>
            <div className="flex items-center gap-3">
              {msgs.length > 0 && (
                <button type="button" onClick={() => setMsgs([])} className="text-[11px] underline opacity-80 hover:opacity-100">
                  {ui.clear}
                </button>
              )}
              <button type="button" aria-label="Close" onClick={() => setOpen(false)}>
                <X size={16} />
              </button>
            </div>
          </div>

          <div className="flex-1 space-y-2 overflow-y-auto px-3 py-3 text-sm">
            {msgs.length === 0 && (
              <>
                <p className="text-[#43554B]">{ui.hint}</p>
                <div className="flex flex-wrap gap-2 pt-1">
                  {ui.chips.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => void send(c)}
                      className="rounded-full border border-[#1B4D3E]/30 bg-[#E7F0EC] px-3 py-1.5 text-left text-xs text-[#1B4D3E] hover:bg-[#d8e8e1]"
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </>
            )}
            {msgs.map((m, i) => (
              <div key={i} className={m.role === 'user' ? 'flex justify-end' : 'flex justify-start'}>
                <p
                  className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-3 py-2 ${
                    m.role === 'user' ? 'bg-[#1B4D3E] text-[#FFFDF9]' : 'bg-[#F3EEE2] text-[#14221B]'
                  }`}
                >
                  {m.text}
                </p>
              </div>
            ))}
            {busy && <p className="text-xs text-[#43554B]">{ui.thinking}</p>}
            <div ref={endRef} />
          </div>

          <div className="flex items-center gap-2 border-t border-[#E6DFD1] p-2">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') void send(input);
              }}
              maxLength={500}
              placeholder={ui.placeholder}
              className="min-w-0 flex-1 rounded-xl border border-[#E6DFD1] bg-white px-3 py-2 text-sm outline-none focus:border-[#1B4D3E]"
            />
            <button
              type="button"
              aria-label="Send"
              disabled={busy || !input.trim()}
              onClick={() => void send(input)}
              className="rounded-xl bg-[#1B4D3E] p-2 text-[#FFFDF9] disabled:opacity-40"
            >
              <Send size={16} />
            </button>
          </div>
        </div>
      )}
      <button
        type="button"
        aria-label={ui.title}
        onClick={() => setOpen((o) => !o)}
        className="ml-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#1B4D3E] text-[#FFFDF9] shadow-lg hover:bg-[#163f33]"
      >
        {open ? <X size={20} /> : <MessageCircle size={20} />}
      </button>
    </div>
  );
}
