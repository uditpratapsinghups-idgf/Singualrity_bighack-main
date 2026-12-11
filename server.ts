import 'dotenv/config';
import crypto from 'crypto';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { INITIAL_LENDER_QUEUE } from './src/data/msmeProfiles';
import type { LoanApplication, UnderwriterStatus } from './src/types/credit';
import { scoreBorrower, validateRequest, ValidationError, loadModel } from './server/scoring';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const DATA_FILE = path.resolve(__dirname, 'data', 'applications.json');

const VALID_UNDERWRITER_STATUSES = new Set<UnderwriterStatus>([
  'Pending Review',
  'Approved Terms',
  'Starter Tranche Offered',
  'Watchlist Hold',
]);

function normalizeMobile(mobile?: string): string {
  return (mobile ?? '').replace(/\D/g, '');
}

function saveApplications(apps: LoanApplication[]): void {
  const dir = path.dirname(DATA_FILE);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const tmpFile = `${DATA_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(apps, null, 2), 'utf-8');
  fs.renameSync(tmpFile, DATA_FILE);
}

function loadOrSeedApplications(): LoanApplication[] {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, 'utf-8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed as LoanApplication[];
      }
    }
  } catch (err) {
    console.warn('Could not read existing applications.json; reseeding defaults.', err);
  }

  const seeded = structuredClone(INITIAL_LENDER_QUEUE);
  saveApplications(seeded);
  return seeded;
}

async function createApp() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  let applications: LoanApplication[] = loadOrSeedApplications();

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

  app.get('/api/applications', (_req, res) => {
    res.json({ applications });
  });

  app.post('/api/applications', (req, res) => {
    const body = req.body as Partial<LoanApplication>;
    const normalizedMobile = normalizeMobile(body.mobileNumber);

    if (
      !body.businessName ||
      !normalizedMobile ||
      typeof body.requestedLoan !== 'number' ||
      !body.signals
    ) {
      res.status(400).json({
        error: 'businessName, mobileNumber, requestedLoan, and signals are required.',
      });
      return;
    }

    const existingIndex = applications.findIndex(
      (item) => normalizeMobile(item.mobileNumber) === normalizedMobile
    );

    const existing = existingIndex >= 0 ? applications[existingIndex] : null;
    const isUpdate = existing !== null;
    const id = existing ? existing.id : `app-${crypto.randomUUID()}`;
    const referenceCode = body.referenceCode || `AA-${normalizedMobile.slice(-4)}`;

    const record: LoanApplication = {
      id,
      referenceCode,
      profileId: 'borrower-personal',
      businessName: body.businessName,
      businessType: body.businessType ?? existing?.businessType ?? 'MSME',
      accountMask: body.accountMask ?? existing?.accountMask ?? '',
      aaHandle: body.aaHandle ?? existing?.aaHandle,
      mobileNumber: body.mobileNumber,
      location: body.location ?? existing?.location ?? '',
      sectorNote: body.sectorNote ?? existing?.sectorNote ?? '',
      aaSourceLabel: body.aaSourceLabel ?? existing?.aaSourceLabel ?? '',
      source: 'borrower-consent',
      consentGrantedAt: body.consentGrantedAt ?? new Date().toISOString(),
      reviewStatus: existing ? existing.reviewStatus : 'Pending Review',
      ...(existing?.decisionPartnerId
        ? { decisionPartnerId: existing.decisionPartnerId }
        : {}),
      ...(existing?.decisionAt ? { decisionAt: existing.decisionAt } : {}),
      requestedLoan: body.requestedLoan,
      preferredRepaymentSchedule: body.preferredRepaymentSchedule,
      signals: { ...body.signals },
    };

    applications = [record, ...applications.filter((item) => item.id !== id)];
    saveApplications(applications);

    res.status(isUpdate ? 200 : 201).json({ application: record, isUpdate });
  });

  app.patch('/api/applications/:id/decision', (req, res) => {
    const { id } = req.params;
    const { partnerId, status } = req.body as {
      partnerId?: string;
      status?: UnderwriterStatus;
    };

    if (!status || !VALID_UNDERWRITER_STATUSES.has(status)) {
      res.status(400).json({ error: 'Invalid or missing underwriter status.' });
      return;
    }

    if (typeof partnerId !== 'string' || !partnerId.trim()) {
      res.status(400).json({ error: 'partnerId is required.' });
      return;
    }

    const index = applications.findIndex((item) => item.id === id);
    if (index === -1) {
      res.status(404).json({ error: 'Application not found.' });
      return;
    }

    const updated: LoanApplication = {
      ...applications[index],
      reviewStatus: status,
      decisionPartnerId: partnerId.trim(),
      decisionAt: new Date().toISOString(),
    };

    applications = applications.map((item) => (item.id === id ? updated : item));
    saveApplications(applications);

    res.json({ application: updated });
  });

  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Pravah Credit server running on http://0.0.0.0:${PORT}`);
  });
}

createApp();
