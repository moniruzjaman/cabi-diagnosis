// API utilities extracted from App.jsx
// Used by FeedbackPanel and other components

/** Build feedback message for email/clipboard */
export function buildFeedbackMessage({ context, rating, feedback, email, summary, visits }) {
  return [
    `App Section: ${context}`,
    `Rating: ${rating || "Not given"}/5`,
    `Feedback or Request: ${feedback || "Not written"}`,
    `Contact Email: ${email || "Not provided"}`,
    `Summary: ${summary || "N/A"}`,
    `Visitor Count (this browser): ${visits || 1}`,
  ].join("\n");
}

// Signing token cache
let _signingToken = null;
let _signingTokenExpiry = 0;
let _signingTokenPromise = null;

/** Get HMAC signing token from server */
export async function getSigningToken() {
  if (_signingToken && Date.now() < _signingTokenExpiry - 300000) return _signingToken;
  if (_signingTokenPromise) return _signingTokenPromise;

  _signingTokenPromise = (async () => {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const res = await fetch("/api/signing-token");
        if (res.ok) {
          const data = await res.json();
          if (data.token) {
            _signingToken = data.token;
            _signingTokenExpiry = Date.now() + (data.expiresIn || 7200) * 1000;
            return _signingToken;
          }
        }
      } catch {}
      if (attempt === 0) await new Promise((r) => setTimeout(r, 500));
    }
    return null;
  })();

  _signingTokenPromise.finally(() => {
    _signingTokenPromise = null;
  });
  return _signingTokenPromise;
}

/** POST JSON with HMAC signing */
export async function postJson(url, payload) {
  const token = await getSigningToken();
  const headers = { "Content-Type": "application/json" };
  if (token) headers["X-Request-Signature"] = token;
  const res = await fetch(url, {
    method: "POST",
    headers,
    body: JSON.stringify(payload),
  });
  return res.json().catch(() => ({}));
}

/** Generic signed fetch */
export async function signedFetch(url, options = {}) {
  const token = await getSigningToken();
  const headers = { "Content-Type": "application/json", ...(options.headers || {}) };
  if (token) headers["X-Request-Signature"] = token;
  return fetch(url, { ...options, headers });
}
