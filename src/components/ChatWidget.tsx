import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { MapPin, MessageCircle, Mic, Send, X } from 'lucide-react';

type Lang = 'en' | 'hi' | 'kn';
type Msg = { role: 'user' | 'model'; text: string; suggestions?: string[]; highlight?: string | null; fresh?: boolean };

const SPEECH_LANG: Record<Lang, string> = { en: 'en-IN', hi: 'hi-IN', kn: 'kn-IN' };

const UI: Record<Lang, { title: string; hint: string; placeholder: string; thinking: string; error: string; clear: string; showMe: string; listening: string; chips: string[] }> = {
  en: {
    title: 'Help assistant',
    hint: 'Ask me about this screen, this app or the ACRIS score. I can point at things on the page.',
    placeholder: 'Type or tap the mic',
    thinking: 'Thinking...',
    error: 'Sorry, I could not answer right now. Please try again.',
    clear: 'Clear chat',
    showMe: 'Show me where',
    listening: 'Listening...',
    chips: ['What can I do on this screen?', 'What is the ACRIS score?', 'How can I improve my score?', 'What does the stress test do?'],
  },
  hi: {
    title: 'सहायता',
    hint: 'इस स्क्रीन, ऐप या ACRIS स्कोर के बारे में पूछें। मैं पेज पर चीज़ें दिखा सकता हूँ।',
    placeholder: 'लिखें या माइक दबाएँ',
    thinking: 'सोच रहा हूँ...',
    error: 'माफ़ कीजिए, अभी जवाब नहीं दे पाया। कृपया फिर कोशिश करें।',
    clear: 'चैट साफ़ करें',
    showMe: 'यहाँ दिखाओ',
    listening: 'सुन रहा हूँ...',
    chips: ['इस स्क्रीन पर मैं क्या कर सकता हूँ?', 'ACRIS स्कोर क्या है?', 'मैं अपना स्कोर कैसे सुधारूँ?', 'स्ट्रेस टेस्ट क्या करता है?'],
  },
  kn: {
    title: 'ಸಹಾಯ',
    hint: 'ಈ ಪರದೆ, ಆ್ಯಪ್ ಅಥವಾ ACRIS ಸ್ಕೋರ್ ಬಗ್ಗೆ ಕೇಳಿ. ನಾನು ಪುಟದಲ್ಲಿ ತೋರಿಸಬಲ್ಲೆ.',
    placeholder: 'ಬರೆಯಿರಿ ಅಥವಾ ಮೈಕ್ ಒತ್ತಿ',
    thinking: 'ಯೋಚಿಸುತ್ತಿದ್ದೇನೆ...',
    error: 'ಕ್ಷಮಿಸಿ, ಈಗ ಉತ್ತರಿಸಲು ಆಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.',
    clear: 'ಚಾಟ್ ತೆರವುಗೊಳಿಸಿ',
    showMe: 'ಇಲ್ಲಿ ತೋರಿಸಿ',
    listening: 'ಕೇಳುತ್ತಿದ್ದೇನೆ...',
    chips: ['ಈ ಪರದೆಯಲ್ಲಿ ನಾನು ಏನು ಮಾಡಬಹುದು?', 'ACRIS ಸ್ಕೋರ್ ಎಂದರೇನು?', 'ನನ್ನ ಸ್ಕೋರ್ ಹೇಗೆ ಸುಧಾರಿಸಲಿ?', 'ಸ್ಟ್ರೆಸ್ ಟೆಸ್ಟ್ ಏನು ಮಾಡುತ್ತದೆ?'],
  },
};

// Reads the visible text of the page. Typed values are never sent, only "filled" or "empty".
function getPageContext(): string {
  const seen = new Set<string>();
  const lines: string[] = [];
  const add = (s: string) => {
    const t = s.replace(/\s+/g, ' ').trim();
    if (t && t.length <= 300 && !seen.has(t)) {
      seen.add(t);
      lines.push(t);
    }
  };
  add('Page: ' + window.location.pathname + window.location.hash);
  const nodes = document.querySelectorAll<HTMLElement>(
    'h1,h2,h3,h4,label,button,a,p,li,th,td,[role="alert"],[role="status"],input,textarea,select'
  );
  for (const el of Array.from(nodes)) {
    if (el.closest('[data-chat-widget]')) continue;
    if (el.getClientRects().length === 0) continue;
    if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement) {
      const hint = el.getAttribute('aria-label') || el.getAttribute('placeholder') || el.getAttribute('name') || el.type;
      add('[field: ' + hint + ', ' + (el.value ? 'filled' : 'empty') + (el.disabled ? ', disabled' : '') + ']');
    } else {
      const text = el.innerText || el.textContent || '';
      add(el instanceof HTMLButtonElement && el.disabled ? text + ' (disabled button)' : text);
    }
    if (lines.join('\n').length > 4000) break;
  }
  return lines.join('\n').slice(0, 4000);
}

// Scrolls to an element whose text, label or placeholder matches, and makes it glow for 4 seconds.
function highlightOnPage(label: string): boolean {
  const q = label.toLowerCase().trim();
  if (!q) return false;
  const nodes = Array.from(
    document.querySelectorAll<HTMLElement>('button,a,label,input,textarea,select,h1,h2,h3,h4,th,[role="tab"]')
  );
  const hit = nodes.find((el) => {
    if (el.closest('[data-chat-widget]') || el.getClientRects().length === 0) return false;
    const hay = [el.innerText, el.getAttribute('aria-label'), el.getAttribute('placeholder'), el.getAttribute('name')]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    return hay.includes(q);
  });
  if (!hit) return false;
  hit.scrollIntoView({ behavior: 'smooth', block: 'center' });
  const prev = { outline: hit.style.outline, offset: hit.style.outlineOffset, shadow: hit.style.boxShadow };
  hit.style.outline = '3px solid #F59E0B';
  hit.style.outlineOffset = '3px';
  hit.style.boxShadow = '0 0 0 6px rgba(245,158,11,0.25)';
  window.setTimeout(() => {
    hit.style.outline = prev.outline;
    hit.style.outlineOffset = prev.offset;
    hit.style.boxShadow = prev.shadow;
  }, 4000);
  return true;
}

function Typed({ text, animate, onTick, onDone }: { text: string; animate: boolean; onTick: () => void; onDone: () => void }) {
  const [n, setN] = useState(animate ? 0 : text.length);
  useEffect(() => {
    if (!animate) return;
    const id = window.setInterval(() => {
      setN((c) => {
        const next = Math.min(text.length, c + 3);
        if (next >= text.length) window.clearInterval(id);
        return next;
      });
    }, 15);
    return () => window.clearInterval(id);
  }, [animate, text]);
  useEffect(() => {
    if (!animate) return;
    onTick();
    if (n >= text.length) onDone();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [n]);
  return <>{text.slice(0, n)}</>;
}

export function ChatWidget({ screen = '' }: { screen?: string }) {
  const { i18n } = useTranslation();
  const lang = (['en', 'hi', 'kn'].includes(i18n.language?.slice(0, 2)) ? i18n.language.slice(0, 2) : 'en') as Lang;
  const ui = UI[lang];
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  const SR =
    typeof window !== 'undefined'
      ? (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
      : null;

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [msgs, busy, open]);

  function startVoice() {
    if (!SR || listening || busy) return;
    const rec = new SR();
    rec.lang = SPEECH_LANG[lang];
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (e: any) => {
      const t = e.results?.[0]?.[0]?.transcript ?? '';
      if (t) void send(t);
    };
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    setListening(true);
    rec.start();
  }

  async function send(text: string) {
    const message = text.trim();
    if (!message || busy) return;
    const history = msgs.slice(-6).map(({ role, text: t }) => ({ role, text: t }));
    setMsgs((m) => [...m.map((x) => ({ ...x, suggestions: [] })), { role: 'user', text: message }]);
    setInput('');
    setBusy(true);
    try {
      const r = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message, history, language: lang, screen, pageContext: getPageContext() }),
      });
      const data = await r.json().catch(() => ({}));
      if (!r.ok || !data.reply) throw new Error(data.error || 'failed');
      const highlight: string | null = typeof data.highlight === 'string' ? data.highlight : null;
      setMsgs((m) => [
        ...m,
        {
          role: 'model',
          text: data.reply,
          suggestions: Array.isArray(data.suggestions) ? data.suggestions.slice(0, 3) : [],
          highlight,
          fresh: true,
        },
      ]);
      if (highlight) window.setTimeout(() => highlightOnPage(highlight), 500);
    } catch {
      setMsgs((m) => [...m, { role: 'model', text: ui.error }]);
    } finally {
      setBusy(false);
    }
  }

  const last = msgs.length - 1;

  return (
    <div data-chat-widget="true" className="fixed bottom-4 right-4 z-50">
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
              <div key={i} className={m.role === 'user' ? 'flex flex-col items-end' : 'flex flex-col items-start'}>
                <p
                  className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-3 py-2 ${
                    m.role === 'user' ? 'bg-[#1B4D3E] text-[#FFFDF9]' : 'bg-[#F3EEE2] text-[#14221B]'
                  }`}
                >
                  {m.role === 'model' ? (
                    <Typed
                      text={m.text}
                      animate={!!m.fresh}
                      onTick={() => endRef.current?.scrollIntoView({ block: 'end' })}
                      onDone={() => setMsgs((all) => all.map((x, j) => (j === i ? { ...x, fresh: false } : x)))}
                    />
                  ) : (
                    m.text
                  )}
                </p>
                {m.role === 'model' && m.highlight && !m.fresh && (
                  <button
                    type="button"
                    onClick={() => highlightOnPage(m.highlight as string)}
                    className="mt-1 flex items-center gap-1 rounded-full border border-amber-400 bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-800 hover:bg-amber-100"
                  >
                    <MapPin size={12} />
                    {ui.showMe}
                  </button>
                )}
                {i === last && m.role === 'model' && !m.fresh && !!m.suggestions?.length && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {m.suggestions.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => void send(s)}
                        className="rounded-full border border-[#1B4D3E]/30 bg-[#E7F0EC] px-3 py-1.5 text-left text-xs text-[#1B4D3E] hover:bg-[#d8e8e1]"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {busy && <p className="text-xs text-[#43554B]">{ui.thinking}</p>}
            {listening && <p className="text-xs text-amber-700">{ui.listening}</p>}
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
              className="min-w-0 flex-1 rounded-xl border border-[#E6DFD1] bg-white px-3 py-2 text-sm text-[#14221B] caret-[#14221B] placeholder:text-[#6B7A72] outline-none focus:border-[#1B4D3E]"
            />
            {SR && (
              <button
                type="button"
                aria-label="Speak"
                onClick={startVoice}
                disabled={busy}
                className={`rounded-xl border p-2 ${listening ? 'border-amber-400 bg-amber-50 text-amber-700' : 'border-[#E6DFD1] text-[#1B4D3E]'} disabled:opacity-40`}
              >
                <Mic size={16} />
              </button>
            )}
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
