import { useState, useEffect } from "react";
import { GoogleLogin } from "@react-oauth/google";
import { signup, sendSignupCode, googleLogin, fetchGoogleAuthStatus, setToken } from "../api.js";
import { reconnectSocketWithAuth } from "../socket.js";
import { animeHeroes, getHeroById } from "../data/animeData.js";
import audioManager from "../services/audioManager.js";
import Character3DViewer from "./Character3DViewer.jsx";
import { CHARACTER_ANIMATIONS } from "../three/characterAssets.js";

export default function SignupPage({ onAuthed, onSwitchToLogin, onCancel, googleOAuthConfigured = false }) {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [heroId, setHeroId] = useState("cyber-ninja");
  const [previewAnim, setPreviewAnim] = useState("idle");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [loading, setLoading] = useState(false);
  const [backendGoogleReady, setBackendGoogleReady] = useState(null);

  // Email verification step state
  const [isVerifying, setIsVerifying] = useState(false);
  const [verificationCode, setVerificationCode] = useState("");
  const [devCode, setDevCode] = useState("");
  const [countdown, setCountdown] = useState(0);

  const selectedHero = getHeroById(heroId);
  const isGoogleReady = Boolean(googleOAuthConfigured && backendGoogleReady === true);

  useEffect(() => {
    let active = true;
    fetchGoogleAuthStatus()
      .then((res) => {
        if (active) setBackendGoogleReady(Boolean(res?.configured));
      })
      .catch(() => {
        if (active) setBackendGoogleReady(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleGoogleSignup(credentialResponse) {
    const credential = credentialResponse?.credential;
    setError("");
    setSuccessMsg("");
    if (!credential) {
      setError("Google Sign-In did not return a valid credential.");
      return;
    }
    setLoading(true);
    try {
      const res = await googleLogin({ credential, heroId });
      setToken(res.token, true);
      reconnectSocketWithAuth();
      setSuccessMsg(res.message || `Welcome, ${res.user?.username}!`);
      setTimeout(() => onAuthed(res.user), 550);
    } catch (err) {
      setError(err.message || "Google registration failed.");
      setLoading(false);
    }
  }

  // Resend cooldown timer
  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setInterval(() => {
      setCountdown((c) => c - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [countdown]);

  // Step 1: Request Email Verification Code
  async function handleRequestCode(e) {
    e.preventDefault();
    setError("");
    setSuccessMsg("");

    const cleanUsername = username.trim();
    const cleanEmail = email.trim();
    const cleanPassword = password.trim();

    if (!cleanUsername) {
      setError("Please choose a Codename / Username (min 3 characters).");
      return;
    }
    if (cleanUsername.length < 3) {
      setError("Codename must be at least 3 characters long.");
      return;
    }
    if (!cleanEmail) {
      setError("Please enter a valid, real email address.");
      return;
    }
    // Basic regex check before hitting server
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError("Invalid email format. Please provide a real email (e.g. coder@gmail.com).");
      return;
    }
    if (!cleanPassword || cleanPassword.length < 4) {
      setError("Passcode must be at least 4 characters long.");
      return;
    }

    setLoading(true);
    try {
      const res = await sendSignupCode({
        username: cleanUsername,
        email: cleanEmail
      });

      if (res.devCode) {
        setDevCode(res.devCode);
      }
      setSuccessMsg(`Verification code dispatched to ${res.maskedEmail || cleanEmail}!`);
      setIsVerifying(true);
      setCountdown(60);
      audioManager.playClick();
    } catch (err) {
      setError(err.message || "Failed to verify email address. Please ensure it is a real email.");
    } finally {
      setLoading(false);
    }
  }

  // Step 2: Confirm 6-Digit Code and Complete Account Registration
  async function handleVerifyAndSignup(e) {
    e.preventDefault();
    setError("");
    setSuccessMsg("");

    const cleanCode = verificationCode.trim();
    if (!cleanCode || cleanCode.length < 6) {
      setError("Please enter the complete 6-digit verification code sent to your email.");
      return;
    }

    setLoading(true);
    try {
      const { token, user } = await signup({
        username: username.trim(),
        email: email.trim(),
        password: password.trim(),
        heroId,
        verificationCode: cleanCode
      });
      setToken(token);
      reconnectSocketWithAuth();
      onAuthed(user);
    } catch (err) {
      setError(err.message || "Failed to verify code and create account.");
    } finally {
      setLoading(false);
    }
  }

  function handleSelectHero(id) {
    setHeroId(id);
    audioManager.playClick();
  }

  return (
    <div className="auth-shell">
      {!isVerifying ? (
        <form className="auth-card glass-panel auth-card-wide auth-signup-card" onSubmit={handleRequestCode} noValidate>
          <div className="auth-signup-header">
            <div>
              <div className="auth-brand" style={{ marginBottom: 4 }}>
                <span className="navbar-brand-mark">⚔️</span>
                <span>CODING BATTLE ARENA</span>
              </div>
              <h2 className="auth-title">Create Your Account &amp; Choose a Fighter</h2>
              <p className="auth-subtitle" style={{ marginBottom: 0 }}>
                Register with a verified email, preview all six 3D fighters, and step into the arena.
              </p>
            </div>
          </div>

          {isGoogleReady && (
            <div style={{ margin: "10px 0 6px" }}>
              <div className="auth-google-btn-wrap">
                <GoogleLogin
                  onSuccess={handleGoogleSignup}
                  onError={() => setError("Google Sign-Up was cancelled or failed.")}
                  theme="filled_black"
                  size="large"
                  shape="rectangular"
                  text="signup_with"
                  width="360"
                />
              </div>
              <div className="auth-divider"><span>OR REGISTER WITH EMAIL</span></div>
            </div>
          )}

          <div className="auth-signup-grid">
            {/* Left Column: Account Credentials + 6-Fighter Picker */}
            <div className="auth-signup-left">
              <div className="auth-field">
                <label className="auth-label" htmlFor="signup-username">Codename / Username</label>
                <input
                  id="signup-username"
                  className="auth-input"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="CyberNetrunner_99"
                  autoComplete="username"
                  autoFocus
                  required
                />
              </div>

              <div className="auth-field">
                <div className="auth-label-row">
                  <label className="auth-label" htmlFor="signup-email">Real Email Address</label>
                  <span className="auth-verified-tag">EMAIL VERIFIED</span>
                </div>
                <input
                  id="signup-email"
                  className="auth-input"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@gmail.com"
                  autoComplete="email"
                  required
                />
                <span className="auth-helper-text">
                  🛡️ A 6-digit verification code will be sent to confirm ownership.
                </span>
              </div>

              <div className="auth-field">
                <label className="auth-label" htmlFor="signup-password">Access Passcode</label>
                <div className="auth-password-wrap">
                  <input
                    id="signup-password"
                    className="auth-input auth-input-pw"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 4 characters"
                    autoComplete="new-password"
                    required
                  />
                  <button
                    type="button"
                    className="auth-pw-toggle"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? "HIDE" : "SHOW"}
                  </button>
                </div>
              </div>

              {/* Character Selector Grid (6 3D Characters) */}
              <div className="auth-field">
                <label className="auth-label">Select 3D Character</label>
                <div className="hero-picker auth-signup-picker">
                  {animeHeroes.map((h) => {
                    const isSelected = selectedHero.id === h.id;
                    return (
                      <button
                        type="button"
                        key={h.id}
                        className={`hero-picker-item ${isSelected ? "selected" : ""}`}
                        style={{
                          "--hero-color": h.color,
                          borderColor: isSelected ? h.color : "rgba(255, 255, 255, 0.1)",
                          background: isSelected ? `${h.color}25` : "rgba(0, 0, 0, 0.42)",
                          padding: "10px 6px",
                          borderRadius: 10,
                          cursor: "pointer",
                          transform: isSelected ? "scale(1.03)" : "scale(1)",
                          transition: "all 0.2s cubic-bezier(0.175, 0.885, 0.32, 1.275)"
                        }}
                        onClick={() => {
                          handleSelectHero(h.id);
                          setPreviewAnim("idle");
                        }}
                      >
                        <span style={{ fontSize: 22, display: "block", filter: `drop-shadow(0 0 8px ${h.glow})` }}>{h.emoji}</span>
                        <span style={{ fontSize: 10.5, fontWeight: 800, color: isSelected ? h.color : "#fff", display: "block", marginTop: 3 }}>
                          {h.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Selected Character Interactive 3D Preview Panel */}
            <div
              className="glass-panel"
              style={{
                padding: 16,
                borderRadius: 16,
                border: `2px solid ${selectedHero.color}`,
                boxShadow: `0 0 24px ${selectedHero.glow}30`,
                background: `linear-gradient(180deg, ${selectedHero.color}15, rgba(0, 0, 0, 0.6))`,
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                gap: 10
              }}
            >
              <div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <span style={{ fontSize: 11, fontWeight: 900, background: selectedHero.color, color: "#000", padding: "2px 8px", borderRadius: 6 }}>
                    {selectedHero.rank} · 3D READY
                  </span>
                  <span style={{ fontSize: 12, fontWeight: 700, color: "var(--text-dim)" }}>{selectedHero.title}</span>
                </div>

                <h3 style={{ margin: "6px 0 4px 0", fontSize: 20, color: selectedHero.color }}>{selectedHero.name}</h3>
                <p style={{ fontSize: 11.5, color: "var(--text-primary)", lineHeight: 1.35, margin: "0 0 8px 0" }}>{selectedHero.shortDescription}</p>

                <Character3DViewer
                  characterId={selectedHero.id}
                  animation={previewAnim}
                  height={230}
                  interactive={true}
                  autoRotate={previewAnim === "idle"}
                  showPedestal={true}
                  cameraDistance={4.15}
                />

                <div className="char-anim-bar compact" style={{ marginTop: 8 }}>
                  {CHARACTER_ANIMATIONS.map((anim) => (
                    <button
                      key={anim}
                      type="button"
                      className={`char-anim-btn ${previewAnim === anim ? "active" : ""}`}
                      onClick={() => setPreviewAnim(anim)}
                    >
                      {anim[0].toUpperCase() + anim.slice(1)}
                    </button>
                  ))}
                </div>

                {/* Combat Matrix Stats */}
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6, marginTop: 10 }}>
                  {Object.entries(selectedHero.stats).map(([stat, val]) => (
                    <div key={stat} style={{ background: "rgba(0, 0, 0, 0.4)", padding: "5px 8px", borderRadius: 6, border: "1px solid rgba(255, 255, 255, 0.05)" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 9.5, fontWeight: 800, color: "var(--text-dim)" }}>
                        <span>{stat.toUpperCase()}</span>
                        <span>{val}</span>
                      </div>
                      <div style={{ height: 4, background: "rgba(255, 255, 255, 0.1)", borderRadius: 999, overflow: "hidden", marginTop: 3 }}>
                        <div style={{ width: `${val}%`, height: "100%", background: selectedHero.color }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div style={{ fontSize: 11, fontStyle: "italic", color: "var(--text-dim)", textAlign: "center" }}>
                "{selectedHero.dialogue.matchStart}"
              </div>
            </div>
          </div>

          {error && <div className="auth-error" role="alert">⚠️ {error}</div>}
          {successMsg && <div className="auth-success" role="status">✅ {successMsg}</div>}

          <div className="auth-actions-row">
            <button
              type="button"
              className="btn btn-ghost auth-cancel-btn"
              onClick={onCancel || onSwitchToLogin}
              disabled={loading}
            >
              Cancel
            </button>
            <button className="btn btn-start auth-submit" type="submit" disabled={loading} style={{ background: `linear-gradient(90deg, ${selectedHero.color}, #9d4edd)` }}>
              {loading ? (
                <span className="auth-btn-loading">
                  <span className="auth-spinner" aria-hidden="true" />
                  DISPATCHING CODE…
                </span>
              ) : (
                `📨 VERIFY EMAIL & SELECT ${selectedHero.name}`
              )}
            </button>
          </div>

          <p className="auth-switch">
            Already registered?{" "}
            <button type="button" className="auth-link" onClick={onSwitchToLogin}>
              Sign in
            </button>
          </p>
        </form>
      ) : (
        /* Step 2: Email Verification Code Entry */
        <form className="auth-card glass-panel" onSubmit={handleVerifyAndSignup} style={{ maxWidth: 480 }}>
          <div className="auth-brand">
            <span className="navbar-brand-mark">⚔️</span>
            <span>CODING BATTLE ARENA</span>
          </div>

          <div style={{ textAlign: "center", margin: "10px 0 16px" }}>
            <span style={{ fontSize: 44, display: "inline-block", filter: `drop-shadow(0 0 12px ${selectedHero.glow})` }}>
              {selectedHero.emoji}
            </span>
            <h2 className="auth-title" style={{ marginTop: 8 }}>Confirm Real Email</h2>
            <p className="auth-subtitle">
              We dispatched a 6-digit security code to <br />
              <strong style={{ color: "var(--neon-cyan)" }}>{email}</strong>
            </p>
          </div>

          {devCode && (
            <div style={{ background: "rgba(0, 229, 255, 0.1)", border: "1px dashed var(--neon-cyan)", borderRadius: 8, padding: "8px 12px", margin: "10px 0", fontSize: 12, color: "var(--neon-cyan)", textAlign: "center" }}>
              🔑 <strong>Dev Mode Code:</strong> <code>{devCode}</code>
            </div>
          )}

          <label className="auth-label">Enter 6-Digit Verification Code</label>
          <input
            className="auth-input"
            value={verificationCode}
            onChange={(e) => setVerificationCode(e.target.value.replace(/[^0-9]/g, "").slice(0, 6))}
            placeholder="• • • • • •"
            maxLength={6}
            style={{
              textAlign: "center",
              fontSize: "24px",
              fontWeight: 800,
              letterSpacing: "0.3em",
              color: "var(--neon-cyan)"
            }}
            autoFocus
            required
          />

          {error && <div className="auth-error" role="alert">⚠️ {error}</div>}
          {successMsg && <div className="auth-success" role="status">✅ {successMsg}</div>}

          <div className="auth-actions-row">
            <button
              type="button"
              className="btn btn-ghost auth-cancel-btn"
              onClick={() => {
                setIsVerifying(false);
                setVerificationCode("");
                setError("");
                setSuccessMsg("");
              }}
              disabled={loading}
            >
              Cancel
            </button>
            <button
              className="btn btn-start auth-submit"
              type="submit"
              disabled={loading}
              style={{ background: `linear-gradient(90deg, ${selectedHero.color}, #00e5ff)` }}
            >
              {loading ? (
                <span className="auth-btn-loading">
                  <span className="auth-spinner" aria-hidden="true" />
                  INITIALIZING…
                </span>
              ) : (
                `⚔️ ACTIVATE ${selectedHero.name}`
              )}
            </button>
          </div>

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 14 }}>
            <button
              type="button"
              className="auth-link"
              style={{ fontSize: "12px", border: "none", background: "none", cursor: countdown > 0 ? "not-allowed" : "pointer", opacity: countdown > 0 ? 0.6 : 1 }}
              disabled={countdown > 0 || loading}
              onClick={handleRequestCode}
            >
              {countdown > 0 ? `Resend Code in ${countdown}s` : "🔄 Resend Code"}
            </button>

            <button
              type="button"
              className="auth-link"
              style={{ fontSize: "12px", border: "none", background: "none", cursor: "pointer", color: "var(--text-dim)" }}
              onClick={() => {
                setIsVerifying(false);
                setVerificationCode("");
                setError("");
                setSuccessMsg("");
              }}
            >
              Edit Details / Email
            </button>
          </div>

          <p className="auth-switch" style={{ marginTop: 20 }}>
            Already have an account?{" "}
            <button type="button" className="auth-link" onClick={onSwitchToLogin}>
              Sign in
            </button>
          </p>
        </form>
      )}
    </div>
  );
}
