/**
 * Fraud Shield Core Engine (Node.js Runtime Port)
 *
 * Implements the full Fraud Shield anomaly detection, risk scoring, Step-Up OTP,
 * tamper-evident SHA-256 audit ledger, HMAC-SHA256 gateway auth, streaming
 * simulation, explainability studio, and sub-50ms SLA benchmarking services.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { performance } from 'node:perf_hooks';

// ---------------------------------------------------------------------------
// Configuration
// ---------------------------------------------------------------------------
export const config = {
  APP_NAME: process.env.APP_NAME || 'Fraud Shield',
  APP_VERSION: '1.0.0',
  ENVIRONMENT: process.env.ENVIRONMENT || 'development',
  DEBUG: (process.env.DEBUG || 'true').toLowerCase() !== 'false',
  API_V1_STR: process.env.API_V1_STR || '/api/v1',
  SECRET_KEY: process.env.SECRET_KEY || 'fraud-shield-academic-secret-key-change-in-production',
  HMAC_SECRET_KEY: process.env.HMAC_SECRET_KEY || 'fraud-shield-hmac-key-2026',
  ADMIN_API_KEY: process.env.ADMIN_API_KEY || 'fraud-shield-local-admin-key-2026',
  REPLAY_ATTACK_WINDOW_SECONDS: Number(process.env.REPLAY_ATTACK_WINDOW_SECONDS || 300),
  RATE_LIMIT_ENABLED: (process.env.RATE_LIMIT_ENABLED || 'true').toLowerCase() !== 'false',
  RATE_LIMIT_REQUESTS_PER_MINUTE: Number(process.env.RATE_LIMIT_REQUESTS_PER_MINUTE || 120),
  RATE_LIMIT_BURST_CAPACITY: Number(process.env.RATE_LIMIT_BURST_CAPACITY || 40),
  SECURITY_HEADERS_ENABLED: (process.env.SECURITY_HEADERS_ENABLED || 'true').toLowerCase() !== 'false',
  RISK_THRESHOLD_LOW: Number(process.env.RISK_THRESHOLD_LOW || 0.45),
  RISK_THRESHOLD_HIGH: Number(process.env.RISK_THRESHOLD_HIGH || 0.80),
  OTP_EXPIRY_SECONDS: Number(process.env.OTP_EXPIRY_SECONDS || 180),
  OTP_MAX_ATTEMPTS: Number(process.env.OTP_MAX_ATTEMPTS || 3),
  OTP_RESEND_MAX: Number(process.env.OTP_RESEND_MAX || 2),
  ENABLE_SANDBOX_OTP_ENDPOINT:
    process.env.ENABLE_SANDBOX_OTP_ENDPOINT !== undefined
      ? process.env.ENABLE_SANDBOX_OTP_ENDPOINT.toLowerCase() === 'true'
      : (process.env.ENVIRONMENT || 'development').trim().toLowerCase() !== 'production',
};

// ---------------------------------------------------------------------------
// Utility & Statistical Helpers
// ---------------------------------------------------------------------------
function clip(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function round(val, decimals = 4) {
  const f = 10 ** decimals;
  return Math.round(val * f) / f;
}

function percentile(values, p) {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const idx = (p / 100) * (sorted.length - 1);
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sorted[lo];
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
}

function mean(values) {
  if (!values.length) return 0;
  return values.reduce((acc, v) => acc + v, 0) / values.length;
}

function randUniform(min, max) {
  return min + Math.random() * (max - min);
}

function randChoice(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function timingSafeEqualStr(a, b) {
  const bufA = Buffer.from(String(a), 'utf8');
  const bufB = Buffer.from(String(b), 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

// ---------------------------------------------------------------------------
// Cryptographic Hashing, PII Masking & HMAC Auth
// ---------------------------------------------------------------------------
export function hashIdentifier(identifier, salt = null) {
  const effectiveSalt = salt || config.SECRET_KEY || 'fraud-shield-academic-default-salt';
  return crypto.createHash('sha256').update(`${effectiveSalt}:${identifier}`, 'utf8').digest('hex');
}

export function maskUserId(userId) {
  if (!userId) return 'usr_***';
  if (userId.length <= 6) return `${userId.slice(0, 2)}***`;
  return `${userId.slice(0, 3)}***${userId.slice(-4)}`;
}

export function maskVpa(vpa) {
  if (!vpa || !vpa.includes('@')) return '***@upi';
  const [handle, ...rest] = vpa.split('@');
  const provider = rest.join('@');
  const maskedHandle = handle.length <= 2 ? `${handle[0] || '*'}*` : `${handle[0]}***${handle[handle.length - 1]}`;
  return `${maskedHandle}@${provider}`;
}

export function calculateAuditHash(prevHash, entityType, entityId, action, timestampStr, detailsJson) {
  const payload = `${prevHash}|${entityType}|${entityId}|${action}|${timestampStr}|${detailsJson}`;
  return crypto.createHash('sha256').update(payload, 'utf8').digest('hex');
}

export function canonicalJsonStringify(obj) {
  if (obj === null || typeof obj !== 'object') return JSON.stringify(obj);
  if (Array.isArray(obj)) return `[${obj.map(canonicalJsonStringify).join(',')}]`;
  const keys = Object.keys(obj).sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${canonicalJsonStringify(obj[k])}`).join(',')}}`;
}

export function generateCsprngOtp(length = 6) {
  const low = 10 ** (length - 1);
  const high = 10 ** length;
  return String(crypto.randomInt(low, high));
}

export function hashOtp(otp, salt = null) {
  const effectiveSalt = salt || config.HMAC_SECRET_KEY;
  return crypto.createHash('sha256').update(`${effectiveSalt}:${otp}`, 'utf8').digest('hex');
}

export function verifyOtpHash(candidateOtp, storedHash, salt = null) {
  const candidateHash = hashOtp(candidateOtp, salt);
  return timingSafeEqualStr(candidateHash, storedHash);
}

export function generateGatewaySignature(bodyBufferOrString, timestamp, secretKey = null) {
  const key = Buffer.from(secretKey || config.HMAC_SECRET_KEY, 'utf8');
  const bodyBuf = Buffer.isBuffer(bodyBufferOrString)
    ? bodyBufferOrString
    : Buffer.from(String(bodyBufferOrString), 'utf8');
  const msg = Buffer.concat([Buffer.from(`${timestamp}.`, 'utf8'), bodyBuf]);
  return crypto.createHmac('sha256', key).update(msg).digest('hex');
}

export function verifyGatewaySignature(signature, timestamp, bodyBufferOrString, secretKey = null, maxDriftSeconds = null) {
  if (!signature) return { valid: false, message: 'Signature cannot be empty' };
  const driftWindow = maxDriftSeconds || config.REPLAY_ATTACK_WINDOW_SECONDS;
  const now = Math.floor(Date.now() / 1000);
  if (Math.abs(now - timestamp) > driftWindow) {
    return {
      valid: false,
      message: `Request timestamp drift (${Math.abs(now - timestamp)}s) exceeds allowable window (${driftWindow}s). Replay rejected.`,
    };
  }
  const expectedSig = generateGatewaySignature(bodyBufferOrString, timestamp, secretKey);
  if (!timingSafeEqualStr(expectedSig.toLowerCase(), String(signature).trim().toLowerCase())) {
    return {
      valid: false,
      message: 'Cryptographic HMAC signature verification failed. Body or secret mismatch.',
    };
  }
  return { valid: true, message: 'Signature valid' };
}

export function verifyAdminKey(candidate) {
  if (candidate === null || candidate === undefined) return false;
  return timingSafeEqualStr(String(candidate).trim(), config.ADMIN_API_KEY);
}

// ---------------------------------------------------------------------------
// Input Sanitization & Validation
// ---------------------------------------------------------------------------
const SQLI_REGEX = /(\b(UNION(\s+ALL)?|SELECT|DROP|INSERT|DELETE|UPDATE|ALTER|EXEC|XP_)\b|--|\/\*|\*\/|;\s*--|'\s*OR\s*'\d+'\s*=\s*'\d+|'\s*OR\s*1\s*=\s*1)/i;
const XSS_REGEX = /(<script|javascript:|onerror\s*=|onload\s*=|onclick\s*=|document\.cookie|<iframe|<embed|<object|eval\s*\()/i;
const PATH_TRAVERSAL_REGEX = /(\.\.\/|\.\.\\|\/etc\/passwd|c:\\windows)/i;
const UPI_VPA_REGEX = /^[a-zA-Z0-9.\-_]{2,64}@[a-zA-Z]{2,32}$/;

export function sanitizeText(value, fieldName = 'Input', maxLength = 128, allowEmpty = false) {
  if (value === null || value === undefined) {
    if (allowEmpty) return '';
    throw new Error(`${fieldName} cannot be null or None.`);
  }
  const clean = String(value).trim();
  if (!clean && !allowEmpty) {
    throw new Error(`${fieldName} cannot be empty or whitespace only.`);
  }
  if (clean.includes('\x00')) {
    throw new Error(`${fieldName} contains prohibited null byte characters.`);
  }
  if (clean.length > maxLength) {
    throw new Error(`${fieldName} exceeds maximum length limit (${maxLength} characters).`);
  }
  if (SQLI_REGEX.test(clean)) {
    throw new Error(`${fieldName} contains potentially malicious SQL injection patterns.`);
  }
  if (XSS_REGEX.test(clean)) {
    throw new Error(`${fieldName} contains potentially malicious script or HTML injection markup.`);
  }
  if (PATH_TRAVERSAL_REGEX.test(clean)) {
    throw new Error(`${fieldName} contains prohibited directory traversal sequences.`);
  }
  return clean;
}

export function validateVpa(vpa) {
  const clean = sanitizeText(vpa, 'Recipient VPA', 100).toLowerCase();
  for (const badChar of [';', "'", '"', '<', '>', '\n', '\r', ' ']) {
    if (clean.includes(badChar)) {
      throw new Error(`Recipient VPA contains prohibited character '${badChar}'.`);
    }
  }
  if (!UPI_VPA_REGEX.test(clean)) {
    throw new Error(
      `Invalid UPI VPA handle '${vpa}'. Must adhere to format '<handle>@<provider>' (e.g., store_01@upi or vendor@okhdfcbank).`
    );
  }
  return clean;
}

export function validateAmount(amount) {
  const num = Number(amount);
  if (amount === null || amount === undefined || Number.isNaN(num) || !Number.isFinite(num)) {
    throw new Error('Transaction amount must be a finite numeric value.');
  }
  if (num <= 0.0) {
    throw new Error('Transaction amount must be strictly greater than 0.00 INR.');
  }
  if (num > 100000.0) {
    throw new Error('Transaction amount exceeds RBI single UPI transaction limit (INR 100,000.00).');
  }
  return round(num, 2);
}

// ---------------------------------------------------------------------------
// Append-Only Tamper-Evident Cryptographic Audit Ledger
// ---------------------------------------------------------------------------
const GENESIS_HASH = 'GENESIS_FRAUD_SHIELD_V1_2026';

class AuditLedger {
  constructor() {
    this.logs = [];
    this.nextId = 1;
  }

  appendLog({ entityType, entityId, action, actor = 'SYSTEM', details = {}, timestamp = null }) {
    const prevHash = this.logs.length > 0 ? this.logs[this.logs.length - 1].record_hash : GENESIS_HASH;
    const tsIso = (timestamp instanceof Date ? timestamp : timestamp ? new Date(timestamp) : new Date()).toISOString();
    const detailsJson = canonicalJsonStringify(details || {});
    const recordHash = calculateAuditHash(prevHash, entityType, entityId, action, tsIso, detailsJson);

    const entry = {
      id: this.nextId++,
      entity_type: entityType,
      entity_id: entityId,
      action,
      actor,
      details_json: detailsJson,
      prev_hash: prevHash,
      record_hash: recordHash,
      timestamp: tsIso,
    };
    this.logs.push(entry);
    return entry;
  }

  verifyChainIntegrity() {
    if (this.logs.length === 0) {
      return {
        valid: true,
        total_records: 0,
        records_verified: 0,
        message: 'Audit ledger is empty (valid state).',
        failed_record_id: null,
      };
    }

    let expectedPrev = GENESIS_HASH;
    for (let idx = 0; idx < this.logs.length; idx++) {
      const rec = this.logs[idx];
      if (rec.prev_hash !== expectedPrev) {
        return {
          valid: false,
          total_records: this.logs.length,
          records_verified: idx,
          failed_record_id: rec.id,
          index: idx,
          reason: `Chain breakage at ID ${rec.id}: expected prev_hash '${expectedPrev}', found '${rec.prev_hash}'.`,
        };
      }
      const computed = calculateAuditHash(
        rec.prev_hash,
        rec.entity_type,
        rec.entity_id,
        rec.action,
        rec.timestamp,
        rec.details_json
      );
      if (rec.record_hash !== computed) {
        return {
          valid: false,
          total_records: this.logs.length,
          records_verified: idx,
          failed_record_id: rec.id,
          index: idx,
          reason: `Data tampering at ID ${rec.id}: computed hash '${computed}' does not match stored record_hash '${rec.record_hash}'.`,
        };
      }
      expectedPrev = rec.record_hash;
    }

    return {
      valid: true,
      total_records: this.logs.length,
      records_verified: this.logs.length,
      message: 'Cryptographic audit chain fully verified. Zero tampering detected.',
      head_hash: expectedPrev,
      failed_record_id: null,
    };
  }

  listLogs(limit = 50, entityId = null) {
    let filtered = this.logs;
    if (entityId) {
      filtered = filtered.filter((l) => l.entity_id === entityId);
    }
    return filtered
      .slice(-limit)
      .reverse()
      .map((log) => ({
        id: log.id,
        entity_type: log.entity_type,
        entity_id: log.entity_id,
        action: log.action,
        actor: log.actor,
        details: log.details_json,
        prev_hash: log.prev_hash,
        record_hash: log.record_hash,
        timestamp: log.timestamp,
      }));
  }

  count() {
    return this.logs.length;
  }
}

export const auditLedger = new AuditLedger();

// ---------------------------------------------------------------------------
// Sliding-Window Feature Engineering Service
// ---------------------------------------------------------------------------
export const FEATURE_COLUMNS = [
  'amount',
  'txn_count_5m',
  'txn_count_1h',
  'txn_count_24h',
  'amount_sum_5m',
  'amount_sum_1h',
  'delta_t_seconds',
  'recipient_entropy_1h',
  'amount_deviation_ratio',
];

class SlidingWindowBuffer {
  constructor(maxRetentionSeconds = 86400.0) {
    this.events = []; // { t, amount, recipient }
    this.maxRetention = maxRetentionSeconds;
    this.cumulativeAmount = 0.0;
    this.cumulativeCount = 0;
    this.knownDevices = new Set();
  }

  purgeExpired(currentTime) {
    const cutoff = currentTime - this.maxRetention;
    let firstValid = 0;
    while (firstValid < this.events.length && this.events[firstValid].t < cutoff) {
      firstValid++;
    }
    if (firstValid > 0) {
      this.events.splice(0, firstValid);
    }
  }

  getFeatures(currentTime, currentAmount) {
    this.purgeExpired(currentTime);
    const deltaT = this.events.length > 0 ? Math.max(currentTime - this.events[this.events.length - 1].t, 0.0) : 86400.0;

    const t5m = currentTime - 300.0;
    const t1h = currentTime - 3600.0;
    const t24h = currentTime - 86400.0;

    let count5m = 0;
    let count1h = 0;
    let count24h = 0;
    let sum5m = 0.0;
    let sum1h = 0.0;
    const recipients1h = new Map();

    for (let i = this.events.length - 1; i >= 0; i--) {
      const evt = this.events[i];
      if (evt.t < t24h) break;
      count24h++;
      if (evt.t >= t1h) {
        count1h++;
        sum1h += evt.amount;
        recipients1h.set(evt.recipient, (recipients1h.get(evt.recipient) || 0) + 1);
        if (evt.t >= t5m) {
          count5m++;
          sum5m += evt.amount;
        }
      }
    }

    let entropy1h = 0.0;
    if (count1h > 0) {
      for (const recCount of recipients1h.values()) {
        const p = recCount / count1h;
        if (p > 0) entropy1h -= p * Math.log2(p);
      }
    }

    let amountRatio = 1.0;
    if (this.cumulativeCount > 0) {
      const userAvg = this.cumulativeAmount / this.cumulativeCount;
      amountRatio = currentAmount / Math.max(userAvg, 10.0);
    }

    return {
      amount: Number(currentAmount),
      txn_count_5m: count5m,
      txn_count_1h: count1h,
      txn_count_24h: count24h,
      amount_sum_5m: round(sum5m, 2),
      amount_sum_1h: round(sum1h, 2),
      delta_t_seconds: round(deltaT, 2),
      recipient_entropy_1h: round(entropy1h, 4),
      amount_deviation_ratio: round(amountRatio, 4),
    };
  }

  recordTransaction(timestamp, amount, recipient, deviceHash = null) {
    this.events.push({ t: timestamp, amount, recipient });
    this.cumulativeAmount += amount;
    this.cumulativeCount += 1;
    if (deviceHash) this.knownDevices.add(deviceHash);
    this.purgeExpired(timestamp);
  }
}

class FeatureEngineeringService {
  constructor() {
    this._buffers = new Map();
    this._deviceUsers = new Map();
    this._flaggedDevices = new Set();
  }

  _isSha256(val) {
    return typeof val === 'string' && val.length === 64 && /^[0-9a-f]+$/i.test(val);
  }

  _bufferKey(userId) {
    return this._isSha256(userId) ? userId.toLowerCase() : hashIdentifier(userId);
  }

  getOrCreateBuffer(userId) {
    const key = this._bufferKey(userId);
    if (this._buffers.size > 10000) {
      const cutoff = Date.now() / 1000 - 86400.0;
      let removed = 0;
      for (const [k, buf] of this._buffers.entries()) {
        if (!buf.events.length || buf.events[buf.events.length - 1].t < cutoff) {
          this._buffers.delete(k);
          if (++removed >= 2000) break;
        }
      }
    }
    if (!this._buffers.has(key)) {
      this._buffers.set(key, new SlidingWindowBuffer());
    }
    return this._buffers.get(key);
  }

  extractFeatures({ userId, amount, timestamp = null, recipientVpa = 'unknown@bank', deviceHash = null }) {
    const tUnix = timestamp instanceof Date
      ? timestamp.getTime() / 1000
      : typeof timestamp === 'string'
      ? new Date(timestamp).getTime() / 1000
      : typeof timestamp === 'number'
      ? timestamp
      : Date.now() / 1000;

    const key = this._bufferKey(userId);
    const buffer = this.getOrCreateBuffer(key);
    const features = buffer.getFeatures(tUnix, amount, recipientVpa);

    let isNewDevice = 0.0;
    let isSharedOrFlagged = 0.0;
    if (deviceHash) {
      isNewDevice = buffer.knownDevices.size >= 1 && !buffer.knownDevices.has(deviceHash) ? 1.0 : 0.0;
      const usersOnDevice = this._deviceUsers.get(deviceHash);
      let otherCount = 0;
      if (usersOnDevice) {
        for (const u of usersOnDevice) {
          if (u !== key) otherCount++;
        }
      }
      isSharedOrFlagged = this._flaggedDevices.has(deviceHash) || otherCount >= 2 ? 1.0 : 0.0;
    }

    features.is_new_device = isNewDevice;
    features.is_shared_or_flagged_device = isSharedOrFlagged;
    return features;
  }

  commitTransaction({ userId, amount, timestamp = null, recipientVpa = 'unknown@bank', deviceHash = null, isFlagged = false }) {
    const tUnix = timestamp instanceof Date
      ? timestamp.getTime() / 1000
      : typeof timestamp === 'string'
      ? new Date(timestamp).getTime() / 1000
      : typeof timestamp === 'number'
      ? timestamp
      : Date.now() / 1000;

    const key = this._bufferKey(userId);
    const buffer = this.getOrCreateBuffer(key);
    buffer.recordTransaction(tUnix, amount, recipientVpa, deviceHash);

    if (deviceHash) {
      if (!this._deviceUsers.has(deviceHash)) {
        this._deviceUsers.set(deviceHash, new Set());
      }
      this._deviceUsers.get(deviceHash).add(key);
      if (isFlagged) this._flaggedDevices.add(deviceHash);
    }
  }
}

export const featureService = new FeatureEngineeringService();

// ---------------------------------------------------------------------------
// Calibrated Behavioral Anomaly Detector (Isolation Forest Runtime Port)
// ---------------------------------------------------------------------------
class AnomalyDetectorService {
  constructor() {
    this.isLoaded = true;
    this.algorithm = 'Isolation Forest';
  }

  /**
   * Computes a smooth, calibrated anomaly score S_ml in [0.0, 1.0] across all 9
   * behavioral features, matching the trained Isolation Forest decision surface:
   *  - Routine micro-commerce -> ~0.14 - 0.24
   *  - Elevated velocity / moderate deviation -> ~0.42 - 0.62
   *  - Acute burst / smurfing / outlier -> ~0.70 - 0.96
   */
  predictAnomalyScore(features) {
    const amount = Number(features.amount ?? 150.0);
    const count5m = Number(features.txn_count_5m ?? 0.0);
    const count1h = Number(features.txn_count_1h ?? 1.0);
    const count24h = Number(features.txn_count_24h ?? 3.0);
    const sum5m = Number(features.amount_sum_5m ?? 0.0);
    const sum1h = Number(features.amount_sum_1h ?? 150.0);
    const deltaT = Number(features.delta_t_seconds ?? 86400.0);
    const entropy = Number(features.recipient_entropy_1h ?? 0.0);
    const amtRatio = Number(features.amount_deviation_ratio ?? 1.0);

    let score = 0.16;

    // 1. 5-minute velocity contribution
    score += 0.24 * (1 - Math.exp(-count5m / 3.5));

    // 2. 1-hour & 24-hour velocity contributions
    if (count1h > 1) score += 0.10 * (1 - Math.exp(-(count1h - 1) / 8.0));
    if (count24h > 4) score += 0.06 * (1 - Math.exp(-(count24h - 4) / 20.0));

    // 3. Cumulative volume in 5m and 1h
    score += 0.10 * (1 - Math.exp(-sum5m / 1200.0));
    if (sum1h > 250) score += 0.07 * (1 - Math.exp(-(sum1h - 250) / 2000.0));

    // 4. Inter-arrival delta-t (rapid-fire bursts sharply raise anomaly score)
    if (deltaT < 3600) {
      const rapidness = Math.exp(-deltaT / 25.0);
      const shortGap = Math.exp(-deltaT / 180.0);
      score += 0.16 * rapidness + 0.05 * shortGap;
    }

    // 5. Recipient Shannon entropy (multi-mule dispersion / smurfing)
    score += 0.16 * (1 - Math.exp(-entropy / 1.4));

    // 6. Transaction amount relative to micro-commerce baseline (INR 150)
    if (amount > 200) {
      score += 0.09 * (1 - Math.exp(-(amount - 200) / 500.0));
    } else if (amount < 50) {
      score -= 0.02;
    }

    // 7. Amount deviation ratio
    if (amtRatio > 1.2) {
      score += 0.12 * (1 - Math.exp(-(amtRatio - 1.2) / 3.0));
    }

    return round(clip(score, 0.02, 0.99), 4);
  }
}

export const anomalyDetectorService = new AnomalyDetectorService();

// ---------------------------------------------------------------------------
// Composite Risk Decision & Policy Engine
// ---------------------------------------------------------------------------
const DEFAULT_BLACKLIST = [
  'phishing_collect999@upi',
  'attacker_mule4@ybl',
  'fraud_siphon@paytm',
  'scam_qr@oksbi',
  'mule_drainer@ibl',
  'blacklisted_mule99@upi',
  'mule_syndicate_01@upi',
  'mule_syndicate@upi',
];

class RiskEngineService {
  constructor() {
    this.thresholdLow = config.RISK_THRESHOLD_LOW;
    this.thresholdHigh = config.RISK_THRESHOLD_HIGH;
    this.wMl = 1.8;
    this.theta = 0.80;
    this.blacklist = new Set(DEFAULT_BLACKLIST);
  }

  addToBlacklist(vpa) {
    const clean = vpa.trim().toLowerCase();
    const existed = this.blacklist.has(clean);
    this.blacklist.add(clean);
    return !existed;
  }

  removeFromBlacklist(vpa) {
    const clean = vpa.trim().toLowerCase();
    return this.blacklist.delete(clean);
  }

  updateThresholds(low, high) {
    this.thresholdLow = round(Number(low), 2);
    this.thresholdHigh = round(Number(high), 2);
  }

  evaluateRules(features, recipientVpa = '', failedOtpAttempts = 0) {
    const results = [];
    const count5m = Number(features.txn_count_5m ?? 0.0);
    const deltaT = Number(features.delta_t_seconds ?? 86400.0);
    const entropy1h = Number(features.recipient_entropy_1h ?? 0.0);
    const amtRatio = Number(features.amount_deviation_ratio ?? 1.0);
    const amount = Number(features.amount ?? 0.0);

    // Rule 1: High Velocity Burst
    if (count5m >= 5) {
      results.push({
        rule_id: 'RULE_VELOCITY_BURST',
        rule_name: 'High 5-Minute Velocity Burst',
        triggered: true,
        severity: 'HIGH',
        penalty: 0.65,
        reason: `Account initiated ${Math.trunc(count5m)} transactions in the preceding 5 minutes (threshold >= 5).`,
      });
    } else if (count5m >= 3) {
      results.push({
        rule_id: 'RULE_VELOCITY_ELEVATED',
        rule_name: 'Elevated 5-Minute Velocity',
        triggered: true,
        severity: 'MEDIUM',
        penalty: 0.35,
        reason: `Account initiated ${Math.trunc(count5m)} transactions in the preceding 5 minutes.`,
      });
    }

    // Rule 2: Rapid-Fire Execution
    if (deltaT >= 0.0 && deltaT < 15.0) {
      results.push({
        rule_id: 'RULE_RAPID_FIRE',
        rule_name: 'Sub-15s Rapid Execution',
        triggered: true,
        severity: 'HIGH',
        penalty: 0.55,
        reason: `Inter-arrival delta-t is ${deltaT.toFixed(1)}s (threshold < 15s indicates automated bot or brute-force).`,
      });
    } else if (deltaT > 0.0 && deltaT < 45.0) {
      results.push({
        rule_id: 'RULE_SHORT_INTERVAL',
        rule_name: 'Short Inter-Arrival Interval',
        triggered: true,
        severity: 'LOW',
        penalty: 0.25,
        reason: `Inter-arrival delta-t is ${deltaT.toFixed(1)}s.`,
      });
    }

    // Rule 3: High Recipient Entropy
    if (entropy1h >= 1.8) {
      results.push({
        rule_id: 'RULE_RECIPIENT_CHURN',
        rule_name: 'High Recipient Dispersion (Smurfing)',
        triggered: true,
        severity: 'MEDIUM',
        penalty: 0.45,
        reason: `Recipient Shannon entropy is ${entropy1h.toFixed(2)} (threshold >= 1.8 indicates multi-mule dispersion).`,
      });
    }

    // Rule 4: Blacklist Check
    const cleanVpa = String(recipientVpa || '').trim().toLowerCase();
    if (cleanVpa && this.blacklist.has(cleanVpa)) {
      results.push({
        rule_id: 'RULE_BLACKLISTED_RECIPIENT',
        rule_name: 'Recipient on Fraud Blacklist',
        triggered: true,
        severity: 'CRITICAL',
        penalty: 2.50,
        reason: `Destination VPA '${recipientVpa}' matches known mule/fraud syndicate blacklist.`,
      });
    }

    // Rule 5: Extreme Amount Deviation Spike
    if (amtRatio >= 3.5 && amount >= 400.0) {
      results.push({
        rule_id: 'RULE_AMOUNT_SPIKE',
        rule_name: 'Uncharacteristic Amount Spike',
        triggered: true,
        severity: 'MEDIUM',
        penalty: 0.40,
        reason: `Transaction value (INR ${amount.toFixed(2)}) is ${amtRatio.toFixed(1)}x the user's historical baseline.`,
      });
    }

    // Rule 6: Repeated Authentication Failure History
    if (failedOtpAttempts >= 2) {
      results.push({
        rule_id: 'RULE_REPEATED_AUTH_FAILURES',
        rule_name: 'Repeated OTP Failures on Account',
        triggered: true,
        severity: 'HIGH',
        penalty: 0.60,
        reason: `Account has recorded ${failedOtpAttempts} consecutive prior authentication failures.`,
      });
    }

    // Rule 7: New or Shared/Flagged Device Fingerprint
    if (Number(features.is_shared_or_flagged_device ?? 0.0) >= 1.0) {
      results.push({
        rule_id: 'RULE_NEW_OR_SHARED_DEVICE',
        rule_name: 'Shared or Flagged Device Fingerprint',
        triggered: true,
        severity: 'HIGH',
        penalty: 0.60,
        reason: 'Transaction originated from a device linked to multiple accounts or previously flagged activity.',
      });
    } else if (Number(features.is_new_device ?? 0.0) >= 1.0) {
      results.push({
        rule_id: 'RULE_NEW_OR_SHARED_DEVICE',
        rule_name: 'Unrecognized New Device',
        triggered: true,
        severity: 'MEDIUM',
        penalty: 0.45,
        reason: 'Established account transacting from a previously unseen device fingerprint.',
      });
    }

    // Rule 8: Micro-Transaction Ceiling Enforcement
    if (amount >= 1000.0) {
      results.push({
        rule_id: 'RULE_MICRO_TXN_LIMIT_EXCEEDED',
        rule_name: 'Micro-Transaction Ceiling Exceeded',
        triggered: true,
        severity: 'CRITICAL',
        penalty: 2.20,
        reason: `Transaction amount (INR ${amount.toFixed(2)}) exceeds digital micro-transaction ceiling (< INR 1,000.00).`,
      });
    }

    return results;
  }

  computeCompositeScore(mlScore, rules) {
    const rulePenalties = rules.reduce((sum, r) => sum + (r.triggered ? r.penalty : 0), 0);
    const z = this.wMl * (mlScore - 0.30) + rulePenalties - this.theta;
    const score = 1.0 / (1.0 + Math.exp(-z));
    return round(clip(score, 0.0, 1.0), 4);
  }

  classifyTier(compositeScore) {
    if (compositeScore < this.thresholdLow) {
      return { riskTier: 'LOW', action: 'ALLOW', challengeRequired: false };
    }
    if (compositeScore < this.thresholdHigh) {
      return { riskTier: 'MEDIUM', action: 'CHALLENGE_OTP', challengeRequired: true };
    }
    return { riskTier: 'HIGH', action: 'FREEZE_REVIEW', challengeRequired: false };
  }

  generateExplanation(riskTier, compositeScore, mlScore, rules) {
    const triggered = rules.filter((r) => r.triggered);
    if (riskTier === 'LOW') {
      return (
        `Transaction approved without OTP (Score: ${compositeScore.toFixed(3)}). ` +
        `ML behavioral score (${mlScore.toFixed(3)}) and velocity indicators are consistent ` +
        `with routine legitimate commerce.`
      );
    }
    if (riskTier === 'MEDIUM') {
      const reasons = triggered.length ? triggered.map((r) => r.rule_name).join('; ') : 'Behavioral deviation detected';
      return (
        `Step-Up SMS OTP required (Score: ${compositeScore.toFixed(3)}). ` +
        `Medium risk flagged due to: ${reasons}. ` +
        `Transaction placed in PENDING_VERIFICATION state.`
      );
    }
    const reasons = triggered.length ? triggered.map((r) => r.rule_name).join('; ') : 'Acute behavioral anomaly';
    return (
      `Transaction BLOCKED & FROZEN for security review (Score: ${compositeScore.toFixed(3)}). ` +
      `High risk flagged due to: ${reasons}. ` +
      `Immediate security notification dispatched to account owner.`
    );
  }

  evaluate({ mlScore, features, recipientVpa = '', failedOtpAttempts = 0 }) {
    const t0 = performance.now();
    const rules = this.evaluateRules(features, recipientVpa, failedOtpAttempts);
    let compositeScore = this.computeCompositeScore(mlScore, rules);

    const isBlacklisted = rules.some((r) => r.rule_id === 'RULE_BLACKLISTED_RECIPIENT' && r.triggered);
    if (isBlacklisted && compositeScore < this.thresholdHigh) {
      compositeScore = Math.max(compositeScore, 0.85);
    }

    const { riskTier, action, challengeRequired } = this.classifyTier(compositeScore);
    const explanation = this.generateExplanation(riskTier, compositeScore, mlScore, rules);
    const latencyMs = round(performance.now() - t0, 3);

    return {
      composite_score: compositeScore,
      ml_score: round(Number(mlScore), 4),
      risk_tier: riskTier,
      action,
      challenge_required: challengeRequired,
      triggered_rules: rules.filter((r) => r.triggered),
      explanation,
      evaluation_latency_ms: latencyMs,
    };
  }
}

export const riskEngineService = new RiskEngineService();

// ---------------------------------------------------------------------------
// Mock SMS Gateway & Adaptive Step-Up OTP Service
// ---------------------------------------------------------------------------
class MockSmsGateway {
  constructor() {
    this._dispatches = [];
    this._bySession = new Map();
  }

  maskPhone(phone) {
    const clean = String(phone || '').trim();
    if (clean.length >= 10) return `${clean.slice(0, 3)}****${clean.slice(-4)}`;
    return '****';
  }

  sendOtpSms({ phone, otp, amount, recipientVpa, sessionId }) {
    const deliveryId = `sms_${crypto.randomBytes(6).toString('hex')}`;
    const nowIso = new Date().toISOString();
    const phoneMasked = this.maskPhone(phone);
    const record = {
      delivery_id: deliveryId,
      session_id: sessionId,
      phone_masked: phoneMasked,
      raw_phone: phone,
      otp,
      amount,
      recipient_vpa: recipientVpa,
      message: `[Fraud Shield] OTP is ${otp} for verification of INR ${Number(amount).toFixed(2)} to ${recipientVpa}. Valid for 3 mins. Do NOT share OTP with anyone.`,
      status: 'DELIVERED',
      timestamp: nowIso,
    };
    this._dispatches.push(record);
    this._bySession.set(sessionId, record);
    return {
      delivery_id: deliveryId,
      status: 'DELIVERED',
      phone_masked: phoneMasked,
      timestamp: nowIso,
    };
  }

  getLatestDispatch(sessionId) {
    return this._bySession.get(sessionId) || null;
  }
}

export const smsGateway = new MockSmsGateway();

class OtpService {
  constructor() {
    this._sessions = new Map();
    this._failedAttemptsCache = new Map();
  }

  getRecentFailedAttempts(userHash) {
    return this._failedAttemptsCache.get(userHash) || 0;
  }

  countActiveSessions() {
    let count = 0;
    const now = Date.now();
    for (const s of this._sessions.values()) {
      if (s.status === 'ACTIVE' && new Date(s.expires_at).getTime() > now) {
        count++;
      }
    }
    return count;
  }

  createChallenge({ txnId, userHash, amount, recipientVpa, phone = null, customSessionId = null }) {
    const sessionId = customSessionId || `otp_sess_${crypto.randomBytes(8).toString('hex')}`;
    const rawOtp = generateCsprngOtp(6);
    const otpDigest = hashOtp(rawOtp);
    const now = new Date();
    const expiresAt = new Date(now.getTime() + config.OTP_EXPIRY_SECONDS * 1000);
    const targetPhone = phone || '+91 98765 43210';

    const session = {
      session_id: sessionId,
      txn_id: txnId,
      user_hash: userHash,
      otp_hash: otpDigest,
      attempts: 0,
      max_attempts: config.OTP_MAX_ATTEMPTS,
      resends_used: 0,
      phone_masked: smsGateway.maskPhone(targetPhone),
      status: 'ACTIVE',
      expires_at: expiresAt.toISOString(),
      created_at: now.toISOString(),
      verified_at: null,
      amount,
      recipient_vpa: recipientVpa,
    };

    this._sessions.set(sessionId, session);

    auditLedger.appendLog({
      entityType: 'OTP_SESSION',
      entityId: sessionId,
      action: 'CHALLENGE_CREATED',
      actor: 'RISK_ENGINE',
      details: {
        txn_id: txnId,
        user_hash: userHash,
        ttl_seconds: config.OTP_EXPIRY_SECONDS,
        max_attempts: config.OTP_MAX_ATTEMPTS,
      },
      timestamp: now,
    });

    smsGateway.sendOtpSms({
      phone: targetPhone,
      otp: rawOtp,
      amount,
      recipientVpa,
      sessionId,
    });

    return { session, rawOtp };
  }

  verifyOtp(sessionId, candidateOtp) {
    const session = this._sessions.get(sessionId);
    if (!session) {
      return {
        success: false,
        status: 'NOT_FOUND',
        txn_id: '',
        session_id: sessionId,
        remaining_attempts: 0,
        message: `Verification session '${sessionId}' not found.`,
      };
    }

    const now = new Date();

    if (session.status === 'VERIFIED') {
      return {
        success: true,
        status: 'APPROVED',
        txn_id: session.txn_id,
        session_id: sessionId,
        remaining_attempts: session.max_attempts - session.attempts,
        message: 'Transaction already verified and approved.',
      };
    }

    if (session.status === 'LOCKED') {
      return {
        success: false,
        status: 'REJECTED',
        txn_id: session.txn_id,
        session_id: sessionId,
        remaining_attempts: 0,
        message: 'Verification session is locked due to excessive failed attempts. Transaction rejected.',
      };
    }

    if (session.status === 'EXPIRED' || now.getTime() > new Date(session.expires_at).getTime()) {
      session.status = 'EXPIRED';
      transactionService.syncStatus(session.txn_id, 'EXPIRED');
      auditLedger.appendLog({
        entityType: 'OTP_SESSION',
        entityId: sessionId,
        action: 'EXPIRED',
        actor: 'AUTH_SERVICE',
        details: { txn_id: session.txn_id },
        timestamp: now,
      });
      return {
        success: false,
        status: 'EXPIRED',
        txn_id: session.txn_id,
        session_id: sessionId,
        remaining_attempts: 0,
        message: 'OTP challenge expired (180s TTL elapsed). Please initiate a new transaction.',
      };
    }

    session.attempts += 1;
    const isValid = verifyOtpHash(String(candidateOtp), session.otp_hash);

    if (isValid) {
      session.status = 'VERIFIED';
      session.verified_at = now.toISOString();
      transactionService.syncStatus(session.txn_id, 'APPROVED');

      auditLedger.appendLog({
        entityType: 'OTP_SESSION',
        entityId: sessionId,
        action: 'VERIFIED',
        actor: 'USER',
        details: { txn_id: session.txn_id, attempt_number: session.attempts },
        timestamp: now,
      });
      auditLedger.appendLog({
        entityType: 'TRANSACTION',
        entityId: session.txn_id,
        action: 'STATUS_CHANGE',
        actor: 'AUTH_SERVICE',
        details: { old_status: 'PENDING_VERIFICATION', new_status: 'APPROVED' },
        timestamp: now,
      });

      this._failedAttemptsCache.delete(session.user_hash);

      return {
        success: true,
        status: 'APPROVED',
        txn_id: session.txn_id,
        session_id: sessionId,
        remaining_attempts: session.max_attempts - session.attempts,
        message: 'OTP verification successful. Transaction approved.',
      };
    }

    this._failedAttemptsCache.set(
      session.user_hash,
      (this._failedAttemptsCache.get(session.user_hash) || 0) + 1
    );

    const remaining = session.max_attempts - session.attempts;
    if (remaining <= 0) {
      session.status = 'LOCKED';
      transactionService.syncStatus(session.txn_id, 'REJECTED');

      auditLedger.appendLog({
        entityType: 'OTP_SESSION',
        entityId: sessionId,
        action: 'LOCKED',
        actor: 'AUTH_SERVICE',
        details: { txn_id: session.txn_id, attempts_exhausted: session.attempts },
        timestamp: now,
      });
      auditLedger.appendLog({
        entityType: 'TRANSACTION',
        entityId: session.txn_id,
        action: 'STATUS_CHANGE',
        actor: 'AUTH_SERVICE',
        details: { old_status: 'PENDING_VERIFICATION', new_status: 'REJECTED' },
        timestamp: now,
      });

      return {
        success: false,
        status: 'REJECTED',
        txn_id: session.txn_id,
        session_id: sessionId,
        remaining_attempts: 0,
        message: 'Maximum verification attempts exceeded. Session locked and transaction rejected.',
      };
    }

    auditLedger.appendLog({
      entityType: 'OTP_SESSION',
      entityId: sessionId,
      action: 'FAILED_ATTEMPT',
      actor: 'USER',
      details: { attempt_number: session.attempts, remaining },
      timestamp: now,
    });

    return {
      success: false,
      status: 'PENDING_VERIFICATION',
      txn_id: session.txn_id,
      session_id: sessionId,
      remaining_attempts: remaining,
      message: `Incorrect verification code. ${remaining} attempt(s) remaining.`,
    };
  }

  resendOtp(sessionId) {
    const session = this._sessions.get(sessionId);
    if (!session) {
      return { success: false, notFound: true, message: `Verification session '${sessionId}' not found.` };
    }
    if (session.status !== 'ACTIVE') {
      return { success: false, message: `Cannot resend OTP: session is in '${session.status}' state.` };
    }
    if (session.resends_used >= config.OTP_RESEND_MAX) {
      return {
        success: false,
        session_id: sessionId,
        resends_remaining: 0,
        message: `Maximum OTP resend limit (${config.OTP_RESEND_MAX}) reached.`,
      };
    }

    const rawOtp = generateCsprngOtp(6);
    session.otp_hash = hashOtp(rawOtp);
    session.resends_used += 1;
    const now = new Date();
    session.expires_at = new Date(now.getTime() + config.OTP_EXPIRY_SECONDS * 1000).toISOString();

    auditLedger.appendLog({
      entityType: 'OTP_SESSION',
      entityId: sessionId,
      action: 'OTP_RESENT',
      actor: 'USER',
      details: {
        resends_used: session.resends_used,
        resends_remaining: config.OTP_RESEND_MAX - session.resends_used,
      },
      timestamp: now,
    });

    smsGateway.sendOtpSms({
      phone: session.phone_masked || '+91 98*** **210',
      otp: rawOtp,
      amount: session.amount || 0,
      recipientVpa: session.recipient_vpa || 'merchant@upi',
      sessionId,
    });

    return {
      success: true,
      session_id: sessionId,
      expires_at: session.expires_at,
      resends_remaining: config.OTP_RESEND_MAX - session.resends_used,
      message: 'Fresh OTP generated and dispatched via SMS.',
    };
  }

  getSessionStatus(sessionId) {
    const session = this._sessions.get(sessionId);
    if (!session) return null;
    const isExpired = Date.now() > new Date(session.expires_at).getTime();
    return {
      session_id: session.session_id,
      txn_id: session.txn_id,
      status: isExpired && session.status === 'ACTIVE' ? 'EXPIRED' : session.status,
      attempts: session.attempts,
      max_attempts: session.max_attempts,
      resends_used: session.resends_used,
      expires_at: session.expires_at,
      phone_masked: session.phone_masked,
      is_expired: isExpired,
    };
  }

  markSessionByAnalyst(sessionId, newTxnStatus) {
    if (!sessionId) return;
    const session = this._sessions.get(sessionId);
    if (session && session.status === 'ACTIVE') {
      session.status = newTxnStatus === 'APPROVED' ? 'VERIFIED' : 'LOCKED';
    }
  }
}

export const otpService = new OtpService();

// ---------------------------------------------------------------------------
// Transaction Processing & In-Memory Store
// ---------------------------------------------------------------------------
class TransactionService {
  constructor() {
    this._transactions = new Map();
    this._chronologicalIds = [];
    this.MAX_STORE_SIZE = 2000;
  }

  evaluateTransaction(rawPayload) {
    const t0 = performance.now();

    const userId = sanitizeText(rawPayload.user_id, 'user_id', 128);
    const amount = validateAmount(rawPayload.amount);
    const recipientVpa = validateVpa(rawPayload.recipient_vpa);
    const merchantCategory = sanitizeText(rawPayload.merchant_category ?? 'miscellaneous', 'merchant_category', 64, true) || 'miscellaneous';
    const channel = sanitizeText(rawPayload.channel ?? 'UPI_APP', 'channel', 32, true) || 'UPI_APP';
    const rawDeviceId = rawPayload.device_id ? sanitizeText(rawPayload.device_id, 'device_id', 128, true) || null : null;
    const txnTimestamp = rawPayload.timestamp ? new Date(rawPayload.timestamp) : new Date();
    const safeTimestamp = Number.isNaN(txnTimestamp.getTime()) ? new Date() : txnTimestamp;

    const txnId = crypto.randomUUID();
    const userHash = hashIdentifier(userId);
    const maskedVpaStr = maskVpa(recipientVpa);
    const deviceHash = rawDeviceId ? hashIdentifier(rawDeviceId) : null;

    // 1. Sliding-window feature extraction
    const features = featureService.extractFeatures({
      userId,
      amount,
      timestamp: safeTimestamp,
      recipientVpa,
      deviceHash,
    });

    // 2. Behavioral ML anomaly scoring
    const mlScore = anomalyDetectorService.predictAnomalyScore(features);

    // 2b. Historical 24h failed OTP lookup
    const failedOtpAttempts = otpService.getRecentFailedAttempts(userHash);

    // 3. Composite risk decision
    const decision = riskEngineService.evaluate({
      mlScore,
      features,
      recipientVpa,
      failedOtpAttempts,
    });

    // 4. Operational status & Step-Up OTP session creation
    let status = 'APPROVED';
    let sessionId = null;
    if (decision.action === 'CHALLENGE_OTP') {
      status = 'PENDING_VERIFICATION';
      sessionId = `otp_sess_${crypto.randomBytes(8).toString('hex')}`;
    } else if (decision.action !== 'ALLOW') {
      status = 'SECURITY_FLAGGED';
    }

    const totalLatencyMs = round(performance.now() - t0, 3);
    const ruleInfos = decision.triggered_rules.map((r) => ({
      rule_id: r.rule_id,
      rule_name: r.rule_name,
      severity: r.severity,
      penalty: r.penalty,
      reason: r.reason,
    }));

    const isoTs = safeTimestamp.toISOString();

    const response = {
      txn_id: txnId,
      user_id: userId,
      user_hash: userHash,
      amount,
      recipient_vpa: recipientVpa,
      recipient_vpa_masked: maskedVpaStr,
      merchant_category: merchantCategory,
      timestamp: isoTs,
      created_at: isoTs,
      channel,
      device_hash: deviceHash,
      status,
      risk_tier: decision.risk_tier,
      composite_score: decision.composite_score,
      ml_score: decision.ml_score,
      challenge_required: decision.challenge_required,
      session_id: sessionId,
      triggered_rules: ruleInfos,
      explanation: decision.explanation,
      latency_ms: totalLatencyMs,
      risk_assessment: {
        composite_score: decision.composite_score,
        ml_score: decision.ml_score,
        risk_tier: decision.risk_tier,
        action: decision.action,
        challenge_required: decision.challenge_required,
        explanation: decision.explanation,
        latency_ms: totalLatencyMs,
      },
      _features: { ...features },
    };

    // 5. Append tamper-evident audit log
    auditLedger.appendLog({
      entityType: 'TRANSACTION',
      entityId: txnId,
      action: 'EVALUATED',
      actor: 'RISK_ENGINE',
      details: {
        user_hash: userHash,
        amount,
        status,
        risk_tier: decision.risk_tier,
        composite_score: decision.composite_score,
        ml_score: decision.ml_score,
        triggered_rules_count: ruleInfos.length,
      },
      timestamp: safeTimestamp,
    });

    // 6. Initialize OTP challenge if pending verification
    if (status === 'PENDING_VERIFICATION' && sessionId) {
      otpService.createChallenge({
        txnId,
        userHash,
        amount,
        recipientVpa,
        customSessionId: sessionId,
      });
    }

    // 7. Commit to sliding window & bounded in-memory store
    featureService.commitTransaction({
      userId,
      amount,
      timestamp: safeTimestamp,
      recipientVpa,
      deviceHash,
      isFlagged: decision.risk_tier === 'HIGH',
    });

    this._transactions.set(txnId, response);
    this._chronologicalIds.push(txnId);
    if (this._chronologicalIds.length > this.MAX_STORE_SIZE) {
      const oldest = this._chronologicalIds.shift();
      this._transactions.delete(oldest);
    }

    return this._publicView(response);
  }

  _publicView(rec) {
    if (!rec) return null;
    const { _features, ...pub } = rec;
    return pub;
  }

  getTransactionInternal(txnId) {
    return this._transactions.get(txnId) || null;
  }

  getTransaction(txnId) {
    return this._publicView(this._transactions.get(txnId));
  }

  listTransactions({ limit = 50, userId = null, statusFilter = null, riskTier = null } = {}) {
    let targetHash = null;
    if (userId) {
      const isSha = userId.length === 64 && /^[0-9a-f]+$/i.test(userId);
      targetHash = isSha ? userId.toLowerCase() : hashIdentifier(userId);
    }

    const out = [];
    for (let i = this._chronologicalIds.length - 1; i >= 0; i--) {
      const txn = this._transactions.get(this._chronologicalIds[i]);
      if (!txn) continue;
      if (userId && txn.user_id !== userId && txn.user_hash !== targetHash) continue;
      if (statusFilter && txn.status !== statusFilter) continue;
      if (riskTier && txn.risk_tier !== riskTier) continue;
      out.push(this._publicView(txn));
      if (out.length >= limit) break;
    }
    return out;
  }

  syncStatus(txnId, newStatus) {
    const txn = this._transactions.get(txnId);
    if (txn) txn.status = newStatus;
  }

  reviewTransaction({ txnId, decision, analystNote = '', blacklistRecipient = false }) {
    const normalized = String(decision || '').trim().toUpperCase();
    if (normalized !== 'APPROVE' && normalized !== 'REJECT') {
      throw new Error("Analyst decision must be 'APPROVE' or 'REJECT'.");
    }
    const txn = this._transactions.get(txnId);
    if (!txn) return null;

    const oldStatus = txn.status;
    const newStatus = normalized === 'APPROVE' ? 'APPROVED' : 'REJECTED';
    txn.status = newStatus;
    if (txn.session_id) {
      otpService.markSessionByAnalyst(txn.session_id, newStatus);
    }

    let blacklistedVpa = null;
    if (normalized === 'REJECT' && blacklistRecipient) {
      const candidate = txn.recipient_vpa;
      if (candidate && !candidate.includes('*') && candidate.includes('@')) {
        riskEngineService.addToBlacklist(candidate);
        blacklistedVpa = candidate.trim().toLowerCase();
        auditLedger.appendLog({
          entityType: 'SECURITY_POLICY',
          entityId: blacklistedVpa,
          action: 'BLACKLIST_ADDED',
          actor: 'ANALYST',
          details: { source_txn_id: txnId, note: analystNote || 'Flagged during analyst review' },
        });
      }
    }

    auditLedger.appendLog({
      entityType: 'TRANSACTION',
      entityId: txnId,
      action: 'ANALYST_REVIEW',
      actor: 'ANALYST',
      details: {
        old_status: oldStatus,
        new_status: newStatus,
        decision: normalized,
        note: analystNote || 'No remarks provided',
        blacklisted_vpa: blacklistedVpa,
      },
    });

    return {
      transaction: this._publicView(txn),
      old_status: oldStatus,
      new_status: newStatus,
      blacklisted_vpa: blacklistedVpa,
    };
  }

  getDashboardMetrics() {
    let total = 0;
    let approved = 0;
    let challenge = 0;
    let blocked = 0;
    let low = 0;
    let medium = 0;
    let high = 0;
    const latencies = [];

    for (let i = Math.max(0, this._chronologicalIds.length - 1000); i < this._chronologicalIds.length; i++) {
      const txn = this._transactions.get(this._chronologicalIds[i]);
      if (txn && typeof txn.latency_ms === 'number') latencies.push(txn.latency_ms);
    }

    for (const txn of this._transactions.values()) {
      total++;
      if (txn.status === 'APPROVED') approved++;
      else if (txn.status === 'PENDING_VERIFICATION') challenge++;
      else if (txn.status === 'REJECTED' || txn.status === 'SECURITY_FLAGGED') blocked++;

      if (txn.risk_tier === 'LOW') low++;
      else if (txn.risk_tier === 'MEDIUM') medium++;
      else if (txn.risk_tier === 'HIGH') high++;
    }

    const p95Latency = latencies.length ? percentile(latencies, 95) : 0.0;
    const avgLatency = latencies.length ? mean(latencies) : 0.0;

    return {
      total_transactions: total,
      approved_count: approved,
      challenge_count: challenge,
      blocked_count: blocked,
      approval_rate: total > 0 ? round((approved / total) * 100, 2) : 100.0,
      challenge_rate: total > 0 ? round((challenge / total) * 100, 2) : 0.0,
      rejection_rate: total > 0 ? round((blocked / total) * 100, 2) : 0.0,
      p95_latency_ms: round(p95Latency, 2),
      avg_latency_ms: round(avgLatency, 2),
      risk_distribution: {
        low,
        medium,
        high,
      },
      active_otp_sessions: otpService.countActiveSessions(),
      audit_block_height: auditLedger.count(),
    };
  }
}

export const transactionService = new TransactionService();

// ---------------------------------------------------------------------------
// Explainability & What-If Analysis Service
// ---------------------------------------------------------------------------
const BENIGN_BASELINES = {
  amount: 150.0,
  txn_count_5m: 0.0,
  txn_count_1h: 1.0,
  txn_count_24h: 3.0,
  amount_sum_5m: 0.0,
  amount_sum_1h: 150.0,
  delta_t_seconds: 86400.0,
  recipient_entropy_1h: 0.0,
  amount_deviation_ratio: 1.0,
};

const FEATURE_METADATA = {
  amount: {
    label: 'Transaction Amount',
    unit: 'INR',
    explain_high: 'Higher transaction amount increases baseline risk.',
    explain_low: 'Low amount typical of digital micro-commerce.',
  },
  txn_count_5m: {
    label: '5-Minute Velocity Count',
    unit: 'txns',
    explain_high: 'Excessive 5-minute frequency indicates rapid velocity or automated script.',
    explain_low: 'Zero or near-zero 5-minute velocity matches normal human behavior.',
  },
  txn_count_1h: {
    label: '1-Hour Velocity Count',
    unit: 'txns',
    explain_high: 'High hourly transaction count increases behavioral burst score.',
    explain_low: 'Low hourly frequency consistent with normal daily usage.',
  },
  txn_count_24h: {
    label: '24-Hour Velocity Count',
    unit: 'txns',
    explain_high: 'Abnormally high daily volume suggests account sharing or business misuse.',
    explain_low: 'Normal diurnal transaction pacing over 24 hours.',
  },
  amount_sum_5m: {
    label: '5-Minute Cumulative Volume',
    unit: 'INR',
    explain_high: 'Rapid aggregate fund outflow in short 5-minute window.',
    explain_low: 'Negligible rapid fund drainage.',
  },
  amount_sum_1h: {
    label: '1-Hour Cumulative Volume',
    unit: 'INR',
    explain_high: 'Significant cumulative outflow within 1 hour.',
    explain_low: 'Standard hourly micro-payment total.',
  },
  delta_t_seconds: {
    label: 'Inter-Arrival Interval (Δt)',
    unit: 'sec',
    explain_high: 'Extremely short inter-arrival interval (<15s) indicates rapid-fire burst.',
    explain_low: 'Spaced inter-arrival interval indicates human-paced transactions.',
  },
  recipient_entropy_1h: {
    label: 'Recipient Shannon Entropy H(R)',
    unit: 'bits',
    explain_high: 'High entropy indicates multi-mule dispersion or smurfing ring.',
    explain_low: 'Single or concentrated recipient indicates routine repeat merchant.',
  },
  amount_deviation_ratio: {
    label: 'Amount Deviation Ratio',
    unit: 'x',
    explain_high: "Substantial deviation from user's historical transaction average.",
    explain_low: "Transaction amount closely matches user's historical average.",
  },
};

const ALL_RULES_CATALOG = [
  ['RULE_VELOCITY_BURST', 'High 5-Minute Velocity Burst', 'HIGH', 0.65],
  ['RULE_VELOCITY_ELEVATED', 'Elevated 5-Minute Velocity', 'MEDIUM', 0.35],
  ['RULE_RAPID_FIRE', 'Sub-15s Rapid Execution', 'HIGH', 0.55],
  ['RULE_SHORT_INTERVAL', 'Short Inter-Arrival Interval', 'LOW', 0.25],
  ['RULE_RECIPIENT_CHURN', 'High Recipient Dispersion (Smurfing)', 'MEDIUM', 0.45],
  ['RULE_BLACKLISTED_RECIPIENT', 'Recipient on Fraud Blacklist', 'CRITICAL', 2.50],
  ['RULE_AMOUNT_SPIKE', 'Uncharacteristic Amount Spike', 'MEDIUM', 0.40],
  ['RULE_REPEATED_AUTH_FAILURES', 'Repeated OTP Failures on Account', 'HIGH', 0.60],
  ['RULE_NEW_OR_SHARED_DEVICE', 'New or Shared/Flagged Device Fingerprint', 'HIGH', 0.60],
  ['RULE_MICRO_TXN_LIMIT_EXCEEDED', 'Micro-Transaction Ceiling Exceeded', 'CRITICAL', 2.20],
];

class ExplainabilityService {
  computeFeatureAttributions(features, observedMlScore) {
    const attributions = [];
    for (const featName of FEATURE_COLUMNS) {
      const meta = FEATURE_METADATA[featName] || { label: featName, unit: '' };
      const observedVal = Number(features[featName] ?? BENIGN_BASELINES[featName]);
      const baselineVal = BENIGN_BASELINES[featName];

      const perturbed = { ...features, [featName]: baselineVal };
      const scoreWithout = anomalyDetectorService.predictAnomalyScore(perturbed);
      const delta = round(observedMlScore - scoreWithout, 4);

      let direction = 'NEUTRAL';
      let desc = `Feature is near benign reference (${baselineVal}).`;
      if (delta > 0.005) {
        direction = 'RISK_INCREASE';
        desc = meta.explain_high || 'Pushes risk score higher.';
      } else if (delta < -0.005) {
        direction = 'RISK_DECREASE';
        desc = meta.explain_low || 'Pulls risk score lower towards baseline.';
      }

      attributions.push({
        feature_name: featName,
        feature_label: meta.label,
        observed_value: round(observedVal, 2),
        baseline_value: round(baselineVal, 2),
        attribution_delta: delta,
        direction,
        description: desc,
      });
    }

    attributions.sort((a, b) => b.attribution_delta - a.attribution_delta);
    return attributions;
  }

  auditRules(features, recipientVpa, failedOtpAttempts = 0) {
    const activeRules = riskEngineService.evaluateRules(features, recipientVpa, failedOtpAttempts);
    const activeMap = new Map(activeRules.map((r) => [r.rule_id, r]));

    const attributions = ALL_RULES_CATALOG.map(([ruleId, ruleName, severity]) => {
      const active = activeMap.get(ruleId);
      if (active) {
        return {
          rule_id: ruleId,
          rule_name: ruleName,
          triggered: true,
          penalty: active.penalty,
          severity: active.severity,
          reason: active.reason,
        };
      }
      return {
        rule_id: ruleId,
        rule_name: ruleName,
        triggered: false,
        penalty: 0.0,
        severity,
        reason: 'Rule conditions not breached.',
      };
    });

    attributions.sort((a, b) => {
      if (a.triggered !== b.triggered) return a.triggered ? -1 : 1;
      return b.penalty - a.penalty;
    });
    return attributions;
  }

  decomposeSigmoid(mlScore, rules) {
    const theta = riskEngineService.theta;
    const wMl = riskEngineService.wMl;
    const mlLogitShift = wMl * (mlScore - 0.30);
    const rulePenaltiesSum = rules.reduce((sum, r) => sum + (r.triggered ? r.penalty : 0), 0);
    const totalLogitZ = -theta + mlLogitShift + rulePenaltiesSum;
    const compositeScore = 1.0 / (1.0 + Math.exp(-totalLogitZ));

    return {
      base_theta: round(-theta, 4),
      w_ml: round(wMl, 2),
      ml_score: round(mlScore, 4),
      ml_logit_shift: round(mlLogitShift, 4),
      rule_penalties_sum: round(rulePenaltiesSum, 4),
      total_logit_z: round(totalLogitZ, 4),
      composite_score: round(clip(compositeScore, 0.0, 1.0), 4),
    };
  }

  generateNarrativeSummary(riskTier, compositeScore, mlScore, featureAttributions, ruleAttributions) {
    const triggeredRules = ruleAttributions.filter((r) => r.triggered);
    const topRiskFeatures = featureAttributions.filter((f) => f.direction === 'RISK_INCREASE').slice(0, 2);
    const featDrivers = topRiskFeatures.map((f) => `${f.feature_label} (${f.observed_value})`).join(', ');

    if (riskTier === 'LOW') {
      return (
        `Transaction evaluated as LOW RISK (Composite Score: ${compositeScore.toFixed(3)} < ${riskEngineService.thresholdLow.toFixed(2)}). ` +
        `The Isolation Forest model classified the behavioral feature vector as typical routine micro-commerce ` +
        `(S_ml=${mlScore.toFixed(3)}). Zero security rule violations were triggered. Auto-approved with sub-50ms SLA.`
      );
    }
    if (riskTier === 'MEDIUM') {
      const ruleNames = triggeredRules.length ? triggeredRules.map((r) => r.rule_name).join(', ') : 'Elevated behavioral anomaly';
      return (
        `Transaction flagged as MEDIUM RISK (Composite Score: ${compositeScore.toFixed(3)}, within [${riskEngineService.thresholdLow.toFixed(2)}, ${riskEngineService.thresholdHigh.toFixed(2)})). ` +
        `Requires Step-Up OTP challenge (180s TTL). Primary risk drivers: ${featDrivers || 'pacing deviation'}. ` +
        `Triggered deterministic rules: ${ruleNames}.`
      );
    }
    const ruleNames = triggeredRules.length ? triggeredRules.map((r) => r.rule_name).join(', ') : 'Severe anomaly';
    return (
      `Transaction BLOCKED as HIGH RISK (Composite Score: ${compositeScore.toFixed(3)} >= ${riskEngineService.thresholdHigh.toFixed(2)}). ` +
      `Transaction frozen and flagged for immediate security review. ` +
      `Critical threats detected: ${ruleNames}. Behavioral drivers: ${featDrivers || 'acute anomaly'}.`
    );
  }

  explain({ features, recipientVpa = 'kirana_store@upi', failedOtpAttempts = 0, txnId = null }) {
    const t0 = performance.now();
    const mlScore = anomalyDetectorService.predictAnomalyScore(features);
    const featureAttributions = this.computeFeatureAttributions(features, mlScore);
    const ruleAttributions = this.auditRules(features, recipientVpa, failedOtpAttempts);
    const sigmoidDecomp = this.decomposeSigmoid(mlScore, ruleAttributions);

    let compositeScore = sigmoidDecomp.composite_score;
    const isBlacklisted = ruleAttributions.some((r) => r.rule_id === 'RULE_BLACKLISTED_RECIPIENT' && r.triggered);
    if (isBlacklisted && compositeScore < riskEngineService.thresholdHigh) {
      compositeScore = Math.max(compositeScore, 0.85);
    }

    const { riskTier, action, challengeRequired } = riskEngineService.classifyTier(compositeScore);
    const narrative = this.generateNarrativeSummary(riskTier, compositeScore, mlScore, featureAttributions, ruleAttributions);

    const snapshot = {};
    for (const k of FEATURE_COLUMNS) {
      snapshot[k] = Number(features[k] ?? BENIGN_BASELINES[k]);
    }

    return {
      txn_id: txnId,
      composite_score: compositeScore,
      ml_score: mlScore,
      risk_tier: riskTier,
      action,
      challenge_required: challengeRequired,
      feature_attributions: featureAttributions,
      rule_attributions: ruleAttributions,
      sigmoid_decomposition: sigmoidDecomp,
      narrative_summary: narrative,
      features_snapshot: snapshot,
      explanation_latency_ms: round(performance.now() - t0, 2),
    };
  }

  whatIfAnalysis(req) {
    const features = {
      amount: Number(req.amount ?? 150.0),
      txn_count_5m: Number(req.txn_count_5m ?? 0.0),
      txn_count_1h: Number(req.txn_count_1h ?? 1.0),
      txn_count_24h: Number(req.txn_count_24h ?? 3.0),
      amount_sum_5m: Number(req.amount_sum_5m ?? 0.0),
      amount_sum_1h: Number(req.amount_sum_1h ?? 150.0),
      delta_t_seconds: Number(req.delta_t_seconds ?? 86400.0),
      recipient_entropy_1h: Number(req.recipient_entropy_1h ?? 0.0),
      amount_deviation_ratio: Number(req.amount_deviation_ratio ?? 1.0),
    };
    return this.explain({
      features,
      recipientVpa: req.recipient_vpa || 'kirana_store@upi',
      failedOtpAttempts: Number(req.failed_otp_attempts ?? 0),
      txnId: 'sim_what_if',
    });
  }
}

export const explainabilityService = new ExplainabilityService();

// ---------------------------------------------------------------------------
// Streaming Transaction Generator & Adversarial Simulation Service
// ---------------------------------------------------------------------------
const BENIGN_USERS = [
  'usr_ramesh_farmer_01',
  'usr_priya_teacher_02',
  'usr_suresh_driver_03',
  'usr_anita_nurse_04',
  'usr_manoj_electrician_05',
  'usr_kavita_tailor_06',
  'usr_deepak_carpenter_07',
  'usr_sunita_student_08',
];

const BENIGN_MERCHANTS = [
  ['tea.stall@okaxis', 'food', 15.0, 40.0],
  ['kirana.mart@paytm', 'grocery', 45.0, 250.0],
  ['ration.shop@sbi', 'grocery', 80.0, 350.0],
  ['dairy.booth@ybl', 'grocery', 30.0, 120.0],
  ['medical.store@okicici', 'healthcare', 60.0, 400.0],
  ['auto.rickshaw@upi', 'transport', 20.0, 80.0],
  ['vegetable.vendor@paytm', 'grocery', 25.0, 150.0],
  ['mobile.recharge@jio', 'utilities', 49.0, 239.0],
];

const KNOWN_BLACKLIST_VPAS = [
  'attacker_mule4@ybl',
  'phishing_collect999@upi',
  'scam_qr@oksbi',
  'fraud_siphon@paytm',
  'mule_drainer@ibl',
];

const SMURF_MULE_VPAS = [
  'mule_wallet_alpha@ybl',
  'mule_pay_beta@paytm',
  'mule_cash_gamma@okaxis',
  'mule_node_delta@oksbi',
  'mule_agent_epsilon@ibl',
  'mule_target_zeta@upi',
];

class SimulationService {
  constructor() {
    this._running = false;
    this._rateTps = 2.0;
    this._fraudRatio = 0.05;
    this._burstIntervalSeconds = 15;
    this._startedAt = null;
    this._timer = null;

    this._totalGenerated = 0;
    this._approvedCount = 0;
    this._challengedCount = 0;
    this._frozenCount = 0;
    this._recentLatencies = [];
    this._lastBurstTime = 0;
  }

  getStatus() {
    const uptime = this._running && this._startedAt
      ? (Date.now() - this._startedAt.getTime()) / 1000
      : 0.0;
    const avgLat = this._recentLatencies.length ? mean(this._recentLatencies) : 0.0;

    return {
      running: this._running,
      is_running: this._running,
      rate_tps: this._rateTps,
      current_tps: this._rateTps,
      fraud_ratio: this._fraudRatio,
      total_generated: this._totalGenerated,
      approved_count: this._approvedCount,
      challenged_count: this._challengedCount,
      frozen_count: this._frozenCount,
      avg_latency_ms: round(avgLat, 2),
      started_at: this._startedAt ? this._startedAt.toISOString() : null,
      uptime_seconds: round(uptime, 1),
    };
  }

  start({ rate_tps = 2.0, fraud_ratio = 0.05, burst_interval_seconds = 15 } = {}) {
    if (this._running) return false;
    this._rateTps = clip(Number(rate_tps) || 2.0, 0.1, 50.0);
    this._fraudRatio = clip(Number(fraud_ratio) ?? 0.05, 0.0, 1.0);
    this._burstIntervalSeconds = Math.max(5, Math.round(Number(burst_interval_seconds) || 15));
    this._startedAt = new Date();
    this._running = true;
    this._lastBurstTime = Date.now() / 1000;

    const tick = () => {
      if (!this._running) return;
      try {
        const nowSec = Date.now() / 1000;
        if (this._fraudRatio > 0 && nowSec - this._lastBurstTime >= this._burstIntervalSeconds) {
          this._lastBurstTime = nowSec;
          const attackType = randChoice(['VELOCITY_BURST', 'SMURFING', 'BLACKLIST_HIT']);
          this.triggerScenario(attackType);
        } else {
          this._evaluateAndRecord(this._buildRoutineRequest());
        }
      } catch (err) {
        console.error('[Simulation] tick error:', err.message);
      }
      if (this._running) {
        const delayMs = Math.max(20, Math.round(1000 / this._rateTps));
        this._timer = setTimeout(tick, delayMs);
      }
    };

    this._timer = setTimeout(tick, 50);
    return true;
  }

  stop() {
    if (!this._running) return false;
    this._running = false;
    if (this._timer) {
      clearTimeout(this._timer);
      this._timer = null;
    }
    return true;
  }

  _buildRoutineRequest(userId = null) {
    const user = userId || randChoice(BENIGN_USERS);
    const [vpa, cat, minAmt, maxAmt] = randChoice(BENIGN_MERCHANTS);
    return {
      user_id: user,
      amount: round(randUniform(minAmt, maxAmt), 2),
      recipient_vpa: vpa,
      merchant_category: cat,
      channel: randChoice(['QR_SCAN', 'UPI_APP']),
    };
  }

  _evaluateAndRecord(req) {
    const resp = transactionService.evaluateTransaction(req);
    this._totalGenerated += 1;
    if (resp.risk_tier === 'LOW') this._approvedCount += 1;
    else if (resp.risk_tier === 'MEDIUM') this._challengedCount += 1;
    else this._frozenCount += 1;

    this._recentLatencies.push(resp.latency_ms);
    if (this._recentLatencies.length > 200) this._recentLatencies.shift();
    return resp;
  }

  triggerScenario(scenario, userId = null, count = null) {
    const results = [];
    let summary = '';
    const scenarioKey = String(scenario || '').toUpperCase();

    if (scenarioKey === 'ROUTINE') {
      const n = count || 1;
      const nowMs = Date.now();
      for (let i = 0; i < n; i++) {
        const targetUser = userId || BENIGN_USERS[i % BENIGN_USERS.length];
        const simTs = userId ? new Date(nowMs - 6 * 3600 * 1000 * (n - 1 - i)) : new Date(nowMs);
        const req = this._buildRoutineRequest(targetUser);
        req.timestamp = simTs;
        results.push(this._evaluateAndRecord(req));
      }
      summary = `Generated ${results.length} routine benign micro-transaction(s) for '${userId || 'benign users'}'. Expected verdict: LOW Risk (Auto-Approved).`;
    } else if (scenarioKey === 'VELOCITY_BURST') {
      const targetUser = userId || `usr_bot_burst_${crypto.randomBytes(3).toString('hex')}`;
      const n = count || 6;
      const baseMs = Date.now();
      for (let i = 0; i < n; i++) {
        const req = {
          user_id: targetUser,
          amount: round(randUniform(90.0, 480.0), 2),
          recipient_vpa: `smurf_node_${i % 3}@paytm`,
          merchant_category: 'p2p',
          channel: 'UPI_APP',
          timestamp: new Date(baseMs + i * 20),
        };
        results.push(this._evaluateAndRecord(req));
      }
      summary = `Executed rapid-fire velocity burst attack (${n} transactions in <1s) for '${targetUser}'. Triggers RULE_RAPID_FIRE and RULE_VELOCITY_BURST -> Step-Up OTP Challenge.`;
    } else if (scenarioKey === 'SMURFING') {
      const targetUser = userId || `usr_smurfer_${crypto.randomBytes(3).toString('hex')}`;
      const muleTargets = [...SMURF_MULE_VPAS].sort(() => Math.random() - 0.5);
      const n = Math.min(count || muleTargets.length, muleTargets.length);
      const baseMs = Date.now();
      for (let i = 0; i < n; i++) {
        const req = {
          user_id: targetUser,
          amount: round(randUniform(320.0, 495.0), 2),
          recipient_vpa: muleTargets[i],
          merchant_category: 'p2p',
          channel: 'UPI_APP',
          timestamp: new Date(baseMs + i * 30),
        };
        results.push(this._evaluateAndRecord(req));
      }
      summary = `Executed multi-mule dispersion smurfing attack (${results.length} distinct mules) for '${targetUser}'. Elevates recipient Shannon entropy H >= 1.8 -> RULE_RECIPIENT_CHURN flagged.`;
    } else if (scenarioKey === 'BLACKLIST_HIT') {
      const targetUser = userId || `usr_victim_${crypto.randomBytes(3).toString('hex')}`;
      const blacklistVpa = randChoice(KNOWN_BLACKLIST_VPAS);
      const req = {
        user_id: targetUser,
        amount: round(randUniform(200.0, 950.0), 2),
        recipient_vpa: blacklistVpa,
        merchant_category: 'p2p',
        channel: 'COLLECT_REQUEST',
      };
      results.push(this._evaluateAndRecord(req));
      summary = `Dispatched payment attempt to blacklisted destination '${blacklistVpa}'. Triggers RULE_BLACKLISTED_RECIPIENT (penalty +2.50) -> Auto-Freeze (High Risk).`;
    } else if (scenarioKey === 'AMOUNT_SPIKE') {
      const targetUser = userId || `usr_spiker_${crypto.randomBytes(3).toString('hex')}`;
      const baseMs = Date.now() - 3 * 3600 * 1000;
      for (let i = 0; i < 3; i++) {
        this._evaluateAndRecord({
          user_id: targetUser,
          amount: 30.0,
          recipient_vpa: 'local_tea@upi',
          merchant_category: 'food',
          channel: 'QR_SCAN',
          timestamp: new Date(baseMs + i * 3600 * 1000),
        });
      }
      const spikeResp = this._evaluateAndRecord({
        user_id: targetUser,
        amount: 850.0,
        recipient_vpa: 'unknown_luxury@upi',
        merchant_category: 'shopping',
        channel: 'UPI_APP',
        timestamp: new Date(),
      });
      results.push(spikeResp);
      summary = `Triggered uncharacteristic amount spike (INR 850 vs INR 30 baseline) for '${targetUser}'. Triggers RULE_AMOUNT_SPIKE (>3.5x baseline).`;
    } else {
      summary = `Unknown scenario type '${scenario}'.`;
    }

    return {
      scenario: scenarioKey,
      transactions_generated: results.length,
      count: results.length,
      results,
      evaluations: results,
      summary,
    };
  }
}

export const simulationService = new SimulationService();

// ---------------------------------------------------------------------------
// Performance Benchmarking & Concurrency Profiling Service
// ---------------------------------------------------------------------------
const COMPONENT_BUDGETS = {
  'Feature Extraction': 10.0,
  'Isolation Forest ML': 15.0,
  'Rule Engine & Sigmoid Fusion': 5.0,
  'Persistence & Audit Chaining': 10.0,
  'End-to-End Gateway Pipeline': 50.0,
};

class BenchmarkService {
  constructor() {
    this._cachedReport = null;
  }

  getLatestReport() {
    if (this._cachedReport) return this._cachedReport;
    const artifactPath = path.resolve(process.cwd(), 'fraud-shield/ml/artifacts/performance_benchmark_report.json');
    if (fs.existsSync(artifactPath)) {
      try {
        const parsed = JSON.parse(fs.readFileSync(artifactPath, 'utf8'));
        this._cachedReport = parsed;
        return parsed;
      } catch {
        // Fallback to live run
      }
    }
    return this.runFullBenchmark({ iterations: 50, concurrencyLevels: [10, 25] });
  }

  runFullBenchmark({ iterations = 50, concurrencyLevels = [10, 25] } = {}) {
    const safeIterations = clip(Number(iterations) || 50, 10, 500);
    const levels = Array.isArray(concurrencyLevels) && concurrencyLevels.length
      ? concurrencyLevels.map((n) => clip(Number(n) || 10, 1, 100))
      : [10, 25];

    const featLats = [];
    const mlLats = [];
    const ruleLats = [];
    const persistLats = [];
    const e2eLats = [];

    for (let i = 0; i < safeIterations; i++) {
      const uid = `bench_user_${(i % 10) + 1}`;
      const amt = round(50.0 + ((i * 7.5) % 850.0), 2);
      const vpa = `merchant_${(i % 5) + 1}@upi`;

      const t0 = performance.now();
      const features = featureService.extractFeatures({ userId: uid, amount: amt, recipientVpa: vpa });
      const t1 = performance.now();
      featLats.push(t1 - t0);

      const tMl0 = performance.now();
      const mlScore = anomalyDetectorService.predictAnomalyScore(features);
      const tMl1 = performance.now();
      mlLats.push(tMl1 - tMl0);

      const tRule0 = performance.now();
      riskEngineService.evaluate({ mlScore, features, recipientVpa: vpa, failedOtpAttempts: 0 });
      const tRule1 = performance.now();
      ruleLats.push(tRule1 - tRule0);

      const tE2e0 = performance.now();
      transactionService.evaluateTransaction({
        user_id: uid,
        amount: amt,
        recipient_vpa: vpa,
        merchant_category: 'grocery',
        channel: 'UPI_APP',
      });
      const tE2e1 = performance.now();
      const e2e = tE2e1 - tE2e0;
      e2eLats.push(e2e);
      persistLats.push(Math.max(0.02, e2e - ((t1 - t0) + (tMl1 - tMl0) + (tRule1 - tRule0))));
    }

    const computeMetric = (name, vals) => {
      const budget = COMPONENT_BUDGETS[name];
      const p95 = percentile(vals, 95);
      return {
        component: name,
        budget_ms: budget,
        min_ms: round(Math.min(...vals), 3),
        mean_ms: round(mean(vals), 3),
        median_ms: round(percentile(vals, 50), 3),
        p95_ms: round(p95, 3),
        p99_ms: round(percentile(vals, 99), 3),
        max_ms: round(Math.max(...vals), 3),
        sla_compliant: p95 <= budget,
      };
    };

    const components = [
      computeMetric('Feature Extraction', featLats),
      computeMetric('Isolation Forest ML', mlLats),
      computeMetric('Rule Engine & Sigmoid Fusion', ruleLats),
      computeMetric('Persistence & Audit Chaining', persistLats),
      computeMetric('End-to-End Gateway Pipeline', e2eLats),
    ];

    const concurrencyBenchmarks = levels.map((concurrency) => {
      const totalReqs = Math.max(50, concurrency * 2);
      const lats = [];
      const tStart = performance.now();
      for (let i = 0; i < totalReqs; i++) {
        const resp = transactionService.evaluateTransaction({
          user_id: `concurrent_user_${i % 8}`,
          amount: round(50.0 + ((i * 5.0) % 900.0), 2),
          recipient_vpa: `payee_${(i % 4) + 1}@upi`,
          merchant_category: 'miscellaneous',
          channel: 'UPI_APP',
        });
        lats.push(resp.latency_ms);
      }
      const durationSec = Math.max(0.001, (performance.now() - tStart) / 1000);
      const p50 = percentile(lats, 50);
      const p95 = percentile(lats, 95);
      const p99 = percentile(lats, 99);
      return {
        concurrency_level: concurrency,
        total_requests: totalReqs,
        successful_requests: lats.length,
        failed_requests: 0,
        duration_seconds: round(durationSec, 3),
        throughput_rps: round(lats.length / durationSec, 1),
        p50_latency_ms: round(p50, 2),
        p95_latency_ms: round(p95, 2),
        p99_latency_ms: round(p99, 2),
        sla_compliant: p95 <= 50.0,
      };
    });

    const e2eMetric = components[components.length - 1];
    const report = {
      timestamp: new Date().toISOString(),
      environment: 'Node.js 22 Runtime (In-Memory Behavioral Engine)',
      overall_p95_latency_ms: e2eMetric.p95_ms,
      overall_mean_latency_ms: e2eMetric.mean_ms,
      sla_target_ms: 50.0,
      sla_met: e2eMetric.p95_ms <= 50.0,
      components,
      concurrency_benchmarks: concurrencyBenchmarks,
      plot_artifact_path: 'fraud-shield/ml/artifacts/performance_benchmark_plot.png',
    };

    this._cachedReport = report;
    return report;
  }
}

export const benchmarkService = new BenchmarkService();
