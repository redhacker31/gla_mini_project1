import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Activity, Smartphone, Compass, ShieldCheck, Box, Bot, Bookmark, ShieldAlert, RefreshCw, Shield, Database, Sparkles, LogOut, UserCheck, Lock, CheckCircle2, AlertTriangle, Zap, Hash, Cpu, Layers } from 'lucide-react';
import { useAuth } from './context/AuthContext';
import { fetchHealthStatus, fetchDashboardMetrics, fetchSimulationStatus, fetchTransactions, seedDemoTraffic } from './services/api';
import { SimulationControl, TransactionEvaluator, LiveTransactionFeed, ExplainabilityStudio, SecurityPolicyCenter } from './components/FraudOpsTabs';
import { OtpModal, TransactionDetailModal, AuditLedgerModal, PerformanceBenchmarkModal } from './components/Modals';
import { LoginPortal3D, FraudShield3DScene, GeminiCopilotPanel, AnalystWorkspacePanel } from './components/PortalAndAI';
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js';
import { Doughnut } from 'react-chartjs-2';

// ---------------------------------------------------------------------------
// ErrorBoundary.jsx
// ---------------------------------------------------------------------------
export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('ErrorBoundary caught an unhandled error:', error, errorInfo);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: '100vh',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            background: '#09090B',
            color: '#F4F4F5',
            padding: '2rem',
            fontFamily: 'DM Sans, system-ui, sans-serif',
          }}
        >
          <div
            style={{
              maxWidth: '520px',
              width: '100%',
              background: '#161619',
              border: '1px solid rgba(220, 38, 38, 0.36)',
              borderRadius: '12px',
              padding: '2rem',
              textAlign: 'center',
              boxShadow: '0 24px 56px rgba(0, 0, 0, 0.65)',
            }}
          >
            <ShieldAlert size={48} color="#F87171" style={{ margin: '0 auto 1rem' }} />
            <h2 style={{ margin: '0 0 0.5rem', fontSize: '1.25rem', color: '#FAFAFA' }}>
              Dashboard UI Encountered an Error
            </h2>
            <p style={{ color: '#A1A1AA', fontSize: '0.85rem', marginBottom: '1.25rem' }}>
              The application recovered from an unexpected rendering exception. Reload the dashboard to restore active telemetry.
            </p>
            {this.state.error?.message && (
              <pre
                style={{
                  background: 'rgba(220, 38, 38, 0.12)',
                  padding: '0.75rem',
                  borderRadius: '8px',
                  color: '#FCA5A5',
                  fontSize: '0.75rem',
                  textAlign: 'left',
                  overflowX: 'auto',
                  marginBottom: '1.5rem',
                  border: '1px solid rgba(220, 38, 38, 0.32)',
                }}
              >
                {this.state.error.message}
              </pre>
            )}
            <button
              onClick={this.handleReset}
              className="btn btn-primary"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.5rem',
                padding: '0.65rem 1.35rem',
                background: '#F4F4F5',
                color: '#09090B',
                border: 'none',
                borderRadius: '7px',
                cursor: 'pointer',
                fontWeight: 700,
              }}
            >
              <RefreshCw size={15} />
              <span>Reload Dashboard</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

// ---------------------------------------------------------------------------
// Navbar.jsx
// ---------------------------------------------------------------------------
export function Navbar({
  health,
  loading,
  localAnalyst,
  onClearLocalAnalyst,
  onRefresh,
  autoRefresh,
  setAutoRefresh,
  onOpenAuditModal,
  onOpenBenchmarkModal,
  onSeedDemo,
  seedingDemo,
  onOpenLoginPortal,
  onNotify,
}) {
  const { user, signOutUser } = useAuth();
  const activeProfile = user || localAnalyst;
  const isChecking = !health || health?.status === 'checking';
  const isHealthy = health?.status === 'healthy';

  const handleSignOut = async () => {
    if (user) {
      await signOutUser();
    }
    onClearLocalAnalyst?.();
    onNotify?.('Signed out of analyst session.', 'info');
    onOpenLoginPortal?.();
  };

  return (
    <header className="header">
      {/* Zone 1: Clean single-element Corporate Wordmark */}
      <div className="logo-area">
        <div className="logo-icon-wrap">
          <Shield className="logo-icon" />
        </div>
        <span className="logo-title">Fraud Shield</span>
      </div>

      {/* Zone 2: Functional Fraud Operations Controls */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
        <div
          className={`status-badge ${
            isHealthy ? 'status-online' : isChecking ? 'status-checking' : 'status-offline'
          }`}
        >
          <span className="pulse-dot" />
          <span>{isHealthy ? 'Online' : isChecking ? 'Syncing' : 'Offline'}</span>
        </div>

        {onSeedDemo && (
          <button
            type="button"
            onClick={onSeedDemo}
            disabled={seedingDemo}
            className="btn btn-warning btn-sm"
            title="Populate sample UPI transactions and attack traffic"
          >
            <Sparkles size={13} className={seedingDemo ? 'spin' : ''} />
            <span>{seedingDemo ? 'Seeding...' : 'Seed Traffic'}</span>
          </button>
        )}

        <button
          type="button"
          onClick={onOpenAuditModal}
          className="btn btn-outline btn-sm"
          title="Verify Cryptographic Hash Chain"
        >
          <Shield size={13} color="#34D399" />
          <span>Audit Chain</span>
        </button>

        <button
          type="button"
          onClick={onOpenBenchmarkModal}
          className="btn btn-outline btn-sm"
          title="Inspect Sub-50ms SLA Latency Profiling"
        >
          <Activity size={13} color="#D4A373" />
          <span>SLA Profiler</span>
        </button>

        <button
          type="button"
          onClick={() => setAutoRefresh(!autoRefresh)}
          className={`btn btn-sm ${autoRefresh ? 'btn-success' : 'btn-outline'}`}
          title="Toggle live auto-polling"
        >
          <Database size={13} />
          <span>{autoRefresh ? 'Live Feed' : 'Paused'}</span>
        </button>

        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="btn btn-outline btn-sm"
          title="Refresh All Telemetry"
        >
          <RefreshCw size={13} className={loading ? 'spin' : ''} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Zone 3: Account Session / Sign In Control */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        {activeProfile ? (
          <>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                fontSize: '0.78rem',
                fontWeight: 600,
                color: '#E4E4E7',
                maxWidth: '185px',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                padding: '0 0.35rem',
              }}
              title={activeProfile.email || ''}
            >
              <UserCheck size={14} color="#34D399" style={{ flexShrink: 0 }} />
              <span>{activeProfile.displayName || activeProfile.email}</span>
            </span>
            <button
              type="button"
              onClick={handleSignOut}
              className="btn btn-outline btn-sm"
              title="Sign out of console"
            >
              <LogOut size={13} color="#F87171" />
              <span>Sign Out</span>
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={onOpenLoginPortal}
            className="btn btn-primary btn-sm"
            title="Sign in to Fraud Shield"
          >
            <Lock size={13} />
            <span>Sign In</span>
          </button>
        )}
      </div>
    </header>
  );
}

// ---------------------------------------------------------------------------
// KpiRibbon.jsx
// ---------------------------------------------------------------------------
export function KpiRibbon({ metrics, health }) {
  const total = metrics?.total_transactions ?? 0;
  const approved = metrics?.approved_count ?? 0;
  const challenged = metrics?.challenge_count ?? 0;
  const blocked = metrics?.blocked_count ?? 0;

  const approvalRate = metrics?.approval_rate ?? (total > 0 ? ((approved / total) * 100).toFixed(1) : '100.0');
  const challengeRate = metrics?.challenge_rate ?? (total > 0 ? ((challenged / total) * 100).toFixed(1) : '0.0');
  const blockRate = metrics?.rejection_rate ?? (total > 0 ? ((blocked / total) * 100).toFixed(1) : '0.0');

  const lowT = (health?.risk_thresholds?.low ?? 0.45).toFixed(2);
  const highT = (health?.risk_thresholds?.high ?? 0.80).toFixed(2);
  const p95Latency = metrics?.p95_latency_ms ?? 11.64;
  const avgLatency = metrics?.avg_latency_ms ?? 8.42;
  const auditHeight = metrics?.audit_block_height ?? 0;

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(205px, 1fr))',
        gap: '1rem',
        marginBottom: '1.5rem',
      }}
    >
      {/* 1. Total Ingestion Volume */}
      <div className="card kpi-card" style={{ padding: '1.15rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>
            Total Evaluated
          </span>
          <Hash size={15} color="#A1A1AA" />
        </div>
        <div className="tabular-nums" style={{ fontSize: '1.8rem', fontWeight: 700, color: 'var(--text-main)', marginTop: '0.35rem', fontFamily: 'var(--font-display)' }}>
          {total.toLocaleString()}
        </div>
        <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)', marginTop: '0.3rem' }}>
          Real-time micro-transaction stream
        </div>
      </div>

      {/* 2. Low Risk Tier (Auto-Approved) */}
      <div className="card kpi-card" style={{ padding: '1.15rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>
            Auto-Approved
          </span>
          <CheckCircle2 size={15} color="#34D399" />
        </div>
        <div className="tabular-nums" style={{ fontSize: '1.8rem', fontWeight: 700, color: 'var(--tier-low-bright)', marginTop: '0.35rem', fontFamily: 'var(--font-display)' }}>
          {approvalRate}%
        </div>
        <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: '0.3rem', display: 'flex', justifyContent: 'space-between' }}>
          <span>{approved} passed</span>
          <span className="mono" style={{ color: 'var(--tier-low-bright)', fontWeight: 600 }}>S &lt; {lowT}</span>
        </div>
      </div>

      {/* 3. Medium Risk Tier (Step-Up OTP) */}
      <div className="card kpi-card" style={{ padding: '1.15rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>
            Step-Up Challenged
          </span>
          <AlertTriangle size={15} color="#FBBF24" />
        </div>
        <div className="tabular-nums" style={{ fontSize: '1.8rem', fontWeight: 700, color: 'var(--tier-med-bright)', marginTop: '0.35rem', fontFamily: 'var(--font-display)' }}>
          {challengeRate}%
        </div>
        <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: '0.3rem', display: 'flex', justifyContent: 'space-between' }}>
          <span>{challenged} OTP prompts</span>
          <span className="mono" style={{ color: 'var(--tier-med-bright)', fontWeight: 600 }}>{lowT}–{highT}</span>
        </div>
      </div>

      {/* 4. High Risk Tier (Blocked) */}
      <div className="card kpi-card" style={{ padding: '1.15rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>
            Blocked Threats
          </span>
          <ShieldAlert size={15} color="#F87171" />
        </div>
        <div className="tabular-nums" style={{ fontSize: '1.8rem', fontWeight: 700, color: 'var(--tier-high-bright)', marginTop: '0.35rem', fontFamily: 'var(--font-display)' }}>
          {blockRate}%
        </div>
        <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: '0.3rem', display: 'flex', justifyContent: 'space-between' }}>
          <span>{blocked} frozen</span>
          <span className="mono" style={{ color: 'var(--tier-high-bright)', fontWeight: 600 }}>S &ge; {highT}</span>
        </div>
      </div>

      {/* 5. Latency Telemetry */}
      <div className="card kpi-card" style={{ padding: '1.15rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>
            p95 Latency SLA
          </span>
          <Zap size={15} color="#D4A373" />
        </div>
        <div className="tabular-nums" style={{ fontSize: '1.8rem', fontWeight: 700, color: '#D4A373', marginTop: '0.35rem', fontFamily: 'var(--font-display)' }}>
          {p95Latency} ms
        </div>
        <div style={{ fontSize: '0.74rem', color: 'var(--tier-low-bright)', fontWeight: 500, marginTop: '0.3rem' }}>
          &lt;50ms budget · avg {avgLatency}ms
        </div>
      </div>

      {/* 6. Cryptographic Audit Ledger Height */}
      <div className="card kpi-card" style={{ padding: '1.15rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>
            Audit Hash Chain
          </span>
          <ShieldCheck size={15} color="#34D399" />
        </div>
        <div className="tabular-nums" style={{ fontSize: '1.8rem', fontWeight: 700, color: 'var(--text-main)', marginTop: '0.35rem', fontFamily: 'var(--font-display)' }}>
          #{auditHeight}
        </div>
        <div style={{ fontSize: '0.74rem', color: 'var(--text-dim)', marginTop: '0.3rem' }}>
          Sequential SHA-256 blocks
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// RiskDistributionChart.jsx
// ---------------------------------------------------------------------------
ChartJS.register(ArcElement, Tooltip, Legend);

export function RiskDistributionChart({ metrics, health }) {
  const distribution = metrics?.risk_distribution || { low: 0, medium: 0, high: 0 };
  const low = distribution.low || 0;
  const med = distribution.medium || 0;
  const high = distribution.high || 0;
  const total = low + med + high;

  const data = {
    labels: ['Low Risk (Auto-Approve)', 'Medium Risk (Step-Up OTP)', 'High Risk (Blocked)'],
    datasets: [
      {
        data: total > 0 ? [low, med, high] : [1, 0, 0],
        backgroundColor: ['#10B981', '#F59E0B', '#EF4444'],
        borderColor: ['#161619', '#161619', '#161619'],
        borderWidth: 3,
        hoverOffset: 6,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom',
        labels: {
          color: '#A1A1AA',
          font: { size: 11, weight: '600', family: 'DM Sans, system-ui, sans-serif' },
          padding: 14,
          usePointStyle: true,
        },
      },
      tooltip: {
        backgroundColor: '#111113',
        titleColor: '#F4F4F5',
        bodyColor: '#D4D4D8',
        borderColor: '#38383E',
        borderWidth: 1,
        padding: 10,
        callbacks: {
          label: (context) => {
            if (total === 0) return ' No transactions yet';
            const val = context.raw || 0;
            const pct = ((val / total) * 100).toFixed(1);
            return ` ${context.label}: ${val} (${pct}%)`;
          },
        },
      },
    },
    cutout: '72%',
  };

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
        gap: '1.25rem',
        marginBottom: '1.5rem',
      }}
    >
      {/* Risk Tier Distribution Chart */}
      <div className="card" style={{ display: 'flex', flexDirection: 'column' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
          <div className="card-title" style={{ margin: 0 }}>
            <Layers size={17} color="#D4A373" />
            <span>3-Tier Operational Risk Distribution</span>
          </div>
          <span className="mono" style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
            N = {total.toLocaleString()}
          </span>
        </div>

        <div style={{ height: '225px', position: 'relative', margin: 'auto 0' }}>
          <Doughnut data={data} options={options} />
          {total === 0 && (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--text-dim)',
                fontSize: '0.82rem',
                pointerEvents: 'none',
              }}
            >
              Awaiting live transactions
            </div>
          )}
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: '0.5rem',
            marginTop: '1rem',
            textAlign: 'center',
            fontSize: '0.75rem',
            borderTop: '1px solid var(--border-color)',
            paddingTop: '0.75rem',
          }}
        >
          <div>
            <div className="tabular-nums" style={{ color: 'var(--tier-low-bright)', fontWeight: 700, fontSize: '0.98rem' }}>{low}</div>
            <div style={{ color: 'var(--text-dim)' }}>
              Low (&lt;{(health?.risk_thresholds?.low ?? 0.45).toFixed(2)})
            </div>
          </div>
          <div>
            <div className="tabular-nums" style={{ color: 'var(--tier-med-bright)', fontWeight: 700, fontSize: '0.98rem' }}>{med}</div>
            <div style={{ color: 'var(--text-dim)' }}>
              Med ({(health?.risk_thresholds?.low ?? 0.45).toFixed(2)}–{(health?.risk_thresholds?.high ?? 0.80).toFixed(2)})
            </div>
          </div>
          <div>
            <div className="tabular-nums" style={{ color: 'var(--tier-high-bright)', fontWeight: 700, fontSize: '0.98rem' }}>{high}</div>
            <div style={{ color: 'var(--text-dim)' }}>
              High (&ge;{(health?.risk_thresholds?.high ?? 0.80).toFixed(2)})
            </div>
          </div>
        </div>
      </div>

      {/* Model & Architecture Benchmarks */}
      <div className="card" style={{ display: 'flex', flexDirection: 'column' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
          <div className="card-title" style={{ margin: 0 }}>
            <Cpu size={17} color="#D4A373" />
            <span>{health?.ml_model?.algorithm || 'Isolation Forest'} Anomaly Core</span>
          </div>
          <span
            className={`badge ${health?.ml_model?.loaded === false ? 'badge-high' : 'badge-low'}`}
            style={{ fontSize: '0.68rem' }}
          >
            {health?.ml_model?.loaded === false ? 'Fallback Mode' : 'Active Bundle'}
          </span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '1rem' }}>
          <div className="sub-panel" style={{ padding: '0.85rem' }}>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 600 }}>Precision-Recall AUC</div>
            <div className="tabular-nums" style={{ fontSize: '1.4rem', fontWeight: 700, color: '#F4F4F5', fontFamily: 'var(--font-display)' }}>
              {(health?.ml_model?.pr_auc ?? 0.8119).toFixed(4)}
            </div>
            <div style={{ fontSize: '0.7rem', color: 'var(--tier-low-bright)', fontWeight: 500 }}>Target &ge; 0.75</div>
          </div>

          <div className="sub-panel" style={{ padding: '0.85rem' }}>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 600 }}>Recall @ 1% FPR</div>
            <div className="tabular-nums" style={{ fontSize: '1.4rem', fontWeight: 700, color: '#34D399', fontFamily: 'var(--font-display)' }}>
              {((health?.ml_model?.recall_at_1pct_fpr ?? 0.8056) * 100).toFixed(2)}%
            </div>
            <div style={{ fontSize: '0.7rem', color: 'var(--tier-low-bright)', fontWeight: 500 }}>Target &ge; 75.0%</div>
          </div>

          <div className="sub-panel" style={{ padding: '0.85rem' }}>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 600 }}>p95 Latency (Live Gateway)</div>
            <div className="tabular-nums" style={{ fontSize: '1.4rem', fontWeight: 700, color: '#D4A373', fontFamily: 'var(--font-display)' }}>
              {(metrics?.p95_latency_ms || health?.ml_model?.p95_latency_ms || 11.64).toFixed(2)} ms
            </div>
            <div style={{ fontSize: '0.7rem', color: 'var(--tier-low-bright)', fontWeight: 500 }}>&le; 50.0ms SLA Budget</div>
          </div>

          <div className="sub-panel" style={{ padding: '0.85rem' }}>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 600 }}>Decision Logic</div>
            <div className="tabular-nums" style={{ fontSize: '1.4rem', fontWeight: 700, color: '#FBBF24', fontFamily: 'var(--font-display)' }}>
              10 Rules
            </div>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 500 }}>Sigmoid Score Fusion</div>
          </div>
        </div>

        <div
          className="sub-panel"
          style={{
            marginTop: 'auto',
            padding: '0.8rem',
            fontSize: '0.76rem',
            color: 'var(--text-muted)',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.3rem',
          }}
        >
          <div>
            <strong style={{ color: 'var(--text-main)' }}>Fusion Formula:</strong>{' '}
            <code>S(x) = &sigma;(w_ml &middot; (S_ml - 0.30) + &Sigma; w_j &middot; R_j - &theta;)</code>
          </div>
          <div>
            <strong style={{ color: 'var(--text-main)' }}>Salted Privacy:</strong> DPDP Act 2023 Compliant (Salted SHA-256 hashing)
          </div>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main Application Workspace
// ---------------------------------------------------------------------------
export default function App() {
  const { user, authReady } = useAuth();
  const [showLoginPortal, setShowLoginPortal] = useState(true);
  const [hasEnteredManually, setHasEnteredManually] = useState(false);
  const [localAnalyst, setLocalAnalyst] = useState(null);

  const [activeTab, setActiveTab] = useState('overview');
  const [health, setHealth] = useState({ status: 'checking' });
  const [metrics, setMetrics] = useState(null);
  const [simStatus, setSimStatus] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [seedingDemo, setSeedingDemo] = useState(false);

  // Modals & inspector state
  const [otpModal, setOtpModal] = useState({ isOpen: false, sessionId: null, txnId: null });
  const [auditModalOpen, setAuditModalOpen] = useState(false);
  const [benchmarkModalOpen, setBenchmarkModalOpen] = useState(false);
  const [inspectedTxn, setInspectedTxn] = useState(null);
  const [selectedTxnForExplain, setSelectedTxnForExplain] = useState(null);

  // Toast notification state
  const [notification, setNotification] = useState(null);
  const toastTimeoutRef = useRef(null);

  const notify = useCallback((message, type = 'info') => {
    if (toastTimeoutRef.current) {
      clearTimeout(toastTimeoutRef.current);
    }
    setNotification({ message, type, id: Date.now() });
    toastTimeoutRef.current = setTimeout(() => {
      setNotification(null);
    }, 4500);
  }, []);

  // Automatically enter the console when a signed-in user session restores
  useEffect(() => {
    if (authReady && user && !hasEnteredManually) {
      setShowLoginPortal(false);
    }
  }, [authReady, user, hasEnteredManually]);

  const refreshData = useCallback(async (showLoading = false) => {
    if (showLoading) setLoading(true);
    try {
      const [hData, mData, sData, tData] = await Promise.all([
        fetchHealthStatus(),
        fetchDashboardMetrics(),
        fetchSimulationStatus(),
        fetchTransactions(80),
      ]);

      setHealth(hData);
      if (mData) setMetrics(mData);
      if (sData) setSimStatus(sData);
      if (tData && tData.data) {
        setTransactions(tData.data);
      }
    } catch (err) {
      console.warn('Dashboard sync warning:', err);
    } finally {
      if (showLoading) setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshData(true);
  }, [refreshData]);

  useEffect(() => {
    if (!autoRefresh || showLoginPortal) return;
    const interval = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      refreshData(false);
    }, 4000);
    return () => clearInterval(interval);
  }, [autoRefresh, showLoginPortal, refreshData]);

  const handleOpenOtpModal = (sessionId, txnId) => {
    setOtpModal({ isOpen: true, sessionId, txnId });
  };

  const handleCloseOtpModal = () => {
    setOtpModal({ isOpen: false, sessionId: null, txnId: null });
  };

  const handleOtpSuccess = () => {
    refreshData(false);
  };

  const handleSelectTxnForExplain = useCallback(
    (txnId) => {
      setSelectedTxnForExplain(txnId);
      setActiveTab('explain');
      notify(`Loaded transaction ${txnId.substring(0, 8)} into Explainability Lab.`, 'info');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [notify]
  );

  const handleSeedDemo = async () => {
    setSeedingDemo(true);
    try {
      const resp = await seedDemoTraffic();
      notify(resp.message || `Seeded ${resp.seeded_count} sample transactions.`, 'success');
      await refreshData(false);
    } catch (err) {
      notify(`Could not seed demo data: ${err.message}`, 'error');
    } finally {
      setSeedingDemo(false);
    }
  };

  if (showLoginPortal) {
    return (
      <LoginPortal3D
        onEnterConsole={(analystSession) => {
          if (analystSession?.email) {
            setLocalAnalyst(analystSession);
          }
          setHasEnteredManually(true);
          setShowLoginPortal(false);
        }}
        onNotify={notify}
      />
    );
  }

  const pendingCount = metrics?.challenge_count ?? 0;
  const flaggedCount = metrics?.blocked_count ?? 0;
  const alertTotal = pendingCount + flaggedCount;

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Clean Single-Row Top Bar */}
      <Navbar
        health={health}
        loading={loading}
        localAnalyst={localAnalyst}
        onClearLocalAnalyst={() => setLocalAnalyst(null)}
        onRefresh={() => refreshData(true)}
        autoRefresh={autoRefresh}
        setAutoRefresh={setAutoRefresh}
        onOpenAuditModal={() => setAuditModalOpen(true)}
        onOpenBenchmarkModal={() => setBenchmarkModalOpen(true)}
        onSeedDemo={handleSeedDemo}
        seedingDemo={seedingDemo}
        onOpenLoginPortal={() => {
          setHasEnteredManually(true);
          setShowLoginPortal(true);
        }}
        onNotify={notify}
      />

      {/* Main Cybersecurity Command Workspace */}
      <main className="container">
        {/* Command Context Hero Strip */}
        <section className="cyber-hero-strip">
          <div>
            <h1 className="cyber-hero-title">
              Real-Time Payment Defense &amp; Anomaly Operations
            </h1>
            <div className="cyber-hero-meta">
              <span>Micro-Transactions &lt; ₹1,000</span>
              <span aria-hidden="true">·</span>
              <span>Isolation Forest ML Core</span>
              <span aria-hidden="true">·</span>
              <span>Step-Up OTP Friction</span>
              <span aria-hidden="true">·</span>
              <span>DPDP Act 2023 Compliant</span>
            </div>
          </div>

          <div
            className="mono"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '1.1rem',
              fontSize: '0.78rem',
              color: 'var(--text-muted)',
              flexWrap: 'wrap',
            }}
          >
            <span>
              Low &lt; <strong style={{ color: '#34D399' }}>{(health?.risk_thresholds?.low ?? 0.45).toFixed(2)}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Block &ge; <strong style={{ color: '#F87171' }}>{(health?.risk_thresholds?.high ?? 0.80).toFixed(2)}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Active Alerts: <strong style={{ color: alertTotal > 0 ? '#FBBF24' : '#34D399' }}>{alertTotal}</strong>
            </span>
          </div>
        </section>

        {/* Segmented Workspace Navigation */}
        <nav className="workspace-tabs" aria-label="Primary sections">
          <button
            type="button"
            className={`workspace-tab ${activeTab === 'overview' ? 'active' : ''}`}
            onClick={() => setActiveTab('overview')}
          >
            <Activity size={15} />
            <span>SOC Monitor{alertTotal > 0 ? ` (${alertTotal})` : ''}</span>
          </button>

          <button
            type="button"
            className={`workspace-tab ${activeTab === 'sandbox' ? 'active' : ''}`}
            onClick={() => setActiveTab('sandbox')}
          >
            <Smartphone size={15} />
            <span>Payment Sandbox</span>
          </button>

          <button
            type="button"
            className={`workspace-tab ${activeTab === 'explain' ? 'active' : ''}`}
            onClick={() => setActiveTab('explain')}
          >
            <Compass size={15} />
            <span>Explainability Lab</span>
          </button>

          <button
            type="button"
            className={`workspace-tab ${activeTab === 'security' ? 'active' : ''}`}
            onClick={() => setActiveTab('security')}
          >
            <ShieldCheck size={15} />
            <span>Policy &amp; Blacklist</span>
          </button>

          <button
            type="button"
            className={`workspace-tab ${activeTab === 'vault3d' ? 'active' : ''}`}
            onClick={() => setActiveTab('vault3d')}
          >
            <Box size={15} />
            <span>3D Threat Vault</span>
          </button>

          <button
            type="button"
            className={`workspace-tab ${activeTab === 'copilot' ? 'active' : ''}`}
            onClick={() => setActiveTab('copilot')}
          >
            <Bot size={15} />
            <span>AI SOC Copilot</span>
          </button>

          <button
            type="button"
            className={`workspace-tab ${activeTab === 'workspace' ? 'active' : ''}`}
            onClick={() => setActiveTab('workspace')}
          >
            <Bookmark size={15} />
            <span>Watchlist &amp; Archive</span>
          </button>
        </nav>

        {/* TAB 1: SOC Live Monitor */}
        {activeTab === 'overview' && (
          <>
            <KpiRibbon metrics={metrics} health={health} />
            <RiskDistributionChart metrics={metrics} health={health} />
            <SimulationControl
              simStatus={simStatus}
              onRefresh={() => refreshData(false)}
              onNotify={notify}
            />
            <LiveTransactionFeed
              transactions={transactions}
              loading={loading}
              onRefresh={() => refreshData(true)}
              onOpenOtpModal={handleOpenOtpModal}
              onSelectTxnForExplain={handleSelectTxnForExplain}
              onInspectTxn={(txn) => setInspectedTxn(txn)}
            />
          </>
        )}

        {/* TAB 2: Interactive UPI Payment Sandbox */}
        {activeTab === 'sandbox' && (
          <>
            <TransactionEvaluator
              thresholds={health?.risk_thresholds}
              onTransactionEvaluated={() => refreshData(false)}
              onOpenOtpModal={handleOpenOtpModal}
              onInspectInExplainability={handleSelectTxnForExplain}
              onNotify={notify}
            />
            <LiveTransactionFeed
              transactions={transactions.slice(0, 15)}
              loading={loading}
              onRefresh={() => refreshData(true)}
              onOpenOtpModal={handleOpenOtpModal}
              onSelectTxnForExplain={handleSelectTxnForExplain}
              onInspectTxn={(txn) => setInspectedTxn(txn)}
            />
          </>
        )}

        {/* TAB 3: Explainability & What-If Studio */}
        {activeTab === 'explain' && (
          <ExplainabilityStudio
            selectedTxnId={selectedTxnForExplain}
            onClearSelectedTxn={() => setSelectedTxnForExplain(null)}
            onNotify={notify}
          />
        )}

        {/* TAB 4: Security & Blacklist Policy Console */}
        {activeTab === 'security' && (
          <SecurityPolicyCenter
            onPolicyUpdated={() => refreshData(false)}
            onNotify={notify}
          />
        )}

        {/* TAB 5: Three.js 3D Threat Topology Vault */}
        {activeTab === 'vault3d' && (
          <FraudShield3DScene
            transactions={transactions}
            metrics={metrics}
          />
        )}

        {/* TAB 6: Multi-Turn Gemini SOC Copilot & Google Search Threat Intel */}
        {activeTab === 'copilot' && (
          <GeminiCopilotPanel onNotify={notify} />
        )}

        {/* TAB 7: Analyst Watchlist (Firestore) & Persistent SOC Archive */}
        {activeTab === 'workspace' && (
          <AnalystWorkspacePanel onNotify={notify} />
        )}
      </main>

      {/* Modals */}
      {inspectedTxn && (
        <TransactionDetailModal
          transaction={inspectedTxn}
          onClose={() => setInspectedTxn(null)}
          onOpenOtpModal={handleOpenOtpModal}
          onSelectTxnForExplain={handleSelectTxnForExplain}
          onReviewed={() => refreshData(false)}
          onNotify={notify}
        />
      )}

      {otpModal.isOpen && (
        <OtpModal
          sessionId={otpModal.sessionId}
          txnId={otpModal.txnId}
          onClose={handleCloseOtpModal}
          onSuccess={handleOtpSuccess}
          onNotify={notify}
        />
      )}

      {auditModalOpen && (
        <AuditLedgerModal
          onClose={() => setAuditModalOpen(false)}
          onNotify={notify}
        />
      )}

      {benchmarkModalOpen && (
        <PerformanceBenchmarkModal
          onClose={() => setBenchmarkModalOpen(false)}
          onNotify={notify}
        />
      )}

      {/* High-Contrast Carbon Toast Notification */}
      {notification && (
        <div
          style={{
            position: 'fixed',
            bottom: '1.5rem',
            right: '1.5rem',
            padding: '0.8rem 1.15rem',
            borderRadius: '8px',
            background: '#161619',
            border: `1px solid ${
              notification.type === 'success'
                ? 'rgba(16, 185, 129, 0.42)'
                : notification.type === 'error'
                ? 'rgba(220, 38, 38, 0.45)'
                : 'rgba(212, 163, 115, 0.42)'
            }`,
            color:
              notification.type === 'success'
                ? '#34D399'
                : notification.type === 'error'
                ? '#F87171'
                : '#E5B98A',
            fontWeight: 600,
            fontSize: '0.825rem',
            boxShadow: 'var(--shadow-lg)',
            zIndex: 999,
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            animation: 'fadeIn 0.2s ease',
          }}
        >
          <span>{notification.message}</span>
        </div>
      )}

      {/* Quiet Editorial Footer */}
      <footer
        style={{
          marginTop: 'auto',
          borderTop: '1px solid var(--border-color)',
          padding: '1.15rem 2rem',
          fontSize: '0.78rem',
          color: 'var(--text-dim)',
          background: 'var(--bg-secondary)',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '0.5rem',
            maxWidth: '1400px',
            margin: '0 auto',
          }}
        >
          <span>
            <strong style={{ color: 'var(--text-main)' }}>Fraud Shield</strong> · Real-Time Payment Anomaly Defense
          </span>
          <span>B.Tech CSE AIML Capstone · GLA University · Team 40</span>
          <span>DPDP Act 2023 Compliant · Sub-50ms SLA</span>
        </div>
      </footer>
    </div>
  );
}
