const getApiUrl = () => {
  if (import.meta.env.VITE_API_URL) return import.meta.env.VITE_API_URL;
  if (import.meta.env.VITE_BACKEND_URL) return import.meta.env.VITE_BACKEND_URL;
  const host = typeof window !== "undefined" && window.location.hostname ? window.location.hostname : "localhost";
  return `http://${host}:5000`;
};
const API_URL = getApiUrl();
const TOKEN_KEY = "cba_token";
const REMEMBER_IDENTIFIER_KEY = "cba_remember_identifier";

export function getToken() {
  return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY);
}

export function setToken(token, remember = true) {
  if (!token) {
    localStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(TOKEN_KEY);
    return;
  }
  if (remember) {
    localStorage.setItem(TOKEN_KEY, token);
    sessionStorage.removeItem(TOKEN_KEY);
  } else {
    sessionStorage.setItem(TOKEN_KEY, token);
    localStorage.removeItem(TOKEN_KEY);
  }
}

export function getRememberedIdentifier() {
  try {
    return localStorage.getItem(REMEMBER_IDENTIFIER_KEY) || "";
  } catch {
    return "";
  }
}

export function setRememberedIdentifier(identifier, remember) {
  try {
    if (remember && identifier) {
      localStorage.setItem(REMEMBER_IDENTIFIER_KEY, String(identifier).trim());
    } else {
      localStorage.removeItem(REMEMBER_IDENTIFIER_KEY);
    }
  } catch {
    // Ignore storage errors (private browsing, etc.)
  }
}

async function request(path, options = {}) {
  const url = `${API_URL}${path}`;
  try {
    const res = await fetch(url, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(getToken() ? { Authorization: `Bearer ${getToken()}` } : {}),
        ...options.headers
      }
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      if (res.status === 404 && !data.error) {
        throw new Error(
          `Backend endpoint not found (404) at ${API_URL}${path}. Make sure the backend server is deployed/running and VITE_API_URL is set correctly.`
        );
      }
      throw new Error(data.error || `HTTP ${res.status} error`);
    }
    return data;
  } catch (err) {
    console.error(`[API Request Failure] Endpoint: ${url}`, {
      path,
      apiUrl: API_URL,
      errorName: err.name,
      errorMessage: err.message
    });
    if (err.message === "Failed to fetch" || err.name === "TypeError") {
      throw new Error(`Connection error: Could not reach backend server at ${API_URL}. Ensure the backend is running on port 5000.`);
    }
    throw err;
  }
}

export function signup({ username, email, password, heroId, verificationCode }) {
  return request("/api/auth/signup", {
    method: "POST",
    body: JSON.stringify({ username, email, password, heroId, verificationCode })
  });
}

export function sendSignupCode({ username, email }) {
  return request("/api/auth/signup/send-code", {
    method: "POST",
    body: JSON.stringify({ username, email })
  });
}

export function validateEmailDomain(email) {
  return request("/api/auth/validate-email", {
    method: "POST",
    body: JSON.stringify({ email })
  });
}

export function login({ username, password }) {
  return request("/api/auth/login", { method: "POST", body: JSON.stringify({ username, password }) });
}

export function fetchGoogleAuthStatus() {
  return request("/api/auth/google/status");
}

export function googleLogin({ credential, heroId }) {
  return request("/api/auth/google", {
    method: "POST",
    body: JSON.stringify({ credential, heroId })
  });
}

export function sendForgotPasswordCode({ identifier }) {
  return request("/api/auth/forgot-password/send-code", {
    method: "POST",
    body: JSON.stringify({ identifier })
  });
}

export function resetPassword({ identifier, code, newPassword }) {
  return request("/api/auth/reset-password", {
    method: "POST",
    body: JSON.stringify({ identifier, code, newPassword })
  });
}

export function fetchMe() {
  return request("/api/auth/me");
}

export function fetchLeaderboard() {
  return request("/api/leaderboard");
}

export function fetchProfile(userId) {
  return request(`/api/profile${userId ? `/${userId}` : ""}`);
}

export function updateSelectedCharacter(heroId) {
  return request("/api/profile/character", {
    method: "PUT",
    body: JSON.stringify({ heroId })
  });
}

// --- Campaign Levels API ---
let cachedLevelsPromise = null;
export function fetchLevels() {
  if (!cachedLevelsPromise) {
    cachedLevelsPromise = request("/api/levels").catch((err) => {
      cachedLevelsPromise = null;
      throw err;
    });
  }
  return cachedLevelsPromise;
}

export function fetchLevelProgress(language = null) {
  return request(`/api/levels/progress${language ? `?language=${language}` : ""}`);
}

export function fetchLevelDetails(levelId, language = "javascript") {
  return request(`/api/levels/${levelId}?language=${language}`);
}

export function completeLevel(levelId, payload) {
  return request(`/api/levels/${levelId}/complete`, {
    method: "POST",
    body: JSON.stringify(payload)
  });
}

// --- Daily Games API ---
export function fetchDailyGame() {
  return request("/api/daily-game");
}

export function completeDailyGame(payload) {
  return request("/api/daily-game/complete", {
    method: "POST",
    body: JSON.stringify(payload)
  });
}

export function fetchDailyLeaderboard(date) {
  return request(`/api/daily-game/leaderboard${date ? `?date=${date}` : ""}`);
}
