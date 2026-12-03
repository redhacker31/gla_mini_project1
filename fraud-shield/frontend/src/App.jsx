import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Activity, Smartphone, Compass, ShieldCheck, Box, Bot, Bookmark } from 'lucide-react';
import { useAuth } from './context/AuthContext';
import LoginPortal3D from './components/LoginPortal3D';
import Navbar from './components/Navbar';
import KpiRibbon from './components/KpiRibbon';
import RiskDistributionChart from './components/RiskDistributionChart';
import SimulationControl from './components/SimulationControl';
import TransactionEvaluator from './components/TransactionEvaluator';
import LiveTransactionFeed from './components/LiveTransactionFeed';
import ExplainabilityStudio from './components/ExplainabilityStudio';
import SecurityPolicyCenter from './components/SecurityPolicyCenter';
import FraudShield3DScene from './components/FraudShield3DScene';
import GeminiCopilotPanel from './components/GeminiCopilotPanel';
import AnalystWorkspacePanel from './components/AnalystWorkspacePanel';
import OtpModal from './components/OtpModal';
import AuditLedgerModal from './components/AuditLedgerModal';
import PerformanceBenchmarkModal from './components/PerformanceBenchmarkModal';
import TransactionDetailModal from './components/TransactionDetailModal';
import {
  fetchHealthStatus,
  fetchDashboardMetrics,
  fetchSimulationStatus,
  fetchTransactions,
  seedDemoTraffic,
} from './services/api';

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
