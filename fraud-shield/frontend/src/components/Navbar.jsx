import React from 'react';
import {
  Shield,
  RefreshCw,
  Database,
  Activity,
  Sparkles,
  LogOut,
  UserCheck,
  Lock,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Navbar({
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
