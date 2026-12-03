import React, { useEffect, useState, useRef, useCallback } from 'react';
import { ArrowRight, Eye, EyeOff, Loader2, X, ShieldCheck, Activity, Cpu, Lock, FileCheck2, Maximize2, Minimize2, ChevronDown, ChevronUp, RotateCcw, Pause, Play, Shield, Bot, Send, Search, Globe, Plus, Archive, ExternalLink, BookmarkPlus, Sparkles, MessageSquare, Bookmark, Trash2, CheckCircle2, Clock, LogIn, RefreshCw, ShieldAlert } from 'lucide-react';
import { useAuth, db, OperationType, handleFirestoreError } from '../context/AuthContext';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { collection, doc, addDoc, setDoc, updateDoc, onSnapshot, query, where, serverTimestamp, deleteDoc } from 'firebase/firestore';
import { fetchGeminiModels, sendCopilotChat, searchThreatIntel, fetchArchivedTransactions, fetchArchivedReviews } from '../services/api';

// ---------------------------------------------------------------------------
// LoginPortal3D.jsx
// ---------------------------------------------------------------------------
function BrandBlueMark() {
  return (
    <svg width="24" height="24" viewBox="0 0 28 28" fill="none" aria-hidden="true">
      <rect
        x="5"
        y="3.5"
        width="18"
        height="21"
        rx="6"
        stroke="url(#fsBendrioGrad)"
        strokeWidth="2.4"
      />
      <path
        d="M14 8.5L18.2 10.6V14.3C18.2 16.9 16.4 19 14 19.8C11.6 19 9.8 16.9 9.8 14.3V10.6L14 8.5Z"
        fill="url(#fsBendrioGrad)"
      />
      <defs>
        <linearGradient id="fsBendrioGrad" x1="5" y1="3" x2="23" y2="25" gradientUnits="userSpaceOnUse">
          <stop stopColor="#00A8FF" />
          <stop offset="1" stopColor="#0369A1" />
        </linearGradient>
      </defs>
    </svg>
  );
}

function GoogleMarkSvg() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

export function LoginPortal3D({ onEnterConsole, onNotify }) {
  const { signInWithGoogle, signingIn, authError } = useAuth();

  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [activeNav, setActiveNav] = useState('home');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberDevice, setRememberDevice] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState(null);

  const scrollToSection = (sectionId, navKey) => {
    setActiveNav(navKey);
    const el = document.getElementById(sectionId);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  useEffect(() => {
    if (!loginModalOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setLoginModalOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [loginModalOpen]);

  const handleGoogleSSO = async () => {
    setFormError(null);
    try {
      const signedIn = await signInWithGoogle();
      if (signedIn) {
        setLoginModalOpen(false);
        onNotify?.(`Signed in as ${signedIn.displayName || signedIn.email}`, 'success');
        onEnterConsole?.();
      }
    } catch (err) {
      setFormError(err.message || 'Google sign-in could not be completed.');
    }
  };

  const handleCredentialSignIn = (e) => {
    e.preventDefault();
    setFormError(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setFormError('Please enter a valid work email address.');
      return;
    }
    if (password.length < 4) {
      setFormError('Please enter your account password (minimum 4 characters).');
      return;
    }

    setSubmitting(true);

    setTimeout(() => {
      setSubmitting(false);
      const displayName = trimmedEmail
        .split('@')[0]
        .replace(/[._-]+/g, ' ')
        .replace(/\b\w/g, (ch) => ch.toUpperCase());

      setLoginModalOpen(false);
      onNotify?.(`Signed in as ${displayName} (${trimmedEmail})`, 'success');
      onEnterConsole?.({
        email: trimmedEmail,
        displayName,
        rememberDevice,
      });
    }, 340);
  };

  const handleDemoFill = () => {
    setEmail('keshav.sharma@fraudshield.in');
    setPassword('FS-Analyst-2026');
    setFormError(null);
  };

  const displayError = formError || authError;

  const renderAuthFormContent = (idPrefix) => (
    <>
      {displayError && (
        <div role="alert" className="fs-bendrio-error">
          {displayError}
        </div>
      )}

      <button
        type="button"
        onClick={handleGoogleSSO}
        disabled={signingIn || submitting}
        className="fs-bendrio-google-btn"
      >
        {signingIn ? (
          <>
            <Loader2 size={16} className="spin" />
            <span>Redirecting to Google...</span>
          </>
        ) : (
          <>
            <GoogleMarkSvg />
            <span>Continue with Google</span>
          </>
        )}
      </button>

      <div className="fs-bendrio-divider">
        <span />
        <span>or sign in with work email</span>
        <span />
      </div>

      <form onSubmit={handleCredentialSignIn} noValidate>
        <div className="fs-bendrio-field">
          <label htmlFor={`${idPrefix}-email`}>Work email</label>
          <input
            id={`${idPrefix}-email`}
            type="email"
            autoComplete="email"
            placeholder="analyst@fraudshield.in"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>

        <div className="fs-bendrio-field">
          <div className="fs-bendrio-field-row">
            <label htmlFor={`${idPrefix}-password`}>Password</label>
            <button type="button" className="fs-bendrio-demo-fill" onClick={handleDemoFill}>
              Use demo credentials
            </button>
          </div>
          <div className="fs-bendrio-pw-wrap">
            <input
              id={`${idPrefix}-password`}
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button
              type="button"
              className="fs-bendrio-pw-toggle"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
            </button>
          </div>
        </div>

        <label className="fs-bendrio-remember">
          <input
            type="checkbox"
            checked={rememberDevice}
            onChange={(e) => setRememberDevice(e.target.checked)}
          />
          <span>Keep session active for 14 days</span>
        </label>

        <button
          type="submit"
          disabled={submitting || signingIn}
          className="fs-bendrio-submit-btn"
        >
          {submitting ? (
            <>
              <Loader2 size={15} className="spin" />
              <span>Verifying credentials...</span>
            </>
          ) : (
            <>
              <span>Sign in to SOC Console</span>
              <ArrowRight size={15} />
            </>
          )}
        </button>
      </form>

      <p className="fs-bendrio-guest-row">
        Evaluating the console?{' '}
        <button
          type="button"
          onClick={() => {
            setLoginModalOpen(false);
            onEnterConsole?.();
          }}
        >
          Continue as Guest Analyst
        </button>
      </p>
    </>
  );

  return (
    <div className="fs-bendrio-root" id="home">
      {/* =====================================================================
       * TOP SINGLE-ROW EDITORIAL NAVIGATION BAR (Porcelain White Theme)
       * ===================================================================== */}
      <header className="fs-bendrio-header">
        <div className="fs-bendrio-header-inner">
          <a
            href="#home"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection('home', 'home');
            }}
            className="fs-bendrio-brand"
          >
            <span>FRAUD SHIELD</span>
            <BrandBlueMark />
          </a>

          <nav className="fs-bendrio-nav" aria-label="Primary navigation">
            <button
              type="button"
              className={activeNav === 'home' ? 'active' : ''}
              onClick={() => scrollToSection('home', 'home')}
            >
              Home
            </button>
            <button
              type="button"
              className={activeNav === 'how' ? 'active' : ''}
              onClick={() => scrollToSection('how-it-works', 'how')}
            >
              How It Works
            </button>
            <button
              type="button"
              className={activeNav === 'services' ? 'active' : ''}
              onClick={() => scrollToSection('services', 'services')}
            >
              Capabilities
            </button>
            <button
              type="button"
              className={activeNav === 'access' ? 'active' : ''}
              onClick={() => scrollToSection('analyst-access', 'access')}
            >
              Sign In
            </button>
          </nav>

          <div className="fs-bendrio-header-right">
            <button
              type="button"
              className="fs-bendrio-icon-circle"
              aria-label="Analyst Sign In"
              onClick={() => setLoginModalOpen(true)}
            >
              <Lock size={14} />
            </button>
            <button
              type="button"
              className="fs-bendrio-dark-pill"
              onClick={() => onEnterConsole?.()}
            >
              LAUNCH CONSOLE
            </button>
          </div>
        </div>
      </header>

      {/* =====================================================================
       * FULL-VIEWPORT BRIGHT LIQUID-GLASS 3D HERO STAGE (Reference 1 Faithful)
       * ===================================================================== */}
      <section className="fs-bendrio-hero">
        {/* Crisp Architectural Guide Rings Behind Sculpture */}
        <div className="fs-bendrio-orbit-guides" aria-hidden="true">
          <span className="fs-orbit-ring-a" />
          <span className="fs-orbit-ring-b" />
        </div>

        {/* Monumental Gradient Display Brandmark */}
        <div className="fs-bendrio-giant-word" aria-hidden="true">
          SHIELD
        </div>
        <div className="fs-bendrio-sub-watermark" aria-hidden="true">
          YOUR CYBER DEFENSE
        </div>

        {/* Floating Architectural Telemetry Capsules Around Sentinel */}
        <div className="fs-bendrio-float-chip fs-chip-top-left">
          <span className="fs-chip-badge-dark mono">99.4%</span>
          <span className="fs-chip-label">Threat Detection Rate</span>
        </div>

        <div className="fs-bendrio-float-chip fs-chip-mid-right">
          <span className="fs-chip-badge-dark mono">11.6ms</span>
          <span className="fs-chip-label">Response Time</span>
        </div>

        <div className="fs-bendrio-float-chip fs-chip-mid-left">
          <span className="fs-chip-badge-blue mono">81.2%</span>
          <span className="fs-chip-label">PR-AUC Precision</span>
        </div>

        {/* Bottom-Left Autonomous Monitoring Interactive Card */}
        <button
          type="button"
          className="fs-bendrio-monitor-card"
          onClick={() => setLoginModalOpen(true)}
        >
          <div className="fs-monitor-top">
            <span className="fs-chip-badge-dark mono">24/7</span>
            <span>Autonomous Monitoring</span>
          </div>
          <div className="fs-monitor-bottom">
            <span className="fs-monitor-sub">Analyst Sign-In Portal</span>
            <span className="fs-monitor-arrow" aria-hidden="true">
              <ArrowRight size={14} />
            </span>
          </div>
        </button>

        {/* Bottom Atmospheric Grounding Bar (Left Title, Center Primary CTA, Right Statement) */}
        <div className="fs-bendrio-hero-footer">
          <div className="fs-hero-foot-left">
            <h2>
              Protecting Digital
              <br />
              Payment Networks
            </h2>
          </div>

          <div className="fs-hero-foot-center">
            <button
              type="button"
              className="fs-bendrio-get-protected"
              onClick={() => setLoginModalOpen(true)}
            >
              SIGN IN TO CONSOLE
            </button>
          </div>

          <div className="fs-hero-foot-right">
            <div className="fs-hero-platform-title">
              <span>AI Cyber</span>
              <span className="fs-blue-word">Defense</span>
              <span className="fs-dark-word">Platform</span>
            </div>
            <p>
              Fraud Shield combines Isolation Forest ML with deterministic velocity rules to detect
              and stop UPI payment fraud in real time.
            </p>
          </div>
        </div>
      </section>

      {/* =====================================================================
       * SECTION 2: "Powerful Security / Simplified Control" + Iridescent Vertical Cards
       * ===================================================================== */}
      <section id="how-it-works" className="fs-bendrio-section">
        <div className="fs-bendrio-container">
          <div className="fs-bendrio-section-title">
            <h2>
              <span className="fs-slate-line">Powerful Security</span>
              <br />
              <span className="fs-blue-word">Simplified</span>{' '}
              <span className="fs-dark-word">Control</span>
            </h2>
          </div>

          {/* 4 Iridescent Glass Architectural Vertical Showcase Cards (Top-Right Reference Motif) */}
          <div id="services" className="fs-bendrio-glass-grid">
            <article className="fs-bendrio-glass-card">
              <div className="fs-glass-orb-visual fs-orb-cobalt">
                <Activity size={28} />
              </div>
              <div className="fs-glass-pill-tag">
                <span className="fs-chip-badge-dark mono">11.6ms</span>
                <span>UPI Stream</span>
              </div>
              <h3>Real-Time Scoring</h3>
              <p>
                Sub-50ms Isolation Forest anomaly scoring evaluates amount deviation, burst
                velocity, and device drift live.
              </p>
            </article>

            <article className="fs-bendrio-glass-card">
              <div className="fs-glass-orb-visual fs-orb-iridescent">
                <ShieldCheck size={28} />
              </div>
              <div className="fs-glass-pill-tag">
                <span className="fs-chip-badge-dark mono">OTP</span>
                <span>Step-Up Auth</span>
              </div>
              <h3>Adaptive Defense</h3>
              <p>
                Medium-risk transfers automatically trigger 6-digit OTP verification while high-risk
                mule attacks are blocked immediately.
              </p>
            </article>

            <article className="fs-bendrio-glass-card">
              <div className="fs-glass-orb-visual fs-orb-silver">
                <Cpu size={28} />
              </div>
              <div className="fs-glass-pill-tag">
                <span className="fs-chip-badge-dark mono">SHAP</span>
                <span>Explainable AI</span>
              </div>
              <h3>Transparent Attribution</h3>
              <p>
                Per-feature SHAP risk breakdowns explain exactly why every alert fired for rapid SOC
                analyst resolution.
              </p>
            </article>

            <article className="fs-bendrio-glass-card">
              <div className="fs-glass-orb-visual fs-orb-prism">
                <FileCheck2 size={28} />
              </div>
              <div className="fs-glass-pill-tag">
                <span className="fs-chip-badge-dark mono">24/7</span>
                <span>Audit Ledger</span>
              </div>
              <h3>SHA-256 Integrity</h3>
              <p>
                Tamper-evident hash-chained audit logs backed by Cloud SQL PostgreSQL and
                collaborative Firestore triage.
              </p>
            </article>
          </div>
        </div>
      </section>

      {/* =====================================================================
       * SECTION 3: Inline Light-Porcelain Analyst Access Portal
       * ===================================================================== */}
      <section id="analyst-access" className="fs-bendrio-access-section">
        <div className="fs-bendrio-container fs-bendrio-access-grid">
          <div className="fs-bendrio-access-copy">
            <span className="fs-bendrio-kicker mono">SOC ANALYST WORKSPACE</span>
            <h2>
              Enter the live <span className="fs-blue-word">Fraud Operations</span> Console.
            </h2>
            <p>
              Sign in with Google Workspace SSO or corporate credentials to inspect live UPI
              transactions, adjust risk thresholds, and audit cryptographic ledger blocks.
            </p>
            <div className="fs-bendrio-metrics-inline">
              <div>
                <div className="mono fs-inline-num">81.2%</div>
                <div className="fs-inline-lbl">PR-AUC Detection</div>
              </div>
              <div>
                <div className="mono fs-inline-num">11.6 ms</div>
                <div className="fs-inline-lbl">p95 Latency</div>
              </div>
              <div>
                <div className="mono fs-inline-num">DPDP 2023</div>
                <div className="fs-inline-lbl">Compliant</div>
              </div>
            </div>
          </div>

          <div className="fs-bendrio-auth-card">
            <h3 className="fs-bendrio-card-title">Analyst Sign In</h3>
            <p className="fs-bendrio-card-sub">
              Authenticate to access the real-time Fraud Shield console.
            </p>
            {renderAuthFormContent('inline')}
          </div>
        </div>
      </section>

      <footer className="fs-bendrio-footer">
        <div className="fs-bendrio-container fs-bendrio-footer-inner">
          <div className="fs-bendrio-brand">
            <span>FRAUD SHIELD</span>
            <BrandBlueMark />
          </div>
          <div className="mono fs-bendrio-footer-copy">
            © 2026 Fraud Shield · AI Cyber Defense Platform · DPDP Act 2023
          </div>
        </div>
      </footer>

      {/* =====================================================================
       * LIGHT-PORCELAIN SIGN-IN MODAL (Opened via Hero CTA or Lock Button)
       * ===================================================================== */}
      {loginModalOpen && (
        <div
          className="fs-bendrio-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="fs-bendrio-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setLoginModalOpen(false);
          }}
        >
          <div className="fs-bendrio-modal-panel">
            <div className="fs-bendrio-modal-head">
              <div className="fs-bendrio-brand">
                <span>FRAUD SHIELD</span>
                <BrandBlueMark />
              </div>
              <button
                type="button"
                className="fs-bendrio-modal-close"
                aria-label="Close sign-in dialog"
                onClick={() => setLoginModalOpen(false)}
              >
                <X size={18} />
              </button>
            </div>
            <div className="fs-bendrio-modal-body">
              <h2 id="fs-bendrio-modal-title" className="fs-bendrio-card-title">
                Sign in to Fraud Shield
              </h2>
              <p className="fs-bendrio-card-sub">
                Access the Fraud Operations Console, live UPI risk telemetry, and compliance audit
                ledger.
              </p>
              {renderAuthFormContent('modal')}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// FraudShield3DScene.jsx
// ---------------------------------------------------------------------------
const GATEWAY_NODES = [
  {
    id: 'UPI_APP',
    label: 'UPI App Gateway',
    angle: Math.PI * 0.25,
    accent: '#D4A373',
    description: 'Primary mobile UPI P2P & merchant intent channel (< ₹1,000)',
  },
  {
    id: 'QR_SCAN',
    label: 'Dynamic QR Ingress',
    angle: Math.PI * 0.75,
    accent: '#10B981',
    description: 'Static & dynamic merchant QR code payment terminal traffic',
  },
  {
    id: 'COLLECT_REQ',
    label: 'Collect Request Relay',
    angle: Math.PI * 1.25,
    accent: '#F59E0B',
    description: 'Inbound pull-payment collect requests monitored for social engineering',
  },
  {
    id: 'P2P_INTENT',
    label: 'Instant P2P Bridge',
    angle: Math.PI * 1.75,
    accent: '#DC2626',
    description: 'High-velocity peer-to-peer VPA micro-transfer routing node',
  },
];

const CAMERA_PRESETS = {
  overview: { label: 'Overview', pos: [11.2, 7.6, 11.4], target: [0, 1.3, 0] },
  core: { label: 'Sentinel Core', pos: [4.6, 3.6, 5.2], target: [0, 1.85, 0] },
  ring: { label: 'Gateway Ring', pos: [14.5, 4.4, 3.2], target: [0, 1.2, 0] },
  tactical: { label: 'Top Tactical', pos: [0.1, 16.5, 6.2], target: [0, 0.4, 0] },
};

function createCyberFloorTexture(anisotropy) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createRadialGradient(512, 512, 40, 512, 512, 512);
  grad.addColorStop(0, '#1A1A1E');
  grad.addColorStop(0.55, '#121215');
  grad.addColorStop(1, '#09090B');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 1024);

  // Subtle architectural floor grid (neutral graphite)
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 1024; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 1024);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(1024, i);
    ctx.stroke();
  }

  // Concentric bronze telemetry perimeter rings
  ctx.strokeStyle = 'rgba(212, 163, 115, 0.22)';
  ctx.lineWidth = 2;
  [115, 220, 320, 420].forEach((r) => {
    ctx.beginPath();
    ctx.arc(512, 512, r, 0, Math.PI * 2);
    ctx.stroke();
  });

  // Cardinal crosshair hairlines
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
  ctx.lineWidth = 1.5;
  for (let k = 0; k < 8; k++) {
    const theta = (k * Math.PI) / 4;
    ctx.beginPath();
    ctx.moveTo(512 + Math.cos(theta) * 115, 512 + Math.sin(theta) * 115);
    ctx.lineTo(512 + Math.cos(theta) * 440, 512 + Math.sin(theta) * 440);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

function createBrushedMetalTexture(baseHex, streakHex, anisotropy) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 650; i++) {
    const y = Math.random() * 512;
    ctx.fillStyle = streakHex;
    ctx.globalAlpha = 0.05 + Math.random() * 0.08;
    ctx.fillRect(0, y, 512, 1 + Math.random() * 1.5);
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = anisotropy;
  return tex;
}

function createContactShadowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(128, 128, 14, 128, 128, 124);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.65)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.28)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(canvas);
}

function buildSentinelCoreGroup(titaniumTex, obsidianTex, shadowTex) {
  const group = new THREE.Group();
  group.name = 'SentinelCore';

  const titaniumMat = new THREE.MeshStandardMaterial({
    map: titaniumTex,
    color: 0x71717a,
    metalness: 0.86,
    roughness: 0.24,
  });

  const obsidianMat = new THREE.MeshStandardMaterial({
    map: obsidianTex,
    color: 0x1c1c20,
    metalness: 0.55,
    roughness: 0.42,
  });

  const bronzeAlloyMat = new THREE.MeshStandardMaterial({
    color: 0xd4a373,
    emissive: 0x92400e,
    emissiveIntensity: 0.32,
    metalness: 0.78,
    roughness: 0.24,
  });

  const coreEmissiveMat = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    emissive: 0x059669,
    emissiveIntensity: 1.15,
    metalness: 0.25,
    roughness: 0.18,
  });

  const domeMat = new THREE.MeshPhysicalMaterial({
    color: 0xe4e4e7,
    roughness: 0.08,
    metalness: 0.05,
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });

  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(7.2, 7.2),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
    })
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.004;
  group.add(contactShadow);

  const lowerPlinth = new THREE.Mesh(new THREE.CylinderGeometry(2.55, 2.95, 0.34, 8), obsidianMat);
  lowerPlinth.position.y = 0.17;
  lowerPlinth.castShadow = true;
  lowerPlinth.receiveShadow = true;
  group.add(lowerPlinth);

  const upperPlinth = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 2.38, 0.26, 8), obsidianMat);
  upperPlinth.position.y = 0.47;
  upperPlinth.castShadow = true;
  upperPlinth.receiveShadow = true;
  group.add(upperPlinth);

  const collarPoints = [
    new THREE.Vector2(1.52, 0.58),
    new THREE.Vector2(1.98, 0.60),
    new THREE.Vector2(2.06, 0.74),
    new THREE.Vector2(1.86, 0.88),
    new THREE.Vector2(1.56, 0.88),
    new THREE.Vector2(1.48, 0.72),
  ];
  const collarMesh = new THREE.Mesh(new THREE.LatheGeometry(collarPoints, 32), titaniumMat);
  collarMesh.castShadow = true;
  collarMesh.receiveShadow = true;
  group.add(collarMesh);

  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2 + Math.PI / 4;
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.72, 0.78), obsidianMat);
    fin.position.set(Math.cos(angle) * 2.02, 0.62, Math.sin(angle) * 2.02);
    fin.rotation.y = -angle + Math.PI / 2;
    fin.castShadow = true;
    fin.receiveShadow = true;
    group.add(fin);

    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(angle) * 2.58, 0.26, Math.sin(angle) * 2.58),
      new THREE.Vector3(Math.cos(angle) * 2.28, 0.92, Math.sin(angle) * 2.28),
      new THREE.Vector3(Math.cos(angle) * 1.66, 1.04, Math.sin(angle) * 1.66),
    ]);
    const conduit = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.052, 8, false), bronzeAlloyMat);
    conduit.castShadow = true;
    group.add(conduit);
  }

  const coreCrystal = new THREE.Mesh(new THREE.IcosahedronGeometry(0.84, 1), coreEmissiveMat);
  coreCrystal.position.y = 1.92;
  coreCrystal.castShadow = true;
  group.add(coreCrystal);

  const innerGyro = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.05, 14, 48), titaniumMat);
  innerGyro.position.y = 1.92;
  innerGyro.castShadow = true;
  group.add(innerGyro);

  const outerGyro = new THREE.Mesh(new THREE.TorusGeometry(1.42, 0.04, 14, 56), bronzeAlloyMat);
  outerGyro.position.y = 1.92;
  outerGyro.castShadow = true;
  group.add(outerGyro);

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(1.66, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.58),
    domeMat
  );
  dome.position.y = 0.86;
  group.add(dome);

  const crownHalo = new THREE.Mesh(new THREE.TorusGeometry(1.65, 0.036, 12, 48), bronzeAlloyMat);
  crownHalo.rotation.x = Math.PI / 2;
  crownHalo.position.y = 0.88;
  group.add(crownHalo);

  group.traverse((child) => {
    if (child.isMesh) {
      child.userData = { entityType: 'sentinel', id: 'SENTINEL_CORE' };
    }
  });

  return { group, coreCrystal, coreEmissiveMat, innerGyro, outerGyro };
}

function buildGatewayNodeGroup(nodeSpec, radius, titaniumTex, obsidianTex, shadowTex) {
  const group = new THREE.Group();
  const x = Math.cos(nodeSpec.angle) * radius;
  const z = Math.sin(nodeSpec.angle) * radius;
  group.position.set(x, 0, z);
  group.name = `Gateway_${nodeSpec.id}`;

  const accentColor = new THREE.Color(nodeSpec.accent);

  const baseMat = new THREE.MeshStandardMaterial({
    map: obsidianTex,
    color: 0x1d1d22,
    metalness: 0.5,
    roughness: 0.42,
  });

  const trimMat = new THREE.MeshStandardMaterial({
    map: titaniumTex,
    color: 0x71717a,
    metalness: 0.82,
    roughness: 0.26,
  });

  const beaconMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    emissive: accentColor,
    emissiveIntensity: 1.0,
    metalness: 0.25,
    roughness: 0.2,
  });

  const sleeveMat = new THREE.MeshPhysicalMaterial({
    color: 0xf4f4f5,
    roughness: 0.1,
    transparent: true,
    opacity: 0.18,
    depthWrite: false,
  });

  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 2.6),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.004;
  group.add(shadowPlane);

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 1.04, 0.28, 6), baseMat);
  plinth.position.y = 0.14;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  group.add(plinth);

  const shaftProfile = [
    new THREE.Vector2(0.56, 0.28),
    new THREE.Vector2(0.42, 0.56),
    new THREE.Vector2(0.32, 1.25),
    new THREE.Vector2(0.46, 1.46),
    new THREE.Vector2(0.38, 1.56),
  ];
  const shaft = new THREE.Mesh(new THREE.LatheGeometry(shaftProfile, 12), baseMat);
  shaft.castShadow = true;
  shaft.receiveShadow = true;
  group.add(shaft);

  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), beaconMat);
  crystal.position.y = 1.94;
  group.add(crystal);

  const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.72, 16, 1, true), sleeveMat);
  sleeve.position.y = 1.94;
  group.add(sleeve);

  const crown = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.04, 10, 24), trimMat);
  crown.rotation.x = Math.PI / 2;
  crown.position.y = 2.32;
  group.add(crown);

  group.traverse((child) => {
    if (child.isMesh) {
      child.userData = { entityType: 'gateway', id: nodeSpec.id };
    }
  });

  return { group, crystal, beaconMat, position: new THREE.Vector3(x, 1.94, z) };
}

export function FraudShield3DScene({ transactions = [], metrics = null }) {
  const containerRef = useRef(null);
  const transactionsRef = useRef(transactions);
  const metricsRef = useRef(metrics);

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [dockOpen, setDockOpen] = useState(true);
  const [isPaused, setIsPaused] = useState(false);
  const [activePreset, setActivePreset] = useState('overview');
  const [selectedEntity, setSelectedEntity] = useState(null);

  const pausedRef = useRef(false);
  const presetTargetRef = useRef(null);

  useEffect(() => {
    transactionsRef.current = transactions;
  }, [transactions]);

  useEffect(() => {
    metricsRef.current = metrics;
  }, [metrics]);

  useEffect(() => {
    pausedRef.current = isPaused;
  }, [isPaused]);

  const applyCameraPreset = (presetKey) => {
    const preset = CAMERA_PRESETS[presetKey];
    if (!preset) return;
    setActivePreset(presetKey);
    presetTargetRef.current = {
      pos: new THREE.Vector3(...preset.pos),
      target: new THREE.Vector3(...preset.target),
      active: true,
    };
  };

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 960;
    const height = container.clientHeight || 560;

    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param) || '');
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return false;
      }
    })();

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: false,
    });
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0B0B0D');
    scene.fog = new THREE.FogExp2('#0B0B0D', 0.022);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.68;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 120);
    camera.position.set(...CAMERA_PRESETS.overview.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...CAMERA_PRESETS.overview.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 5.5;
    controls.maxDistance = 24;
    controls.maxPolarAngle = Math.PI * 0.47;
    controls.update();

    const handleUserControlStart = () => {
      if (presetTargetRef.current) {
        presetTargetRef.current.active = false;
      }
    };
    controls.addEventListener('start', handleUserControlStart);

    // Neutral Photographic Studio Lighting (Zero Blue)
    const hemiLight = new THREE.HemisphereLight('#F5F5F4', '#18181B', 0.74);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#FFF7ED', 2.45);
    keyLight.position.set(10, 15, 9);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 42;
    keyLight.shadow.camera.left = -13;
    keyLight.shadow.camera.right = 13;
    keyLight.shadow.camera.top = 13;
    keyLight.shadow.camera.bottom = -13;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#D4A373', 1.15);
    rimLight.position.set(-11, 7, -10);
    scene.add(rimLight);

    const maxAniso = Math.min(renderer.capabilities.getMaxAnisotropy(), isSoftwareGl ? 2 : 8);
    const floorTex = createCyberFloorTexture(maxAniso);
    const titaniumTex = createBrushedMetalTexture('#52525B', '#D4D4D8', maxAniso);
    const obsidianTex = createBrushedMetalTexture('#1C1C20', '#3F3F46', maxAniso);
    const shadowTex = createContactShadowTexture();

    const floorMesh = new THREE.Mesh(
      new THREE.CircleGeometry(24, 64),
      new THREE.MeshStandardMaterial({
        map: floorTex,
        roughness: 0.8,
        metalness: 0.2,
      })
    );
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.y = 0;
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    const sentinel = buildSentinelCoreGroup(titaniumTex, obsidianTex, shadowTex);
    scene.add(sentinel.group);

    const gatewayRadius = 6.4;
    const gatewayMap = {};
    const conduitCurves = [];
    const conduitLineMat = new THREE.LineBasicMaterial({
      color: 0xd4a373,
      transparent: true,
      opacity: 0.32,
    });

    GATEWAY_NODES.forEach((spec) => {
      const built = buildGatewayNodeGroup(spec, gatewayRadius, titaniumTex, obsidianTex, shadowTex);
      scene.add(built.group);
      gatewayMap[spec.id] = { ...spec, ...built };

      const start = built.position.clone();
      const end = new THREE.Vector3(0, 1.92, 0);
      const mid = start.clone().lerp(end, 0.5);
      mid.y += 2.25;
      const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
      conduitCurves.push({ id: spec.id, curve });

      const pts = curve.getPoints(32);
      const lineGeo = new THREE.BufferGeometry().setFromPoints(pts);
      const line = new THREE.Line(lineGeo, conduitLineMat);
      scene.add(line);
    });

    const PACKET_COUNT = 36;
    const packetGeo = new THREE.OctahedronGeometry(0.16, 1);
    const packetMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.22,
      metalness: 0.25,
      emissive: 0x3f3f46,
      emissiveIntensity: 0.45,
    });
    const packetMesh = new THREE.InstancedMesh(packetGeo, packetMat, PACKET_COUNT);
    packetMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    scene.add(packetMesh);

    const packets = Array.from({ length: PACKET_COUNT }, (_, idx) => ({
      curveIndex: idx % conduitCurves.length,
      t: (idx / PACKET_COUNT) % 1,
      speed: 0.22 + (idx % 5) * 0.045,
      scale: 0.78 + (idx % 3) * 0.18,
    }));

    const scratchPos = new THREE.Vector3();
    const scratchQuat = new THREE.Quaternion();
    const scratchScale = new THREE.Vector3();
    const scratchMat = new THREE.Matrix4();
    const scratchColor = new THREE.Color();
    const colorLow = new THREE.Color('#10B981');
    const colorMed = new THREE.Color('#F59E0B');
    const colorHigh = new THREE.Color('#EF4444');
    const upAxis = new THREE.Vector3(0, 1, 0);

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };

    const onPointerDown = (ev) => {
      pointerDownPos = { x: ev.clientX, y: ev.clientY };
    };

    const onPointerUp = (ev) => {
      const dist = Math.hypot(ev.clientX - pointerDownPos.x, ev.clientY - pointerDownPos.y);
      if (dist > 6) return;

      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(pointer, camera);
      const interactables = [sentinel.group, ...Object.values(gatewayMap).map((g) => g.group)];
      const hits = raycaster.intersectObjects(interactables, true);
      if (hits.length > 0) {
        const hitData = hits[0].object.userData;
        if (hitData?.entityType === 'sentinel') {
          setSelectedEntity({ type: 'sentinel', id: 'SENTINEL_CORE' });
        } else if (hitData?.entityType === 'gateway') {
          setSelectedEntity({ type: 'gateway', id: hitData.id });
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(1, Math.floor(entry.contentRect.width));
        const h = Math.max(1, Math.floor(entry.contentRect.height));
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    resizeObserver.observe(container);

    let disposed = false;
    let rafId = 0;
    let timeoutId = 0;
    let elapsed = 0;
    const clock = new THREE.Clock();

    const afterDraw = (fn) => {
      if (!isSoftwareGl) {
        rafId = requestAnimationFrame(fn);
        return;
      }
      const gl = renderer.getContext();
      if (gl && typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            timeoutId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            timeoutId = window.setTimeout(fn, 80);
          }
        };
        poll();
      } else {
        timeoutId = window.setTimeout(fn, 80);
      }
    };

    const tick = () => {
      if (disposed) return;

      const dt = Math.min(clock.getDelta(), 0.05);

      if (presetTargetRef.current && presetTargetRef.current.active) {
        const targetPos = presetTargetRef.current.pos;
        const targetLook = presetTargetRef.current.target;
        camera.position.x = THREE.MathUtils.damp(camera.position.x, targetPos.x, 5.5, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, targetPos.y, 5.5, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, targetPos.z, 5.5, dt);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, targetLook.x, 5.5, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, targetLook.y, 5.5, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, targetLook.z, 5.5, dt);
        if (camera.position.distanceTo(targetPos) < 0.06) {
          presetTargetRef.current.active = false;
        }
      }

      if (!pausedRef.current) {
        elapsed += dt;

        const m = metricsRef.current;
        const blocked = m?.blocked_count || 0;
        const challenged = m?.challenge_count || 0;
        const total = Math.max(1, m?.total_transactions || 1);
        const threatRatio = (blocked * 1.5 + challenged * 0.6) / total;

        if (threatRatio > 0.35) {
          scratchColor.copy(colorHigh);
        } else if (threatRatio > 0.14) {
          scratchColor.copy(colorMed);
        } else {
          scratchColor.copy(colorLow);
        }
        sentinel.coreEmissiveMat.color.lerp(scratchColor, 0.06);
        sentinel.coreEmissiveMat.emissive.lerp(scratchColor, 0.06);

        sentinel.coreCrystal.rotation.y = elapsed * 0.72;
        sentinel.coreCrystal.rotation.x = Math.sin(elapsed * 0.65) * 0.22;
        sentinel.coreCrystal.position.y = 1.92 + Math.sin(elapsed * 1.6) * 0.06;

        sentinel.innerGyro.rotation.x = elapsed * 0.85;
        sentinel.innerGyro.rotation.y = elapsed * 0.45;
        sentinel.outerGyro.rotation.y = -elapsed * 0.62;
        sentinel.outerGyro.rotation.z = elapsed * 0.52;

        Object.values(gatewayMap).forEach((gw, idx) => {
          gw.crystal.rotation.y = elapsed * 1.15 + idx;
          gw.crystal.position.y = 1.94 + Math.sin(elapsed * 2.0 + idx) * 0.05;
        });

        const liveTxns = transactionsRef.current || [];
        for (let i = 0; i < PACKET_COUNT; i++) {
          const p = packets[i];
          p.t = (p.t + dt * p.speed) % 1.0;

          const txn = liveTxns.length > 0 ? liveTxns[i % liveTxns.length] : null;
          const tier = txn?.risk_tier || (i % 7 === 0 ? 'HIGH' : i % 3 === 0 ? 'MEDIUM' : 'LOW');

          const conduit = conduitCurves[p.curveIndex];
          conduit.curve.getPoint(p.t, scratchPos);
          scratchQuat.setFromAxisAngle(upAxis, elapsed * 2.4 + i);

          const pulseBoost = tier === 'HIGH' ? 1.32 : tier === 'MEDIUM' ? 1.1 : 0.92;
          const s = p.scale * pulseBoost;
          scratchScale.set(s, s, s);
          scratchMat.compose(scratchPos, scratchQuat, scratchScale);
          packetMesh.setMatrixAt(i, scratchMat);

          if (tier === 'HIGH') {
            packetMesh.setColorAt(i, colorHigh);
          } else if (tier === 'MEDIUM') {
            packetMesh.setColorAt(i, colorMed);
          } else {
            packetMesh.setColorAt(i, colorLow);
          }
        }
        packetMesh.instanceMatrix.needsUpdate = true;
        if (packetMesh.instanceColor) packetMesh.instanceColor.needsUpdate = true;
      }

      controls.update();
      renderer.render(scene, camera);
      afterDraw(tick);
    };

    tick();

    return () => {
      disposed = true;
      if (rafId) cancelAnimationFrame(rafId);
      if (timeoutId) clearTimeout(timeoutId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', handleUserControlStart);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      envTarget.dispose();
      floorTex.dispose();
      titaniumTex.dispose();
      obsidianTex.dispose();
      shadowTex.dispose();
      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
      renderer.dispose();
    };
  }, []);

  const getInspectedSummary = () => {
    if (!selectedEntity) return null;
    if (selectedEntity.type === 'sentinel') {
      return {
        title: 'Fraud Shield Sentinel Core',
        subtitle: 'Hybrid Isolation Forest + Heuristic Risk Engine',
        stats: [
          { label: 'Total Evaluated', value: metrics?.total_transactions ?? transactions.length },
          { label: 'Approved', value: metrics?.approved_count ?? 0 },
          { label: 'Step-Up OTP', value: metrics?.challenge_count ?? 0 },
          { label: 'Blocked', value: metrics?.blocked_count ?? 0 },
        ],
      };
    }
    const gw = GATEWAY_NODES.find((g) => g.id === selectedEntity.id);
    const matching = transactions.filter((t) => (t.channel || 'UPI_APP') === selectedEntity.id);
    const highCount = matching.filter((t) => t.risk_tier === 'HIGH').length;
    const medCount = matching.filter((t) => t.risk_tier === 'MEDIUM').length;
    return {
      title: gw?.label || selectedEntity.id,
      subtitle: gw?.description || 'UPI payment ingress relay',
      stats: [
        { label: 'Channel Traffic', value: matching.length },
        { label: 'High Risk', value: highCount },
        { label: 'Step-Up OTP', value: medCount },
        { label: 'Low Risk', value: Math.max(0, matching.length - highCount - medCount) },
      ],
    };
  };

  const inspectedSummary = getInspectedSummary();

  return (
    <section
      style={
        isFullscreen
          ? {
              position: 'fixed',
              inset: 0,
              zIndex: 1000,
              background: '#0B0B0D',
              display: 'flex',
              flexDirection: 'column',
            }
          : {
              position: 'relative',
              width: '100%',
              height: 'calc(100vh - 220px)',
              minHeight: '540px',
              borderRadius: '10px',
              overflow: 'hidden',
              border: '1px solid #27272A',
              background: '#0B0B0D',
            }
      }
    >
      <div
        ref={containerRef}
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          cursor: 'grab',
        }}
      />

      {/* Minimal Top-Left Dark HUD Label */}
      <div
        style={{
          position: 'absolute',
          top: '1rem',
          left: '1rem',
          background: 'rgba(17, 17, 20, 0.94)',
          border: '1px solid #27272A',
          borderRadius: '8px',
          padding: '0.55rem 0.85rem',
          display: 'flex',
          alignItems: 'center',
          gap: '0.6rem',
          pointerEvents: 'auto',
        }}
      >
        <Shield size={16} color="#DC2626" />
        <div>
          <div style={{ fontWeight: 700, fontSize: '0.82rem', color: '#F4F4F5', lineHeight: 1.2 }}>
            3D UPI Threat Topology Vault
          </div>
          <div style={{ fontSize: '0.7rem', color: '#A1A1AA' }}>
            Drag to orbit · Scroll to zoom · Click any pylon or core to inspect
          </div>
        </div>
      </div>

      {/* Top-Right Legend & Fullscreen Toggle */}
      <div
        style={{
          position: 'absolute',
          top: '1rem',
          right: '1rem',
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
          pointerEvents: 'auto',
        }}
      >
        <div
          style={{
            background: 'rgba(17, 17, 20, 0.94)',
            border: '1px solid #27272A',
            borderRadius: '8px',
            padding: '0.45rem 0.75rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
            fontSize: '0.72rem',
            fontWeight: 600,
            color: '#E4E4E7',
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.32rem' }}>
            <span style={{ width: 8, height: 8, borderRadius: 2, background: '#10B981' }} />
            Low
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.32rem' }}>
            <span style={{ width: 8, height: 8, borderRadius: 2, background: '#F59E0B' }} />
            Step-Up
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.32rem' }}>
            <span style={{ width: 8, height: 8, borderRadius: 2, background: '#DC2626' }} />
            Blocked
          </span>
        </div>

        <button
          type="button"
          onClick={() => setIsFullscreen((v) => !v)}
          className="btn btn-outline btn-sm"
          style={{ background: 'rgba(17, 17, 20, 0.94)', color: '#E4E4E7' }}
          title={isFullscreen ? 'Exit Fullscreen' : 'Expand Fullscreen'}
        >
          {isFullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
          <span>{isFullscreen ? 'Exit' : 'Expand'}</span>
        </button>
      </div>

      {/* Raycast Inspection Popover */}
      {inspectedSummary && (
        <div
          style={{
            position: 'absolute',
            top: '4.75rem',
            right: '1rem',
            width: '272px',
            background: 'rgba(17, 17, 20, 0.96)',
            border: '1px solid #38383E',
            borderRadius: '10px',
            padding: '0.95rem',
            pointerEvents: 'auto',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
            <div>
              <div style={{ fontWeight: 700, fontSize: '0.86rem', color: '#FAFAFA' }}>
                {inspectedSummary.title}
              </div>
              <div style={{ fontSize: '0.73rem', color: '#A1A1AA', marginTop: '0.15rem' }}>
                {inspectedSummary.subtitle}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSelectedEntity(null)}
              style={{
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
                color: '#A1A1AA',
                padding: '0.15rem',
              }}
              aria-label="Close node inspector"
            >
              <X size={15} />
            </button>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '0.45rem',
              marginTop: '0.75rem',
            }}
          >
            {inspectedSummary.stats.map((st) => (
              <div
                key={st.label}
                style={{
                  background: '#111113',
                  border: '1px solid #27272A',
                  borderRadius: '6px',
                  padding: '0.48rem 0.6rem',
                }}
              >
                <div style={{ fontSize: '0.68rem', color: '#A1A1AA', fontWeight: 500 }}>{st.label}</div>
                <div className="mono" style={{ fontSize: '0.98rem', fontWeight: 700, color: '#F4F4F5' }}>
                  {st.value}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Collapsible Bottom Control Dock */}
      <div
        style={{
          position: 'absolute',
          bottom: '1rem',
          left: '50%',
          transform: 'translateX(-50%)',
          background: 'rgba(17, 17, 20, 0.94)',
          border: '1px solid #27272A',
          borderRadius: '10px',
          padding: dockOpen ? '0.55rem 0.85rem' : '0.35rem 0.75rem',
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
          flexWrap: 'wrap',
          maxWidth: '94%',
          pointerEvents: 'auto',
        }}
      >
        <button
          type="button"
          onClick={() => setDockOpen((v) => !v)}
          className="btn btn-outline btn-sm"
          style={{ padding: '0.28rem 0.55rem' }}
        >
          {dockOpen ? <ChevronDown size={13} /> : <ChevronUp size={13} />}
          <span>Controls</span>
        </button>

        {dockOpen && (
          <>
            {Object.entries(CAMERA_PRESETS).map(([key, preset]) => (
              <button
                key={key}
                type="button"
                onClick={() => applyCameraPreset(key)}
                className={`btn btn-sm ${activePreset === key ? 'btn-primary' : 'btn-outline'}`}
              >
                {preset.label}
              </button>
            ))}

            <button
              type="button"
              onClick={() => setIsPaused((p) => !p)}
              className="btn btn-outline btn-sm"
            >
              {isPaused ? <Play size={13} /> : <Pause size={13} />}
              <span>{isPaused ? 'Resume' : 'Pause'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setSelectedEntity(null);
                applyCameraPreset('overview');
              }}
              className="btn btn-outline btn-sm"
              title="Reset camera view"
            >
              <RotateCcw size={13} />
              <span>Reset</span>
            </button>
          </>
        )}
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// GeminiCopilotPanel.jsx
// ---------------------------------------------------------------------------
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

export function GeminiCopilotPanel({ onNotify }) {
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

// ---------------------------------------------------------------------------
// AnalystWorkspacePanel.jsx
// ---------------------------------------------------------------------------
export function AnalystWorkspacePanel({ onNotify }) {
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
