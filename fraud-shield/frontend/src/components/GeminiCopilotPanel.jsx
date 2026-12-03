import React, { useEffect, useRef, useState } from 'react';
import {
  Bot,
  Send,
  Search,
  Globe,
  Plus,
  Archive,
  ExternalLink,
  BookmarkPlus,
  Sparkles,
  Loader2,
  MessageSquare,
} from 'lucide-react';
import {
  collection,
  doc,
  addDoc,
  setDoc,
  updateDoc,
  onSnapshot,
  query,
  where,
  serverTimestamp,
} from 'firebase/firestore';
import { db, OperationType, handleFirestoreError } from '../lib/firebase';
import { useAuth } from '../context/AuthContext';
import { fetchGeminiModels, sendCopilotChat, searchThreatIntel } from '../services/api';

const QUICK_SOC_PROMPTS = [
  'Summarize our current fraud alerts, risk distribution, and recommended analyst actions.',
  'Which recent transactions show velocity burst or blacklist patterns, and why?',
  'Recommend optimal Low/High risk thresholds for UPI micro-transactions under ₹1,000.',
  'Draft a concise DPDP Act 2023 & RBI step-up OTP incident checklist.',
];

const THREAT_INTEL_PRESETS = [
  'Latest NPCI UPI micro-transaction fraud advisories India',
  'RBI digital payment authentication and step-up OTP guidelines',
  'Emerging UPI QR code and collect request scam tactics',
  'India DPDP Act 2023 compliance for real-time fraud monitoring',
];

const DEFAULT_MODELS = [
  { id: 'gemini-4-hydrogen', label: 'Gemini 4 Hydrogen', tier: 'General & Threat Analysis' },
  { id: 'gemini-3.1-flash-lite', label: 'Gemini 3.1 Flash-Lite', tier: 'Fast Low-Latency' },
];

export default function GeminiCopilotPanel({ onNotify }) {
  const { user, profileReady, signInWithGoogle, signingIn } = useAuth();

  const [models, setModels] = useState(DEFAULT_MODELS);
  const [selectedModel, setSelectedModel] = useState('gemini-4-hydrogen');
  const [useSearchInChat, setUseSearchInChat] = useState(true);
  const [includeTelemetry, setIncludeTelemetry] = useState(true);

  // Firestore-synced chat sessions (or local fallback when signed out)
  const [sessions, setSessions] = useState([]);
  const [activeSessionId, setActiveSessionId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);

  // Dedicated Google Search Grounding Threat Intel state
  const [intelQuery, setIntelQuery] = useState('');
  const [intelLoading, setIntelLoading] = useState(false);
  const [intelResult, setIntelResult] = useState(null);
  const [savingIntel, setSavingIntel] = useState(false);

  const threadEndRef = useRef(null);

  useEffect(() => {
    fetchGeminiModels()
      .then((res) => {
        if (res?.models?.length) setModels(res.models);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, chatLoading]);

  // Subscribe to Firestore chat sessions when signed in
  useEffect(() => {
    if (!user || !profileReady) {
      setSessions([]);
      setActiveSessionId(null);
      return;
    }

    const sessionsPath = `users/${user.uid}/chatSessions`;
    const q = query(
      collection(db, 'users', user.uid, 'chatSessions'),
      where('ownerId', '==', user.uid)
    );

    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .sort((a, b) => (b.updatedAt?.toMillis?.() || 0) - (a.updatedAt?.toMillis?.() || 0));
        setSessions(list);
        setActiveSessionId((prev) => {
          if (prev && list.some((s) => s.id === prev)) return prev;
          const active = list.find((s) => s.status === 'active') || list[0];
          return active ? active.id : null;
        });
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, sessionsPath);
        } catch (wrapped) {
          console.warn('Chat sessions listener notice:', wrapped.message);
        }
      }
    );

    return () => unsubscribe();
  }, [user, profileReady]);

  // Subscribe to messages for the active Firestore chat session
  useEffect(() => {
    if (!user || !profileReady || !activeSessionId) {
      return;
    }

    const messagesPath = `users/${user.uid}/chatSessions/${activeSessionId}/messages`;
    const q = query(
      collection(db, 'users', user.uid, 'chatSessions', activeSessionId, 'messages'),
      where('ownerId', '==', user.uid)
    );

    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              role: data.role,
              content: data.content,
              model: data.model,
              createdMs: data.createdAt?.toMillis?.() || Date.now(),
              sources: (data.sourceUrls || []).map((uri) => ({ title: uri, uri })),
            };
          })
          .sort((a, b) => a.createdMs - b.createdMs);
        setMessages(list);
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, messagesPath);
        } catch (wrapped) {
          console.warn('Messages listener notice:', wrapped.message);
        }
      }
    );

    return () => unsubscribe();
  }, [user, profileReady, activeSessionId]);

  const activeSession = sessions.find((s) => s.id === activeSessionId) || null;
  const isArchived = activeSession?.status === 'archived';

  const createNewSession = async (initialTitle = 'SOC Investigation Thread') => {
    if (!user || !profileReady) {
      setMessages([]);
      return null;
    }

    const sessionsPath = `users/${user.uid}/chatSessions`;
    try {
      const sessionId = `sess_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
      const sessionRef = doc(db, 'users', user.uid, 'chatSessions', sessionId);
      await setDoc(sessionRef, {
        ownerId: user.uid,
        title: initialTitle.slice(0, 140),
        model: selectedModel,
        status: 'active',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setActiveSessionId(sessionId);
      return sessionId;
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.CREATE, sessionsPath);
      } catch (wrapped) {
        onNotify?.('Could not create saved chat thread.', 'error');
        console.warn(wrapped.message);
      }
      return null;
    }
  };

  const archiveActiveSession = async () => {
    if (!user || !activeSessionId || isArchived) return;
    const sessionPath = `users/${user.uid}/chatSessions/${activeSessionId}`;
    try {
      await updateDoc(doc(db, 'users', user.uid, 'chatSessions', activeSessionId), {
        status: 'archived',
        updatedAt: serverTimestamp(),
      });
      onNotify?.('Chat session archived and locked for audit preservation.', 'info');
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.UPDATE, sessionPath);
      } catch {
        onNotify?.('Failed to archive chat session.', 'error');
      }
    }
  };

  const handleSendChat = async (promptOverride = null) => {
    const text = (promptOverride ?? chatInput).trim();
    if (!text || chatLoading || isArchived) return;

    setChatInput('');
    setChatLoading(true);

    let sessionId = activeSessionId;
    if (user && profileReady && !sessionId) {
      sessionId = await createNewSession(text.slice(0, 68));
    }

    const nextHistory = [...messages, { id: `u_${Date.now()}`, role: 'user', content: text, model: selectedModel, sources: [] }];
    if (!user || !profileReady) {
      setMessages(nextHistory);
    } else if (sessionId) {
      const msgPath = `users/${user.uid}/chatSessions/${sessionId}/messages`;
      try {
        await addDoc(collection(db, 'users', user.uid, 'chatSessions', sessionId, 'messages'), {
          ownerId: user.uid,
          role: 'user',
          content: text.slice(0, 12000),
          model: selectedModel,
          sourceUrls: [],
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        try {
          handleFirestoreError(err, OperationType.CREATE, msgPath);
        } catch {
          console.warn('Could not persist user turn');
        }
      }
    }

    try {
      const apiMessages = nextHistory.map((m) => ({ role: m.role, content: m.content }));
      const resp = await sendCopilotChat({
        messages: apiMessages,
        model: selectedModel,
        useSearchGrounding: useSearchInChat,
        includeTelemetry,
      });

      const assistantTurn = {
        id: `a_${Date.now()}`,
        role: 'assistant',
        content: resp.text,
        model: resp.model,
        sources: resp.sources || [],
      };

      if (!user || !profileReady) {
        setMessages((prev) => [...prev, assistantTurn]);
      } else if (sessionId) {
        const msgPath = `users/${user.uid}/chatSessions/${sessionId}/messages`;
        try {
          await addDoc(collection(db, 'users', user.uid, 'chatSessions', sessionId, 'messages'), {
            ownerId: user.uid,
            role: 'assistant',
            content: resp.text.slice(0, 12000),
            model: resp.model,
            sourceUrls: (resp.sources || []).map((s) => s.uri).slice(0, 10),
            createdAt: serverTimestamp(),
          });
          await updateDoc(doc(db, 'users', user.uid, 'chatSessions', sessionId), {
            model: resp.model,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          try {
            handleFirestoreError(err, OperationType.CREATE, msgPath);
          } catch {
            setMessages((prev) => [...prev, assistantTurn]);
          }
        }
      }
    } catch (err) {
      onNotify?.(`SOC Copilot error: ${err.message}`, 'error');
      setMessages((prev) => [
        ...prev,
        {
          id: `err_${Date.now()}`,
          role: 'assistant',
          content: `Unable to complete request: ${err.message}`,
          model: selectedModel,
          sources: [],
        },
      ]);
    } finally {
      setChatLoading(false);
    }
  };

  const handleThreatIntelSearch = async (presetQuery = null) => {
    const q = (presetQuery ?? intelQuery).trim();
    if (!q || intelLoading) return;
    setIntelQuery(q);
    setIntelLoading(true);
    try {
      const result = await searchThreatIntel(q);
      setIntelResult(result);
    } catch (err) {
      onNotify?.(`Threat Intel search failed: ${err.message}`, 'error');
    } finally {
      setIntelLoading(false);
    }
  };

  const handleSaveIntelToWatchlist = async () => {
    if (!intelResult) return;
    if (!user || !profileReady) {
      onNotify?.('Sign in with Google to save advisories to your Analyst Watchlist.', 'info');
      return;
    }
    setSavingIntel(true);
    const wlPath = `users/${user.uid}/watchlists`;
    try {
      await addDoc(collection(db, 'users', user.uid, 'watchlists'), {
        ownerId: user.uid,
        label: `Threat Intel: ${intelResult.query.slice(0, 90)}`,
        targetType: 'ADVISORY',
        targetValue: intelResult.sources?.[0]?.uri?.slice(0, 200) || intelResult.query.slice(0, 200),
        severity: 'MEDIUM',
        status: 'OPEN',
        notes: intelResult.summary.slice(0, 950),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      onNotify?.('Saved threat intelligence briefing to your Firestore Watchlist.', 'success');
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.CREATE, wlPath);
      } catch {
        onNotify?.('Could not save advisory to watchlist.', 'error');
      }
    } finally {
      setSavingIntel(false);
    }
  };

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '1.25rem', alignItems: 'start' }}>
      {/* LEFT: Multi-Turn Gemini SOC Copilot */}
      <div className="card" style={{ display: 'flex', flexDirection: 'column', minHeight: '640px' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '0.75rem',
            flexWrap: 'wrap',
            paddingBottom: '0.9rem',
            borderBottom: '1px solid var(--border-color)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: 10,
                background: 'var(--accent-coral-tint)',
                border: '1px solid var(--accent-coral-border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Bot size={18} color="#DC2626" />
            </div>
            <div>
              <h2 className="card-title" style={{ margin: 0, fontSize: '1.05rem' }}>
                Gemini SOC Analyst Copilot
              </h2>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                Multi-turn investigation chat grounded in live Fraud Shield telemetry &amp; web search
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
            <select
              value={selectedModel}
              onChange={(e) => setSelectedModel(e.target.value)}
              style={{
                padding: '0.38rem 0.65rem',
                borderRadius: '8px',
                border: '1px solid var(--border-light)',
                background: 'var(--bg-card)',
                color: 'var(--text-main)',
                fontSize: '0.78rem',
                fontWeight: 600,
              }}
              aria-label="Select Gemini model"
            >
              {models.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label} ({m.tier})
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => createNewSession()}
              className="btn btn-outline btn-sm"
              title="Start new conversation thread"
            >
              <Plus size={13} />
              <span>New Thread</span>
            </button>
          </div>
        </div>

        {/* Session Bar & Context Toggles */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '0.6rem',
            flexWrap: 'wrap',
            padding: '0.65rem 0',
            borderBottom: '1px solid var(--border-color)',
            fontSize: '0.76rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', flexWrap: 'wrap' }}>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', cursor: 'pointer', color: 'var(--text-main)', fontWeight: 500 }}>
              <input
                type="checkbox"
                checked={useSearchInChat}
                onChange={(e) => setUseSearchInChat(e.target.checked)}
              />
              <Globe size={13} color="#D4A373" />
              <span>Google Search Grounding</span>
            </label>

            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', cursor: 'pointer', color: 'var(--text-main)', fontWeight: 500 }}>
              <input
                type="checkbox"
                checked={includeTelemetry}
                onChange={(e) => setIncludeTelemetry(e.target.checked)}
              />
              <Sparkles size={13} color="#D4A373" />
              <span>Attach Live SOC Metrics</span>
            </label>
          </div>

          {user && profileReady ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              {sessions.length > 0 && (
                <select
                  value={activeSessionId || ''}
                  onChange={(e) => setActiveSessionId(e.target.value)}
                  style={{
                    padding: '0.28rem 0.5rem',
                    borderRadius: '6px',
                    border: '1px solid var(--border-light)',
                    background: 'var(--bg-panel)',
                    color: 'var(--text-main)',
                    fontSize: '0.74rem',
                    maxWidth: '200px',
                  }}
                >
                  {sessions.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.status === 'archived' ? '[Archived] ' : ''}
                      {s.title}
                    </option>
                  ))}
                </select>
              )}
              {activeSessionId && !isArchived && (
                <button
                  type="button"
                  onClick={archiveActiveSession}
                  className="btn btn-outline btn-sm"
                  title="Archive and lock this investigation thread"
                >
                  <Archive size={12} />
                  <span>Archive</span>
                </button>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={signInWithGoogle}
              disabled={signingIn}
              className="btn btn-outline btn-sm"
            >
              <MessageSquare size={12} />
              <span>{signingIn ? 'Signing in...' : 'Sign in to Sync Threads'}</span>
            </button>
          )}
        </div>

        {/* Quick SOC Prompt Chips */}
        <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', padding: '0.7rem 0' }}>
          {QUICK_SOC_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              disabled={chatLoading || isArchived}
              onClick={() => handleSendChat(prompt)}
              style={{
                background: 'var(--bg-panel)',
                border: '1px solid var(--border-color)',
                borderRadius: '8px',
                padding: '0.32rem 0.6rem',
                fontSize: '0.72rem',
                color: 'var(--text-muted)',
                cursor: 'pointer',
                textAlign: 'left',
              }}
            >
              {prompt}
            </button>
          ))}
        </div>

        {/* Scrollable Message Thread */}
        <div
          style={{
            flex: 1,
            minHeight: '320px',
            maxHeight: '420px',
            overflowY: 'auto',
            background: 'var(--bg-primary)',
            border: '1px solid var(--border-color)',
            borderRadius: '10px',
            padding: '0.9rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.8rem',
          }}
        >
          {messages.length === 0 ? (
            <div style={{ margin: 'auto', textAlign: 'center', maxWidth: '420px', color: 'var(--text-muted)' }}>
              <Bot size={32} color="#D4A373" style={{ marginBottom: '0.5rem' }} />
              <div style={{ fontWeight: 700, color: 'var(--text-main)', marginBottom: '0.35rem' }}>
                Ready for SOC Investigation
              </div>
              <div style={{ fontSize: '0.8rem' }}>
                Ask about live risk spikes, blocked VPAs, Step-Up OTP friction, or enable Google Search Grounding for current RBI/NPCI guidance.
              </div>
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                style={{
                  alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
                  maxWidth: '88%',
                  background: msg.role === 'user' ? 'rgba(6, 182, 212, 0.12)' : 'var(--bg-card)',
                  border: `1px solid ${msg.role === 'user' ? 'rgba(34, 211, 238, 0.34)' : 'var(--border-color)'}`,
                  borderRadius: '12px',
                  padding: '0.7rem 0.9rem',
                }}
              >
                <div
                  style={{
                    fontSize: '0.68rem',
                    fontWeight: 700,
                    color: msg.role === 'user' ? '#D4A373' : '#34D399',
                    marginBottom: '0.3rem',
                    display: 'flex',
                    justifyContent: 'space-between',
                    gap: '0.75rem',
                  }}
                >
                  <span>{msg.role === 'user' ? 'SOC Analyst' : 'Fraud Shield Copilot'}</span>
                  {msg.model && <span style={{ fontFamily: 'var(--font-mono)', opacity: 0.85 }}>{msg.model}</span>}
                </div>
                <div
                  style={{
                    fontSize: '0.84rem',
                    color: 'var(--text-main)',
                    whiteSpace: 'pre-wrap',
                    lineHeight: 1.55,
                  }}
                >
                  {msg.content}
                </div>

                {msg.sources?.length > 0 && (
                  <div style={{ marginTop: '0.55rem', paddingTop: '0.5rem', borderTop: '1px solid var(--border-color)' }}>
                    <div style={{ fontSize: '0.68rem', fontWeight: 700, color: 'var(--text-dim)', marginBottom: '0.3rem' }}>
                      Grounded Web Sources
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                      {msg.sources.map((src, idx) => (
                        <a
                          key={`${src.uri}_${idx}`}
                          href={src.uri}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.28rem',
                            fontSize: '0.7rem',
                            padding: '0.2rem 0.5rem',
                            borderRadius: '6px',
                            background: 'var(--bg-panel)',
                            border: '1px solid var(--border-color)',
                            color: '#D4A373',
                            textDecoration: 'none',
                            maxWidth: '260px',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          <ExternalLink size={11} />
                          <span>{src.title}</span>
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))
          )}

          {chatLoading && (
            <div
              style={{
                alignSelf: 'flex-start',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.5rem',
                padding: '0.55rem 0.85rem',
                borderRadius: '10px',
                background: 'var(--bg-card)',
                border: '1px solid var(--border-color)',
                fontSize: '0.8rem',
                color: 'var(--text-muted)',
              }}
            >
              <Loader2 size={14} className="spin" color="#D4A373" />
              <span>Analyzing telemetry &amp; generating guidance...</span>
            </div>
          )}
          <div ref={threadEndRef} />
        </div>

        {/* Chat Input Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendChat();
          }}
          style={{ display: 'flex', gap: '0.55rem', marginTop: '0.75rem' }}
        >
          <input
            type="text"
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            disabled={chatLoading || isArchived}
            placeholder={
              isArchived
                ? 'This thread is archived. Click "New Thread" to continue.'
                : 'Ask Fraud Shield Copilot about transactions, anomalies, or UPI threat policy...'
            }
            style={{
              flex: 1,
              padding: '0.65rem 0.85rem',
              borderRadius: '10px',
              border: '1px solid var(--border-light)',
              background: 'var(--bg-card)',
              color: 'var(--text-main)',
              fontSize: '0.85rem',
            }}
          />
          <button
            type="submit"
            disabled={chatLoading || isArchived || !chatInput.trim()}
            className="btn btn-primary"
          >
            <Send size={14} />
            <span>Send</span>
          </button>
        </form>
      </div>

      {/* RIGHT: Live Threat Intelligence Search (Google Search Grounding) */}
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', paddingBottom: '0.75rem', borderBottom: '1px solid var(--border-color)' }}>
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              background: 'var(--accent-plum-tint)',
              border: '1px solid var(--accent-plum-border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Globe size={18} color="#D4A373" />
          </div>
          <div>
            <h2 className="card-title" style={{ margin: 0, fontSize: '1.05rem' }}>
              Live Threat Intelligence Search
            </h2>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              Powered by Gemini Google Search Grounding for real-time RBI, NPCI &amp; UPI advisories
            </div>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleThreatIntelSearch();
          }}
          style={{ display: 'flex', gap: '0.5rem' }}
        >
          <input
            type="text"
            value={intelQuery}
            onChange={(e) => setIntelQuery(e.target.value)}
            placeholder="Search latest UPI scams, RBI circulars, VPA fraud trends..."
            style={{
              flex: 1,
              padding: '0.6rem 0.8rem',
              borderRadius: '10px',
              border: '1px solid var(--border-light)',
              background: 'var(--bg-card)',
              color: 'var(--text-main)',
              fontSize: '0.83rem',
            }}
          />
          <button type="submit" disabled={intelLoading || !intelQuery.trim()} className="btn btn-primary">
            {intelLoading ? <Loader2 size={14} className="spin" /> : <Search size={14} />}
            <span>Search</span>
          </button>
        </form>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
          {THREAT_INTEL_PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              disabled={intelLoading}
              onClick={() => handleThreatIntelSearch(preset)}
              style={{
                background: 'var(--bg-panel)',
                border: '1px solid var(--border-color)',
                borderRadius: '8px',
                padding: '0.3rem 0.55rem',
                fontSize: '0.71rem',
                color: 'var(--text-muted)',
                cursor: 'pointer',
              }}
            >
              {preset}
            </button>
          ))}
        </div>

        {intelLoading && (
          <div
            style={{
              padding: '1.5rem',
              textAlign: 'center',
              color: 'var(--text-muted)',
              background: 'var(--bg-primary)',
              borderRadius: '10px',
              border: '1px solid var(--border-color)',
            }}
          >
            <Loader2 size={22} className="spin" color="#D4A373" style={{ marginBottom: '0.45rem' }} />
            <div style={{ fontSize: '0.82rem', fontWeight: 600 }}>Searching live web sources...</div>
          </div>
        )}

        {intelResult && !intelLoading && (
          <div
            style={{
              background: 'var(--bg-primary)',
              border: '1px solid var(--border-color)',
              borderRadius: '10px',
              padding: '0.95rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.75rem',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#D4A373', fontFamily: 'var(--font-mono)' }}>
                Grounded Briefing · {intelResult.model}
              </span>
              <button
                type="button"
                disabled={savingIntel}
                onClick={handleSaveIntelToWatchlist}
                className="btn btn-outline btn-sm"
              >
                <BookmarkPlus size={13} color="#D4A373" />
                <span>{savingIntel ? 'Saving...' : 'Save to Watchlist'}</span>
              </button>
            </div>

            <div
              style={{
                fontSize: '0.83rem',
                lineHeight: 1.58,
                color: 'var(--text-main)',
                whiteSpace: 'pre-wrap',
                maxHeight: '300px',
                overflowY: 'auto',
              }}
            >
              {intelResult.summary}
            </div>

            {intelResult.sources?.length > 0 && (
              <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '0.65rem' }}>
                <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-dim)', marginBottom: '0.4rem' }}>
                  Verified Web Sources ({intelResult.sources.length})
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                  {intelResult.sources.map((src, idx) => (
                    <a
                      key={`${src.uri}_${idx}`}
                      href={src.uri}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '0.5rem',
                        padding: '0.45rem 0.65rem',
                        borderRadius: '8px',
                        background: 'var(--bg-card)',
                        border: '1px solid var(--border-color)',
                        color: 'var(--text-main)',
                        textDecoration: 'none',
                        fontSize: '0.75rem',
                      }}
                    >
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontWeight: 600 }}>
                        {src.title}
                      </span>
                      <ExternalLink size={13} color="#D4A373" style={{ flexShrink: 0 }} />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
