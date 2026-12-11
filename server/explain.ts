/**
 * Pravah Credit - plain-language explanation layer (Gemini).
 *
 * Gemini only EXPLAINS numbers that the scoring model has already produced. The server re-scores the
 * request itself, so the browser can never pass in made-up figures, and the prompt forbids inventing any.
 * The API key stays on the server (GEMINI_API_KEY in .env).
 */
import crypto from 'crypto';
import type { Express, Request, Response } from 'express';
import { scoreBorrower, validateRequest, ValidationError } from './scoring';

const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-3.8-flash';
const GEMINI_URL = (model: string) =>
  `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

const LANGUAGE_NAMES: Record<string, string> = {
  en: 'English', hi: 'Hindi', kn: 'Kannada', ta: 'Tamil', te: 'Telugu',
  mr: 'Marathi', bn: 'Bengali', gu: 'Gujarati', ml: 'Malayalam', pa: 'Punjabi', or: 'Odia',
};

type Audience = 'borrower' | 'lender';

// ---- tiny in-memory cache + rate limit (demo scale) ----
const cache = new Map<string, string>();
const hits = new Map<string, number[]>();
const MAX_PER_MINUTE = 20;

function rateLimited(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 60_000);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > MAX_PER_MINUTE;
}

function buildPrompt(audience: Audience, languageName: string, facts: unknown): { system: string; user: string } {
  const common = [
    'You explain a credit assessment for a small business in India to someone with no finance or technical background.',
    'Use ONLY the facts in the JSON the user sends. Never invent numbers, causes, or advice that is not supported by those facts.',
    'Do not promise approval or any loan outcome. The decision belongs to the lender.',
    `Write in simple, everyday ${languageName}, the way you would explain to a shopkeeper. Keep rupee amounts in the form ₹12,000. Plain text only: no markdown, no bullet points, no lists, no tables, no headings, no labels followed by a colon.`,
    'Never show field names, code-style words or technical terms. Use these plain replacements: "PD" or "probability of default" = "chance of not being able to repay"; "APR" = "yearly interest rate"; "EMI" = "monthly instalment"; "inflow" = "money coming in"; "outflow" = "money going out"; "surplus" = "money left over each month"; "NACH bounce" = "a payment that failed because of low balance"; "imputed" = "estimated".',
    'Do not mention the score out of 900, the tier, letter grades, or percentages with decimals. Use at most two numbers in total, for example the loan amount or the monthly repayment.',
    'If some details were missing and estimated, say in one short sentence that some details were not available, so the estimate is less certain. Do not name those details.',
    'End with one short sentence saying this estimate comes from a practice model trained on made-up example data, so it is only a guide.',
  ];
  const system =
    audience === 'borrower'
      ? [
          ...common,
          'Reader: the business owner.',
          'Write 3 to 5 short sentences. Say what is working in their favour, what is holding the result back, and one or two simple things they could do to improve it, using only the listed factors.',
        ].join(' ')
      : [
          ...common,
          'Reader: a loan officer who is not a data scientist.',
          'Write one short paragraph of 3 to 4 sentences. Start with what the model suggests about the loan and a safe monthly repayment, then the main reasons in plain words, then any caution.',
        ].join(' ');
  return { system, user: `Facts (JSON):\n${JSON.stringify(facts)}` };
}

export function registerExplainRoute(app: Express): void {
  app.post('/api/explain', async (req: Request, res: Response) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(503).json({ error: 'Explanations are not configured on this server (GEMINI_API_KEY missing).' });
      return;
    }
    if (rateLimited(req.ip ?? 'unknown')) {
      res.status(429).json({ error: 'Too many explanation requests. Try again in a minute.' });
      return;
    }

    try {
      const input = validateRequest(req.body);
      const audience: Audience = req.body?.audience === 'lender' ? 'lender' : 'borrower';
      const langCode = String(req.body?.language ?? 'en').toLowerCase().split(/[-_]/)[0];
      if (!/^[a-z]{2,3}$/.test(langCode)) throw new ValidationError('language must be a language code like "en" or "hi".');
      const languageName = LANGUAGE_NAMES[langCode] ?? 'English';

      const r = scoreBorrower(input); // numbers come from the model, not from the browser
      const facts = {
        score_out_of_900: r.score,
        tier: r.tier,
        decision: r.decision,
        pd_at_requested_amount_percent: Number((r.probabilityOfDefault * 100).toFixed(1)),
        knock_outs_triggered: r.knockOuts.filter((k) => k.triggered).map((k) => `${k.label} (${k.observed})`),
        factors_raising_risk: r.reasonCodes.increasesRisk.map((c) => c.label),
        factors_lowering_risk: r.reasonCodes.decreasesRisk.map((c) => c.label),
        terms: {
          requested_loan: r.terms.requestedLoan,
          recommended_loan: r.terms.recommendedLoan,
          tenure_months: r.terms.tenureMonths,
          apr_range_percent: [r.terms.aprMin, r.terms.aprMax],
          estimated_monthly_repayment: r.terms.estimatedMonthlyRepayment,
          max_safe_monthly_repayment: r.terms.maxSafeMonthlyRepayment,
          monthly_net_surplus: r.terms.monthlyNetSurplus,
        },
        starter_tranche_cap_applies: r.isCashHeavyProfile,
        fields_filled_with_training_averages: r.imputedFields,
      };

      const key = crypto.createHash('sha256').update(JSON.stringify({ facts, audience, langCode, GEMINI_MODEL })).digest('hex');
      const cached = cache.get(key);
      if (cached) {
        res.json({ explanation: cached, cached: true });
        return;
      }

      const { system, user } = buildPrompt(audience, languageName, facts);
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 20_000);
      let resp: globalThis.Response;
      try {
        resp = await fetch(GEMINI_URL(GEMINI_MODEL), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: system }] },
            contents: [{ role: 'user', parts: [{ text: user }] }],
            generationConfig: { temperature: 0.2, maxOutputTokens: 1500 },
          }),
          signal: ctrl.signal,
        });
      } finally {
        clearTimeout(timer);
      }

      if (!resp.ok) {
        console.error('Gemini error', resp.status, (await resp.text()).slice(0, 300));
        res.status(502).json({ error: 'The explanation service returned an error.' });
        return;
      }
      const data = (await resp.json()) as {
        candidates?: { content?: { parts?: { text?: string }[] } }[];
      };
      const text = (data.candidates?.[0]?.content?.parts ?? []).map((p) => p.text ?? '').join('').trim();
      if (!text) {
        res.status(502).json({ error: 'The explanation service returned no text.' });
        return;
      }
      if (cache.size > 200) cache.clear();
      cache.set(key, text);
      res.json({ explanation: text, cached: false });
    } catch (err) {
      if (err instanceof ValidationError) {
        res.status(400).json({ error: err.message });
        return;
      }
      console.error('Explain failed', err);
      res.status(500).json({ error: 'Could not generate an explanation.' });
    }
  });
}
