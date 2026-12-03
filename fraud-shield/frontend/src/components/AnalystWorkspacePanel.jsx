import React, { useEffect, useState, useCallback } from 'react';
import {
  Bookmark,
  Plus,
  Trash2,
  CheckCircle2,
  Clock,
  LogIn,
  RefreshCw,
  FileCheck2,
  ShieldAlert,
} from 'lucide-react';
import {
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  where,
  serverTimestamp,
} from 'firebase/firestore';
import { db, OperationType, handleFirestoreError } from '../lib/firebase';
import { useAuth } from '../context/AuthContext';
import { fetchArchivedTransactions, fetchArchivedReviews } from '../services/api';

export default function AnalystWorkspacePanel({ onNotify }) {
  const { user, profileReady, signInWithGoogle, signingIn } = useAuth();

  // Firestore real-time watchlist items
  const [watchlist, setWatchlist] = useState([]);
  const [label, setLabel] = useState('');
  const [targetType, setTargetType] = useState('VPA');
  const [targetValue, setTargetValue] = useState('');
  const [severity, setSeverity] = useState('HIGH');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Persistent SOC Archive (authenticated backend)
  const [archiveTxns, setArchiveTxns] = useState([]);
  const [archiveReviews, setArchiveReviews] = useState([]);
  const [archiveLoading, setArchiveLoading] = useState(false);

  const loadArchive = useCallback(async () => {
    if (!user) {
      setArchiveTxns([]);
      setArchiveReviews([]);
      return;
    }
    setArchiveLoading(true);
    try {
      const [txnRes, revRes] = await Promise.all([
        fetchArchivedTransactions(40, 'all'),
        fetchArchivedReviews(25),
      ]);
      setArchiveTxns(txnRes?.data || []);
      setArchiveReviews(revRes?.data || []);
    } catch (err) {
      console.warn('Archive sync notice:', err.message);
    } finally {
      setArchiveLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!user) return;
    loadArchive();
  }, [user, loadArchive]);

  // Real-time Firestore Watchlist subscription (strictly owner-scoped query)
  useEffect(() => {
    if (!user || !profileReady) {
      setWatchlist([]);
      return;
    }

    const wlPath = `users/${user.uid}/watchlists`;
    const q = query(
      collection(db, 'users', user.uid, 'watchlists'),
      where('ownerId', '==', user.uid)
    );

    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        const items = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .sort((a, b) => (b.updatedAt?.toMillis?.() || 0) - (a.updatedAt?.toMillis?.() || 0));
        setWatchlist(items);
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, wlPath);
        } catch (wrapped) {
          console.warn('Watchlist listener notice:', wrapped.message);
        }
      }
    );

    return () => unsubscribe();
  }, [user, profileReady]);

  const handleAddWatchlist = async (e) => {
    e.preventDefault();
    if (!user || !profileReady || !label.trim() || !targetValue.trim()) return;
    setSubmitting(true);
    const wlPath = `users/${user.uid}/watchlists`;
    try {
      await addDoc(collection(db, 'users', user.uid, 'watchlists'), {
        ownerId: user.uid,
        label: label.trim().slice(0, 120),
        targetType,
        targetValue: targetValue.trim().slice(0, 200),
        severity,
        status: 'OPEN',
        notes: notes.trim().slice(0, 1000),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setLabel('');
      setTargetValue('');
      setNotes('');
      onNotify?.('Added indicator to your synced Analyst Watchlist.', 'success');
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.CREATE, wlPath);
      } catch {
        onNotify?.('Unable to save watchlist indicator.', 'error');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateStatus = async (item, nextStatus) => {
    if (!user || item.status === 'RESOLVED') return;
    const itemPath = `users/${user.uid}/watchlists/${item.id}`;
    try {
      await updateDoc(doc(db, 'users', user.uid, 'watchlists', item.id), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
      onNotify?.(`Case marked as ${nextStatus}.`, 'info');
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.UPDATE, itemPath);
      } catch {
        onNotify?.('Unable to update case status.', 'error');
      }
    }
  };

  const handleDeleteItem = async (itemId) => {
    if (!user) return;
    const itemPath = `users/${user.uid}/watchlists/${itemId}`;
    try {
      await deleteDoc(doc(db, 'users', user.uid, 'watchlists', itemId));
      onNotify?.('Removed watchlist item.', 'info');
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.DELETE, itemPath);
      } catch {
        onNotify?.('Unable to remove watchlist item.', 'error');
      }
    }
  };

  if (!user) {
    return (
      <div
        className="card"
        style={{
          textAlign: 'center',
          padding: '3rem 2rem',
          maxWidth: '580px',
          margin: '1.5rem auto',
        }}
      >
        <ShieldAlert size={40} color="#DC2626" style={{ marginBottom: '0.85rem' }} />
        <h2 className="card-title" style={{ fontSize: '1.2rem', marginBottom: '0.5rem' }}>
          Sign In to Access Analyst Watchlist &amp; Persistent SOC Archive
        </h2>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.86rem', marginBottom: '1.35rem' }}>
          Authenticate with your Google account to sync personal VPA watchlists, investigation notes,
          Copilot threads, and historical evaluated transactions across sessions.
        </p>
        <button
          type="button"
          onClick={signInWithGoogle}
          disabled={signingIn}
          className="btn btn-primary"
        >
          <LogIn size={15} />
          <span>{signingIn ? 'Opening Google Sign-In...' : 'Sign in with Google'}</span>
        </button>
      </div>
    );
  }

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '1.25rem', alignItems: 'start' }}>
      {/* LEFT: Real-Time Analyst Watchlist (Firestore) */}
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
            <Bookmark size={18} color="#D4A373" />
            <div>
              <h2 className="card-title" style={{ margin: 0, fontSize: '1.02rem' }}>
                Analyst Watchlist &amp; Case Notes
              </h2>
              <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                Private real-time watchlist synced for {user.email}
              </div>
            </div>
          </div>
          <span style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--text-dim)', fontFamily: 'var(--font-mono)' }}>
            {watchlist.length} ITEMS
          </span>
        </div>

        <form onSubmit={handleAddWatchlist} style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 130px', gap: '0.5rem' }}>
            <input
              type="text"
              required
              maxLength={120}
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Case label (e.g., Suspected mule VPA cluster)"
              style={{
                padding: '0.55rem 0.75rem',
                borderRadius: '8px',
                border: '1px solid var(--border-light)',
                fontSize: '0.82rem',
              }}
            />
            <select
              value={targetType}
              onChange={(e) => setTargetType(e.target.value)}
              style={{
                padding: '0.55rem 0.6rem',
                borderRadius: '8px',
                border: '1px solid var(--border-light)',
                fontSize: '0.8rem',
              }}
            >
              <option value="VPA">VPA Handle</option>
              <option value="TRANSACTION">Transaction</option>
              <option value="MERCHANT">Merchant</option>
              <option value="ADVISORY">Advisory</option>
            </select>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 130px', gap: '0.5rem' }}>
            <input
              type="text"
              required
              maxLength={200}
              value={targetValue}
              onChange={(e) => setTargetValue(e.target.value)}
              placeholder="Target identifier (e.g., quickcash99@upi or txn_...)"
              style={{
                padding: '0.55rem 0.75rem',
                borderRadius: '8px',
                border: '1px solid var(--border-light)',
                fontSize: '0.82rem',
                fontFamily: 'var(--font-mono)',
              }}
            />
            <select
              value={severity}
              onChange={(e) => setSeverity(e.target.value)}
              style={{
                padding: '0.55rem 0.6rem',
                borderRadius: '8px',
                border: '1px solid var(--border-light)',
                fontSize: '0.8rem',
              }}
            >
              <option value="HIGH">High Risk</option>
              <option value="MEDIUM">Medium Risk</option>
              <option value="LOW">Low Risk</option>
            </select>
          </div>

          <textarea
            rows={2}
            maxLength={1000}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Investigation observations or escalation notes..."
            style={{
              padding: '0.55rem 0.75rem',
              borderRadius: '8px',
              border: '1px solid var(--border-light)',
              fontSize: '0.81rem',
              resize: 'vertical',
            }}
          />

          <button type="submit" disabled={submitting} className="btn btn-primary btn-sm" style={{ alignSelf: 'flex-start' }}>
            <Plus size={14} />
            <span>{submitting ? 'Saving...' : 'Add to Watchlist'}</span>
          </button>
        </form>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', maxHeight: '420px', overflowY: 'auto' }}>
          {watchlist.length === 0 ? (
            <div style={{ padding: '1.25rem', textAlign: 'center', color: 'var(--text-dim)', fontSize: '0.82rem', background: 'var(--bg-primary)', borderRadius: '10px', border: '1px dashed var(--border-light)' }}>
              No saved indicators yet. Add a VPA or save a Threat Intelligence briefing.
            </div>
          ) : (
            watchlist.map((item) => (
              <div
                key={item.id}
                style={{
                  background: 'var(--bg-primary)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '10px',
                  padding: '0.75rem',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.85rem', color: 'var(--text-main)' }}>{item.label}</div>
                    <div style={{ fontSize: '0.74rem', fontFamily: 'var(--font-mono)', color: '#D4A373', marginTop: '0.15rem', wordBreak: 'break-all' }}>
                      [{item.targetType}] {item.targetValue}
                    </div>
                  </div>
                  <span
                    className={`badge ${
                      item.severity === 'HIGH' ? 'badge-high' : item.severity === 'MEDIUM' ? 'badge-med' : 'badge-low'
                    }`}
                  >
                    {item.severity}
                  </span>
                </div>

                {item.notes && (
                  <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.45rem', whiteSpace: 'pre-wrap' }}>
                    {item.notes}
                  </p>
                )}

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.6rem', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '0.7rem', fontWeight: 700, color: item.status === 'RESOLVED' ? '#059669' : '#D97706' }}>
                    Status: {item.status}
                  </span>
                  <div style={{ display: 'flex', gap: '0.35rem' }}>
                    {item.status === 'OPEN' && (
                      <button
                        type="button"
                        onClick={() => handleUpdateStatus(item, 'INVESTIGATING')}
                        className="btn btn-outline btn-sm"
                      >
                        <Clock size={12} />
                        <span>Investigate</span>
                      </button>
                    )}
                    {item.status !== 'RESOLVED' && (
                      <button
                        type="button"
                        onClick={() => handleUpdateStatus(item, 'RESOLVED')}
                        className="btn btn-outline btn-sm"
                      >
                        <CheckCircle2 size={12} color="#059669" />
                        <span>Resolve</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDeleteItem(item.id)}
                      className="btn btn-outline btn-sm"
                      title="Delete watchlist item"
                    >
                      <Trash2 size={12} color="#DC2626" />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* RIGHT: Persistent Historical SOC Ledger & Analyst Reviews */}
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
            <FileCheck2 size={18} color="#D4A373" />
            <div>
              <h2 className="card-title" style={{ margin: 0, fontSize: '1.02rem' }}>
                Persistent SOC Transaction Archive
              </h2>
              <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                Durable evaluated micro-transactions &amp; analyst review history
              </div>
            </div>
          </div>

          <button type="button" onClick={loadArchive} disabled={archiveLoading} className="btn btn-outline btn-sm">
            <RefreshCw size={13} className={archiveLoading ? 'spin' : ''} />
            <span>Refresh</span>
          </button>
        </div>

        <div style={{ overflowX: 'auto', maxHeight: '340px', overflowY: 'auto' }}>
          {archiveTxns.length === 0 ? (
            <div style={{ padding: '1.4rem', textAlign: 'center', color: 'var(--text-dim)', fontSize: '0.82rem', background: 'var(--bg-primary)', borderRadius: '10px', border: '1px dashed var(--border-light)' }}>
              No archived transactions yet. Evaluate a transaction or click &ldquo;Seed Demo Data&rdquo; to record persistent history.
            </div>
          ) : (
            <table className="data-table" style={{ width: '100%', fontSize: '0.78rem' }}>
              <thead>
                <tr>
                  <th>Txn ID</th>
                  <th>Amount</th>
                  <th>Recipient</th>
                  <th>Risk</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {archiveTxns.map((t) => (
                  <tr key={t.txn_id}>
                    <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.73rem' }}>{t.txn_id.slice(0, 12)}</td>
                    <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 600 }}>₹{Number(t.amount).toFixed(2)}</td>
                    <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.73rem' }}>{t.recipient_vpa_masked}</td>
                    <td>
                      <span
                        className={`badge ${
                          t.risk_tier === 'HIGH' ? 'badge-high' : t.risk_tier === 'MEDIUM' ? 'badge-med' : 'badge-low'
                        }`}
                      >
                        {t.risk_tier} ({Number(t.composite_score).toFixed(2)})
                      </span>
                    </td>
                    <td style={{ fontWeight: 600 }}>{t.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Analyst Review Decisions */}
        <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '0.75rem' }}>
          <div style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '0.5rem' }}>
            Recent Analyst Review Overrides ({archiveReviews.length})
          </div>
          {archiveReviews.length === 0 ? (
            <div style={{ fontSize: '0.76rem', color: 'var(--text-dim)' }}>
              No manual transaction review overrides recorded yet.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', maxHeight: '160px', overflowY: 'auto' }}>
              {archiveReviews.map((r) => (
                <div
                  key={r.id}
                  style={{
                    background: 'var(--bg-primary)',
                    border: '1px solid var(--border-color)',
                    borderRadius: '8px',
                    padding: '0.5rem 0.7rem',
                    fontSize: '0.75rem',
                    display: 'flex',
                    justifyContent: 'space-between',
                    gap: '0.5rem',
                  }}
                >
                  <div>
                    <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }}>{r.txnId}</span>
                    {r.analystNote && <span style={{ color: 'var(--text-muted)' }}> — {r.analystNote}</span>}
                  </div>
                  <span style={{ fontWeight: 700, color: r.decision === 'APPROVE' ? '#059669' : '#DC2626' }}>
                    {r.decision}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
