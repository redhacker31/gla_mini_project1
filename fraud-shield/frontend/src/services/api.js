/**
 * Fraud Shield Frontend API Client Service
 * Connects the React dashboard to the Fraud Shield backend gateway,
 * persistent SOC archive endpoints, and server-side Gemini AI services.
 */
const API_BASE_URL = import.meta.env.VITE_API_URL || '/api/v1';
const ADMIN_API_KEY = import.meta.env.VITE_ADMIN_API_KEY || 'fraud-shield-local-admin-key-2026';

let authTokenProvider = null;

/**
 * Register an in-memory Firebase ID token provider (never stored in localStorage).
 */
export function setAuthTokenProvider(providerFn) {
  authTokenProvider = providerFn;
}

async function getOptionalAuthHeader() {
  if (typeof authTokenProvider !== 'function') return {};
  try {
    const token = await authTokenProvider();
    return token ? { Authorization: `Bearer ${token}` } : {};
  } catch {
    return {};
  }
}

function privilegedHeaders() {
  return {
    'X-Admin-Key': ADMIN_API_KEY,
  };
}

/**
 * Helper to execute fetch requests with json handling, optional Bearer auth, and error propagation
 */
async function apiRequest(endpoint, options = {}) {
  const url = `${API_BASE_URL}${endpoint}`;
  const authHeader = await getOptionalAuthHeader();
  const defaultHeaders = {
    'Content-Type': 'application/json',
    ...authHeader,
  };

  const response = await fetch(url, {
    ...options,
    headers: {
      ...defaultHeaders,
      ...options.headers,
    },
  });

  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}));
    const message = errorBody.detail || errorBody.message || `Request failed with HTTP ${response.status}`;
    const error = new Error(message);
    error.status = response.status;
    error.data = errorBody;
    throw error;
  }

  return await response.json();
}

/**
 * Health check and ML telemetry status
 */
export async function fetchHealthStatus() {
  try {
    const response = await fetch(`${API_BASE_URL}/health`);
    if (!response.ok) {
      throw new Error(`Server returned HTTP ${response.status}`);
    }
    return await response.json();
  } catch (err) {
    return {
      status: 'offline',
      error: err.message,
    };
  }
}

export async function fetchDashboardMetrics() {
  try {
    return await apiRequest('/dashboard/metrics');
  } catch (err) {
    console.error('Failed to fetch dashboard metrics:', err);
    return null;
  }
}

export async function evaluateTransaction(transactionData) {
  return await apiRequest('/transactions/evaluate', {
    method: 'POST',
    body: JSON.stringify(transactionData),
  });
}

export async function fetchTransactions(limit = 50, userId = null, status = null, riskTier = null) {
  try {
    let endpoint = `/transactions?limit=${limit}`;
    if (userId) endpoint += `&user_id=${encodeURIComponent(userId)}`;
    if (status) endpoint += `&status=${encodeURIComponent(status)}`;
    if (riskTier) endpoint += `&risk_tier=${encodeURIComponent(riskTier)}`;
    return await apiRequest(endpoint);
  } catch (err) {
    console.error('Failed to list transactions:', err);
    return { status: 'error', count: 0, data: [] };
  }
}

export async function fetchTransaction(txnId) {
  return await apiRequest(`/transactions/${encodeURIComponent(txnId)}`);
}

export async function reviewTransaction(txnId, decision, analystNote = '', blacklistRecipient = false) {
  return await apiRequest(`/transactions/${encodeURIComponent(txnId)}/review`, {
    method: 'POST',
    headers: privilegedHeaders(),
    body: JSON.stringify({
      decision,
      analyst_note: analystNote,
      blacklist_recipient: blacklistRecipient,
    }),
  });
}

export async function verifyAuditLedger() {
  try {
    return await apiRequest('/transactions/audit/verify', {
      headers: privilegedHeaders(),
    });
  } catch (err) {
    console.error('Failed to verify audit ledger:', err);
    return {
      status: 'error',
      audit_verification: { valid: false, reason: err.message, records_verified: 0 },
    };
  }
}

export async function fetchAuditLogs(limit = 20, entityId = null) {
  try {
    let endpoint = `/transactions/audit/logs?limit=${limit}`;
    if (entityId) {
      endpoint += `&entity_id=${encodeURIComponent(entityId)}`;
    }
    return await apiRequest(endpoint, {
      headers: privilegedHeaders(),
    });
  } catch (err) {
    console.error('Failed to list audit logs:', err);
    return { status: 'error', count: 0, data: [] };
  }
}

export async function verifyOtp(sessionId, otp) {
  return await apiRequest('/auth/verify-otp', {
    method: 'POST',
    body: JSON.stringify({ session_id: sessionId, otp }),
  });
}

export async function resendOtp(sessionId) {
  return await apiRequest('/auth/resend-otp', {
    method: 'POST',
    body: JSON.stringify({ session_id: sessionId }),
  });
}

export async function fetchOtpSession(sessionId) {
  return await apiRequest(`/auth/session/${encodeURIComponent(sessionId)}`);
}

export async function fetchLatestOtp(sessionId) {
  return await apiRequest(`/auth/latest-otp/${encodeURIComponent(sessionId)}`);
}

export async function fetchSimulationStatus() {
  try {
    return await apiRequest('/simulation/status');
  } catch (err) {
    console.error('Failed to fetch simulation status:', err);
    return null;
  }
}

export async function startSimulation(config = {}) {
  return await apiRequest('/simulation/start', {
    method: 'POST',
    headers: privilegedHeaders(),
    body: JSON.stringify({
      rate_tps: config.rate_tps || 2.0,
      fraud_ratio: config.fraud_ratio || 0.15,
      burst_interval_seconds: config.burst_interval_seconds || 15.0,
    }),
  });
}

export async function stopSimulation() {
  return await apiRequest('/simulation/stop', {
    method: 'POST',
    headers: privilegedHeaders(),
  });
}

export async function triggerScenario(scenario, userId = 'user_sim_test', count = 3) {
  return await apiRequest('/simulation/trigger-scenario', {
    method: 'POST',
    headers: privilegedHeaders(),
    body: JSON.stringify({
      scenario,
      user_id: userId,
      count,
    }),
  });
}

export async function fetchWhatIfAnalysis(params) {
  return await apiRequest('/explainability/what-if', {
    method: 'POST',
    body: JSON.stringify(params),
  });
}

export async function fetchTransactionExplanation(txnId) {
  return await apiRequest(`/explainability/transaction/${encodeURIComponent(txnId)}`);
}

export async function explainTransactionPayload(payload) {
  return await apiRequest('/explainability/explain-transaction', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function fetchBenchmarkReport() {
  try {
    return await apiRequest('/system/benchmark/latest');
  } catch (err) {
    console.error('Failed to fetch benchmark report:', err);
    return null;
  }
}

export async function runBenchmark(iterations = 30, concurrencyLevels = [10, 25]) {
  return await apiRequest('/system/benchmark/run', {
    method: 'POST',
    headers: privilegedHeaders(),
    body: JSON.stringify({
      iterations,
      concurrency_levels: concurrencyLevels,
    }),
  });
}

export async function fetchSecurityStatus() {
  return await apiRequest('/system/security/status');
}

export async function fetchBlacklistAndPolicy() {
  return await apiRequest('/system/security/blacklist');
}

export async function addBlacklistVpa(vpa, reason = 'Added via Security Console') {
  return await apiRequest('/system/security/blacklist', {
    method: 'POST',
    headers: privilegedHeaders(),
    body: JSON.stringify({ vpa, reason }),
  });
}

export async function removeBlacklistVpa(vpa) {
  return await apiRequest(`/system/security/blacklist/${encodeURIComponent(vpa)}`, {
    method: 'DELETE',
    headers: privilegedHeaders(),
  });
}

export async function updateRiskThresholds(thresholdLow, thresholdHigh) {
  return await apiRequest('/system/security/thresholds', {
    method: 'PATCH',
    headers: privilegedHeaders(),
    body: JSON.stringify({
      threshold_low: thresholdLow,
      threshold_high: thresholdHigh,
    }),
  });
}

export async function generateHmacSignature(payload) {
  return await apiRequest('/system/security/generate-signature', {
    method: 'POST',
    body: JSON.stringify({ payload }),
  });
}

export async function verifyHmacSignature(payload, signature, timestamp) {
  return await apiRequest('/system/security/verify-signature', {
    method: 'POST',
    headers: {
      'X-Signature': signature,
      'X-Timestamp': String(timestamp),
    },
    body: JSON.stringify(payload),
  });
}

export async function seedDemoTraffic() {
  return await apiRequest('/system/security/demo/seed', {
    method: 'POST',
    headers: privilegedHeaders(),
  });
}

// ---------------------------------------------------------------------------
// Authenticated Persistent SOC Archive Endpoints
// ---------------------------------------------------------------------------
export async function fetchArchivedTransactions(limit = 50, scope = 'all') {
  return await apiRequest(`/archive/transactions?limit=${limit}&scope=${encodeURIComponent(scope)}`);
}

export async function fetchArchivedReviews(limit = 30) {
  return await apiRequest(`/archive/reviews?limit=${limit}`);
}

export async function fetchArchivedPolicy() {
  return await apiRequest('/archive/policy');
}

// ---------------------------------------------------------------------------
// Server-Side Gemini SOC Copilot & Google Search Threat Intelligence
// ---------------------------------------------------------------------------
export async function fetchGeminiModels() {
  return await apiRequest('/ai/models');
}

export async function sendCopilotChat({
  messages,
  model = 'gemini-4-hydrogen',
  useSearchGrounding = false,
  includeTelemetry = true,
}) {
  return await apiRequest('/ai/chat', {
    method: 'POST',
    body: JSON.stringify({
      messages,
      model,
      use_search_grounding: useSearchGrounding,
      include_telemetry: includeTelemetry,
    }),
  });
}

export async function searchThreatIntel(query) {
  return await apiRequest('/ai/search-intel', {
    method: 'POST',
    body: JSON.stringify({ query }),
  });
}
