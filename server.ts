import 'dotenv/config';
import { validateOffer } from './src/utils/offerTerms';
import express from 'express';
import fs, {
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  writeFileSync,
} from 'node:fs';
import { createHash, randomUUID } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { registerExplainRoute } from './server/explain';
import { registerChatRoute } from './server/chat';

import {
  createSyntheticBorrowerAccount,
  INITIAL_LENDER_QUEUE,
} from './src/data/msmeProfiles';
import type {
  LoanApplication,
  RepaymentSchedule,
  UnderwriterStatus,
} from './src/types/credit';
import {
  scoreBorrower,
  validateRequest,
  ValidationError,
  loadModel,
} from './server/scoring';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 3000;
const DATA_DIRECTORY = path.join(__dirname, '.demo-data');
const STORAGE_FILE = path.join(DATA_DIRECTORY, 'applications.json');

const ALLOWED_SCHEDULES: RepaymentSchedule[] = ['Daily', 'Weekly', 'Monthly'];
const ALLOWED_STATUSES: UnderwriterStatus[] = [
  'Pending Review',
  'Approved Terms',
  'Starter Tranche Offered',
  'Watchlist Hold',
];

type StoredApplication = LoanApplication & { withdrawalHash?: string; rejectedBy?: string[] };

function publicApplication({ withdrawalHash: _private, rejectedBy: _rejectedBy, ...application }: StoredApplication) {
  return application;
}

function cookieName(id: string) {
  return `withdraw_${id}`;
}

function hasWithdrawalKey(cookie: string | undefined, application: StoredApplication) {
  const prefix = cookieName(application.id) + '=';
  const value = cookie?.split(';').map(part => part.trim()).find(part => part.startsWith(prefix))?.slice(prefix.length);
  return Boolean(value && application.withdrawalHash &&
    createHash('sha256').update(value).digest('hex') === application.withdrawalHash);
}

function loadApplications(): StoredApplication[] {
  try {
    if (!existsSync(STORAGE_FILE)) return INITIAL_LENDER_QUEUE.map((app) => ({ ...app }));
    const parsed: unknown = JSON.parse(readFileSync(STORAGE_FILE, 'utf8'));
    if (!Array.isArray(parsed)) throw new Error('Saved applications are not an array');
    return parsed as LoanApplication[];
  } catch (error) {
    console.error('Failed to load demo applications:', error);
    // Avoid overwriting a corrupt database file; stop rather than silently lose applications.
    throw new Error('Application storage could not be loaded. Check .demo-data/applications.json');
  }
}

let applications = loadApplications();

function persistApplications(next: StoredApplication[]) {
  mkdirSync(DATA_DIRECTORY, { recursive: true });
  const temporaryFile = `${STORAGE_FILE}.tmp`;
  writeFileSync(temporaryFile, JSON.stringify(next, null, 2), 'utf8');
  renameSync(temporaryFile, STORAGE_FILE);
  applications = next;
}

function stringValue(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');\n
  if (process.env.NODE_ENV === 'production') {
    const password = process.env.DEMO_PASSWORD;

    if (!password) {
      throw new Error('DEMO_PASSWORD is required');
    }

    app.use((req, res, next) => {
      if (req.path === '/api/health' &&
          req.method === 'GET') {
        return next();
      }

      const expected = 'Basic ' +
        Buffer.from('demo:' + password).toString('base64');

      if (req.get('authorization') === expected) {
        return next();
      }

      res.setHeader(
        'WWW-Authenticate',
        'Basic realm="Pravah Demo"'
      );

      res.status(401).send('Authentication required.');
    });
  }

  app.use(express.json({ limit: '64kb' }));

  // These are HACKATHON DEMO endpoints. They are not secured production credit APIs.
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', mode: 'synthetic-demo' });
  });

  // ML scoring: default probability -> score/tier, reason codes, knock-outs, formula-based terms.
  app.post('/api/score', (req, res) => {
    try {
      const input = validateRequest(req.body);
      res.json(scoreBorrower(input));
    } catch (err) {
      if (err instanceof ValidationError) {
        res.status(400).json({ error: err.message });
        return;
      }
      console.error('Scoring failed', err);
      res.status(500).json({ error: 'Scoring failed.' });
    }
  });

  app.get('/api/model-info', (_req, res) => {
    const m = loadModel();
    res.json({ version: m.version, trainedOn: m.trained_on, features: m.features.map((f) => f.label) });
  });

  registerExplainRoute(app);
  registerChatRoute(app);

  app.get('/api/applications', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const partnerId = stringValue(req.query.partnerId).toUpperCase();
    const rejectedIds = applications.filter(item => item.rejectedBy?.includes(partnerId)).map(item => item.id);
    res.json({ applications: applications.map(publicApplication), rejectedIds });
  });

  app.post('/api/applications', (req, res) => {
    const body = req.body as Record<string, unknown> | undefined;
    const name = stringValue(body?.businessName);
    const mobile = stringValue(body?.mobileNumber).replace(/\D/g, '');
    const requestedLoan = body?.requestedLoan;
    const schedule = body?.preferredRepaymentSchedule;

    if (name.length < 2 || name.length > 120 || !/^\d{10}$/.test(mobile)) {
      res.status(400).json({ error: 'Provide a business name and a 10-digit mobile number.' });
      return;
    }
    if (typeof requestedLoan !== 'number' || !Number.isFinite(requestedLoan) ||
      requestedLoan < 10000 || requestedLoan > 500000) {
      res.status(400).json({ error: 'Loan amount must be between 10000 and 500000.' });
      return;
    }
    if (!ALLOWED_SCHEDULES.includes(schedule as RepaymentSchedule)) {
      res.status(400).json({ error: 'Invalid repayment schedule.' });
      return;
    }

    // Never trust financial signals supplied by the browser; regenerate demo signals server-side.
    const account = createSyntheticBorrowerAccount(name, mobile);
    // An explicit null starts a new request. Older clients still update their latest request.
    const target = body?.applicationId;
    const existing = target === null ? undefined : applications.find((item) =>
      item.source === 'borrower-consent' && item.mobileNumber === mobile &&
      (target === undefined || item.id === target)
    );
    if (target != null && !existing) {
      res.status(404).json({ error: 'Application not found.' });
      return;
    }
    if (existing && !hasWithdrawalKey(req.headers.cookie, existing)) {
      res.status(403).json({ error: 'Use the browser that submitted this request.' });
      return;
    }
    const withdrawalKey = existing ? undefined : randomUUID();
    const changed = !existing || existing.requestedLoan !== requestedLoan ||
      existing.preferredRepaymentSchedule !== schedule || existing.businessName !== account.businessName;

    if (changed && existing?.offers?.some(o => o.response === 'accepted')) {
      res.status(409).json({ error: 'An accepted loan offer cannot be changed.' });
      return;
    }

    const saved: StoredApplication = {
      rejectedBy: existing?.rejectedBy,
      withdrawalHash: withdrawalKey ? createHash('sha256').update(withdrawalKey).digest('hex') : existing?.withdrawalHash,
      id: existing?.id ?? `app-${randomUUID()}`,
      referenceCode: existing?.referenceCode ?? `AA-${randomUUID().slice(0, 8).toUpperCase()}`,
      profileId: 'borrower-personal',
      businessName: account.businessName,
      businessType: account.businessType,
      accountMask: account.accountMask,
      aaHandle: account.aaHandle,
      mobileNumber: mobile,
      location: account.location,
      sectorNote: account.sectorNote,
      aaSourceLabel: account.aaSourceLabel,
      source: 'borrower-consent',
      consentGrantedAt: `Submitted ${new Date().toISOString()}`,
      offers: changed ? [] : existing?.offers,
      reviewStatus: changed ? 'Pending Review' : (existing?.reviewStatus ?? 'Pending Review'),
      requestedLoan,
      preferredRepaymentSchedule: schedule as RepaymentSchedule,
      signals: account.signals,
    };

    try {
      persistApplications([saved, ...applications.filter((item) => item.id !== saved.id)]);
      if (withdrawalKey) {
        res.cookie(cookieName(saved.id), withdrawalKey, {
          httpOnly: true, sameSite: 'strict', secure: req.secure,
          path: '/api/applications', maxAge: 365 * 24 * 60 * 60 * 1000,
        });
      }
      res.status(existing ? 200 : 201).json({ application: publicApplication(saved), isUpdate: Boolean(existing) });
    } catch (error) {
      console.error('Could not persist application:', error);
      res.status(500).json({ error: 'Could not save application.' });
    }
  });

  app.put('/api/applications/:id/rejection', (req, res) => {
    const partnerId = stringValue(req.body?.partnerId).toUpperCase();
    if (partnerId.length < 4) {
      res.status(400).json({ error: 'Invalid partner ID.' });
      return;
    }
    const found = applications.find(item => item.id === req.params.id);
    if (!found) {
      res.status(404).json({ error: 'Application not found.' });
      return;
    }
    if (!found.rejectedBy?.includes(partnerId)) {
      const updated = { ...found, rejectedBy: [...(found.rejectedBy ?? []), partnerId] };
      persistApplications(applications.map(item => item.id === found.id ? updated : item));
    }
    res.sendStatus(204);
  });

  app.patch('/api/applications/:id/decision', (req, res) => {
    const partnerId = stringValue(req.body?.partnerId).toUpperCase();
    const status = req.body?.status as UnderwriterStatus;
    if (partnerId.length < 4 || !ALLOWED_STATUSES.includes(status)) {
      res.status(400).json({ error: 'Partner ID or decision status is invalid.' });
      return;
    }
    const found = applications.find((item) => item.id === req.params.id);
    if (!found) {
      res.status(404).json({ error: 'Application not found.' });
      return;
    }
    if (found.offers?.some(o => o.response === 'accepted')) {
      res.status(409).json({ error: 'The borrower has already accepted an offer.' });
      return;
    }
    // Each lender has at most one offer; hold/reset removes it.
    let offers = (found.offers ?? []).filter(o => o.partnerId !== partnerId);
    if (status === 'Approved Terms' || status === 'Starter Tranche Offered') {
      try {
        const policy = scoreBorrower(validateRequest({
          signals: found.signals, requestedLoan: found.requestedLoan
        }));
        const exact = validateOffer(req.body?.terms, policy, status);
        offers = [...offers, {
          partnerId,
          type: status,
          ...exact,
          aprMin: policy.terms.aprMin,
          aprMax: policy.terms.aprMax,
          offeredAt: new Date().toISOString(),
          offerId: randomUUID(),
          response: 'pending' as const,
        }];
      } catch (error) {
        res.status(400).json({ error: error instanceof Error ? error.message : 'Invalid offer.' });
        return;
      }
    }
    const updated: StoredApplication = {
      ...found,
      reviewStatus: offers.find(
        o => o.response === 'pending' || o.response === 'accepted'
      )?.type ?? status,
      decisionPartnerId: partnerId,
      decisionAt: new Date().toISOString(),
      offers,
    };
    try {
      persistApplications(applications.map((item) => item.id === updated.id ? updated : item));
      res.json({ application: publicApplication(updated) });
    } catch (error) {
      console.error('Could not persist decision:', error);
      res.status(500).json({ error: 'Could not save lender decision.' });
    }
  });

  app.put('/api/applications/:id/offer-response', (req, res) => {
    const partnerId = stringValue(req.body?.partnerId);
    const answer = req.body?.response;
    const found = applications.find(item => item.id === req.params.id);
    const offer = found?.offers?.find(o => o.partnerId === partnerId);
    if (!found || !offer || (answer !== 'accepted' && answer !== 'rejected')) {
      res.status(404).json({ error: 'Offer not found.' });
      return;
    }
    if (!hasWithdrawalKey(req.headers.cookie, found)) {
      res.status(403).json({ error: 'Use the browser that submitted this request.' });
      return;
    }
    if (req.body?.offerVersion !== (offer.offerId ?? offer.offeredAt)) {
      res.status(409).json({ error: 'Offer terms changed. Review the updated offer.' });
      return;
    }
    if (offer.response !== 'pending') {
      res.status(409).json({ error: 'This offer was already answered.' });
      return;
    }
    // Accepting one offer closes every other offer on the same request.
    const offers = found.offers!.map(o =>
      o.partnerId === partnerId ? { ...o, response: answer as 'accepted' | 'rejected' }
        : answer === 'accepted' ? { ...o, response: 'rejected' as const } : o);
    try {
      const activeOffer = offers.find(
        o => o.response === 'accepted' || o.response === 'pending'
      );
      const updated: StoredApplication = {
        ...found,
        offers,
        reviewStatus: activeOffer?.type ?? 'Pending Review',
      };
      persistApplications(applications.map(
        item => item.id === found.id ? updated : item
      ));
      res.sendStatus(204);
    } catch (error) {
      console.error('Could not persist offer response:', error);
      res.status(500).json({ error: 'Could not save your response.' });
    }
  });

  app.delete('/api/applications/:id', (req, res) => {
    const found = applications.find((item) => item.id === req.params.id);
    if (!found) {
      res.status(404).json({ error: 'Application not found.' });
      return;
    }
    if (found.source !== 'borrower-consent') {
      res.status(403).json({ error: 'Demo seed applications cannot be removed.' });
      return;
    }
    if (!hasWithdrawalKey(req.headers.cookie, found)) {
      res.status(403).json({ error: 'Withdrawal ownership could not be verified.' });
      return;
    }
    try {
      persistApplications(applications.filter((item) => item.id !== found.id));
      res.clearCookie(cookieName(found.id), { path: '/api/applications' });
      const remaining = applications
        .filter(item => item.mobileNumber === found.mobileNumber &&
          item.source === 'borrower-consent' && hasWithdrawalKey(req.headers.cookie, item))
        .map(({ id, referenceCode, requestedLoan }) => ({ id, referenceCode, requestedLoan }));
      res.setHeader('Cache-Control', 'no-store');
      res.json({ deleted: true, remaining });
    } catch (error) {
      console.error('Could not withdraw application:', error);
      res.status(500).json({ error: 'Could not withdraw application.' });
    }
  });

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Unknown API route.' });
  });

  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => res.sendFile(path.join(distPath, 'index.html')));
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`FinSight AI demo server: http://localhost:${PORT}`);
    console.log('Demo applications persisted in .demo-data/applications.json');
  });
}

void startServer().catch((error) => {
  console.error('Failed to start FinSight AI server:', error);
  process.exitCode = 1;
});