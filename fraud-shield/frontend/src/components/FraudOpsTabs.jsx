import React, { useState, useEffect, useCallback } from 'react';
import { Play, Square, Zap, ShieldAlert, Users, TrendingUp, ShoppingBag, Activity, Send, Lock, Smartphone, Compass, CreditCard, History, RefreshCw, Search, KeyRound, Download, Eye, Sliders, FileText, Key, Plus, Trash2, CheckCircle2, AlertTriangle, FileCode } from 'lucide-react';
import { startSimulation, stopSimulation, triggerScenario, evaluateTransaction, fetchWhatIfAnalysis, fetchTransactionExplanation, fetchSecurityStatus, fetchBlacklistAndPolicy, addBlacklistVpa, removeBlacklistVpa, updateRiskThresholds, generateHmacSignature, verifyHmacSignature } from '../services/api';

// ---------------------------------------------------------------------------
// SimulationControl.jsx
// ---------------------------------------------------------------------------
export function SimulationControl({
  simStatus,
  onRefresh,
  onNotify,
}) {
  const [loadingAction, setLoadingAction] = useState(false);
  const [tpsRate, setTpsRate] = useState(2.0);
  const [fraudRatio, setFraudRatio] = useState(0.15);
  const [lastScenarioResult, setLastScenarioResult] = useState(null);

  const isRunning = simStatus?.running ?? simStatus?.is_running ?? false;
  const currentTps = simStatus?.rate_tps ?? simStatus?.current_tps ?? tpsRate;

  const handleToggleSimulation = async () => {
    setLoadingAction(true);
    try {
      if (isRunning) {
        await stopSimulation();
        onNotify?.('Simulation stream halted.', 'info');
      } else {
        await startSimulation({
          rate_tps: parseFloat(tpsRate),
          fraud_ratio: parseFloat(fraudRatio),
          burst_interval_seconds: 15,
        });
        onNotify?.(`Simulation stream active at ${tpsRate} TPS.`, 'success');
      }
      onRefresh();
    } catch (err) {
      onNotify?.(`Failed to toggle simulation: ${err.message}`, 'error');
    } finally {
      setLoadingAction(false);
    }
  };

  const handleTrigger = async (scenarioType, label) => {
    setLoadingAction(true);
    setLastScenarioResult(null);
    try {
      const result = await triggerScenario(scenarioType, 'user_analyst_test', 3);
      const evaluations = result?.results || result?.evaluations || [];
      const count = result?.transactions_generated ?? result?.count ?? evaluations.length;
      setLastScenarioResult({
        type: label,
        count,
        evaluations,
        data: result,
      });
      onNotify?.(`Triggered scenario: ${label}`, 'success');
      onRefresh();
    } catch (err) {
      onNotify?.(`Scenario execution failed: ${err.message}`, 'error');
    } finally {
      setLoadingAction(false);
    }
  };

  return (
    <div className="card" style={{ marginBottom: '1.5rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem', marginBottom: '1rem' }}>
        <div className="card-title" style={{ margin: 0 }}>
          <Activity size={18} color="#DC2626" />
          <span>Simulation &amp; Adversarial Attack Streaming Center</span>
        </div>

        {/* Live Simulation Status Indicator */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div className={`status-badge ${isRunning ? 'status-online' : 'status-checking'}`}>
            <span className="pulse-dot"></span>
            <span>{isRunning ? `Streaming Active (${currentTps} TPS)` : 'Generator Idle'}</span>
          </div>

          <button
            onClick={handleToggleSimulation}
            disabled={loadingAction}
            className={`btn btn-sm ${isRunning ? 'btn-danger' : 'btn-success'}`}
          >
            {isRunning ? (
              <>
                <Square size={13} />
                <span>Stop Stream</span>
              </>
            ) : (
              <>
                <Play size={13} />
                <span>Start Stream</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Stream Configuration Bar */}
      <div
        className="sub-panel"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '1.5rem',
          flexWrap: 'wrap',
          padding: '0.85rem 1rem',
          marginBottom: '1rem',
          fontSize: '0.8rem',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>Throughput Rate:</span>
          <select
            value={tpsRate}
            onChange={(e) => setTpsRate(e.target.value)}
            disabled={isRunning}
            className="form-select"
            style={{ width: 'auto', padding: '0.3rem 0.6rem', fontSize: '0.75rem' }}
          >
            <option value="1.0">1.0 TPS (Low Load)</option>
            <option value="2.0">2.0 TPS (Default)</option>
            <option value="5.0">5.0 TPS (Moderate)</option>
            <option value="10.0">10.0 TPS (Stress Load)</option>
          </select>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>Adversarial Attack Ratio:</span>
          <select
            value={fraudRatio}
            onChange={(e) => setFraudRatio(e.target.value)}
            disabled={isRunning}
            className="form-select"
            style={{ width: 'auto', padding: '0.3rem 0.6rem', fontSize: '0.75rem' }}
          >
            <option value="0.05">5% Fraud Injections</option>
            <option value="0.15">15% Fraud Injections (Balanced)</option>
            <option value="0.30">30% High Attack Infiltration</option>
          </select>
        </div>

        <div style={{ marginLeft: 'auto', color: 'var(--text-muted)', fontSize: '0.78rem' }}>
          Session Emitted: <strong style={{ color: 'var(--text-main)' }}>{simStatus?.total_generated ?? 0}</strong> txns
        </div>
      </div>

      {/* On-Demand Scenario Buttons */}
      <div>
        <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '0.55rem' }}>
          On-Demand Adversarial Threat Injections &amp; Testing Scenarios
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.75rem' }}>
          <button
            onClick={() => handleTrigger('ROUTINE', 'Routine Grocery Micro-Payment')}
            disabled={loadingAction}
            className="btn btn-outline"
            style={{ justifyContent: 'flex-start', padding: '0.7rem 0.9rem' }}
          >
            <ShoppingBag size={16} color="#059669" />
            <div style={{ textAlign: 'left' }}>
              <div style={{ color: 'var(--text-main)', fontSize: '0.82rem', fontWeight: 700 }}>Routine Commerce</div>
              <div style={{ color: 'var(--text-dim)', fontSize: '0.7rem', fontWeight: 500 }}>Benign kirana INR 15-350</div>
            </div>
          </button>

          <button
            onClick={() => handleTrigger('VELOCITY_BURST', 'Velocity Rapid-Fire Attack')}
            disabled={loadingAction}
            className="btn btn-outline"
            style={{ justifyContent: 'flex-start', padding: '0.7rem 0.9rem' }}
          >
            <Zap size={16} color="#D97706" />
            <div style={{ textAlign: 'left' }}>
              <div style={{ color: 'var(--text-main)', fontSize: '0.82rem', fontWeight: 700 }}>Velocity Burst</div>
              <div style={{ color: 'var(--text-dim)', fontSize: '0.7rem', fontWeight: 500 }}>Rapid-fire &lt;15s bursts</div>
            </div>
          </button>

          <button
            onClick={() => handleTrigger('SMURFING', 'Multi-Mule Smurfing Ring')}
            disabled={loadingAction}
            className="btn btn-outline"
            style={{ justifyContent: 'flex-start', padding: '0.7rem 0.9rem' }}
          >
            <Users size={16} color="#D4A373" />
            <div style={{ textAlign: 'left' }}>
              <div style={{ color: 'var(--text-main)', fontSize: '0.82rem', fontWeight: 700 }}>Mule Smurfing</div>
              <div style={{ color: 'var(--text-dim)', fontSize: '0.7rem', fontWeight: 500 }}>Structured micro-transfers</div>
            </div>
          </button>

          <button
            onClick={() => handleTrigger('BLACKLIST_HIT', 'Blacklisted Syndicate Mule Hit')}
            disabled={loadingAction}
            className="btn btn-outline"
            style={{ justifyContent: 'flex-start', padding: '0.7rem 0.9rem' }}
          >
            <ShieldAlert size={16} color="#DC2626" />
            <div style={{ textAlign: 'left' }}>
              <div style={{ color: 'var(--text-main)', fontSize: '0.82rem', fontWeight: 700 }}>Blacklist Hit</div>
              <div style={{ color: 'var(--text-dim)', fontSize: '0.7rem', fontWeight: 500 }}>Known mule VPA match</div>
            </div>
          </button>

          <button
            onClick={() => handleTrigger('AMOUNT_SPIKE', 'Amount Spike Anomaly')}
            disabled={loadingAction}
            className="btn btn-outline"
            style={{ justifyContent: 'flex-start', padding: '0.7rem 0.9rem' }}
          >
            <TrendingUp size={16} color="#D4A373" />
            <div style={{ textAlign: 'left' }}>
              <div style={{ color: 'var(--text-main)', fontSize: '0.82rem', fontWeight: 700 }}>Amount Spike</div>
              <div style={{ color: 'var(--text-dim)', fontSize: '0.7rem', fontWeight: 500 }}>10x baseline deviation</div>
            </div>
          </button>
        </div>
      </div>

      {/* Scenario Execution Result Banner */}
      {lastScenarioResult && (
        <div
          style={{
            marginTop: '1rem',
            padding: '0.95rem 1.1rem',
            background: 'var(--accent-coral-tint)',
            borderRadius: '10px',
            border: '1px solid var(--accent-coral-border)',
            fontSize: '0.8rem',
            animation: 'fadeIn 0.2s ease',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.6rem', flexWrap: 'wrap', gap: '0.5rem' }}>
            <span style={{ fontWeight: 700, color: 'var(--accent-coral-hover)' }}>
              Execution Summary: {lastScenarioResult.type}
            </span>
            <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>
              Evaluated {lastScenarioResult.count ?? lastScenarioResult.data?.count ?? 0} transactions
            </span>
          </div>

          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            {(lastScenarioResult.evaluations || lastScenarioResult.data?.evaluations || []).map((ev, idx) => (
              <div
                key={idx}
                style={{
                  background: 'var(--bg-card)',
                  padding: '0.45rem 0.7rem',
                  borderRadius: '8px',
                  border: '1px solid var(--border-color)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                }}
              >
                <span style={{ fontWeight: 600, color: 'var(--text-main)' }}>
                  Txn #{idx + 1}: ₹{typeof ev.amount === 'number' ? ev.amount.toFixed(2) : ev.amount}
                </span>
                <span
                  className={`badge ${
                    ev.risk_tier === 'LOW' ? 'badge-low' : ev.risk_tier === 'MEDIUM' ? 'badge-med' : 'badge-high'
                  }`}
                >
                  {ev.risk_tier} (S={(ev.composite_score ?? 0).toFixed(3)})
                </span>
                <span className="mono" style={{ color: 'var(--text-muted)', fontSize: '0.7rem' }}>{ev.status}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// TransactionEvaluator.jsx
// ---------------------------------------------------------------------------
export function TransactionEvaluator({
  thresholds = { low: 0.45, high: 0.80 },
  onTransactionEvaluated,
  onOpenOtpModal,
  onInspectInExplainability,
  onNotify,
}) {
  const [formData, setFormData] = useState({
    user_id: 'user_ramesh_rural_01',
    amount: '150.00',
    recipient_vpa: 'local_kirana@paytm',
    merchant_category: 'grocery',
    channel: 'QR_SCAN',
    device_id: 'dev_android_102',
  });

  const [autoOpenOtp, setAutoOpenOtp] = useState(true);
  const [loading, setLoading] = useState(false);
  const [evalResult, setEvalResult] = useState(null);

  const lowThresh = thresholds?.low ?? 0.45;
  const highThresh = thresholds?.high ?? 0.80;

  const applyPreset = (preset) => {
    if (preset === 'tea') {
      setFormData({
        user_id: 'user_priya_teacher_02',
        amount: '35.00',
        recipient_vpa: 'chai.corner@okaxis',
        merchant_category: 'food',
        channel: 'QR_SCAN',
        device_id: 'dev_android_204',
      });
    } else if (preset === 'routine') {
      setFormData({
        user_id: 'user_ramesh_rural_01',
        amount: '120.00',
        recipient_vpa: 'local_kirana@paytm',
        merchant_category: 'grocery',
        channel: 'QR_SCAN',
        device_id: 'dev_android_102',
      });
    } else if (preset === 'velocity') {
      setFormData({
        user_id: `usr_burst_${Math.floor(Math.random() * 900 + 100)}`,
        amount: '480.00',
        recipient_vpa: 'suspicious_mule_01@ybl',
        merchant_category: 'p2p',
        channel: 'UPI_APP',
        device_id: 'dev_unknown_999',
      });
    } else if (preset === 'smurfing') {
      setFormData({
        user_id: 'user_smurf_syndicate',
        amount: '990.00',
        recipient_vpa: 'layering_aggregator@icici',
        merchant_category: 'p2p',
        channel: 'P2P_INTENT',
        device_id: 'dev_emulator_v3',
      });
    } else if (preset === 'blacklist') {
      setFormData({
        user_id: 'user_targeted_victim',
        amount: '350.00',
        recipient_vpa: 'blacklisted_mule99@upi',
        merchant_category: 'miscellaneous',
        channel: 'COLLECT_REQUEST',
        device_id: 'dev_android_456',
      });
    }
  };

  const handleEvaluationResponse = (response) => {
    setEvalResult(response);
    onTransactionEvaluated?.(response);

    if (response.status === 'APPROVED') {
      onNotify?.(`Approved ₹${response.amount.toFixed(2)} in ${response.latency_ms.toFixed(1)}ms`, 'success');
    } else if (response.status === 'PENDING_VERIFICATION') {
      onNotify?.(`Step-Up OTP Challenge triggered (S=${response.composite_score.toFixed(3)})`, 'info');
      if (autoOpenOtp && response.session_id) {
        onOpenOtpModal?.(response.session_id, response.txn_id);
      }
    } else {
      onNotify?.(`Blocked High-Risk Transfer (S=${response.composite_score.toFixed(3)})`, 'error');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setEvalResult(null);

    const payload = {
      user_id: formData.user_id,
      amount: parseFloat(formData.amount),
      recipient_id: formData.recipient_vpa,
      recipient_vpa: formData.recipient_vpa,
      merchant_category: formData.merchant_category,
      channel: formData.channel,
      device_id: formData.device_id,
    };

    try {
      const response = await evaluateTransaction(payload);
      handleEvaluationResponse(response);
    } catch (err) {
      onNotify?.(`Evaluation failed: ${err.message}`, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleRapidBurst = async () => {
    setLoading(true);
    setEvalResult(null);
    try {
      const payload = {
        user_id: formData.user_id,
        amount: parseFloat(formData.amount),
        recipient_id: formData.recipient_vpa,
        recipient_vpa: formData.recipient_vpa,
        merchant_category: formData.merchant_category,
        channel: formData.channel,
        device_id: formData.device_id,
      };
      let lastResp = null;
      for (let i = 0; i < 3; i++) {
        lastResp = await evaluateTransaction(payload);
        onTransactionEvaluated?.(lastResp);
        if (i < 2) await new Promise((r) => setTimeout(r, 60));
      }
      if (lastResp) {
        handleEvaluationResponse(lastResp);
      }
    } catch (err) {
      onNotify?.(`Burst failed: ${err.message}`, 'error');
    } finally {
      setLoading(false);
    }
  };

  const getTierColor = (tier) => {
    if (tier === 'LOW') return 'var(--tier-low)';
    if (tier === 'MEDIUM') return 'var(--tier-med)';
    return 'var(--tier-high)';
  };

  const getTierBg = (tier) => {
    if (tier === 'LOW') return 'var(--tier-low-bg)';
    if (tier === 'MEDIUM') return 'var(--tier-med-bg)';
    return 'var(--tier-high-bg)';
  };

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '1.5rem', marginBottom: '1.5rem' }}>
      {/* LEFT PANE: Interactive Mobile UPI Checkout Prototype */}
      <div className="card">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.85rem', flexWrap: 'wrap', gap: '0.5rem' }}>
          <div className="card-title" style={{ margin: 0 }}>
            <Smartphone size={18} color="#DC2626" />
            <span>UPI Micro-Payment Checkout Simulator</span>
          </div>
          <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 500, cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={autoOpenOtp}
              onChange={(e) => setAutoOpenOtp(e.target.checked)}
            />
            <span>Auto-open OTP prompt</span>
          </label>
        </div>

        {/* Quick Presets Ribbon */}
        <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', marginBottom: '1.15rem' }}>
          <button type="button" onClick={() => applyPreset('tea')} className="btn btn-outline btn-sm">
            ☕ Tea Stall (₹35)
          </button>
          <button type="button" onClick={() => applyPreset('routine')} className="btn btn-outline btn-sm">
            🛒 Kirana Store (₹120)
          </button>
          <button type="button" onClick={() => applyPreset('velocity')} className="btn btn-outline btn-sm">
            ⚡ Velocity Test (₹480)
          </button>
          <button type="button" onClick={() => applyPreset('smurfing')} className="btn btn-outline btn-sm">
            🌊 Smurfing (₹990)
          </button>
          <button type="button" onClick={() => applyPreset('blacklist')} className="btn btn-outline btn-sm">
            🚫 Blacklisted Mule (₹350)
          </button>
        </div>

        {/* Payment Form */}
        <form onSubmit={handleSubmit}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem' }}>
            <div className="form-group">
              <label className="form-label">Payer User ID</label>
              <input
                type="text"
                className="form-input"
                value={formData.user_id}
                onChange={(e) => setFormData({ ...formData, user_id: e.target.value })}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Amount (INR &lt; 1000)</label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                max="999.99"
                className="form-input"
                value={formData.amount}
                onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                required
              />
              <div style={{ display: 'flex', gap: '0.35rem', marginTop: '0.4rem' }}>
                {['45.00', '120.00', '480.00', '950.00'].map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setFormData({ ...formData, amount: amt })}
                    className="btn btn-outline btn-sm"
                    style={{ padding: '0.14rem 0.45rem', fontSize: '0.68rem' }}
                  >
                    ₹{parseInt(amt, 10)}
                  </button>
                ))}
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Recipient VPA / Merchant</label>
              <input
                type="text"
                className="form-input"
                value={formData.recipient_vpa}
                onChange={(e) => setFormData({ ...formData, recipient_vpa: e.target.value })}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Merchant Category</label>
              <select
                className="form-select"
                value={formData.merchant_category}
                onChange={(e) => setFormData({ ...formData, merchant_category: e.target.value })}
              >
                <option value="grocery">Grocery &amp; Supermarket</option>
                <option value="food">Food &amp; Tea Stall</option>
                <option value="utilities">Utilities &amp; Recharges</option>
                <option value="transport">Local Transport / Auto</option>
                <option value="p2p">Peer-to-Peer (P2P)</option>
                <option value="miscellaneous">Miscellaneous</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Channel</label>
              <select
                className="form-select"
                value={formData.channel}
                onChange={(e) => setFormData({ ...formData, channel: e.target.value })}
              >
                <option value="QR_SCAN">UPI Dynamic / Static QR</option>
                <option value="UPI_APP">UPI App Transfer</option>
                <option value="P2P_INTENT">P2P Intent Link</option>
                <option value="COLLECT_REQUEST">Collect Request</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Device Fingerprint</label>
              <input
                type="text"
                className="form-input"
                value={formData.device_id}
                onChange={(e) => setFormData({ ...formData, device_id: e.target.value })}
              />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.65rem', marginTop: '0.75rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              disabled={loading}
              onClick={handleRapidBurst}
              className="btn btn-warning"
              title="Fire 3 micro-transactions in rapid succession (<1s) to trigger sliding-window velocity detection"
            >
              <Zap size={14} />
              <span>Fire Rapid Burst (x3)</span>
            </button>

            <button type="submit" disabled={loading} className="btn btn-primary" style={{ flex: 1 }}>
              {loading ? <Zap size={14} className="spin" /> : <Send size={14} />}
              <span>{loading ? 'Evaluating Gateway...' : `Pay ₹${parseFloat(formData.amount || 0).toFixed(2)} via Fraud Shield`}</span>
            </button>
          </div>
        </form>
      </div>

      {/* RIGHT PANE: Real-Time Gateway Response & Receipt */}
      <div className="card" style={{ display: 'flex', flexDirection: 'column' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
          <div className="card-title" style={{ margin: 0 }}>
            <CreditCard size={18} color="#D4A373" />
            <span>Gateway Risk Verdict &amp; Telemetry</span>
          </div>
          <span className="badge badge-plum">SLA Target &lt; 50ms</span>
        </div>

        {evalResult ? (
          <div
            style={{
              background: 'var(--bg-panel)',
              borderRadius: '12px',
              border: `1px solid ${getTierColor(evalResult.risk_tier)}`,
              padding: '1.2rem',
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              animation: 'fadeIn 0.25s ease',
            }}
          >
            {/* Header */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                flexWrap: 'wrap',
                gap: '0.75rem',
                borderBottom: '1px solid var(--border-color)',
                paddingBottom: '0.85rem',
                marginBottom: '0.9rem',
              }}
            >
              <div>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                  Txn: <code style={{ color: 'var(--text-main)', fontWeight: 600 }}>{evalResult.txn_id.substring(0, 14)}...</code>
                </div>
                <div style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--text-main)', marginTop: '0.2rem', fontFamily: 'var(--font-display)' }}>
                  ₹{evalResult.amount?.toFixed(2)} &rarr; {evalResult.recipient_vpa_masked || evalResult.recipient_vpa}
                </div>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-dim)', marginTop: '0.2rem' }}>
                  DPDP Salted Hash: <code>{(evalResult.user_hash || evalResult.user_id)?.substring(0, 14)}...</code>
                </div>
              </div>

              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 600 }}>Composite Score S(x)</div>
                <div style={{ fontSize: '1.85rem', fontWeight: 800, color: getTierColor(evalResult.risk_tier), fontFamily: 'var(--font-display)' }}>
                  {evalResult.composite_score?.toFixed(4)}
                </div>
                <div style={{ display: 'flex', gap: '0.35rem', justifyContent: 'flex-end' }}>
                  <span
                    className={`badge ${
                      evalResult.risk_tier === 'LOW' ? 'badge-low' : evalResult.risk_tier === 'MEDIUM' ? 'badge-med' : 'badge-high'
                    }`}
                  >
                    {evalResult.risk_tier}
                  </span>
                  <span
                    className={`badge ${
                      evalResult.status === 'APPROVED'
                        ? 'badge-approved'
                        : evalResult.status === 'PENDING_VERIFICATION'
                        ? 'badge-pending'
                        : 'badge-rejected'
                    }`}
                  >
                    {evalResult.status}
                  </span>
                </div>
              </div>
            </div>

            {/* Score Gauge */}
            <div style={{ marginBottom: '0.9rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.68rem', color: 'var(--text-muted)', fontWeight: 600, marginBottom: '0.28rem' }}>
                <span>Low (&lt; {lowThresh.toFixed(2)})</span>
                <span>OTP ({lowThresh.toFixed(2)} - {highThresh.toFixed(2)})</span>
                <span>Block (&ge; {highThresh.toFixed(2)})</span>
              </div>
              <div style={{ height: '10px', borderRadius: '999px', background: 'var(--border-color)', overflow: 'hidden', position: 'relative' }}>
                <div
                  style={{
                    position: 'absolute',
                    left: 0,
                    top: 0,
                    bottom: 0,
                    width: `${Math.min(100, Math.max(0, evalResult.composite_score * 100))}%`,
                    background: getTierColor(evalResult.risk_tier),
                    borderRadius: '999px',
                    transition: 'width 0.35s ease',
                  }}
                />
              </div>
            </div>

            {/* Sub-Metrics */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(3, 1fr)',
                gap: '0.6rem',
                background: 'var(--bg-card)',
                border: '1px solid var(--border-color)',
                padding: '0.75rem',
                borderRadius: '8px',
                fontSize: '0.78rem',
                marginBottom: '0.9rem',
              }}
            >
              <div>
                <div style={{ color: 'var(--text-dim)', fontSize: '0.68rem', fontWeight: 600 }}>Isolation Forest</div>
                <div style={{ fontWeight: 700, color: '#D4A373', fontFamily: 'var(--font-mono)' }}>{evalResult.ml_score?.toFixed(4)}</div>
              </div>
              <div>
                <div style={{ color: 'var(--text-dim)', fontSize: '0.68rem', fontWeight: 600 }}>Latency</div>
                <div style={{ fontWeight: 700, color: evalResult.latency_ms < 50 ? '#34D399' : '#F87171', fontFamily: 'var(--font-mono)' }}>
                  {evalResult.latency_ms?.toFixed(2)} ms
                </div>
              </div>
              <div>
                <div style={{ color: 'var(--text-dim)', fontSize: '0.68rem', fontWeight: 600 }}>Challenge</div>
                <div style={{ fontWeight: 700, color: evalResult.challenge_required ? '#FBBF24' : '#34D399' }}>
                  {evalResult.challenge_required ? 'SMS OTP' : 'None'}
                </div>
              </div>
            </div>

            {/* Explanation */}
            <div
              style={{
                fontSize: '0.79rem',
                color: 'var(--text-main)',
                background: getTierBg(evalResult.risk_tier),
                borderRadius: '8px',
                padding: '0.65rem 0.85rem',
                marginBottom: '0.85rem',
                lineHeight: 1.45,
              }}
            >
              {evalResult.explanation}
            </div>

            {/* Triggered Rules */}
            {evalResult.triggered_rules && evalResult.triggered_rules.length > 0 && (
              <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', marginBottom: '0.9rem' }}>
                {evalResult.triggered_rules.map((rule, idx) => (
                  <span key={idx} className="badge badge-high mono" style={{ fontSize: '0.7rem' }}>
                    {rule.rule_id} (+{(rule.penalty ?? rule.weight ?? 0).toFixed(2)})
                  </span>
                ))}
              </div>
            )}

            {/* Action Bar */}
            <div style={{ marginTop: 'auto', display: 'flex', gap: '0.6rem', flexWrap: 'wrap', paddingTop: '0.5rem' }}>
              {evalResult.status === 'PENDING_VERIFICATION' && evalResult.session_id && (
                <button
                  type="button"
                  onClick={() => onOpenOtpModal?.(evalResult.session_id, evalResult.txn_id)}
                  className="btn btn-warning btn-sm"
                  style={{ flex: 1 }}
                >
                  <Lock size={14} />
                  <span>Solve Step-Up OTP Challenge</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => onInspectInExplainability?.(evalResult.txn_id)}
                className="btn btn-plum btn-sm"
              >
                <Compass size={14} />
                <span>Inspect Explainability &rarr;</span>
              </button>
            </div>
          </div>
        ) : (
          <div
            className="sub-panel"
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              textAlign: 'center',
              padding: '2.25rem 1.25rem',
              borderStyle: 'dashed',
              color: 'var(--text-muted)',
              fontSize: '0.84rem',
            }}
          >
            <div
              style={{
                width: '56px',
                height: '56px',
                borderRadius: '14px',
                background: 'var(--accent-coral-tint)',
                border: '1px solid var(--accent-coral-border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: '0.85rem',
              }}
            >
              <Zap size={28} color="#D4A373" />
            </div>
            <div style={{ color: 'var(--text-main)', fontWeight: 700, fontSize: '0.98rem', marginBottom: '0.35rem', fontFamily: 'var(--font-display)' }}>
              Ready to Score Real-Time Micro-Transactions
            </div>
            <p style={{ maxWidth: '350px', lineHeight: 1.55, color: 'var(--text-muted)' }}>
              Select a scenario preset or submit a custom UPI transfer on the left to observe sub-50ms Isolation Forest inference, deterministic rules, and adaptive Step-Up OTP challenges.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// LiveTransactionFeed.jsx
// ---------------------------------------------------------------------------
export function LiveTransactionFeed({
  transactions = [],
  loading,
  onRefresh,
  onOpenOtpModal,
  onSelectTxnForExplain,
  onInspectTxn,
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [tierFilter, setTierFilter] = useState('ALL');

  const statusCounts = transactions.reduce(
    (acc, tx) => {
      acc.ALL += 1;
      if (tx.status && acc[tx.status] !== undefined) acc[tx.status] += 1;
      return acc;
    },
    { ALL: 0, APPROVED: 0, PENDING_VERIFICATION: 0, SECURITY_FLAGGED: 0, REJECTED: 0 }
  );

  const filtered = transactions.filter((tx) => {
    const tier = tx.risk_tier ?? tx.risk_assessment?.risk_tier ?? 'LOW';
    if (statusFilter !== 'ALL' && tx.status !== statusFilter) return false;
    if (tierFilter !== 'ALL' && tier !== tierFilter) return false;
    if (!searchTerm) return true;

    const term = searchTerm.toLowerCase();
    const vpa = (tx.recipient_vpa_masked || tx.recipient_vpa || '').toLowerCase();
    const user = (tx.user_hash || tx.user_id || '').toLowerCase();
    const status = (tx.status || '').toLowerCase();
    const txnId = (tx.txn_id || '').toLowerCase();
    return (
      txnId.includes(term) ||
      vpa.includes(term) ||
      user.includes(term) ||
      status.includes(term)
    );
  });

  const handleExportCsv = () => {
    const headers = ['Timestamp', 'Txn ID', 'User Hash', 'Amount INR', 'Recipient VPA', 'Composite Score', 'Risk Tier', 'Status', 'Latency (ms)'];
    const rows = filtered.map((tx) => {
      const score = tx.composite_score ?? tx.risk_assessment?.composite_score ?? 0;
      const tier = tx.risk_tier ?? tx.risk_assessment?.risk_tier ?? 'LOW';
      const latency = tx.latency_ms ?? tx.risk_assessment?.latency_ms ?? 0;
      return [
        tx.timestamp || tx.created_at || '',
        tx.txn_id || '',
        tx.user_hash || tx.user_id || '',
        (tx.amount ?? 0).toFixed(2),
        tx.recipient_vpa_masked || tx.recipient_vpa || '',
        score.toFixed(4),
        tier,
        tx.status || '',
        latency.toFixed(2),
      ].map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',');
    });

    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `fraud_shield_ledger_${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const statusTabs = [
    { key: 'ALL', label: 'All' },
    { key: 'APPROVED', label: 'Approved' },
    { key: 'PENDING_VERIFICATION', label: 'Pending OTP' },
    { key: 'SECURITY_FLAGGED', label: 'Flagged' },
    { key: 'REJECTED', label: 'Rejected' },
  ];

  return (
    <div className="card">
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1rem',
          marginBottom: '0.85rem',
        }}
      >
        <div className="card-title" style={{ margin: 0 }}>
          <History size={18} color="#D4A373" />
          <span>Real-Time Evaluated Micro-Transactions Stream</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
          {/* Search Box */}
          <div style={{ position: 'relative', minWidth: '215px' }}>
            <Search
              size={14}
              color="#8C7F70"
              style={{ position: 'absolute', left: '0.65rem', top: '50%', transform: 'translateY(-50%)' }}
            />
            <input
              type="text"
              placeholder="Search txn ID, VPA, status..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="form-input"
              style={{ fontSize: '0.75rem', padding: '0.38rem 0.65rem 0.38rem 2rem' }}
            />
          </div>

          <select
            value={tierFilter}
            onChange={(e) => setTierFilter(e.target.value)}
            className="form-select"
            style={{ width: 'auto', fontSize: '0.75rem', padding: '0.38rem 0.65rem' }}
          >
            <option value="ALL">All Tiers</option>
            <option value="LOW">Low Risk</option>
            <option value="MEDIUM">Medium Risk</option>
            <option value="HIGH">High Risk</option>
          </select>

          <button
            onClick={handleExportCsv}
            disabled={filtered.length === 0}
            className="btn btn-outline btn-sm"
            title="Download visible ledger rows as CSV"
          >
            <Download size={12} color="#D4A373" />
            <span>Export CSV</span>
          </button>

          <button
            onClick={onRefresh}
            disabled={loading}
            className="btn btn-outline btn-sm"
          >
            <RefreshCw size={12} className={loading ? 'spin' : ''} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Status Filter Pills */}
      <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', marginBottom: '0.95rem' }}>
        {statusTabs.map((tab) => {
          const active = statusFilter === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatusFilter(tab.key)}
              className={`btn btn-sm ${active ? 'btn-primary' : 'btn-outline'}`}
              style={{ padding: '0.28rem 0.65rem', fontSize: '0.72rem' }}
            >
              <span>{tab.label}</span>
              <span
                style={{
                  background: active ? 'rgba(9, 9, 11, 0.14)' : 'var(--bg-secondary)',
                  color: active ? '#09090B' : 'var(--text-muted)',
                  padding: '0.05rem 0.4rem',
                  borderRadius: '4px',
                  fontSize: '0.66rem',
                }}
              >
                {statusCounts[tab.key] ?? 0}
              </span>
            </button>
          );
        })}
      </div>

      {/* Table Container */}
      <div className="table-container" style={{ maxHeight: '440px', overflowY: 'auto' }}>
        <table className="data-table">
          <thead>
            <tr>
              <th>Time</th>
              <th>Txn ID</th>
              <th>User (DPDP Hash)</th>
              <th>Amount (INR)</th>
              <th>Recipient VPA</th>
              <th>Score S(x)</th>
              <th>Tier</th>
              <th>Status</th>
              <th>Latency</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length > 0 ? (
              filtered.map((tx) => {
                const score = tx.composite_score ?? tx.risk_assessment?.composite_score ?? 0;
                const tier = tx.risk_tier ?? tx.risk_assessment?.risk_tier ?? 'LOW';
                const latency = tx.latency_ms ?? tx.risk_assessment?.latency_ms ?? 0;
                const timeStr = tx.timestamp || tx.created_at;
                const recipientVpa = tx.recipient_vpa_masked || tx.recipient_vpa || 'N/A';
                const userDisplay = tx.user_hash || tx.user_id || 'masked';

                return (
                  <tr
                    key={tx.txn_id}
                    onClick={() => onInspectTxn?.(tx)}
                    style={{ cursor: onInspectTxn ? 'pointer' : 'default' }}
                    title="Click row to inspect details & analyst review"
                  >
                    <td style={{ color: 'var(--text-dim)', fontSize: '0.75rem', whiteSpace: 'nowrap' }}>
                      {timeStr ? new Date(timeStr).toLocaleTimeString() : 'Just now'}
                    </td>
                    <td>
                      <code style={{ fontSize: '0.75rem', color: 'var(--text-main)', fontWeight: 600 }}>
                        {tx.txn_id.substring(0, 8)}...
                      </code>
                    </td>
                    <td>
                      <code style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                        {userDisplay.substring(0, 10)}...
                      </code>
                    </td>
                    <td style={{ fontWeight: 700, color: 'var(--text-main)' }}>
                      ₹{tx.amount?.toFixed(2)}
                    </td>
                    <td className="mono" style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      {recipientVpa}
                    </td>
                    <td>
                      <span
                        className="mono"
                        style={{
                          fontWeight: 700,
                          color: tier === 'LOW' ? 'var(--tier-low)' : tier === 'MEDIUM' ? 'var(--tier-med)' : 'var(--tier-high)',
                        }}
                      >
                        {score.toFixed(4)}
                      </span>
                    </td>
                    <td>
                      <span
                        className={`badge ${
                          tier === 'LOW' ? 'badge-low' : tier === 'MEDIUM' ? 'badge-med' : 'badge-high'
                        }`}
                      >
                        {tier}
                      </span>
                    </td>
                    <td>
                      <span
                        className={`badge ${
                          tx.status === 'APPROVED'
                            ? 'badge-approved'
                            : tx.status === 'PENDING_VERIFICATION'
                            ? 'badge-pending'
                            : 'badge-rejected'
                        }`}
                      >
                        {tx.status}
                      </span>
                    </td>
                    <td
                      className="mono"
                      style={{ fontSize: '0.75rem', fontWeight: 600, color: latency < 50 ? 'var(--tier-low)' : 'var(--tier-high)', whiteSpace: 'nowrap' }}
                    >
                      {latency.toFixed(1)} ms
                    </td>
                    <td onClick={(e) => e.stopPropagation()}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                        {tx.status === 'PENDING_VERIFICATION' && tx.session_id && (
                          <button
                            onClick={() => onOpenOtpModal(tx.session_id, tx.txn_id)}
                            className="btn btn-warning btn-sm"
                            style={{ padding: '0.22rem 0.5rem', fontSize: '0.7rem' }}
                            title="Verify Out-of-Band Step-Up OTP"
                          >
                            <KeyRound size={11} />
                            <span>OTP</span>
                          </button>
                        )}
                        <button
                          onClick={() => onInspectTxn?.(tx)}
                          className="btn btn-outline btn-sm"
                          style={{ padding: '0.22rem 0.5rem', fontSize: '0.7rem' }}
                          title="Inspect & Review Transaction"
                        >
                          <Eye size={11} />
                          <span>Review</span>
                        </button>
                        <button
                          onClick={() => onSelectTxnForExplain?.(tx.txn_id)}
                          className="btn btn-plum btn-sm"
                          style={{ padding: '0.22rem 0.5rem', fontSize: '0.7rem' }}
                          title="Inspect AI/ML & Rule Explainability Waterfall"
                        >
                          <Compass size={11} />
                          <span>Explain</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={10} style={{ textAlign: 'center', color: 'var(--text-dim)', padding: '2rem' }}>
                  {loading ? 'Refreshing transaction stream...' : 'No transactions match the current filter.'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div
        style={{
          marginTop: '0.8rem',
          display: 'flex',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '0.5rem',
          fontSize: '0.75rem',
          color: 'var(--text-dim)',
        }}
      >
        <span>Showing {filtered.length} of {transactions.length} loaded records</span>
        <span>Storage: SQLite 3 (WAL Mode) • Click any row for Analyst Review</span>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// ExplainabilityStudio.jsx
// ---------------------------------------------------------------------------
export function ExplainabilityStudio({
  selectedTxnId,
  onClearSelectedTxn,
  onNotify,
}) {
  const [params, setParams] = useState({
    amount: 150.0,
    txn_count_5m: 0.0,
    txn_count_1h: 1.0,
    txn_count_24h: 3.0,
    amount_sum_5m: 0.0,
    amount_sum_1h: 150.0,
    delta_t_seconds: 86400.0,
    recipient_entropy_1h: 0.0,
    amount_deviation_ratio: 1.0,
    recipient_vpa: 'local_kirana@paytm',
    failed_otp_attempts: 0,
  });

  const [isBlacklist, setIsBlacklist] = useState(false);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const debounceRef = React.useRef(null);

  const runSimulation = useCallback(async (currentParams) => {
    setLoading(true);
    try {
      const resp = await fetchWhatIfAnalysis(currentParams);
      setReport(resp);
    } catch (err) {
      console.warn('What-If simulation error:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  const debouncedRunSimulation = useCallback(
    (currentParams) => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => {
        runSimulation(currentParams);
      }, 60);
    },
    [runSimulation]
  );

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  useEffect(() => {
    let mounted = true;
    if (selectedTxnId) {
      setLoading(true);
      fetchTransactionExplanation(selectedTxnId)
        .then((resp) => {
          if (mounted && resp) {
            setReport(resp);
            if (resp.features_snapshot) {
              setParams((prev) => ({
                ...prev,
                ...resp.features_snapshot,
              }));
            }
          }
        })
        .catch((err) => {
          if (mounted) {
            onNotify?.(`Failed to load transaction explanation: ${err.message}`, 'error');
          }
        })
        .finally(() => {
          if (mounted) setLoading(false);
        });
    } else {
      runSimulation(params);
    }
    return () => {
      mounted = false;
    };
  }, [selectedTxnId, runSimulation, onNotify]);

  const handleParamChange = (key, value) => {
    const updated = { ...params, [key]: parseFloat(value) || 0 };
    setParams(updated);
    debouncedRunSimulation(updated);
  };

  const handleBlacklistToggle = (checked) => {
    setIsBlacklist(checked);
    const newVpa = checked ? 'attacker_mule4@ybl' : 'local_kirana@paytm';
    const updated = { ...params, recipient_vpa: newVpa };
    setParams(updated);
    runSimulation(updated);
  };

  const applyPreset = (preset) => {
    onClearSelectedTxn?.();
    let newParams = {};
    if (preset === 'benign') {
      newParams = {
        amount: 120.0,
        txn_count_5m: 0.0,
        txn_count_1h: 1.0,
        txn_count_24h: 3.0,
        amount_sum_5m: 0.0,
        amount_sum_1h: 120.0,
        delta_t_seconds: 14400.0,
        recipient_entropy_1h: 0.0,
        amount_deviation_ratio: 0.95,
        recipient_vpa: 'local_kirana@paytm',
        failed_otp_attempts: 0,
      };
      setIsBlacklist(false);
    } else if (preset === 'rapid_fire') {
      newParams = {
        amount: 480.0,
        txn_count_5m: 6.0,
        txn_count_1h: 8.0,
        txn_count_24h: 12.0,
        amount_sum_5m: 1400.0,
        amount_sum_1h: 2200.0,
        delta_t_seconds: 4.2,
        recipient_entropy_1h: 0.65,
        amount_deviation_ratio: 2.4,
        recipient_vpa: 'random_user@upi',
        failed_otp_attempts: 0,
      };
      setIsBlacklist(false);
    } else if (preset === 'smurfing') {
      newParams = {
        amount: 850.0,
        txn_count_5m: 4.0,
        txn_count_1h: 9.0,
        txn_count_24h: 15.0,
        amount_sum_5m: 2400.0,
        amount_sum_1h: 4900.0,
        delta_t_seconds: 35.0,
        recipient_entropy_1h: 2.18,
        amount_deviation_ratio: 3.8,
        recipient_vpa: 'mule_account1@oksbi',
        failed_otp_attempts: 0,
      };
      setIsBlacklist(false);
    } else if (preset === 'blacklist') {
      newParams = {
        amount: 320.0,
        txn_count_5m: 1.0,
        txn_count_1h: 2.0,
        txn_count_24h: 4.0,
        amount_sum_5m: 320.0,
        amount_sum_1h: 550.0,
        delta_t_seconds: 800.0,
        recipient_entropy_1h: 0.0,
        amount_deviation_ratio: 1.1,
        recipient_vpa: 'attacker_mule4@ybl',
        failed_otp_attempts: 0,
      };
      setIsBlacklist(true);
    }
    setParams(newParams);
    runSimulation(newParams);
  };

  const score = report?.composite_score ?? 0;
  const tier = report?.risk_tier ?? 'LOW';
  const mlScore = report?.ml_score ?? 0;
  const sig = report?.sigmoid_decomposition;

  const getTierColor = (t) => {
    if (t === 'LOW') return 'var(--tier-low)';
    if (t === 'MEDIUM') return 'var(--tier-med)';
    return 'var(--tier-high)';
  };

  return (
    <div id="explainability-studio" className="card" style={{ marginBottom: '1.5rem' }}>
      {/* Header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1rem',
          marginBottom: '1.25rem',
          borderBottom: '1px solid var(--border-color)',
          paddingBottom: '0.9rem',
        }}
      >
        <div>
          <div className="card-title" style={{ margin: 0 }}>
            <Compass size={18} color="#D4A373" />
            <span>Explainability Lab &amp; What-If Scenario Simulator</span>
            {loading && <RefreshCw size={14} className="spin" color="#E4E4E7" />}
          </div>
          <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
            {selectedTxnId ? (
              <span>
                Inspecting Persisted Txn: <code style={{ color: 'var(--text-main)', fontWeight: 600 }}>{selectedTxnId}</code>
              </span>
            ) : (
              <span>Interactive Parametric Sensitivity &amp; Feature Waterfall Decomposition</span>
            )}
          </div>
        </div>

        {/* Quick Simulation Presets */}
        <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
          <button onClick={() => applyPreset('benign')} className="btn btn-outline btn-sm">
            🛒 Legitimate Baseline
          </button>
          <button onClick={() => applyPreset('rapid_fire')} className="btn btn-outline btn-sm">
            ⚡ Rapid-Fire Burst (4s)
          </button>
          <button onClick={() => applyPreset('smurfing')} className="btn btn-outline btn-sm">
            🌊 Mule Smurfing Ring
          </button>
          <button onClick={() => applyPreset('blacklist')} className="btn btn-outline btn-sm">
            🚫 Blacklist Hit
          </button>
          {selectedTxnId && (
            <button onClick={onClearSelectedTxn} className="btn btn-warning btn-sm">
              Clear Txn Filter
            </button>
          )}
        </div>
      </div>

      {/* Main Grid: Left = Sliders / Controls, Right = Waterfall & Fusion */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '1.5rem' }}>
        {/* LEFT COLUMN */}
        <div>
          {/* Live Recalculated Score Card */}
          <div
            style={{
              background: 'var(--bg-panel)',
              border: `1px solid ${getTierColor(tier)}`,
              borderRadius: '12px',
              padding: '1.2rem',
              marginBottom: '1.25rem',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                  Recalculated Risk Decision
                </div>
                <div style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-main)', marginTop: '0.2rem', fontFamily: 'var(--font-display)' }}>
                  {tier} Risk Tier
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>
                  Action: <strong style={{ color: getTierColor(tier) }}>{report?.action}</strong>
                </div>
              </div>

              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 600 }}>Composite Score S(x)</div>
                <div className="tabular-nums" style={{ fontSize: '2.05rem', fontWeight: 700, color: getTierColor(tier), fontFamily: 'var(--font-display)' }}>
                  {score.toFixed(4)}
                </div>
                <div className="mono" style={{ fontSize: '0.72rem', color: '#D4A373', fontWeight: 600 }}>
                  Isolation Forest S_ml: {mlScore.toFixed(4)}
                </div>
              </div>
            </div>

            {/* Threshold Gauge Bar */}
            <div style={{ marginTop: '0.85rem' }}>
              <div
                style={{
                  height: '9px',
                  borderRadius: '999px',
                  background: 'var(--border-color)',
                  position: 'relative',
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    position: 'absolute',
                    left: 0,
                    top: 0,
                    bottom: 0,
                    width: `${Math.min(100, Math.max(0, score * 100))}%`,
                    background: getTierColor(tier),
                    borderRadius: '999px',
                    transition: 'width 0.25s ease',
                  }}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.68rem', color: 'var(--text-dim)', marginTop: '0.3rem', fontWeight: 600 }}>
                <span>0.00 (Low)</span>
                <span style={{ color: 'var(--tier-med)' }}>0.45 Step-Up OTP</span>
                <span style={{ color: 'var(--tier-high)' }}>0.80 Block</span>
                <span>1.00</span>
              </div>
            </div>
          </div>

          {/* Interactive What-If Parameter Sliders */}
          <div className="sub-panel" style={{ padding: '1.2rem', fontSize: '0.8rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', marginBottom: '1rem' }}>
              <Sliders size={16} color="#D4A373" />
              <strong style={{ color: 'var(--text-main)', fontFamily: 'var(--font-display)' }}>What-If Parameter Adjustments</strong>
            </div>

            {/* Amount Slider */}
            <div className="form-group">
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.2rem' }}>
                <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>Transaction Amount (INR):</span>
                <strong className="mono" style={{ color: 'var(--text-main)' }}>₹{params.amount.toFixed(2)}</strong>
              </div>
              <input
                type="range"
                min="10"
                max="999"
                step="10"
                value={params.amount}
                onChange={(e) => handleParamChange('amount', e.target.value)}
                style={{ width: '100%', cursor: 'pointer' }}
              />
            </div>

            {/* Delta-T Slider */}
            <div className="form-group">
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.2rem' }}>
                <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>Inter-Arrival Delta-T (&Delta;t):</span>
                <strong className="mono" style={{ color: params.delta_t_seconds < 15 ? 'var(--tier-high)' : 'var(--text-main)' }}>
                  {params.delta_t_seconds < 60 ? `${params.delta_t_seconds.toFixed(1)}s (Rapid)` : `${Math.round(params.delta_t_seconds / 60)}m`}
                </strong>
              </div>
              <input
                type="range"
                min="1"
                max="3600"
                step="5"
                value={params.delta_t_seconds}
                onChange={(e) => handleParamChange('delta_t_seconds', e.target.value)}
                style={{ width: '100%', cursor: 'pointer' }}
              />
              <div style={{ fontSize: '0.68rem', color: params.delta_t_seconds < 15 ? 'var(--tier-high)' : 'var(--text-dim)', fontWeight: 500 }}>
                {params.delta_t_seconds < 15 ? '⚠️ <15s triggers RULE_RAPID_FIRE (+0.55 penalty)' : 'Normal inter-arrival spacing'}
              </div>
            </div>

            {/* 5-Min Count Slider */}
            <div className="form-group">
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.2rem' }}>
                <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>5-Minute Transaction Count:</span>
                <strong
                  className="mono"
                  style={{ color: params.txn_count_5m >= 5 ? 'var(--tier-high)' : params.txn_count_5m >= 3 ? 'var(--tier-med)' : 'var(--text-main)' }}
                >
                  {params.txn_count_5m} txns
                </strong>
              </div>
              <input
                type="range"
                min="0"
                max="10"
                step="1"
                value={params.txn_count_5m}
                onChange={(e) => handleParamChange('txn_count_5m', e.target.value)}
                style={{ width: '100%', cursor: 'pointer' }}
              />
            </div>

            {/* Recipient Shannon Entropy Slider */}
            <div className="form-group">
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.2rem' }}>
                <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>Recipient Shannon Entropy H(R):</span>
                <strong className="mono" style={{ color: params.recipient_entropy_1h >= 1.8 ? 'var(--tier-high)' : 'var(--text-main)' }}>
                  {params.recipient_entropy_1h.toFixed(2)} bits
                </strong>
              </div>
              <input
                type="range"
                min="0.0"
                max="2.5"
                step="0.05"
                value={params.recipient_entropy_1h}
                onChange={(e) => handleParamChange('recipient_entropy_1h', e.target.value)}
                style={{ width: '100%', cursor: 'pointer' }}
              />
              <div style={{ fontSize: '0.68rem', color: params.recipient_entropy_1h >= 1.8 ? 'var(--tier-high)' : 'var(--text-dim)', fontWeight: 500 }}>
                {params.recipient_entropy_1h >= 1.8 ? '⚠️ H(R) >= 1.8 triggers RULE_RECIPIENT_CHURN (Smurfing)' : 'Normal single-merchant entropy'}
              </div>
            </div>

            {/* Amount Deviation Ratio */}
            <div className="form-group">
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.2rem' }}>
                <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>Amount Deviation Ratio:</span>
                <strong className="mono" style={{ color: 'var(--text-main)' }}>{params.amount_deviation_ratio.toFixed(1)}x</strong>
              </div>
              <input
                type="range"
                min="0.5"
                max="8.0"
                step="0.1"
                value={params.amount_deviation_ratio}
                onChange={(e) => handleParamChange('amount_deviation_ratio', e.target.value)}
                style={{ width: '100%', cursor: 'pointer' }}
              />
            </div>

            {/* Blacklist Toggle */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '0.75rem 0.9rem',
                background: isBlacklist ? 'var(--tier-high-bg)' : 'var(--bg-card)',
                borderRadius: '8px',
                border: `1px solid ${isBlacklist ? 'var(--tier-high-border)' : 'var(--border-color)'}`,
                marginTop: '0.75rem',
              }}
            >
              <div>
                <strong style={{ color: isBlacklist ? 'var(--tier-high)' : 'var(--text-main)' }}>
                  Simulate Blacklisted Mule Syndicate
                </strong>
                <div className="mono" style={{ fontSize: '0.7rem', color: 'var(--text-dim)' }}>
                  {isBlacklist ? 'VPA: attacker_mule4@ybl (+2.50 CRITICAL)' : 'VPA: local_kirana@paytm (Benign)'}
                </div>
              </div>
              <input
                type="checkbox"
                checked={isBlacklist}
                onChange={(e) => handleBlacklistToggle(e.target.checked)}
                style={{ width: '18px', height: '18px', cursor: 'pointer' }}
              />
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN */}
        <div>
          {/* Feature Attribution Waterfall Bars */}
          <div className="sub-panel" style={{ padding: '1.2rem', marginBottom: '1.25rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.9rem' }}>
              <div style={{ fontWeight: 700, color: 'var(--text-main)', fontSize: '0.88rem', fontFamily: 'var(--font-display)' }}>
                Feature Waterfall Attributions (&Delta;S_ml)
              </div>
              <div className="mono" style={{ fontSize: '0.72rem', color: '#D4A373', fontWeight: 600 }}>
                Target ML Anomaly: S_ml = {mlScore.toFixed(3)}
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
              {report?.feature_attributions?.map((attr) => {
                const delta = attr.attribution_delta;
                const isRisk = attr.direction === 'RISK_INCREASE';
                const isBenign = attr.direction === 'RISK_DECREASE';
                const barWidth = Math.min(100, Math.abs(delta) * 500);

                return (
                  <div key={attr.feature_name} style={{ fontSize: '0.76rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.18rem' }}>
                      <span style={{ color: 'var(--text-main)', fontWeight: 600 }}>{attr.feature_label}</span>
                      <span
                        className="mono"
                        style={{
                          color: isRisk ? 'var(--tier-high)' : isBenign ? 'var(--tier-low)' : 'var(--text-dim)',
                          fontWeight: 700,
                        }}
                      >
                        {delta > 0 ? `+${delta.toFixed(4)}` : delta.toFixed(4)}
                      </span>
                    </div>

                    {/* Waterfall diverging bar */}
                    <div
                      style={{
                        height: '7px',
                        background: 'var(--border-color)',
                        borderRadius: '999px',
                        overflow: 'hidden',
                        position: 'relative',
                      }}
                    >
                      <div
                        style={{
                          position: 'absolute',
                          left: isRisk ? '50%' : `${50 - barWidth / 2}%`,
                          width: `${Math.max(4, barWidth / 2)}%`,
                          top: 0,
                          bottom: 0,
                          background: isRisk ? '#EF4444' : isBenign ? '#10B981' : '#8C7F70',
                          borderRadius: '999px',
                        }}
                      />
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.67rem', color: 'var(--text-dim)', marginTop: '0.18rem', gap: '0.5rem' }}>
                      <span>Observed: {attr.observed_value} (Norm: {attr.baseline_value})</span>
                      <span>{attr.description}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Sigmoid Fusion Decomposition Formula Box */}
          {sig && (
            <div className="sub-panel" style={{ padding: '1rem', marginBottom: '1.25rem', fontSize: '0.76rem' }}>
              <div style={{ fontWeight: 700, color: '#D4A373', marginBottom: '0.55rem', fontFamily: 'var(--font-display)' }}>
                Mathematical Sigmoid Score Fusion Decomposition:
              </div>

              <div
                className="mono"
                style={{
                  background: 'var(--bg-card)',
                  border: '1px solid var(--border-color)',
                  padding: '0.8rem',
                  borderRadius: '8px',
                  fontSize: '0.74rem',
                  color: 'var(--text-main)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.35rem',
                }}
              >
                <div>1. Decision Offset (z_0): <strong>{sig.base_theta}</strong></div>
                <div>2. ML Logit Shift (z_ml): {sig.w_ml} &times; ({sig.ml_score} - 0.30) = <strong>+{sig.ml_logit_shift}</strong></div>
                <div>3. Rule Penalties Sum: <strong>+{sig.rule_penalties_sum}</strong></div>
                <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '0.35rem', color: 'var(--text-main)' }}>
                  Total Pre-activation Logit: z = <strong>{sig.total_logit_z}</strong>
                </div>
                <div style={{ color: getTierColor(tier), fontWeight: 700 }}>
                  Final Sigmoid: S(x) = 1 / (1 + e^(-{sig.total_logit_z})) = <strong>{sig.composite_score}</strong>
                </div>
              </div>
            </div>
          )}

          {/* Natural Language Analyst Summary */}
          {report?.narrative_summary && (
            <div
              style={{
                background: 'var(--bg-card)',
                border: '1px solid var(--border-color)',
                borderRadius: '10px',
                padding: '0.9rem 1.05rem',
                fontSize: '0.8rem',
                lineHeight: 1.55,
              }}
            >
              <div style={{ fontWeight: 700, color: 'var(--text-main)', marginBottom: '0.25rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <FileText size={14} color={getTierColor(tier)} />
                <span>Executive AI/ML Compliance Briefing:</span>
              </div>
              <p style={{ margin: 0, color: 'var(--text-muted)' }}>{report.narrative_summary}</p>
            </div>
          )}
        </div>
      </div>

      {/* Evaluated Rule Matrix Table */}
      <div style={{ marginTop: '1.5rem', borderTop: '1px solid var(--border-color)', paddingTop: '1.25rem' }}>
        <div style={{ fontWeight: 700, color: 'var(--text-main)', fontSize: '0.88rem', marginBottom: '0.75rem', fontFamily: 'var(--font-display)' }}>
          Deterministic Domain Security Rules Audit Matrix ({report?.rule_attributions?.length ?? 0}):
        </div>

        <div className="table-container" style={{ maxHeight: '240px', overflowY: 'auto' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Status</th>
                <th>Rule Identifier</th>
                <th>Rule Name</th>
                <th>Severity</th>
                <th>Penalty Weight</th>
                <th>Audit Evidence / Reason</th>
              </tr>
            </thead>
            <tbody>
              {report?.rule_attributions?.map((r) => (
                <tr key={r.rule_id}>
                  <td>
                    {r.triggered ? (
                      <span className="badge badge-high" style={{ fontSize: '0.65rem' }}>TRIGGERED</span>
                    ) : (
                      <span
                        className="badge"
                        style={{
                          background: 'var(--bg-secondary)',
                          color: 'var(--text-dim)',
                          border: '1px solid var(--border-color)',
                          fontSize: '0.65rem',
                        }}
                      >
                        SAFE
                      </span>
                    )}
                  </td>
                  <td><code style={{ fontWeight: 600 }}>{r.rule_id}</code></td>
                  <td style={{ color: 'var(--text-main)', fontWeight: 600 }}>{r.rule_name}</td>
                  <td>
                    <span
                      style={{
                        color:
                          r.severity === 'CRITICAL' || r.severity === 'HIGH'
                            ? 'var(--tier-high)'
                            : r.severity === 'MEDIUM'
                            ? 'var(--tier-med)'
                            : 'var(--text-dim)',
                        fontWeight: 700,
                        fontSize: '0.72rem',
                      }}
                    >
                      {r.severity}
                    </span>
                  </td>
                  <td className="mono" style={{ fontWeight: 700, color: r.triggered ? 'var(--tier-high)' : 'var(--text-dim)' }}>
                    {r.triggered ? `+${r.penalty.toFixed(2)}` : '0.00'}
                  </td>
                  <td style={{ fontSize: '0.76rem', color: r.triggered ? 'var(--text-main)' : 'var(--text-dim)' }}>
                    {r.reason}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// SecurityPolicyCenter.jsx
// ---------------------------------------------------------------------------
export function SecurityPolicyCenter({ onPolicyUpdated, onNotify }) {
  const [posture, setPosture] = useState(null);
  const [blacklist, setBlacklist] = useState([]);
  const [newVpa, setNewVpa] = useState('');
  const [newReason, setNewReason] = useState('');
  const [threshLow, setThreshLow] = useState(0.45);
  const [threshHigh, setThreshHigh] = useState(0.80);
  const [loadingPolicy, setLoadingPolicy] = useState(false);

  // HMAC Sandbox state
  const [hmacPayloadText, setHmacPayloadText] = useState(
    JSON.stringify({ user_id: 'usr_gateway_client_01', amount: 250.0, recipient_vpa: 'kirana@paytm' }, null, 2)
  );
  const [hmacResult, setHmacResult] = useState(null);
  const [verifyResult, setVerifyResult] = useState(null);
  const [hmacBusy, setHmacBusy] = useState(false);

  const loadAll = useCallback(async () => {
    setLoadingPolicy(true);
    try {
      const [secData, blData] = await Promise.all([
        fetchSecurityStatus(),
        fetchBlacklistAndPolicy(),
      ]);
      if (secData) setPosture(secData);
      if (blData) {
        setBlacklist(blData.blacklist || []);
        if (blData.thresholds) {
          setThreshLow(blData.thresholds.low ?? 0.45);
          setThreshHigh(blData.thresholds.high ?? 0.80);
        }
      }
    } catch (err) {
      onNotify?.(`Failed to load security policy: ${err.message}`, 'error');
    } finally {
      setLoadingPolicy(false);
    }
  }, [onNotify]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleAddBlacklist = async (e) => {
    e.preventDefault();
    if (!newVpa.trim()) return;
    try {
      const resp = await addBlacklistVpa(newVpa.trim(), newReason.trim() || 'Added via Security Console');
      setBlacklist(resp.blacklist || []);
      setNewVpa('');
      setNewReason('');
      onNotify?.(
        resp.added ? `Added ${resp.vpa} to active blacklist.` : `${resp.vpa} is already blacklisted.`,
        'success'
      );
      onPolicyUpdated?.();
    } catch (err) {
      onNotify?.(`Could not blacklist VPA: ${err.message}`, 'error');
    }
  };

  const handleRemoveBlacklist = async (vpa) => {
    try {
      const resp = await removeBlacklistVpa(vpa);
      setBlacklist(resp.blacklist || []);
      onNotify?.(`Removed ${vpa} from blacklist.`, 'info');
      onPolicyUpdated?.();
    } catch (err) {
      onNotify?.(`Could not remove VPA: ${err.message}`, 'error');
    }
  };

  const handleApplyThresholds = async (lowVal = threshLow, highVal = threshHigh) => {
    try {
      const resp = await updateRiskThresholds(lowVal, highVal);
      setThreshLow(resp.thresholds.low);
      setThreshHigh(resp.thresholds.high);
      onNotify?.(
        `Updated live risk thresholds: LOW < ${resp.thresholds.low}, HIGH >= ${resp.thresholds.high}`,
        'success'
      );
      onPolicyUpdated?.();
    } catch (err) {
      onNotify?.(`Threshold update failed: ${err.message}`, 'error');
    }
  };

  const handleSignPayload = async () => {
    setHmacBusy(true);
    setVerifyResult(null);
    try {
      const parsed = JSON.parse(hmacPayloadText);
      const signed = await generateHmacSignature(parsed);
      setHmacResult(signed);
      onNotify?.('Generated valid HMAC-SHA256 gateway signature.', 'info');
    } catch (err) {
      onNotify?.(`Invalid JSON or signing failed: ${err.message}`, 'error');
    } finally {
      setHmacBusy(false);
    }
  };

  const handleVerifyPayload = async () => {
    if (!hmacResult) {
      onNotify?.('Generate a signature first.', 'error');
      return;
    }
    setHmacBusy(true);
    try {
      const parsed = JSON.parse(hmacPayloadText);
      const resp = await verifyHmacSignature(parsed, hmacResult.signature, hmacResult.timestamp);
      setVerifyResult({ ok: true, data: resp });
      onNotify?.('HMAC-SHA256 signature & anti-replay check PASSED!', 'success');
    } catch (err) {
      setVerifyResult({ ok: false, error: err.message });
      onNotify?.(`Gateway verification rejected: ${err.message}`, 'error');
    } finally {
      setHmacBusy(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Top Grid: Blacklist Manager + Risk Threshold Tuner */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '1.25rem' }}>
        {/* 1. Live Blacklist Manager */}
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem' }}>
            <div className="card-title" style={{ margin: 0 }}>
              <ShieldAlert size={18} color="#DC2626" />
              <span>Live Threat Blacklist VPA Manager</span>
            </div>
            <span className="badge badge-high">{blacklist.length} Blocked VPAs</span>
          </div>

          <p className="card-desc" style={{ marginBottom: '1rem' }}>
            Any transaction targeting these VPAs immediately triggers <code>RULE_BLACKLISTED_RECIPIENT</code> (+2.50 penalty) and freezes the transfer in sub-50ms. Changes persist in SQLite.
          </p>

          <form onSubmit={handleAddBlacklist} style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', marginBottom: '1rem' }}>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <input
                type="text"
                className="form-input"
                placeholder="e.g. cyber_mule_07@ybl"
                value={newVpa}
                onChange={(e) => setNewVpa(e.target.value)}
                required
              />
              <button type="submit" className="btn btn-danger btn-sm" style={{ whiteSpace: 'nowrap' }}>
                <Plus size={14} />
                <span>Blacklist VPA</span>
              </button>
            </div>
            <input
              type="text"
              className="form-input"
              placeholder="Optional threat intel note (e.g. Reported phishing QR handle)"
              value={newReason}
              onChange={(e) => setNewReason(e.target.value)}
              style={{ fontSize: '0.78rem', padding: '0.45rem 0.7rem' }}
            />
          </form>

          <div
            className="sub-panel"
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '0.5rem',
              maxHeight: '210px',
              overflowY: 'auto',
              padding: '0.8rem',
            }}
          >
            {blacklist.length > 0 ? (
              blacklist.map((vpa) => (
                <div
                  key={vpa}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.45rem',
                    padding: '0.32rem 0.65rem',
                    background: 'var(--tier-high-bg)',
                    border: '1px solid var(--tier-high-border)',
                    borderRadius: '999px',
                    fontSize: '0.75rem',
                    color: 'var(--tier-high)',
                    fontWeight: 600,
                  }}
                >
                  <code>{vpa}</code>
                  <button
                    type="button"
                    onClick={() => handleRemoveBlacklist(vpa)}
                    title={`Remove ${vpa} from blacklist`}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: '#DC2626',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      padding: 0,
                    }}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              ))
            ) : (
              <span style={{ color: 'var(--text-dim)', fontSize: '0.8rem' }}>No VPAs currently blacklisted.</span>
            )}
          </div>
        </div>

        {/* 2. Adaptive Risk Threshold Policy Tuner */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem' }}>
            <div className="card-title" style={{ margin: 0 }}>
              <Sliders size={18} color="#DC2626" />
              <span>3-Tier Risk Policy Threshold Tuner</span>
            </div>
            <button onClick={loadAll} disabled={loadingPolicy} className="btn btn-outline btn-sm">
              <RefreshCw size={12} className={loadingPolicy ? 'spin' : ''} />
              <span>Sync</span>
            </button>
          </div>

          <p className="card-desc" style={{ marginBottom: '1.1rem' }}>
            Tune live operational boundaries separating frictionless auto-approval, Step-Up SMS OTP verification, and automated fraud freeze.
          </p>

          {/* Visual 3-zone bar */}
          <div style={{ marginBottom: '1.25rem' }}>
            <div
              style={{
                height: '16px',
                borderRadius: '999px',
                overflow: 'hidden',
                display: 'flex',
                border: '1px solid var(--border-color)',
              }}
            >
              <div
                style={{ width: `${threshLow * 100}%`, background: '#10B981', transition: 'width 0.2s ease' }}
                title={`Low Risk: 0.00 - ${threshLow.toFixed(2)}`}
              />
              <div
                style={{
                  width: `${Math.max(0, (threshHigh - threshLow) * 100)}%`,
                  background: '#F59E0B',
                  transition: 'width 0.2s ease',
                }}
                title={`Medium Risk: ${threshLow.toFixed(2)} - ${threshHigh.toFixed(2)}`}
              />
              <div
                style={{ width: `${Math.max(0, (1 - threshHigh) * 100)}%`, background: '#EF4444', transition: 'width 0.2s ease' }}
                title={`High Risk: ${threshHigh.toFixed(2)} - 1.00`}
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', marginTop: '0.4rem', fontWeight: 700 }}>
              <span style={{ color: 'var(--tier-low)' }}>LOW (&lt; {threshLow.toFixed(2)})</span>
              <span style={{ color: 'var(--tier-med)' }}>OTP CHALLENGE ({threshLow.toFixed(2)} – {threshHigh.toFixed(2)})</span>
              <span style={{ color: 'var(--tier-high)' }}>BLOCK (&ge; {threshHigh.toFixed(2)})</span>
            </div>
          </div>

          <div className="form-group">
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: '0.25rem' }}>
              <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>Low / Medium Threshold (OTP Trigger):</span>
              <strong className="mono" style={{ color: 'var(--tier-med)' }}>{threshLow.toFixed(2)}</strong>
            </div>
            <input
              type="range"
              min="0.15"
              max="0.70"
              step="0.05"
              value={threshLow}
              onChange={(e) => {
                const v = parseFloat(e.target.value);
                setThreshLow(Math.min(v, threshHigh - 0.10));
              }}
              style={{ width: '100%', cursor: 'pointer' }}
            />
          </div>

          <div className="form-group">
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: '0.25rem' }}>
              <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>Medium / High Threshold (Auto-Block):</span>
              <strong className="mono" style={{ color: 'var(--tier-high)' }}>{threshHigh.toFixed(2)}</strong>
            </div>
            <input
              type="range"
              min="0.45"
              max="0.95"
              step="0.05"
              value={threshHigh}
              onChange={(e) => {
                const v = parseFloat(e.target.value);
                setThreshHigh(Math.max(v, threshLow + 0.10));
              }}
              style={{ width: '100%', cursor: 'pointer' }}
            />
          </div>

          <div style={{ display: 'flex', gap: '0.65rem', marginTop: 'auto', paddingTop: '0.5rem' }}>
            <button
              type="button"
              onClick={() => handleApplyThresholds(threshLow, threshHigh)}
              className="btn btn-primary btn-sm"
              style={{ flex: 1 }}
            >
              <CheckCircle2 size={14} />
              <span>Apply Live Thresholds</span>
            </button>
            <button
              type="button"
              onClick={() => handleApplyThresholds(0.45, 0.80)}
              className="btn btn-outline btn-sm"
            >
              Reset (0.45 / 0.80)
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Grid: HMAC Gateway Verifier + Defense-in-Depth Posture */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '1.25rem' }}>
        {/* 3. HMAC-SHA256 Gateway Signature Verifier */}
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem' }}>
            <div className="card-title" style={{ margin: 0 }}>
              <Key size={18} color="#D4A373" />
              <span>Gateway HMAC-SHA256 &amp; Anti-Replay Tester</span>
            </div>
            <span className="badge badge-plum">Constant-Time</span>
          </div>

          <p className="card-desc" style={{ marginBottom: '0.85rem' }}>
            Generate an <code>X-Signature</code> &amp; <code>X-Timestamp</code> pair for any JSON payload, then edit the payload before verifying to test tamper detection (HTTP 403).
          </p>

          <textarea
            className="form-input mono"
            rows={5}
            value={hmacPayloadText}
            onChange={(e) => setHmacPayloadText(e.target.value)}
            style={{ fontSize: '0.75rem', marginBottom: '0.8rem' }}
          />

          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', marginBottom: '0.85rem' }}>
            <button type="button" onClick={handleSignPayload} disabled={hmacBusy} className="btn btn-plum btn-sm">
              <FileCode size={14} />
              <span>1. Sign Payload</span>
            </button>
            <button type="button" onClick={handleVerifyPayload} disabled={hmacBusy || !hmacResult} className="btn btn-primary btn-sm">
              <Send size={14} />
              <span>2. Verify Signature</span>
            </button>
          </div>

          {hmacResult && (
            <div
              className="sub-panel mono"
              style={{
                padding: '0.75rem',
                fontSize: '0.72rem',
                marginBottom: '0.75rem',
                wordBreak: 'break-all',
              }}
            >
              <div><strong>X-Timestamp:</strong> <code>{hmacResult.timestamp}</code></div>
              <div style={{ marginTop: '0.25rem' }}>
                <strong>X-Signature:</strong> <code style={{ color: '#D4A373', fontWeight: 700 }}>{hmacResult.signature}</code>
              </div>
            </div>
          )}

          {verifyResult && (
            <div
              style={{
                padding: '0.75rem',
                borderRadius: '8px',
                fontSize: '0.78rem',
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                background: verifyResult.ok ? 'var(--tier-low-bg)' : 'var(--tier-high-bg)',
                border: `1px solid ${verifyResult.ok ? 'var(--tier-low-border)' : 'var(--tier-high-border)'}`,
                color: verifyResult.ok ? 'var(--tier-low)' : 'var(--tier-high)',
              }}
            >
              {verifyResult.ok ? <CheckCircle2 size={16} /> : <AlertTriangle size={16} />}
              <span>{verifyResult.ok ? verifyResult.data?.message : `Tampering Rejected: ${verifyResult.error}`}</span>
            </div>
          )}
        </div>

        {/* 4. Defense-in-Depth Security & Privacy Posture */}
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem' }}>
            <div className="card-title" style={{ margin: 0 }}>
              <Lock size={18} color="#059669" />
              <span>Defense-in-Depth Security Posture</span>
            </div>
            <span className="badge badge-low">Active Hardening</span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '0.78rem' }}>
            <div className="sub-panel" style={{ padding: '0.85rem' }}>
              <div style={{ color: '#F4F4F5', fontWeight: 700, marginBottom: '0.25rem' }}>
                DPDP Act 2023 Data Privacy
              </div>
              <div style={{ color: 'var(--text-muted)' }}>
                {posture?.privacy_compliance?.pii_storage || 'Zero plaintext mobile numbers or banking credentials'} •{' '}
                {posture?.privacy_compliance?.pseudonymization || 'Salted SHA-256 with server key derivation'}
              </div>
            </div>

            <div className="sub-panel" style={{ padding: '0.85rem' }}>
              <div style={{ color: '#D4A373', fontWeight: 700, marginBottom: '0.25rem' }}>
                Token Bucket Rate Limiting
              </div>
              <div style={{ color: 'var(--text-muted)' }}>
                Rate: <strong style={{ color: 'var(--text-main)' }}>{posture?.rate_limiting?.rate_per_minute ?? 120} req/min</strong> •{' '}
                Burst Capacity: <strong style={{ color: 'var(--text-main)' }}>{posture?.rate_limiting?.burst_capacity ?? 40} tokens</strong> •{' '}
                Status: <strong style={{ color: 'var(--text-main)' }}>{posture?.rate_limiting?.enabled ? 'Enforced' : 'Bypassed'}</strong>
              </div>
            </div>

            <div className="sub-panel" style={{ padding: '0.85rem' }}>
              <div style={{ color: '#059669', fontWeight: 700, marginBottom: '0.25rem' }}>
                OWASP HTTP Security Headers
              </div>
              <div style={{ color: 'var(--text-muted)' }}>
                X-Frame-Options: <code>{posture?.http_security_headers?.x_frame_options || 'DENY'}</code> •{' '}
                X-Content-Type-Options: <code>{posture?.http_security_headers?.x_content_type_options || 'nosniff'}</code> •{' '}
                CSP: <code>{posture?.http_security_headers?.csp || 'Enforced'}</code>
              </div>
            </div>

            <div className="sub-panel" style={{ padding: '0.85rem' }}>
              <div style={{ color: '#D97706', fontWeight: 700, marginBottom: '0.25rem' }}>
                SQLite WAL &amp; Cryptographic Ledger
              </div>
              <div style={{ color: 'var(--text-muted)' }}>
                {posture?.privacy_compliance?.audit_ledger || 'Append-Only Cryptographic Hash Chain'} • Anti-Replay Window:{' '}
                <strong style={{ color: 'var(--text-main)' }}>{posture?.gateway_authentication?.anti_replay_window_seconds ?? 300}s</strong>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
