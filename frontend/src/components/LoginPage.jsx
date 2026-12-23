import { useState, useEffect, useRef } from "react";
import { GoogleLogin } from "@react-oauth/google";
import {
  login,
  googleLogin,
  fetchGoogleAuthStatus,
  resetPassword,
  sendForgotPasswordCode,
  setToken,
  getRememberedIdentifier,
  setRememberedIdentifier
} from "../api.js";
import { reconnectSocketWithAuth } from "../socket.js";
import QRCodeModal from "./QRCodeModal.jsx";
import QRScannerModal from "./QRScannerModal.jsx";
import { isMobileDevice } from "../utils/device.js";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function AuthBrandPanel({ title, subtitle, mode }) {
  return (
    <aside className="auth-hero-panel" aria-hidden="false">
      <div className="auth-hero-glow" />
      <div className="auth-brand">
        <span className="navbar-brand-mark">⚔️</span>
        <span>CODING BATTLE ARENA</span>
      </div>

      <div className="auth-hero-copy">
        <span className="auth-hero-badge">
          {mode === "forgot" ? "ACCOUNT RECOVERY" : "COMPETITIVE CODING ESPORTS"}
        </span>
        <h1 className="auth-hero-heading">{title}</h1>
        <p className="auth-hero-text">{subtitle}</p>
      </div>

      <div className="auth-feature-list">
        <div className="auth-feature-item">
          <span className="auth-feature-icon">⚡</span>
          <div>
            <strong>1v1 Real-Time Duels</strong>
            <span>Battle coders live with instant ELO & combos</span>
          </div>
        </div>
        <div className="auth-feature-item">
          <span className="auth-feature-icon">🌍</span>
          <div>
            <strong>30 Unique World Levels</strong>
            <span>Progressive MCQs & boss challenges per language</span>
          </div>
        </div>
        <div className="auth-feature-item">
          <span className="auth-feature-icon">🛡️</span>
          <div>
            <strong>Verified Accounts</strong>
            <span>Secure email codes & Google Identity Sign-In</span>
          </div>
        </div>
      </div>

      <div className="auth-hero-stats">
        <div>
          <strong>30</strong>
          <span>LEVELS</span>
        </div>
        <div>
          <strong>5</strong>
          <span>LANGUAGES</span>
        </div>
        <div>
          <strong>LIVE</strong>
          <span>RANKINGS</span>
        </div>
      </div>
    </aside>
  );
}

function EyeIcon({ open }) {
  return open ? (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
      <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
      <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
      <line x1="1" y1="1" x2="23" y2="23" />
    </svg>
  ) : (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#FFC107" d="M43.611 20.083H42V20H24v8h11.303c-1.649 4.657-6.08 8-11.303 8-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z" />
      <path fill="#FF3D00" d="M6.306 14.691l6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 16.318 4 9.656 8.337 6.306 14.691z" />
      <path fill="#4CAF50" d="M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238A11.91 11.91 0 0 1 24 36c-5.202 0-9.619-3.317-11.283-7.946l-6.522 5.025C9.505 39.556 16.227 44 24 44z" />
      <path fill="#1976D2" d="M43.611 20.083H42V20H24v8h11.303a12.04 12.04 0 0 1-4.087 5.571l.003-.002 6.19 5.238C36.971 39.205 44 34 44 24c0-1.341-.138-2.65-.389-3.917z" />
    </svg>
  );
}

export default function LoginPage({
  onAuthed,
  onLoginGuest,
  onSwitchToSignup,
  onCancel,
  googleOAuthConfigured = false
}) {
  const remembered = getRememberedIdentifier();
  const [username, setUsername] = useState(remembered);
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(Boolean(remembered) || true);
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [backendGoogleReady, setBackendGoogleReady] = useState(null);
  const [showGoogleConfigNotice, setShowGoogleConfigNotice] = useState(false);
  const [showQrModal, setShowQrModal] = useState(false);
  const [showScannerModal, setShowScannerModal] = useState(false);

  // Forgot Password state
  const [isForgotMode, setIsForgotMode] = useState(false);
  const [forgotStep, setForgotStep] = useState(1); // 1 = Request code, 2 = Enter code & new password
  const [forgotIdentifier, setForgotIdentifier] = useState("");
  const [verificationCode, setVerificationCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [maskedEmail, setMaskedEmail] = useState("");
  const [devCode, setDevCode] = useState("");
  const [countdown, setCountdown] = useState(0);
  const [showPassword, setShowPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const authTimerRef = useRef(null);
  const isMobile = isMobileDevice();
  const isGoogleReady = Boolean(googleOAuthConfigured && backendGoogleReady === true);

  // Check backend Google OAuth availability without exposing secrets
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

  // Cooldown countdown for resend code
  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setInterval(() => {
      setCountdown((c) => c - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [countdown]);

  useEffect(() => {
    return () => {
      if (authTimerRef.current) clearTimeout(authTimerRef.current);
    };
  }, []);

  function completeAuth(token, user, message) {
    setToken(token, rememberMe);
    reconnectSocketWithAuth();
    setSuccessMsg(message || `Welcome back, ${user?.username || "Coder"}! Entering the arena…`);
    authTimerRef.current = setTimeout(() => {
      onAuthed(user);
    }, 650);
  }

  function validateLoginForm() {
    const errs = {};
    const cleanId = username.trim();
    if (!cleanId) {
      errs.username = "Please enter your email or username.";
    } else if (cleanId.includes("@") && !EMAIL_REGEX.test(cleanId)) {
      errs.username = "Please enter a valid email address (e.g. player@gmail.com).";
    } else if (cleanId.length < 3) {
      errs.username = "Username must be at least 3 characters.";
    }

    if (!password) {
      errs.password = "Please enter your password.";
    } else if (password.length < 4) {
      errs.password = "Password must be at least 4 characters long.";
    }

    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSuccessMsg("");
    setShowGoogleConfigNotice(false);

    if (!validateLoginForm()) return;

    setLoading(true);
    try {
      const cleanId = username.trim();
      const { token, user } = await login({ username: cleanId, password });
      setRememberedIdentifier(cleanId, rememberMe);
      completeAuth(token, user, `Login successful! Welcome back, ${user?.username || cleanId}.`);
    } catch (err) {
      setError(err.message || "Invalid email/username or password.");
      setLoading(false);
    }
  }

  async function handleGoogleSuccess(credentialResponse) {
    const credential = credentialResponse?.credential;
    setError("");
    setSuccessMsg("");
    setShowGoogleConfigNotice(false);

    if (!credential) {
      setError("Google Sign-In did not return a valid credential. Please try again.");
      return;
    }

    setGoogleLoading(true);
    try {
      const res = await googleLogin({ credential });
      completeAuth(res.token, res.user, res.message || `Signed in with Google as ${res.user?.username}!`);
    } catch (err) {
      setError(err.message || "Google authentication failed. Please try again.");
      setGoogleLoading(false);
    }
  }

  function handleGoogleError() {
    setGoogleLoading(false);
    setError("Google Sign-In was cancelled or failed. Please try again.");
  }

  function handleCancelLogin() {
    setError("");
    setSuccessMsg("");
    setFieldErrors({});
    setShowGoogleConfigNotice(false);
    if (onCancel) {
      onCancel();
      return;
    }
    setUsername("");
    setPassword("");
  }

  // Step 1: Send verification code to user's registered email
  async function handleSendResetCode(e) {
    if (e) e.preventDefault();
    setError("");
    setSuccessMsg("");
    setFieldErrors({});

    const cleanId = forgotIdentifier.trim();
    if (!cleanId) {
      setFieldErrors({ forgotIdentifier: "Please enter your username or registered email." });
      return;
    }
    if (cleanId.includes("@") && !EMAIL_REGEX.test(cleanId)) {
      setFieldErrors({ forgotIdentifier: "Please enter a valid email address." });
      return;
    }

    setLoading(true);
    try {
      const res = await sendForgotPasswordCode({ identifier: cleanId });
      setMaskedEmail(res.maskedEmail || cleanId);
      if (res.devCode) {
        setDevCode(res.devCode);
      }
      setSuccessMsg(`Verification code dispatched to ${res.maskedEmail || "your email"}!`);
      setForgotStep(2);
      setCountdown(60);
    } catch (err) {
      setError(err.message || "Failed to send verification code.");
    } finally {
      setLoading(false);
    }
  }

  // Step 2: Verify code and set new password
  async function handleVerifyAndResetPassword(e) {
    e.preventDefault();
    setError("");
    setSuccessMsg("");

    const errs = {};
    const cleanId = forgotIdentifier.trim();
    const cleanCode = verificationCode.trim();

    if (!cleanId) errs.forgotIdentifier = "Username or registered email is required.";
    if (!cleanCode || cleanCode.length < 6) errs.verificationCode = "Enter the 6-digit verification code.";
    if (!newPassword || newPassword.length < 4) errs.newPassword = "New password must be at least 4 characters.";
    if (newPassword !== confirmPassword) errs.confirmPassword = "Passwords do not match.";

    setFieldErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setLoading(true);
    try {
      const res = await resetPassword({
        identifier: cleanId,
        code: cleanCode,
        newPassword
      });
      if (res.token && res.user) {
        completeAuth(res.token, res.user, "Password reset successfully! Logging you into the arena…");
      } else {
        setSuccessMsg("Password updated! You can now sign in with your new password.");
        setIsForgotMode(false);
        setForgotStep(1);
        setUsername(cleanId);
        setPassword("");
        setLoading(false);
      }
    } catch (err) {
      setError(err.message || "Failed to reset password.");
      setLoading(false);
    }
  }

  const busy = loading || googleLoading;

  return (
    <div className="auth-shell">
      <div className="auth-split-container glass-panel">
        <AuthBrandPanel
          mode={isForgotMode ? "forgot" : "login"}
          title={isForgotMode ? "Recover Arena Access" : "Enter The Cyber Arena"}
          subtitle={
            isForgotMode
              ? "Verify your registered email with a one-time 6-digit security passcode to safely restore your account."
              : "Compete in real-time coding duels, conquer 30 unique language levels, and climb the global leaderboard."
          }
        />

        <div className="auth-form-panel">
          {!isForgotMode ? (
            <form className="auth-form-inner" onSubmit={handleSubmit} noValidate>
              <div className="auth-mobile-brand">
                <span className="navbar-brand-mark">⚔️</span>
                <span>CODING BATTLE ARENA</span>
              </div>

              <div className="auth-header-block">
                <h2 className="auth-title">Welcome Back, Coder</h2>
                <p className="auth-subtitle">Sign in to continue your rank, XP, and level progress.</p>
              </div>

              {/* Google Sign-In Section */}
              <div className="auth-google-section">
                {isGoogleReady ? (
                  <div className={`auth-google-btn-wrap ${busy ? "disabled" : ""}`}>
                    <GoogleLogin
                      onSuccess={handleGoogleSuccess}
                      onError={handleGoogleError}
                      theme="filled_black"
                      size="large"
                      shape="rectangular"
                      text="signin_with"
                      width="360"
                      useOneTap={false}
                    />
                  </div>
                ) : (
                  <button
                    type="button"
                    className="auth-google-fallback-btn"
                    onClick={() => setShowGoogleConfigNotice((v) => !v)}
                    disabled={busy}
                  >
                    <GoogleIcon />
                    <span>{googleLoading ? "Connecting to Google…" : "Continue with Google"}</span>
                    <span className="auth-config-pill">SETUP</span>
                  </button>
                )}

                {showGoogleConfigNotice && (
                  <div className="auth-info-notice" role="status">
                    <strong>Google OAuth not configured yet.</strong>
                    <span>
                      To enable real Google Sign-In, add the same Web OAuth Client ID as{" "}
                      <code>GOOGLE_CLIENT_ID</code> in <code>backend/.env</code> and{" "}
                      <code>VITE_GOOGLE_CLIENT_ID</code> in <code>frontend/.env</code>, then restart both servers.
                    </span>
                  </div>
                )}
              </div>

              <div className="auth-divider">
                <span>OR SIGN IN WITH EMAIL</span>
              </div>

              {/* Email / Username */}
              <div className="auth-field">
                <label className="auth-label" htmlFor="login-identifier">Email or Username</label>
                <input
                  id="login-identifier"
                  className={`auth-input ${fieldErrors.username ? "invalid" : ""}`}
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value);
                    if (fieldErrors.username) setFieldErrors((p) => ({ ...p, username: "" }));
                  }}
                  placeholder="coder@gmail.com or ShadowByte"
                  autoComplete="username"
                  autoFocus
                  disabled={busy}
                />
                {fieldErrors.username && <span className="auth-field-error">{fieldErrors.username}</span>}
              </div>

              {/* Password */}
              <div className="auth-field">
                <div className="auth-label-row">
                  <label className="auth-label" htmlFor="login-password">Password</label>
                  <button
                    type="button"
                    className="auth-link auth-inline-link"
                    onClick={() => {
                      setIsForgotMode(true);
                      setForgotStep(1);
                      setForgotIdentifier(username);
                      setVerificationCode("");
                      setNewPassword("");
                      setConfirmPassword("");
                      setFieldErrors({});
                      setError("");
                      setSuccessMsg("");
                    }}
                    disabled={busy}
                  >
                    Forgot Password?
                  </button>
                </div>
                <div className="auth-password-wrap">
                  <input
                    id="login-password"
                    className={`auth-input auth-input-pw ${fieldErrors.password ? "invalid" : ""}`}
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: "" }));
                    }}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    disabled={busy}
                  />
                  <button
                    type="button"
                    className="auth-pw-toggle"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    title={showPassword ? "Hide password" : "Show password"}
                  >
                    <EyeIcon open={showPassword} />
                    <span>{showPassword ? "HIDE" : "SHOW"}</span>
                  </button>
                </div>
                {fieldErrors.password && <span className="auth-field-error">{fieldErrors.password}</span>}
              </div>

              {/* Remember Me */}
              <div className="auth-options-row">
                <label className="auth-checkbox-label">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    disabled={busy}
                  />
                  <span className="auth-checkbox-custom" aria-hidden="true" />
                  <span>Remember me on this device</span>
                </label>
              </div>

              {error && <div className="auth-error" role="alert">⚠️ {error}</div>}
              {successMsg && <div className="auth-success" role="status">✅ {successMsg}</div>}

              <div className="auth-actions-row">
                <button
                  type="button"
                  className="btn btn-ghost auth-cancel-btn"
                  onClick={handleCancelLogin}
                  disabled={busy}
                >
                  Cancel
                </button>
                <button className="btn btn-start auth-submit" type="submit" disabled={busy}>
                  {busy ? (
                    <span className="auth-btn-loading">
                      <span className="auth-spinner" aria-hidden="true" />
                      {googleLoading ? "VERIFYING GOOGLE…" : "SIGNING IN…"}
                    </span>
                  ) : (
                    "⚔️ ENTER ARENA"
                  )}
                </button>
              </div>

              <div className="auth-secondary-actions">
                <button type="button" className="btn btn-ghost auth-secondary-btn" onClick={onLoginGuest} disabled={busy}>
                  🎮 Play as Guest
                </button>
                {!isMobile ? (
                  <button
                    type="button"
                    className="btn btn-ghost auth-secondary-btn auth-qr-btn"
                    onClick={() => setShowQrModal(true)}
                    disabled={busy}
                  >
                    📱 Play on Phone
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn btn-ghost auth-secondary-btn auth-qr-btn"
                    onClick={() => setShowScannerModal(true)}
                    disabled={busy}
                  >
                    📷 Scan QR Code
                  </button>
                )}
              </div>

              <p className="auth-switch">
                New to Coding Battle Arena?{" "}
                <button type="button" className="auth-link" onClick={onSwitchToSignup} disabled={busy}>
                  Create an account
                </button>
              </p>
            </form>
          ) : forgotStep === 1 ? (
            <form className="auth-form-inner" onSubmit={handleSendResetCode} noValidate>
              <div className="auth-mobile-brand">
                <span className="navbar-brand-mark">⚔️</span>
                <span>CODING BATTLE ARENA</span>
              </div>

              <div className="auth-header-block">
                <h2 className="auth-title">Reset Your Password</h2>
                <p className="auth-subtitle">
                  Enter your username or registered email. We&apos;ll send a 6-digit verification code.
                </p>
              </div>

              <div className="auth-field">
                <label className="auth-label" htmlFor="forgot-identifier">Username or Registered Email</label>
                <input
                  id="forgot-identifier"
                  className={`auth-input ${fieldErrors.forgotIdentifier ? "invalid" : ""}`}
                  value={forgotIdentifier}
                  onChange={(e) => {
                    setForgotIdentifier(e.target.value);
                    if (fieldErrors.forgotIdentifier) setFieldErrors((p) => ({ ...p, forgotIdentifier: "" }));
                  }}
                  placeholder="e.g. ShadowByte or you@gmail.com"
                  autoFocus
                  disabled={loading}
                />
                {fieldErrors.forgotIdentifier && (
                  <span className="auth-field-error">{fieldErrors.forgotIdentifier}</span>
                )}
              </div>

              {error && <div className="auth-error" role="alert">⚠️ {error}</div>}
              {successMsg && <div className="auth-success" role="status">✅ {successMsg}</div>}

              <div className="auth-actions-row">
                <button
                  type="button"
                  className="btn btn-ghost auth-cancel-btn"
                  onClick={() => {
                    setIsForgotMode(false);
                    setForgotStep(1);
                    setFieldErrors({});
                    setError("");
                    setSuccessMsg("");
                  }}
                  disabled={loading}
                >
                  Cancel
                </button>
                <button className="btn btn-start auth-submit" type="submit" disabled={loading}>
                  {loading ? (
                    <span className="auth-btn-loading">
                      <span className="auth-spinner" aria-hidden="true" />
                      SENDING CODE…
                    </span>
                  ) : (
                    "📨 SEND RESET CODE"
                  )}
                </button>
              </div>

              <p className="auth-switch">
                Remembered your password?{" "}
                <button
                  type="button"
                  className="auth-link"
                  onClick={() => {
                    setIsForgotMode(false);
                    setFieldErrors({});
                    setError("");
                    setSuccessMsg("");
                  }}
                >
                  Back to Sign In
                </button>
              </p>
            </form>
          ) : (
            <form className="auth-form-inner" onSubmit={handleVerifyAndResetPassword} noValidate>
              <div className="auth-mobile-brand">
                <span className="navbar-brand-mark">⚔️</span>
                <span>CODING BATTLE ARENA</span>
              </div>

              <div className="auth-header-block">
                <h2 className="auth-title">Verify &amp; Set New Password</h2>
                <p className="auth-subtitle">
                  Enter the 6-digit code sent to{" "}
                  <strong style={{ color: "var(--neon-cyan)" }}>{maskedEmail || forgotIdentifier}</strong>
                </p>
              </div>

              {devCode && (
                <div className="auth-info-notice">
                  <strong>Dev Mode OTP:</strong> <code>{devCode}</code> (Configure Gmail SMTP in <code>backend/.env</code> for live emails)
                </div>
              )}

              <div className="auth-field">
                <label className="auth-label" htmlFor="reset-code">6-Digit Verification Code</label>
                <input
                  id="reset-code"
                  className={`auth-input auth-code-input ${fieldErrors.verificationCode ? "invalid" : ""}`}
                  value={verificationCode}
                  onChange={(e) => {
                    setVerificationCode(e.target.value.replace(/[^0-9]/g, "").slice(0, 6));
                    if (fieldErrors.verificationCode) setFieldErrors((p) => ({ ...p, verificationCode: "" }));
                  }}
                  placeholder="• • • • • •"
                  maxLength={6}
                  autoFocus
                  disabled={loading}
                />
                {fieldErrors.verificationCode && (
                  <span className="auth-field-error">{fieldErrors.verificationCode}</span>
                )}
              </div>

              <div className="auth-field">
                <label className="auth-label" htmlFor="reset-new-pw">New Password</label>
                <div className="auth-password-wrap">
                  <input
                    id="reset-new-pw"
                    className={`auth-input auth-input-pw ${fieldErrors.newPassword ? "invalid" : ""}`}
                    type={showNewPassword ? "text" : "password"}
                    value={newPassword}
                    onChange={(e) => {
                      setNewPassword(e.target.value);
                      if (fieldErrors.newPassword) setFieldErrors((p) => ({ ...p, newPassword: "" }));
                    }}
                    placeholder="New password (min 4 characters)"
                    disabled={loading}
                  />
                  <button
                    type="button"
                    className="auth-pw-toggle"
                    onClick={() => setShowNewPassword((v) => !v)}
                    aria-label={showNewPassword ? "Hide new password" : "Show new password"}
                  >
                    <EyeIcon open={showNewPassword} />
                    <span>{showNewPassword ? "HIDE" : "SHOW"}</span>
                  </button>
                </div>
                {fieldErrors.newPassword && <span className="auth-field-error">{fieldErrors.newPassword}</span>}
              </div>

              <div className="auth-field">
                <label className="auth-label" htmlFor="reset-confirm-pw">Confirm New Password</label>
                <div className="auth-password-wrap">
                  <input
                    id="reset-confirm-pw"
                    className={`auth-input auth-input-pw ${fieldErrors.confirmPassword ? "invalid" : ""}`}
                    type={showConfirmPassword ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      if (fieldErrors.confirmPassword) setFieldErrors((p) => ({ ...p, confirmPassword: "" }));
                    }}
                    placeholder="Re-enter your new password"
                    disabled={loading}
                  />
                  <button
                    type="button"
                    className="auth-pw-toggle"
                    onClick={() => setShowConfirmPassword((v) => !v)}
                    aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
                  >
                    <EyeIcon open={showConfirmPassword} />
                    <span>{showConfirmPassword ? "HIDE" : "SHOW"}</span>
                  </button>
                </div>
                {fieldErrors.confirmPassword && (
                  <span className="auth-field-error">{fieldErrors.confirmPassword}</span>
                )}
              </div>

              {error && <div className="auth-error" role="alert">⚠️ {error}</div>}
              {successMsg && <div className="auth-success" role="status">✅ {successMsg}</div>}

              <div className="auth-actions-row">
                <button
                  type="button"
                  className="btn btn-ghost auth-cancel-btn"
                  onClick={() => {
                    setForgotStep(1);
                    setVerificationCode("");
                    setFieldErrors({});
                    setError("");
                    setSuccessMsg("");
                  }}
                  disabled={loading}
                >
                  Cancel
                </button>
                <button className="btn btn-start auth-submit" type="submit" disabled={loading}>
                  {loading ? (
                    <span className="auth-btn-loading">
                      <span className="auth-spinner" aria-hidden="true" />
                      UPDATING…
                    </span>
                  ) : (
                    "🔑 RESET PASSWORD"
                  )}
                </button>
              </div>

              <div className="auth-reset-footer">
                <button
                  type="button"
                  className="auth-link"
                  style={{ fontSize: 12, opacity: countdown > 0 ? 0.6 : 1, cursor: countdown > 0 ? "not-allowed" : "pointer" }}
                  disabled={countdown > 0 || loading}
                  onClick={handleSendResetCode}
                >
                  {countdown > 0 ? `Resend Code in ${countdown}s` : "🔄 Resend Code"}
                </button>
                <button
                  type="button"
                  className="auth-link"
                  style={{ fontSize: 12, color: "var(--text-dim)" }}
                  onClick={() => {
                    setIsForgotMode(false);
                    setForgotStep(1);
                    setFieldErrors({});
                    setError("");
                    setSuccessMsg("");
                  }}
                >
                  Back to Sign In
                </button>
              </div>
            </form>
          )}
        </div>
      </div>

      {showQrModal && <QRCodeModal onClose={() => setShowQrModal(false)} />}
      {showScannerModal && <QRScannerModal onClose={() => setShowScannerModal(false)} />}
    </div>
  );
}
