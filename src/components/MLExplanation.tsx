import { useEffect, useState } from 'react';
import { Loader2, Sparkles } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { VerifiedMSMESignals } from '../types/credit';

interface MLExplanationProps {
  signals: VerifiedMSMESignals;
  requestedLoan: number;
  audience: 'borrower' | 'lender';
}

/** On-demand plain-language explanation of the model score, written by Gemini on the server. */
export function MLExplanation({ signals, requestedLoan, audience }: MLExplanationProps) {
  const { i18n } = useTranslation();
  const language = (i18n.resolvedLanguage || i18n.language || 'en').split(/[-_]/)[0];
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // The explanation belongs to one set of numbers: clear it when inputs or language change.
  const inputKey = JSON.stringify({ signals, requestedLoan, language, audience });
  useEffect(() => {
    setText('');
    setError('');
  }, [inputKey]);

  async function explain() {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/explain', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ signals, requestedLoan, audience, language }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error || `Request failed (${res.status})`);
      setText(body.explanation);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load the explanation.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <section
      aria-label="Score explanation"
      className="rounded-3xl border border-[#C8DDD2] bg-[#E7F0EC]/55 p-5 sm:p-7"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Sparkles
            className={`h-4 w-4 ${audience === 'lender' ? 'text-[#E8D5B5]' : 'text-[#1B4D3E]'}`}
            aria-hidden="true"
          />
          <h2
            className={`font-display text-lg font-semibold ${
              audience === 'borrower' ? 'el-on-dark text-[#E8DCC4]' : 'text-[#E8D5B5]'
            }`}
          >
            {audience === 'borrower' ? 'What this means for you' : 'Analyst note'}
          </h2>
        </div>
        <button
          type="button"
          onClick={explain}
          disabled={loading}
          className={`inline-flex items-center gap-2 rounded-full bg-[#1B4D3E] px-4 py-2 text-xs font-semibold ${
            audience === 'lender' ? 'text-[#E8D5B5]!' : 'text-[#FAF8F4]'
          } transition-colors hover:bg-[#143B2F] disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4D3E] focus-visible:ring-offset-2`}
        >
          {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
          {text ? 'Explain again' : 'Explain this score'}
        </button>
      </div>

      {text && (
        <p
          className={`mt-3 whitespace-pre-line text-sm leading-relaxed ${
            audience === 'lender' ? 'text-[#E8D5B5]!' : 'el-on-dark text-[#E8DCC4]!'
          }`}
          aria-live="polite"
        >
          {text}
        </p>
      )}
      {error && (
        <p role="alert" className="mt-3 rounded-xl border border-[#E6B8AF] bg-[#FDF1EF] px-3.5 py-2 text-xs font-medium text-[#A93B2F]">
          {error}
        </p>
      )}
      {!text && !error && !loading && (
        <p
          className={`mt-2 text-xs ${
            audience === 'borrower' ? 'el-on-dark text-[#E8DCC4]' : 'text-[#E8D5B5]'
          }`}
        >
          Written by an AI assistant from the model's numbers only. It does not change the score.
        </p>
      )}
    </section>
  );
}
