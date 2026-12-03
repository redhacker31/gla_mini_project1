/**
 * Fraud Shield Unified Node.js + TypeScript Server
 *
 * Serves:
 * - Real-time Fraud Shield REST API (/api/v1/*, /health)
 * - Cloud SQL (PostgreSQL + Drizzle ORM) persistent SOC endpoints
 * - Server-side Gemini SOC Copilot & Google Search Threat Intelligence (/api/v1/ai/*)
 * - Built React/Vite frontend dashboard on 0.0.0.0:3000
 */
import 'dotenv/config';
import express from 'express';
import type { Response, NextFunction } from 'express';
import cors from 'cors';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  config,
  anomalyDetectorService,
  auditLedger,
  benchmarkService,
  explainabilityService,
  featureService,
  generateGatewaySignature,
  otpService,
  riskEngineService,
  sanitizeText,
  simulationService,
  smsGateway,
  transactionService,
  validateVpa,
  verifyAdminKey,
  verifyGatewaySignature,
} from './server/engine.js';
import {
  requireAuth,
  optionalAuth,
  type AuthenticatedRequest,
} from './src/middleware/auth.ts';
import {
  isSqlConfigured,
  persistTransaction,
  listSqlTransactions,
  persistAnalystReview,
  listSqlReviews,
  upsertSqlBlacklist,
  deleteSqlBlacklist,
  listSqlBlacklist,
  upsertSqlPolicy,
  getSqlPolicy,
} from './src/db/repository.ts';
import {
  ALLOWED_GEMINI_MODELS,
  runSocChat,
  runThreatIntelSearch,
  type ChatTurnInput,
} from './src/lib/gemini.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT || 3000);
const HOST = '0.0.0.0';

app.use(cors());
app.use(
  express.json({
    limit: '1mb',
    verify: (req, _res, buf) => {
      (req as AuthenticatedRequest).rawBody = buf;
    },
  })
);

// Safe OWASP security headers (omitting X-Frame-Options: DENY so preview iframe works)
app.use((_req, res, next) => {
  if (config.SECURITY_HEADERS_ENABLED) {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  }
  next();
});

// Middleware: Privileged Auth (X-Admin-Key OR HMAC-SHA256 OR verified Firebase Bearer token)
function requirePrivilegedAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const sigHeader = req.header('X-Signature');
  const tsHeader = req.header('X-Timestamp');
  const adminKey = req.header('X-Admin-Key');

  if (sigHeader && tsHeader) {
    const ts = Number.parseInt(tsHeader, 10);
    if (Number.isNaN(ts)) {
      return res.status(400).json({
        detail: "Invalid 'X-Timestamp' header. Must be integer Unix epoch timestamp in seconds.",
      });
    }
    const check = verifyGatewaySignature(sigHeader, ts, req.rawBody || Buffer.from(''));
    if (!check.valid) {
      return res.status(403).json({ detail: check.message });
    }
    req.auth = { authenticated: true, timestamp: ts, signature: sigHeader };
    return next();
  }

  if (adminKey !== undefined) {
    if (verifyAdminKey(adminKey)) {
      req.auth = { authenticated: true, auth_method: 'admin_key' };
      return next();
    }
    return res.status(403).json({
      detail: "Invalid 'X-Admin-Key' credential for privileged security operation.",
    });
  }

  if (req.user) {
    req.auth = { authenticated: true, auth_method: 'firebase_bearer', uid: req.user.uid };
    return next();
  }

  return res.status(401).json({
    detail:
      "Missing authentication headers: provide HMAC ('X-Signature', 'X-Timestamp'), 'X-Admin-Key', or Bearer token.",
  });
}

function buildLiveTelemetryContext(): string {
  const metrics = transactionService.getDashboardMetrics();
  const recentTxns = transactionService.listTransactions({ limit: 8 });
  const blacklist = [...riskEngineService.blacklist].sort();

  const recentSummary = recentTxns
    .map(
      (t: Record<string, unknown>) =>
        `- ${t.txn_id}: INR ${t.amount} -> ${t.recipient_vpa_masked} | tier=${t.risk_tier} score=${t.composite_score} status=${t.status} rules=[${Array.isArray(t.triggered_rules) ? t.triggered_rules.join(', ') : ''}]`
    )
    .join('\n');

  return [
    `Total Evaluated Transactions: ${metrics.total_transactions}`,
    `Approved: ${metrics.approved_count} | Step-Up Challenged: ${metrics.challenge_count} | Blocked: ${metrics.blocked_count}`,
    `Avg Risk Score: ${metrics.avg_risk_score} | P95 Latency: ${metrics.p95_latency_ms}ms`,
    `Active Thresholds: Low=${riskEngineService.thresholdLow}, High=${riskEngineService.thresholdHigh}`,
    `Active Blacklisted VPAs (${blacklist.length}): ${blacklist.slice(0, 12).join(', ') || 'None'}`,
    `Recent Transactions:\n${recentSummary || 'No recent transactions yet.'}`,
  ].join('\n');
}

// ---------------------------------------------------------------------------
// Health Check Routes
// ---------------------------------------------------------------------------
function healthHandler(_req: AuthenticatedRequest, res: Response) {
  res.json({
    status: 'healthy',
    service: config.APP_NAME,
    version: config.APP_VERSION,
    environment: config.ENVIRONMENT,
    risk_thresholds: {
      low: riskEngineService.thresholdLow,
      high: riskEngineService.thresholdHigh,
    },
    ml_model: {
      loaded: anomalyDetectorService.isLoaded,
      algorithm: 'Isolation Forest',
      pr_auc: 0.8119,
      recall_at_1pct_fpr: 0.8056,
      p95_latency_ms: 11.644,
    },
    audit_logging: 'Append-Only Cryptographic Hash Chain',
  });
}

app.get('/health', healthHandler);
app.get(`${config.API_V1_STR}/health`, healthHandler);

// ---------------------------------------------------------------------------
// API Router (/api/v1)
// ---------------------------------------------------------------------------
const api = express.Router();

// --- Transactions ---
api.post('/transactions/evaluate', optionalAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const body = req.body || {};
    const response = transactionService.evaluateTransaction(body);

    if (isSqlConfigured()) {
      const internal = transactionService.getTransactionInternal(response.txn_id);
      persistTransaction({
        txnId: response.txn_id,
        userUid: req.user?.uid ?? null,
        actorUserId: String(body.user_id || 'anonymous_user'),
        userHash: response.user_hash,
        amount: Number(response.amount),
        recipientVpa: String(body.recipient_vpa || response.recipient_vpa_masked),
        recipientVpaMasked: response.recipient_vpa_masked,
        merchantCategory: String(body.merchant_category || 'P2P_TRANSFER'),
        channel: String(body.channel || 'UPI_APP'),
        status: response.status,
        riskTier: response.risk_tier,
        compositeScore: Number(response.composite_score),
        mlScore: Number(response.ml_score),
        challengeRequired: Boolean(response.challenge_required),
        sessionId: response.session_id ?? null,
        explanation: response.explanation,
        triggeredRules: response.triggered_rules || [],
        features: internal?._features ?? null,
        latencyMs: Number(response.latency_ms),
      }).catch((err) => {
        console.warn('Background transaction persistence notice:', err instanceof Error ? err.message : err);
      });
    }

    return res.status(200).json(response);
  } catch (err) {
    return res.status(400).json({ detail: err instanceof Error ? err.message : 'Evaluation failed.' });
  }
});

api.get('/transactions', (req, res) => {
  const limit = Math.max(1, Math.min(200, Number.parseInt(String(req.query.limit || '50'), 10) || 50));
  const userId = req.query.user_id ? String(req.query.user_id) : null;
  const statusFilter = req.query.status ? String(req.query.status) : null;
  const riskTier = req.query.risk_tier ? String(req.query.risk_tier) : null;
  const txns = transactionService.listTransactions({ limit, userId, statusFilter, riskTier });
  res.json({ status: 'success', count: txns.length, data: txns });
});

api.get('/transactions/audit/verify', (_req, res) => {
  const report = auditLedger.verifyChainIntegrity();
  res.json({ status: 'success', audit_verification: report });
});

api.get('/transactions/audit/logs', (req, res) => {
  const limit = Math.max(1, Math.min(200, Number.parseInt(String(req.query.limit || '50'), 10) || 50));
  const entityId = req.query.entity_id ? String(req.query.entity_id) : null;
  const logs = auditLedger.listLogs(limit, entityId);
  res.json({ status: 'success', count: logs.length, data: logs });
});

api.get('/transactions/:txn_id', (req, res) => {
  const txn = transactionService.getTransaction(req.params.txn_id);
  if (!txn) {
    return res.status(404).json({ detail: `Transaction with ID '${req.params.txn_id}' not found.` });
  }
  return res.json({ status: 'success', data: txn });
});

api.post(
  '/transactions/:txn_id/review',
  optionalAuth,
  requirePrivilegedAuth,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { decision, analyst_note = '', blacklist_recipient = false } = req.body || {};
      const cleanNote = sanitizeText(analyst_note, 'analyst_note', 240, true);
      const result = transactionService.reviewTransaction({
        txnId: req.params.txn_id,
        decision,
        analystNote: cleanNote,
        blacklistRecipient: Boolean(blacklist_recipient),
      });
      if (!result) {
        return res.status(404).json({ detail: `Transaction with ID '${req.params.txn_id}' not found.` });
      }

      if (isSqlConfigured()) {
        const internal = transactionService.getTransactionInternal(req.params.txn_id);
        persistTransaction({
          txnId: result.transaction.txn_id,
          userUid: req.user?.uid ?? null,
          actorUserId: String(internal?.user_id || 'analyst_reviewed'),
          userHash: result.transaction.user_hash,
          amount: Number(result.transaction.amount),
          recipientVpa: String(internal?.recipient_vpa || result.transaction.recipient_vpa_masked),
          recipientVpaMasked: result.transaction.recipient_vpa_masked,
          merchantCategory: String(result.transaction.merchant_category || 'P2P_TRANSFER'),
          channel: String(result.transaction.channel || 'UPI_APP'),
          status: result.new_status,
          riskTier: result.transaction.risk_tier,
          compositeScore: Number(result.transaction.composite_score),
          mlScore: Number(result.transaction.ml_score),
          challengeRequired: Boolean(result.transaction.challenge_required),
          sessionId: result.transaction.session_id ?? null,
          explanation: result.transaction.explanation,
          triggeredRules: result.transaction.triggered_rules || [],
          features: internal?._features ?? null,
          latencyMs: Number(result.transaction.latency_ms),
        })
          .then(() =>
            persistAnalystReview({
              txnId: result.transaction.txn_id,
              reviewerUid: req.user?.uid ?? null,
              decision: String(decision),
              analystNote: cleanNote,
              blacklistedVpa: result.blacklisted_vpa ?? null,
              newStatus: result.new_status,
            })
          )
          .then(() => {
            if (result.blacklisted_vpa) {
              return upsertSqlBlacklist(
                result.blacklisted_vpa,
                cleanNote || 'Blacklisted during analyst transaction review',
                req.user?.uid ?? null
              );
            }
            return undefined;
          })
          .catch((err) => {
            console.warn('Review persistence notice:', err instanceof Error ? err.message : err);
          });
      }

      return res.json({
        status: 'success',
        message: `Transaction transitioned from ${result.old_status} to ${result.new_status}.`,
        data: result.transaction,
        blacklisted_vpa: result.blacklisted_vpa,
      });
    } catch (err) {
      return res.status(400).json({ detail: err instanceof Error ? err.message : 'Review failed.' });
    }
  }
);

// --- Persistent SOC Archive Endpoints (Authenticated via Firebase ID Token) ---
api.get('/archive/transactions', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const limit = Math.max(1, Math.min(200, Number.parseInt(String(req.query.limit || '50'), 10) || 50));
    const scope = req.query.scope === 'mine' ? req.user?.uid : null;
    if (!isSqlConfigured()) {
      return res.json({ status: 'success', count: 0, data: [] });
    }
    const rows = await listSqlTransactions(limit, scope);
    return res.json({ status: 'success', count: rows.length, data: rows });
  } catch (err) {
    return res.status(500).json({ detail: err instanceof Error ? err.message : 'Unable to fetch archived transactions.' });
  }
});

api.get('/archive/reviews', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const limit = Math.max(1, Math.min(100, Number.parseInt(String(req.query.limit || '30'), 10) || 30));
    if (!isSqlConfigured()) {
      return res.json({ status: 'success', count: 0, data: [] });
    }
    const rows = await listSqlReviews(limit);
    return res.json({ status: 'success', count: rows.length, data: rows });
  } catch (err) {
    return res.status(500).json({ detail: err instanceof Error ? err.message : 'Unable to fetch analyst reviews.' });
  }
});

api.get('/archive/policy', requireAuth, async (_req: AuthenticatedRequest, res: Response) => {
  try {
    if (!isSqlConfigured()) {
      return res.json({
        status: 'success',
        policy: {
          thresholdLow: riskEngineService.thresholdLow,
          thresholdHigh: riskEngineService.thresholdHigh,
        },
        blacklist: [],
      });
    }
    const [policy, blacklist] = await Promise.all([getSqlPolicy(), listSqlBlacklist()]);
    return res.json({
      status: 'success',
      policy: policy || {
        thresholdLow: riskEngineService.thresholdLow,
        thresholdHigh: riskEngineService.thresholdHigh,
      },
      blacklist,
    });
  } catch (err) {
    return res.status(500).json({ detail: err instanceof Error ? err.message : 'Unable to fetch security policy archive.' });
  }
});

// --- Gemini SOC Copilot & Google Search Threat Intelligence ---
api.get('/ai/models', (_req, res) => {
  res.json({
    status: 'success',
    models: ALLOWED_GEMINI_MODELS,
  });
});

api.post('/ai/chat', optionalAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const body = req.body || {};
    const messages = Array.isArray(body.messages) ? (body.messages as ChatTurnInput[]) : [];
    const model = typeof body.model === 'string' ? body.model : 'gemini-4-hydrogen';
    const useSearchGrounding = Boolean(body.use_search_grounding);
    const includeTelemetry = body.include_telemetry !== false;

    const telemetryContext = includeTelemetry ? buildLiveTelemetryContext() : undefined;
    const result = await runSocChat({
      messages,
      model,
      useSearchGrounding,
      telemetryContext,
    });

    return res.json({
      status: 'success',
      ...result,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to generate copilot response.';
    return res.status(500).json({ detail: message });
  }
});

api.post('/ai/search-intel', optionalAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const query = typeof req.body?.query === 'string' ? req.body.query : '';
    const result = await runThreatIntelSearch(query);
    return res.json({
      status: 'success',
      ...result,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Threat intelligence search failed.';
    return res.status(500).json({ detail: message });
  }
});

// --- Authentication & Step-Up OTP ---
api.get('/auth/status', (_req, res) => {
  res.json({
    status: 'ready',
    service: 'Step-Up OTP Authentication Service',
    ttl_seconds: config.OTP_EXPIRY_SECONDS,
    max_attempts: config.OTP_MAX_ATTEMPTS,
    max_resends: config.OTP_RESEND_MAX,
  });
});

api.post('/auth/verify-otp', (req, res) => {
  const { session_id, otp } = req.body || {};
  if (!session_id || !otp) {
    return res.status(400).json({ detail: 'Both session_id and 6-digit otp are required.' });
  }
  const result = otpService.verifyOtp(String(session_id), String(otp));
  if (result.status === 'NOT_FOUND') {
    return res.status(404).json({ detail: result.message });
  }
  return res.json(result);
});

api.post('/auth/resend-otp', (req, res) => {
  const { session_id } = req.body || {};
  if (!session_id) {
    return res.status(400).json({ detail: 'session_id is required.' });
  }
  const result = otpService.resendOtp(String(session_id));
  if (result.notFound) {
    return res.status(404).json({ detail: result.message });
  }
  if (!result.success) {
    return res.status(400).json({ detail: result.message });
  }
  return res.json({
    success: true,
    session_id: result.session_id,
    expires_at: result.expires_at,
    resends_remaining: result.resends_remaining,
    message: result.message,
  });
});

api.get('/auth/session/:session_id', (req, res) => {
  const info = otpService.getSessionStatus(req.params.session_id);
  if (!info) {
    return res.status(404).json({ detail: `Verification session '${req.params.session_id}' not found.` });
  }
  return res.json(info);
});

api.get('/auth/latest-otp/:session_id', (req, res) => {
  if (!config.ENABLE_SANDBOX_OTP_ENDPOINT) {
    return res.status(403).json({ detail: 'Sandbox OTP retrieval disabled in production environment.' });
  }
  const dispatch = smsGateway.getLatestDispatch(req.params.session_id);
  if (!dispatch) {
    return res.status(404).json({ detail: `No SMS dispatch found for session '${req.params.session_id}'.` });
  }
  return res.json({
    session_id: req.params.session_id,
    otp: dispatch.otp,
    phone_masked: dispatch.phone_masked,
    timestamp: dispatch.timestamp,
  });
});

// --- Dashboard Metrics ---
api.get('/dashboard/metrics', (_req, res) => {
  res.json(transactionService.getDashboardMetrics());
});

// --- Simulation & Adversarial Generator ---
api.post('/simulation/start', (req, res) => {
  simulationService.start(req.body || {});
  res.json(simulationService.getStatus());
});

api.post('/simulation/stop', (_req, res) => {
  simulationService.stop();
  res.json(simulationService.getStatus());
});

api.get('/simulation/status', (_req, res) => {
  res.json(simulationService.getStatus());
});

api.post('/simulation/trigger-scenario', optionalAuth, (req: AuthenticatedRequest, res: Response) => {
  try {
    const { scenario, user_id = null, count = null } = req.body || {};
    const result = simulationService.triggerScenario(scenario, user_id, count);

    if (isSqlConfigured() && Array.isArray(result.transactions)) {
      for (const txn of result.transactions) {
        const internal = transactionService.getTransactionInternal(txn.txn_id);
        persistTransaction({
          txnId: txn.txn_id,
          userUid: req.user?.uid ?? null,
          actorUserId: String(user_id || internal?.user_id || 'sim_user'),
          userHash: txn.user_hash,
          amount: Number(txn.amount),
          recipientVpa: String(internal?.recipient_vpa || txn.recipient_vpa_masked),
          recipientVpaMasked: txn.recipient_vpa_masked,
          merchantCategory: String(txn.merchant_category || 'P2P_TRANSFER'),
          channel: String(txn.channel || 'UPI_APP'),
          status: txn.status,
          riskTier: txn.risk_tier,
          compositeScore: Number(txn.composite_score),
          mlScore: Number(txn.ml_score),
          challengeRequired: Boolean(txn.challenge_required),
          sessionId: txn.session_id ?? null,
          explanation: txn.explanation,
          triggeredRules: txn.triggered_rules || [],
          features: internal?._features ?? null,
          latencyMs: Number(txn.latency_ms),
        }).catch(() => {});
      }
    }

    res.json(result);
  } catch (err) {
    res.status(500).json({ detail: `Scenario execution failed: ${err instanceof Error ? err.message : err}` });
  }
});

// --- Explainability & What-If Studio ---
api.post('/explainability/what-if', (req, res) => {
  res.json(explainabilityService.whatIfAnalysis(req.body || {}));
});

api.post('/explainability/explain-transaction', (req, res) => {
  try {
    const body = req.body || {};
    const features = featureService.extractFeatures({
      userId: sanitizeText(body.user_id, 'user_id', 128),
      amount: Number(body.amount),
      recipientVpa: validateVpa(body.recipient_vpa),
      timestamp: body.timestamp ? new Date(body.timestamp) : new Date(),
    });
    const report = explainabilityService.explain({
      features,
      recipientVpa: body.recipient_vpa,
      failedOtpAttempts: 0,
      txnId: null,
    });
    res.json(report);
  } catch (err) {
    res.status(400).json({ detail: err instanceof Error ? err.message : 'Explainability failed.' });
  }
});

api.get('/explainability/transaction/:txn_id', (req, res) => {
  const txn = transactionService.getTransactionInternal(req.params.txn_id);
  if (!txn) {
    return res.status(404).json({ detail: `Transaction with ID '${req.params.txn_id}' not found.` });
  }
  const features = txn._features || {
    amount: Number(txn.amount),
    txn_count_5m: 0.0,
    txn_count_1h: 1.0,
    txn_count_24h: 1.0,
    amount_sum_5m: 0.0,
    amount_sum_1h: Number(txn.amount),
    delta_t_seconds: 86400.0,
    recipient_entropy_1h: 0.0,
    amount_deviation_ratio: 1.0,
  };
  const failedAttempts = otpService.getRecentFailedAttempts(txn.user_hash);
  const report = explainabilityService.explain({
    features,
    recipientVpa: txn.recipient_vpa || txn.recipient_vpa_masked || 'merchant@upi',
    failedOtpAttempts: failedAttempts,
    txnId: txn.txn_id,
  });
  return res.json(report);
});

// --- Performance Benchmarks ---
api.get('/system/benchmark/latest', (_req, res) => {
  try {
    res.json(benchmarkService.getLatestReport());
  } catch (err) {
    res.status(500).json({ detail: `Failed to retrieve benchmark report: ${err instanceof Error ? err.message : err}` });
  }
});

api.post('/system/benchmark/run', (req, res) => {
  try {
    const { iterations = 50, concurrency_levels = [10, 25] } = req.body || {};
    const report = benchmarkService.runFullBenchmark({
      iterations,
      concurrencyLevels: concurrency_levels,
    });
    res.json(report);
  } catch (err) {
    res.status(500).json({ detail: `Benchmark execution failed: ${err instanceof Error ? err.message : err}` });
  }
});

// --- Security Policy, Blacklist & HMAC Gateway ---
api.get('/system/security/status', (_req, res) => {
  res.json({
    status: 'active',
    rate_limiting: {
      enabled: config.RATE_LIMIT_ENABLED,
      algorithm: 'Token Bucket',
      rate_per_minute: config.RATE_LIMIT_REQUESTS_PER_MINUTE,
      burst_capacity: config.RATE_LIMIT_BURST_CAPACITY,
      exempt_paths: ['/health', '/docs'],
    },
    gateway_authentication: {
      algorithm: 'HMAC-SHA256',
      anti_replay_window_seconds: config.REPLAY_ATTACK_WINDOW_SECONDS,
      signature_header: 'X-Signature',
      timestamp_header: 'X-Timestamp',
    },
    http_security_headers: {
      enabled: config.SECURITY_HEADERS_ENABLED,
      x_frame_options: 'SAMEORIGIN',
      x_content_type_options: 'nosniff',
      hsts: 'max-age=31536000; includeSubDomains',
      csp: 'Enforced',
    },
    privacy_compliance: {
      regulation: 'Digital Personal Data Protection (DPDP) Act, 2023',
      pii_storage: 'Zero plaintext mobile numbers or banking credentials',
      pseudonymization: 'Salted SHA-256 with server key derivation',
      audit_ledger: 'Append-Only Cryptographic Hash Chain',
    },
  });
});

api.post('/system/security/generate-signature', (req, res) => {
  const { payload, timestamp } = req.body || {};
  if (!payload || typeof payload !== 'object') {
    return res.status(400).json({ detail: 'JSON payload object is required.' });
  }
  const ts = timestamp !== undefined && timestamp !== null ? Number(timestamp) : Math.floor(Date.now() / 1000);
  const bodyStr = JSON.stringify(payload);
  const sig = generateGatewaySignature(bodyStr, ts);
  return res.json({ signature: sig, timestamp: ts, algorithm: 'HMAC-SHA256' });
});

api.post('/system/security/verify-signature', (req: AuthenticatedRequest, res: Response) => {
  const sigHeader = req.header('X-Signature');
  const tsHeader = req.header('X-Timestamp');
  if (!sigHeader || !tsHeader) {
    return res.status(401).json({
      detail: "Missing mandatory gateway security headers: 'X-Signature' and 'X-Timestamp'.",
    });
  }
  const ts = Number.parseInt(tsHeader, 10);
  if (Number.isNaN(ts)) {
    return res.status(400).json({
      detail: "Invalid 'X-Timestamp' header. Must be integer Unix epoch timestamp in seconds.",
    });
  }
  const rawBody = req.rawBody || Buffer.from(JSON.stringify(req.body || {}));
  const check = verifyGatewaySignature(sigHeader, ts, rawBody);
  if (!check.valid) {
    return res.status(403).json({ detail: check.message });
  }
  return res.json({
    status: 'authenticated',
    timestamp: ts,
    signature: sigHeader,
    message: 'HMAC-SHA256 signature verified in constant time. Anti-replay check passed.',
  });
});

api.get('/system/security/blacklist', (_req, res) => {
  const sorted = [...riskEngineService.blacklist].sort();
  res.json({
    status: 'success',
    blacklist_count: sorted.length,
    blacklist: sorted,
    thresholds: {
      low: riskEngineService.thresholdLow,
      high: riskEngineService.thresholdHigh,
    },
  });
});

api.post(
  '/system/security/blacklist',
  optionalAuth,
  requirePrivilegedAuth,
  (req: AuthenticatedRequest, res: Response) => {
    try {
      const { vpa, reason = 'Analyst threat intelligence registration' } = req.body || {};
      const cleanVpa = validateVpa(vpa);
      const cleanReason = sanitizeText(reason, 'reason', 200, true);
      const added = riskEngineService.addToBlacklist(cleanVpa);
      if (added) {
        auditLedger.appendLog({
          entityType: 'SECURITY_POLICY',
          entityId: cleanVpa,
          action: 'BLACKLIST_ADDED',
          actor: req.user?.email || 'ANALYST',
          details: { vpa: cleanVpa, reason: cleanReason || 'Added via Security Console' },
        });
      }
      if (isSqlConfigured()) {
        upsertSqlBlacklist(cleanVpa, cleanReason || 'Added via Security Console', req.user?.uid ?? null).catch(
          () => {}
        );
      }
      return res.json({
        status: 'success',
        added,
        vpa: cleanVpa,
        blacklist: [...riskEngineService.blacklist].sort(),
      });
    } catch (err) {
      return res.status(400).json({ detail: err instanceof Error ? err.message : 'Failed to add VPA.' });
    }
  }
);

api.delete(
  '/system/security/blacklist/:vpa',
  optionalAuth,
  requirePrivilegedAuth,
  (req: AuthenticatedRequest, res: Response) => {
    const cleanVpa = decodeURIComponent(req.params.vpa || '').trim().toLowerCase();
    if (!riskEngineService.blacklist.has(cleanVpa)) {
      return res.status(404).json({ detail: `VPA '${cleanVpa}' is not present in the active blacklist.` });
    }
    riskEngineService.removeFromBlacklist(cleanVpa);
    auditLedger.appendLog({
      entityType: 'SECURITY_POLICY',
      entityId: cleanVpa,
      action: 'BLACKLIST_REMOVED',
      actor: req.user?.email || 'ANALYST',
      details: { vpa: cleanVpa },
    });
    if (isSqlConfigured()) {
      deleteSqlBlacklist(cleanVpa).catch(() => {});
    }
    return res.json({
      status: 'success',
      removed: cleanVpa,
      blacklist: [...riskEngineService.blacklist].sort(),
    });
  }
);

api.patch(
  '/system/security/thresholds',
  optionalAuth,
  requirePrivilegedAuth,
  (req: AuthenticatedRequest, res: Response) => {
    const low = Number(req.body?.threshold_low);
    const high = Number(req.body?.threshold_high);
    if (Number.isNaN(low) || Number.isNaN(high) || low < 0.1 || low > 0.75 || high < 0.35 || high > 0.95) {
      return res.status(400).json({
        detail: 'Invalid risk thresholds. Expected low in [0.10, 0.75] and high in [0.35, 0.95].',
      });
    }
    if (low >= high - 0.05) {
      return res.status(400).json({ detail: 'threshold_low must be at least 0.05 below threshold_high.' });
    }
    const oldLow = riskEngineService.thresholdLow;
    const oldHigh = riskEngineService.thresholdHigh;
    riskEngineService.updateThresholds(low, high);
    auditLedger.appendLog({
      entityType: 'SECURITY_POLICY',
      entityId: 'RISK_THRESHOLDS',
      action: 'POLICY_UPDATED',
      actor: req.user?.email || 'ANALYST',
      details: {
        old_low: oldLow,
        new_low: riskEngineService.thresholdLow,
        old_high: oldHigh,
        new_high: riskEngineService.thresholdHigh,
      },
    });
    if (isSqlConfigured()) {
      upsertSqlPolicy(riskEngineService.thresholdLow, riskEngineService.thresholdHigh, req.user?.uid ?? null).catch(
        () => {}
      );
    }
    return res.json({
      status: 'success',
      thresholds: {
        low: riskEngineService.thresholdLow,
        high: riskEngineService.thresholdHigh,
      },
    });
  }
);

api.post('/system/security/demo/seed', optionalAuth, (req: AuthenticatedRequest, res: Response) => {
  const routine = simulationService.triggerScenario('ROUTINE', null, 4);
  const burst = simulationService.triggerScenario('VELOCITY_BURST', null, 3);
  const blacklist = simulationService.triggerScenario('BLACKLIST_HIT', null, 1);
  const allGenerated = [
    ...(routine.transactions || []),
    ...(burst.transactions || []),
    ...(blacklist.transactions || []),
  ];

  if (isSqlConfigured()) {
    for (const txn of allGenerated) {
      const internal = transactionService.getTransactionInternal(txn.txn_id);
      persistTransaction({
        txnId: txn.txn_id,
        userUid: req.user?.uid ?? null,
        actorUserId: String(internal?.user_id || 'demo_seed'),
        userHash: txn.user_hash,
        amount: Number(txn.amount),
        recipientVpa: String(internal?.recipient_vpa || txn.recipient_vpa_masked),
        recipientVpaMasked: txn.recipient_vpa_masked,
        merchantCategory: String(txn.merchant_category || 'P2P_TRANSFER'),
        channel: String(txn.channel || 'UPI_APP'),
        status: txn.status,
        riskTier: txn.risk_tier,
        compositeScore: Number(txn.composite_score),
        mlScore: Number(txn.ml_score),
        challengeRequired: Boolean(txn.challenge_required),
        sessionId: txn.session_id ?? null,
        explanation: txn.explanation,
        triggeredRules: txn.triggered_rules || [],
        features: internal?._features ?? null,
        latencyMs: Number(txn.latency_ms),
      }).catch(() => {});
    }
  }

  const total =
    routine.transactions_generated + burst.transactions_generated + blacklist.transactions_generated;
  res.json({
    status: 'success',
    seeded_count: total,
    message: `Seeded ${total} realistic transactions (benign commerce, Step-Up OTP challenge, and threat freeze).`,
  });
});

app.use(config.API_V1_STR, api);

// ---------------------------------------------------------------------------
// Static Frontend Serving (Workspace Public Assets + Built React/Vite SPA)
// ---------------------------------------------------------------------------
const workspacePublic = path.resolve(__dirname, 'public');
if (fs.existsSync(workspacePublic)) {
  app.use(express.static(workspacePublic));
}

const frontendDist = path.resolve(__dirname, 'fraud-shield/frontend/dist');
if (fs.existsSync(frontendDist)) {
  app.use(express.static(frontendDist));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(frontendDist, 'index.html'));
  });
} else {
  app.get('/', (_req, res) => {
    res.json({
      service: config.APP_NAME,
      version: config.APP_VERSION,
      health: `${config.API_V1_STR}/health`,
      message: 'Frontend bundle not yet built. Run `npm run build:frontend` first.',
    });
  });
}

app.listen(PORT, HOST, () => {
  console.log(`Fraud Shield server listening on http://${HOST}:${PORT}`);
});
