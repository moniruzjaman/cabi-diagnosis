import { useEffect, useState } from "react";
import { Copy, KeyRound, MapPin, Save, ShieldCheck, UserRound, UsersRound } from "lucide-react";

const PROFILE_KEY = "cabi-user-profile-v1";
const DEVICE_KEY = "cabi-device-token-v1";

function readLocalProfile() {
  try {
    return JSON.parse(localStorage.getItem(PROFILE_KEY) || "{}");
  } catch {
    return {};
  }
}

function saveLocalProfile(profile) {
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  } catch {
    // The server remains authoritative for linked profiles.
  }
}

async function profileRequest(path, options = {}) {
  const token = localStorage.getItem(DEVICE_KEY) || "";
  const response = await fetch(path, {
    ...options,
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Profile request failed");
  return data;
}

const emptyProfile = {
  name: "",
  email: "",
  role: "farmer",
  district: "",
  phone: "",
};

export default function ProfileTab({ C, onOpenCases }) {
  const [profile, setProfile] = useState(() => ({ ...emptyProfile, ...readLocalProfile() }));
  const [linked, setLinked] = useState(false);
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem(DEVICE_KEY)));
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [recoveryCode, setRecoveryCode] = useState("");
  const [linkForm, setLinkForm] = useState({ userId: "", recoveryCode: "" });
  const [showLink, setShowLink] = useState(false);

  useEffect(() => {
    let active = true;
    const token = localStorage.getItem(DEVICE_KEY);
    if (!token)
      return () => {
        active = false;
      };
    profileRequest("/api/profile")
      .then((data) => {
        if (!active || !data.user) return;
        const next = {
          name: data.user.name || "",
          email: data.user.email || "",
          role: data.user.role || "farmer",
          district: data.user.district || "",
          phone: data.user.phone || "",
          userId: data.user.id,
          createdAt: data.user.createdAt,
        };
        setProfile(next);
        saveLocalProfile(next);
        setLinked(true);
      })
      .catch((error) => {
        if (!active) return;
        if (/not linked|unauthorized/i.test(error.message)) {
          localStorage.removeItem(DEVICE_KEY);
          setLinked(false);
        } else {
          setMessage("Could not reach profile storage. Diagnosis remains available.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const update = (field, value) => setProfile((current) => ({ ...current, [field]: value }));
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

  const createProfile = async () => {
    if (!profile.name.trim()) return;
    setSaving(true);
    setMessage("");
    try {
      const data = await profileRequest("/api/profile", {
        method: "POST",
        body: JSON.stringify({
          action: "create",
          name: profile.name,
          email: profile.email,
          role: profile.role,
          district: profile.district,
          phone: profile.phone,
          deviceLabel: navigator.userAgent.includes("Android") ? "Android device" : "Web browser",
        }),
      });
      localStorage.setItem(DEVICE_KEY, data.deviceToken);
      const next = { ...profile, userId: data.user.id, createdAt: data.user.createdAt };
      setProfile(next);
      saveLocalProfile(next);
      setLinked(true);
      setRecoveryCode(data.recoveryCode || "");
      setMessage("Your CABI profile is ready. Save the recovery code before leaving this screen.");
    } catch (error) {
      setMessage(error.message);
    } finally {
      setSaving(false);
    }
  };

  const linkDevice = async () => {
    setSaving(true);
    setMessage("");
    try {
      const data = await profileRequest("/api/profile", {
        method: "POST",
        body: JSON.stringify({
          action: "link",
          userId: linkForm.userId,
          recoveryCode: linkForm.recoveryCode,
          deviceLabel: navigator.userAgent.includes("Android") ? "Android device" : "Web browser",
        }),
      });
      localStorage.setItem(DEVICE_KEY, data.deviceToken);
      const next = {
        name: data.user.name || "",
        email: data.user.email || "",
        role: data.user.role || "farmer",
        district: data.user.district || "",
        phone: data.user.phone || "",
        userId: data.user.id,
        createdAt: data.user.createdAt,
      };
      setProfile(next);
      saveLocalProfile(next);
      setLinked(true);
      setShowLink(false);
      setLinkForm({ userId: "", recoveryCode: "" });
      setMessage("This device is now connected to your CABI profile.");
    } catch (error) {
      setMessage(error.message);
    } finally {
      setSaving(false);
    }
  };

  const saveProfile = async () => {
    if (!profile.name.trim()) return;
    setSaving(true);
    setMessage("");
    try {
      const data = await profileRequest("/api/profile", {
        method: "PATCH",
        body: JSON.stringify(profile),
      });
      const next = {
        ...profile,
        name: data.user.name,
        role: data.user.role,
        district: data.user.district,
        phone: data.user.phone,
        email: data.user.email,
      };
      setProfile(next);
      saveLocalProfile(next);
      setMessage("Profile updated and synchronized with your other linked devices.");
    } catch (error) {
      setMessage(error.message);
    } finally {
      setSaving(false);
    }
  };

  const copyRecoveryCode = async () => {
    try {
      await navigator.clipboard.writeText(recoveryCode);
      setMessage("Recovery code copied. Keep it somewhere private.");
    } catch {
      setMessage("Please copy the recovery code manually and keep it somewhere private.");
    }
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
            }}
          >
            <UserRound size={30} />
          </div>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ fontSize: 11, letterSpacing: 1.1, opacity: 0.8, fontWeight: 800 }}>
              PLANT DETECTIVE · PROFILE
            </div>
            <h1 style={{ fontSize: 22, lineHeight: 1.25, fontWeight: 850, marginTop: 4 }}>
              {profile.name || "Your CABI profile"}
            </h1>
            <div style={{ fontSize: 12, opacity: 0.85, marginTop: 3 }}>
              {loading
                ? "Checking this device…"
                : linked
                  ? `CABI ID: ${profile.userId || "Connected"}`
                  : "Optional profile · No login required"}
            </div>
          </div>
          {linked && <ShieldCheck size={22} aria-label="Device linked" />}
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
        <div style={{ display: "flex", alignItems: "center", gap: 9, marginBottom: 6 }}>
          <UsersRound size={19} color={C?.primary || "#047857"} />
          <h2 style={{ fontSize: 16, fontWeight: 800 }}>Your CABI identity</h2>
        </div>
        <p style={{ fontSize: 12, lineHeight: 1.65, color: C?.textMuted || "#64748b", marginBottom: 14 }}>
          Diagnosis is open to everyone. Create an optional profile to keep your identity and profile details
          synchronized across devices. No Google account, email permission, password, or recurring sign-in is needed.
        </p>
        {linked ? (
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
            <div style={{ flex: 1, minWidth: 180, padding: 12, borderRadius: 12, background: C?.bgMuted || "#f1f5f9" }}>
              <div style={{ fontSize: 10, color: C?.textMuted || "#64748b", fontWeight: 700 }}>
                YOUR PERMANENT CABI ID
              </div>
              <div style={{ fontSize: 17, fontWeight: 850, letterSpacing: 0.5, marginTop: 3 }}>{profile.userId}</div>
            </div>
            <span style={{ fontSize: 11, color: C?.textMuted || "#64748b" }}>
              This device stays linked until you clear its app data or remove its device key.
            </span>
          </div>
        ) : (
          <div style={{ display: "flex", gap: 9, flexWrap: "wrap" }}>
            <button
              type="button"
              disabled={saving || loading || !profile.name.trim()}
              onClick={createProfile}
              style={{
                border: 0,
                borderRadius: 11,
                padding: "11px 15px",
                background: C?.primary || "#047857",
                color: "#fff",
                fontWeight: 800,
                opacity: saving || loading || !profile.name.trim() ? 0.55 : 1,
              }}
            >
              {saving ? "Please wait…" : "Create my CABI profile"}
            </button>
            <button
              type="button"
              onClick={() => setShowLink((v) => !v)}
              style={{
                border: `1px solid ${C?.border || "#dbe2e8"}`,
                borderRadius: 11,
                padding: "10px 14px",
                background: "transparent",
                color: C?.text || "#17211b",
                fontWeight: 700,
              }}
            >
              <KeyRound size={14} style={{ verticalAlign: "middle", marginRight: 6 }} />
              Link another device
            </button>
          </div>
        )}
        {showLink && !linked && (
          <div
            style={{
              display: "grid",
              gap: 10,
              marginTop: 14,
              padding: 14,
              borderRadius: 13,
              background: C?.bgMuted || "#f1f5f9",
            }}
          >
            <label>
              <span style={labelStyle}>CABI ID</span>
              <input
                value={linkForm.userId}
                onChange={(e) => setLinkForm((v) => ({ ...v, userId: e.target.value.toUpperCase() }))}
                placeholder="CABI-XXXXXXXXXXXXXXXX"
                style={fieldStyle}
                autoCapitalize="characters"
              />
            </label>
            <label>
              <span style={labelStyle}>Recovery code</span>
              <input
                value={linkForm.recoveryCode}
                onChange={(e) => setLinkForm((v) => ({ ...v, recoveryCode: e.target.value }))}
                placeholder="Enter your recovery code"
                style={fieldStyle}
                autoCapitalize="characters"
              />
            </label>
            <button
              type="button"
              disabled={saving || !linkForm.userId.trim() || !linkForm.recoveryCode.trim()}
              onClick={linkDevice}
              style={{
                border: 0,
                borderRadius: 11,
                padding: 12,
                background: C?.primary || "#047857",
                color: "#fff",
                fontWeight: 800,
              }}
            >
              Connect this device
            </button>
          </div>
        )}
        {recoveryCode && (
          <div
            style={{
              marginTop: 14,
              border: "1px solid #d97706",
              borderRadius: 13,
              padding: 14,
              background: "#fffbeb",
              color: "#78350f",
            }}
          >
            <div style={{ fontSize: 12, fontWeight: 850 }}>Save your recovery code now</div>
            <p style={{ fontSize: 11, lineHeight: 1.55, margin: "5px 0 10px" }}>
              This code is shown only once. It lets you connect another device and access your profile. Anyone with both
              this code and your CABI ID can link a device.
            </p>
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <code style={{ flex: 1, minWidth: 150, overflowWrap: "anywhere", fontSize: 12, fontWeight: 800 }}>
                {recoveryCode}
              </code>
              <button
                type="button"
                onClick={copyRecoveryCode}
                style={{
                  border: "1px solid #d97706",
                  borderRadius: 9,
                  background: "#fff",
                  padding: "8px 10px",
                  color: "#78350f",
                  fontWeight: 800,
                }}
              >
                <Copy size={14} style={{ verticalAlign: "middle", marginRight: 5 }} />
                Copy
              </button>
              <button
                type="button"
                onClick={() => setRecoveryCode("")}
                style={{ border: 0, background: "transparent", color: "#92400e", fontWeight: 700 }}
              >
                I've saved it
              </button>
            </div>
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
              placeholder="Enter your name"
              style={fieldStyle}
            />
          </label>
          <label>
            <span style={labelStyle}>Email (optional)</span>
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
              <option value="farmer">Farmer</option>
              <option value="extension">Extension worker</option>
              <option value="student">Student</option>
              <option value="researcher">Researcher</option>
              <option value="other">Other</option>
            </select>
          </label>
          <label>
            <span style={labelStyle}>District / জেলা</span>
            <input
              autoComplete="address-level1"
              value={profile.district}
              onChange={(e) => update("district", e.target.value)}
              placeholder="e.g. Kurigram"
              style={fieldStyle}
            />
          </label>
          <label>
            <span style={labelStyle}>Phone (optional)</span>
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
        {linked && (
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginTop: 17 }}>
            <button
              type="button"
              onClick={saveProfile}
              disabled={!profile.name.trim() || saving}
              style={{
                display: "inline-flex",
                alignItems: "center",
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
              <Save size={16} />
              {saving ? "Saving…" : "Save & sync profile"}
            </button>
            <span style={{ fontSize: 11, color: C?.textMuted || "#64748b" }}>Changes sync to your linked devices.</span>
          </div>
        )}
        {!linked && (
          <p style={{ fontSize: 11, color: C?.textMuted || "#64748b", marginTop: 12 }}>
            You can use diagnosis without saving these details or creating a profile.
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
          Precise GPS is not stored in your profile. Location is requested only when a feature needs it.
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
    </main>
  );
}
