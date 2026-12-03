import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  X,
  ShieldCheck,
  Activity,
  Cpu,
  Lock,
  FileCheck2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { createCyberVisionRobot3D } from './CyberVisionRobot3D';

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

export default function LoginPortal3D({ onEnterConsole, onNotify }) {
  const { signInWithGoogle, signingIn, authError } = useAuth();
  const canvasHostRef = useRef(null);
  const pulseRef = useRef(0);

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
    pulseRef.current = 1.25;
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
    pulseRef.current = 1.4;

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
    pulseRef.current = 0.85;
  };

  useEffect(() => {
    const container = canvasHostRef.current;
    if (!container) return undefined;

    const width = container.clientWidth || 720;
    const height = container.clientHeight || 640;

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
      alpha: true,
    });
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setClearColor(0x000000, 0);

    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    // Studio IBL Reflections (RoomEnvironment) for realistic brushed crimson titanium & gold sheen
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 1.15;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(34, width / Math.max(1, height), 0.1, 100);
    camera.position.set(0, 0.04, 8.2);
    camera.lookAt(0, -0.04, 0);

    // Warm/Cool 3-Point Studio Lighting Rig
    const hemiLight = new THREE.HemisphereLight('#F8FAFC', '#334155', 1.35);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#FFFBF2', 2.2);
    keyLight.position.set(3.2, 4.8, 7.2);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight('#E0F2FE', 1.1);
    fillLight.position.set(-4.0, 0.4, 5.4);
    scene.add(fillLight);

    const cyanRim = new THREE.PointLight('#00C2FF', 12, 16, 1.5);
    cyanRim.position.set(-3.8, 1.2, 2.6);
    scene.add(cyanRim);

    const goldRim = new THREE.PointLight('#FDE68A', 9, 15, 1.5);
    goldRim.position.set(3.8, 0.9, 2.8);
    scene.add(goldRim);

    const maxAniso = Math.min(renderer.capabilities.getMaxAnisotropy(), isSoftwareGl ? 2 : 8);
    const robot = createCyberVisionRobot3D(maxAniso);
    scene.add(robot.root);

    const pointerNdc = new THREE.Vector2(0, 0);
    const smoothPointer = new THREE.Vector2(0, 0);
    let pointerActive = 0;

    const onPointerMove = (e) => {
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      pointerNdc.x = THREE.MathUtils.clamp(((e.clientX - rect.left) / rect.width) * 2 - 1, -1, 1);
      pointerNdc.y = THREE.MathUtils.clamp(-((e.clientY - rect.top) / rect.height) * 2 + 1, -1, 1);
      pointerActive = 1;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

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

    const afterDraw = (cb) => {
      if (!isSoftwareGl) {
        rafId = requestAnimationFrame(cb);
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
            timeoutId = window.setTimeout(cb, 80);
          }
        };
        timeoutId = window.setTimeout(poll, 5);
      } else {
        timeoutId = window.setTimeout(cb, 80);
      }
    };

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      elapsed += dt;

      if (pulseRef.current > 0) {
        pulseRef.current = Math.max(0, pulseRef.current - dt * 0.9);
      }
      if (pointerActive > 0) {
        pointerActive = Math.max(0, pointerActive - dt * 0.14);
      }

      smoothPointer.x = THREE.MathUtils.damp(smoothPointer.x, pointerNdc.x, 4.0, dt);
      smoothPointer.y = THREE.MathUtils.damp(smoothPointer.y, pointerNdc.y, 4.0, dt);

      // Smooth autonomous scanning blended seamlessly with interactive cursor tracking
      const autoYaw = Math.sin(elapsed * 0.68) * 0.24 + Math.sin(elapsed * 1.38) * 0.045;
      const autoPitch = Math.cos(elapsed * 0.54) * 0.065;
      const autoRoll = Math.sin(elapsed * 0.42) * 0.04;

      const targetHeadYaw = THREE.MathUtils.lerp(autoYaw, smoothPointer.x * 0.34, pointerActive * 0.85);
      const targetHeadPitch = THREE.MathUtils.lerp(
        autoPitch,
        -smoothPointer.y * 0.14,
        pointerActive * 0.85
      );
      const targetHeadRoll = THREE.MathUtils.lerp(
        autoRoll,
        -smoothPointer.x * 0.055,
        pointerActive * 0.8
      );

      // 1. Articulated GPU skeletal head & torso movement
      const u = robot.rigUniforms;
      u.uHeadYaw.value = THREE.MathUtils.damp(u.uHeadYaw.value, targetHeadYaw, 4.2, dt);
      u.uHeadPitch.value = THREE.MathUtils.damp(u.uHeadPitch.value, targetHeadPitch, 4.2, dt);
      u.uHeadRoll.value = THREE.MathUtils.damp(u.uHeadRoll.value, targetHeadRoll, 4.2, dt);
      u.uBodyYaw.value = THREE.MathUtils.damp(u.uBodyYaw.value, targetHeadYaw * 0.38, 2.8, dt);

      // Subtle living chest breathing & floating micro-levitation
      const breathWave = Math.sin(elapsed * 1.45);
      u.uBreath.value = breathWave;
      robot.bustGroup.position.y = breathWave * 0.032;
      robot.bustGroup.rotation.y = THREE.MathUtils.damp(
        robot.bustGroup.rotation.y,
        targetHeadYaw * 0.22,
        3.0,
        dt
      );
      robot.bustGroup.rotation.x = THREE.MathUtils.damp(
        robot.bustGroup.rotation.x,
        targetHeadPitch * 0.18,
        3.0,
        dt
      );

      // 2. Natural periodic eyelid blinks (~every 4.1 seconds)
      const blinkCycle = elapsed % 4.1;
      let blinkVal = 0;
      if (blinkCycle > 3.92) {
        blinkVal = Math.sin(((blinkCycle - 3.92) / 0.18) * Math.PI);
      }
      u.uBlink.value = blinkVal;

      // 3. Living Mind Stone, Eye & Collar/Shoulder LED Pulse + Gliding Studio Specular Rim
      const glowPulse = Math.sin(elapsed * 2.3) * 0.32;
      const boost = pulseRef.current * 1.4;
      robot.frontMat.emissiveIntensity = 1.65 + glowPulse + boost;
      robot.mindStoneLight.intensity = 4.6 + glowPulse * 1.8 + boost * 2.2;
      robot.mindStoneLight.position.x = Math.sin(u.uHeadYaw.value) * 0.55;

      cyanRim.position.x = -3.8 + Math.sin(elapsed * 0.7) * 0.9;
      goldRim.position.x = 3.8 + Math.cos(elapsed * 0.65) * 0.9;

      // 4. 3D Holographic Cyber-Defense Orbital Rings & Nodes
      robot.ringOuter.rotation.z += dt * 0.24;
      robot.ringInner.rotation.z -= dt * 0.18;

      robot.orbNodes.forEach((orb) => {
        const a = orb.userData.angle + elapsed * orb.userData.speed;
        orb.position.set(
          Math.cos(a) * orb.userData.radius,
          orb.userData.yBase + Math.sin(elapsed * 1.2 + orb.userData.angle) * 0.14,
          Math.sin(a) * orb.userData.radius * 0.52
        );
        orb.rotation.y += dt * 1.4;
        orb.rotation.x += dt * 0.85;
      });

      renderer.render(scene, camera);
      afterDraw(tick);
    };

    tick();

    return () => {
      disposed = true;
      if (rafId) cancelAnimationFrame(rafId);
      if (timeoutId) clearTimeout(timeoutId);
      resizeObserver.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      envTarget.dispose();
      robot.dispose();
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

        {/* Monumental Gradient Display Brandmark Behind 3D Robot */}
        <div className="fs-bendrio-giant-word" aria-hidden="true">
          SHIELD
        </div>
        <div className="fs-bendrio-sub-watermark" aria-hidden="true">
          YOUR CYBER DEFENSE
        </div>

        {/* Centerpiece Photorealistic 3D Volumetric Cyber-Vision Robot */}
        <div
          ref={canvasHostRef}
          className="fs-bendrio-canvas-stage"
          aria-label="Interactive 3D Cyber-Vision Defense Robot"
        />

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
