import { useCallback, useEffect, useRef, useState } from "react";
import { BadgeCheck, LogOut, MapPin, Save, ShieldCheck, UserRound } from "lucide-react";

const PROFILE_KEY = "cabi-user-profile-v1";
const GIS_URL = "https://accounts.google.com/gsi/client";
let gisPromise;

function loadGoogleIdentity() {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (window.google?.accounts?.id) return Promise.resolve(true);
  if (gisPromise) return gisPromise;

  gisPromise = new Promise((resolve) => {
    const existing = document.querySelector('script[src="' + GIS_URL + '"]');
    if (existing) {
      existing.addEventListener("load", () => resolve(true), { once: true });
      existing.addEventListener("error", () => resolve(false), { once: true });
      return;
    }

    const script = document.createElement("script");
    script.src = GIS_URL;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve(true);
    script.onerror = () => {
      gisPromise = null;
      resolve(false);
    };
    document.head.appendChild(script);
  });

  return gisPromise;
}

function readSavedProfile() {
  try {
    return JSON.parse(localStorage.getItem(PROFILE_KEY) || "{}");
  } catch {
    return {};
  }
}

export default function ProfileTab({ C, onOpenCases }) {
  const [profile, setProfile] = useState(() => ({
    name: "",
    email: "",
    role: "farmer",
    district: "",
    phone: "",
    ...readSavedProfile(),
  }));
  const [account, setAccount] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [googleReady, setGoogleReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const buttonRef = useRef(null);
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

  const update = (field, value) => setProfile((current) => ({ ...current, [field]: value }));

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me", { credentials: "include" })
      .then((response) => {
        if (!response.ok) throw new Error("Session check failed");
        return response.json();
      })
      .then((data) => {
        if (!active || !data.user) return;
        setAccount(data.user);
        setProfile((current) => ({
          ...current,
          email: data.user.email || current.email,
          name: current.name || data.user.name || "",
        }));
      })
      .catch(() => {
        // Profile editing remains available offline and without an account.
      })
      .finally(() => {
        if (active) setAuthLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    loadGoogleIdentity().then((ready) => {
      if (!cancelled) setGoogleReady(ready);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!googleReady || !clientId || !buttonRef.current || !window.google?.accounts?.id) return;

    buttonRef.current.innerHTML = "";
    window.google.accounts.id.initialize({
      client_id: clientId,
      callback: async (response) => {
        try {
          const result = await fetch("/api/auth/google", {
            method: "POST",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ credential: response.credential }),
          });
          const data = await result.json();
          if (!result.ok || !data.user) throw new Error(data.error || "Google sign-in failed");

          setAccount(data.user);
          setProfile((current) => ({
            ...current,
            email: data.user.email || current.email,
            name: current.name || data.user.name || "",
          }));
          setMessage("Google account connected. Email permission was granted through sign-in.");
        } catch (error) {
          setMessage(error.message || "Could not connect Google account.");
        }
      },
      auto_select: false,
      cancel_on_tap_outside: true,
    });

    window.google.accounts.id.renderButton(buttonRef.current, {
      theme: "outline",
      size: "large",
      shape: "pill",
      text: "continue_with",
      locale: "bn",
      width: 260,
    });
  }, [googleReady, clientId]);

  const saveProfile = () => {
    setSaving(true);
    try {
      const next = {
        ...profile,
        name: profile.name.trim(),
        email: profile.email.trim(),
        updatedAt: new Date().toISOString(),
      };
      localStorage.setItem(PROFILE_KEY, JSON.stringify(next));
      setProfile(next);
      setMessage("Profile saved on this device.");
    } catch {
      setMessage("Could not save profile. Check device storage settings.");
    } finally {
      setSaving(false);
    }
  };

  const disconnectGoogle = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST", credentials: "include" });
    } catch {
      // Local profile remains intact if the device is offline.
    }
    setAccount(null);
    setMessage("Google account disconnected. Your locally saved profile remains available.");
  };

  const fieldStyle = {
    width: "100%",
    minHeight: 46,
    border: `1px solid ${C?.border || "#dbe2e8"}`,
    borderRadius: 12,
    padding: "11px 13px",
    background: C?.bgCard || "#fff",
    color: C?.text || "#17211b",
    fontSize: 14,
    outlineOffset: 2,
  };
  const labelStyle = {
    display: "block",
    fontSize: 12,
    fontWeight: 700,
    color: C?.textMuted || "#64748b",
    marginBottom: 6,
  };

  return (
    <main style={{ maxWidth: 760, margin: "0 auto", padding: "4px 0 24px", color: C?.text || "#17211b" }}>
      <section
        style={{
          background: "linear-gradient(135deg,#064e3b,#047857)",
          color: "#fff",
          borderRadius: 22,
          padding: "22px 20px",
          marginBottom: 16,
          boxShadow: "0 10px 28px rgba(4,78,59,.18)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div
            style={{
              width: 58,
              height: 58,
              borderRadius: 18,
              background: "rgba(255,255,255,.16)",
              display: "grid",
              placeItems: "center",
              flexShrink: 0,
            }}
          >
            {account?.picture_url ? (
              <img
                src={account.picture_url}
                alt=""
                referrerPolicy="no-referrer"
                style={{ width: 58, height: 58, borderRadius: 18, objectFit: "cover" }}
              />
            ) : (
              <UserRound size={30} />
            )}
          </div>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ fontSize: 11, letterSpacing: 1.1, opacity: 0.8, fontWeight: 800 }}>
              PLANT DETECTIVE · PROFILE
            </div>
            <h1 style={{ fontSize: 22, lineHeight: 1.25, fontWeight: 850, marginTop: 4 }}>
              {profile.name || "আপনার প্রোফাইল"}
            </h1>
            <div style={{ fontSize: 12, opacity: 0.85, marginTop: 3 }}>
              {account ? "Google account connected" : "Your field identity, on your device"}
            </div>
          </div>
          {account && <BadgeCheck size={22} aria-label="Verified Google account" />}
        </div>
      </section>

      <section
        style={{
          background: C?.bgCard || "#fff",
          border: `1px solid ${C?.border || "#e2e8f0"}`,
          borderRadius: 18,
          padding: 18,
          marginBottom: 14,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 9, marginBottom: 5 }}>
          <ShieldCheck size={19} color={C?.primary || "#047857"} />
          <h2 style={{ fontSize: 16, fontWeight: 800 }}>Account & email permission</h2>
        </div>
        <p style={{ fontSize: 12, lineHeight: 1.65, color: C?.textMuted || "#64748b", marginBottom: 13 }}>
          A website cannot read the email stored on your phone. Choose Google sign-in to share the selected account's
          email and basic profile with this app. You can also enter an email manually.
        </p>
        {account ? (
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <div style={{ flex: 1, minWidth: 180, fontSize: 13, fontWeight: 700, overflowWrap: "anywhere" }}>
              {account.email}
            </div>
            <button
              type="button"
              onClick={disconnectGoogle}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                border: `1px solid ${C?.border || "#ddd"}`,
                background: "transparent",
                color: C?.text || "#17211b",
                padding: "8px 11px",
                borderRadius: 10,
                fontSize: 12,
                fontWeight: 700,
              }}
            >
              <LogOut size={14} /> Disconnect
            </button>
          </div>
        ) : (
          <div>
            {authLoading && <div style={{ fontSize: 12, color: C?.textMuted }}>Checking existing sign-in…</div>}
            {clientId ? (
              <div ref={buttonRef} aria-label="Continue with Google" style={{ minHeight: 42 }} />
            ) : (
              <div
                style={{
                  border: "1px dashed #d97706",
                  borderRadius: 12,
                  padding: 11,
                  fontSize: 12,
                  color: C?.textMuted || "#64748b",
                }}
              >
                Google sign-in is not configured for this deployment. Manual email entry is available below. Set{" "}
                <code>VITE_GOOGLE_CLIENT_ID</code> to enable consent-based email retrieval.
              </div>
            )}
            {clientId && !googleReady && (
              <div style={{ fontSize: 11, color: C?.textMuted, marginTop: 5 }}>Loading secure Google sign-in…</div>
            )}
          </div>
        )}
      </section>

      <section
        style={{
          background: C?.bgCard || "#fff",
          border: `1px solid ${C?.border || "#e2e8f0"}`,
          borderRadius: 18,
          padding: 18,
        }}
      >
        <h2 style={{ fontSize: 16, fontWeight: 800, marginBottom: 15 }}>Personal & field details</h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 13 }}>
          <label>
            <span style={labelStyle}>Name / নাম *</span>
            <input
              autoComplete="name"
              value={profile.name}
              onChange={(e) => update("name", e.target.value)}
              placeholder="আপনার নাম লিখুন"
              style={fieldStyle}
            />
          </label>
          <label>
            <span style={labelStyle}>Email / ইমেইল</span>
            <input
              type="email"
              autoComplete="email"
              value={profile.email}
              onChange={(e) => update("email", e.target.value)}
              placeholder="name@example.com"
              style={fieldStyle}
            />
          </label>
          <label>
            <span style={labelStyle}>Role / পরিচয়</span>
            <select value={profile.role} onChange={(e) => update("role", e.target.value)} style={fieldStyle}>
              <option value="farmer">Farmer / কৃষক</option>
              <option value="extension">Extension worker / সম্প্রসারণকর্মী</option>
              <option value="student">Student / শিক্ষার্থী</option>
              <option value="researcher">Researcher / গবেষক</option>
              <option value="other">Other / অন্যান্য</option>
            </select>
          </label>
          <label>
            <span style={labelStyle}>District / জেলা</span>
            <input
              autoComplete="address-level1"
              value={profile.district}
              onChange={(e) => update("district", e.target.value)}
              placeholder="যেমন: Kurigram"
              style={fieldStyle}
            />
          </label>
          <label>
            <span style={labelStyle}>Phone (optional) / ফোন</span>
            <input
              type="tel"
              autoComplete="tel"
              value={profile.phone}
              onChange={(e) => update("phone", e.target.value)}
              placeholder="+880…"
              style={fieldStyle}
            />
          </label>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginTop: 17 }}>
          <button
            type="button"
            onClick={saveProfile}
            disabled={!profile.name.trim() || saving}
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
              minHeight: 44,
              border: 0,
              borderRadius: 12,
              padding: "10px 17px",
              background: C?.primary || "#047857",
              color: "#fff",
              fontWeight: 800,
              opacity: !profile.name.trim() || saving ? 0.55 : 1,
            }}
          >
            <Save size={16} /> {saving ? "Saving…" : "Save profile"}
          </button>
          <span style={{ fontSize: 11, color: C?.textMuted || "#64748b" }}>
            Profile details are stored locally on this device.
          </span>
        </div>
        {message && (
          <p
            role="status"
            aria-live="polite"
            style={{
              marginTop: 12,
              padding: 10,
              borderRadius: 10,
              background: C?.bgMuted || "#f1f5f9",
              color: C?.text || "#17211b",
              fontSize: 12,
            }}
          >
            {message}
          </p>
        )}
      </section>

      <section
        style={{
          display: "flex",
          gap: 10,
          alignItems: "center",
          marginTop: 14,
          padding: 14,
          borderRadius: 14,
          background: C?.bgMuted || "#f1f5f9",
        }}
      >
        <MapPin size={18} color={C?.primary || "#047857"} />
        <div style={{ flex: 1, fontSize: 12, lineHeight: 1.55, color: C?.textMuted || "#64748b" }}>
          Location and crop context are requested only when a feature needs them. Precise GPS is not saved to this
          profile.
        </div>
        {onOpenCases && (
          <button
            type="button"
            onClick={onOpenCases}
            style={{
              border: 0,
              background: "transparent",
              color: C?.primary || "#047857",
              fontSize: 12,
              fontWeight: 800,
              whiteSpace: "nowrap",
            }}
          >
            My cases →
          </button>
        )}
      </section>
    </main>
  );
}
