/**
 * Pravah / ACRIS help chatbot (Gemini).
 * Answers questions about the app using ONLY the knowledge text below. The key stays on the server.
 */
import crypto from 'crypto';
import type { Express, Request, Response } from 'express';

const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-3.8-flash';
const GEMINI_URL = (model: string) =>
  `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

const LANGUAGE_NAMES: Record<string, string> = { en: 'English', hi: 'Hindi', kn: 'Kannada' };

// REVIEW THIS TEXT BEFORE THE DEMO. The bot can only be as accurate as these facts.
const APP_KNOWLEDGE = `
ABOUT THE APP
- The app helps small businesses (MSMEs) in India get a fair credit assessment from their bank and payment activity, even without a formal credit history.
- It has two sides: a Borrower side (the business owner) and a Lender side (the loan officer).

ACRIS SCORE
- ACRIS stands for Alternative Credit Risk & Intelligence Score.
- It is a score on a 300 to 900 scale. Higher means lower risk.
- It is produced by a machine-learning model that looks at how money moves through the business account.
- The model was trained on simulated (made-up) example data, so it shows how the system works and is only a guide, not a real-world credit decision.
- The score is shown with a tier (for example Strong, Moderate, Watchlist) and a decision suggestion such as Approve. The final decision always belongs to the lender.

WHAT THE MODEL LOOKS AT
- How many different people pay the business through UPI each month.
- Payments that failed because of low balance (NACH bounces) in the last 6 months.
- How steady the money coming in and going out is month to month.
- How low the account balance falls compared with its average.
- Average monthly money coming in versus going out (the money left over each month).
- If some details are missing, the model uses estimated values and the result is less certain.

ABOUT THE LOAN SUGGESTION
- Besides the score, the app shows a suggested loan amount, a yearly interest rate range, an estimated monthly repayment, a safe maximum monthly repayment, and the main reasons that raised or lowered risk.

"EXPLAIN THIS SCORE" BUTTON
- Uses AI (Gemini) to explain the model's result in simple words. The AI only explains numbers the model already produced and cannot change the score.

STRESS TEST (lender side)
- Lets a lender see how the score changes if the business's income or cash flow gets worse.

BORROWER SIDE
- The business owner shares their financial data with consent, sees their ACRIS score, tier, cash-flow chart and tips to improve.
- They can submit a loan request, start a new request, or withdraw a request.

LENDER SIDE
- The lender sees a queue of applicants, opens one to see the ACRIS score, the reasons, the suggested terms and the stress test.

LANGUAGES
- The app works in English, Hindi and Kannada.
`;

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

type Turn = { role: 'user' | 'model'; text: string };

function buildSystem(languageName: string, screen: string): string {
  return [
    'You are the help assistant inside a credit-assessment app for small businesses in India.',
    'Use the APP KNOWLEDGE below as the source of truth for facts about this app: its features, scores, numbers and rules. Never invent app features, numbers, rules or promises that are not in it. For practical questions about filling in forms, logging in, privacy or how to use the screen, use common sense and answer helpfully, for example explain what a field is usually for and whether it is safe to enter. If the answer depends on an app detail you do not have, say what is usual, say you cannot see that exact detail, and tell the user to follow the on-screen label. Never say only that you are not sure.',
    'Never promise that a loan will be approved. Never give legal or financial advice.',
    `Reply in ${languageName} unless the user clearly writes in another language, then reply in that language.`,
    'Use simple everyday words, as if explaining to a shopkeeper. Keep answers short: 2 to 4 sentences. Plain text only, no markdown, no lists, no headings.',
    'If the user says they are a lender, focus on the score, reasons, terms and stress test. If they are a business owner, focus on what the score means and simple ways to improve it.',
    screen ? `The user is currently on this screen: ${screen}.` : '',
    '',
    'APP KNOWLEDGE:',
    APP_KNOWLEDGE,
  ].join('\n');
}

export function registerChatRoute(app: Express): void {
  app.post('/api/chat', async (req: Request, res: Response) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(503).json({ error: 'The help chat is not configured on this server (GEMINI_API_KEY missing).' });
      return;
    }
    if (rateLimited(req.ip ?? 'unknown')) {
      res.status(429).json({ error: 'Too many questions. Try again in a minute.' });
      return;
    }

    const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
    if (!message || message.length > 500) {
      res.status(400).json({ error: 'Message must be 1 to 500 characters.' });
      return;
    }
    const langCode = String(req.body?.language ?? 'en').toLowerCase().split(/[-_]/)[0];
    const languageName = LANGUAGE_NAMES[langCode] ?? 'English';
    const screen = typeof req.body?.screen === 'string' ? req.body.screen.slice(0, 60) : '';

    const rawHistory: unknown[] = Array.isArray(req.body?.history) ? req.body.history.slice(-6) : [];
    const history: Turn[] = rawHistory
      .filter((h): h is Turn => !!h && typeof (h as Turn).text === 'string' && ((h as Turn).role === 'user' || (h as Turn).role === 'model'))
      .map((h) => ({ role: h.role, text: h.text.slice(0, 600) }));

    const key = history.length === 0
      ? crypto.createHash('sha256').update(JSON.stringify({ message, langCode, screen, GEMINI_MODEL })).digest('hex')
      : null;
    if (key && cache.has(key)) {
      res.json({ reply: cache.get(key), cached: true });
      return;
    }

    try {
      const contents = [...history, { role: 'user' as const, text: message }].map((t) => ({
        role: t.role,
        parts: [{ text: t.text }],
      }));
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 20_000);
      let resp: globalThis.Response;
      try {
        resp = await fetch(GEMINI_URL(GEMINI_MODEL), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: buildSystem(languageName, screen) }] },
            contents,
            generationConfig: { temperature: 0.3, maxOutputTokens: 1500 },
          }),
          signal: ctrl.signal,
        });
      } finally {
        clearTimeout(timer);
      }
      if (!resp.ok) {
        console.error('Gemini chat error', resp.status, (await resp.text()).slice(0, 300));
        res.status(502).json({ error: 'The help service returned an error.' });
        return;
      }
      const data = (await resp.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
      const text = (data.candidates?.[0]?.content?.parts ?? []).map((p) => p.text ?? '').join('').trim();
      if (!text) {
        res.status(502).json({ error: 'The help service returned no text.' });
        return;
      }
      if (key) {
        if (cache.size > 200) cache.clear();
        cache.set(key, text);
      }
      res.json({ reply: text, cached: false });
    } catch (err) {
      console.error('Chat failed', err);
      res.status(500).json({ error: 'Could not answer right now.' });
    }
  });
}
