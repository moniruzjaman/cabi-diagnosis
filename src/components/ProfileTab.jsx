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

function profileErrorMessage(error) {
  const message = String(error?.message || "").toLowerCase();
  if (message.includes("turso") || message.includes("database") || message.includes("storage")) {
    return "তথ্যভান্ডারের সঙ্গে সংযোগ করা যাচ্ছে না। কিছুক্ষণ পর আবার চেষ্টা করুন।";
  }
  if (message.includes("recovery") || message.includes("cabi id") || message.includes("incorrect")) {
    return "CABI পরিচিতি নম্বর বা পুনরুদ্ধার কোড সঠিক নয়। আবার যাচাই করুন।";
  }
  if (message.includes("rate") || message.includes("too many")) {
    return "অল্প সময়ে অনেকবার চেষ্টা করা হয়েছে। কিছুক্ষণ অপেক্ষা করে আবার চেষ্টা করুন।";
  }
  if (message.includes("name")) return "নাম লিখুন।";
  return "কাজটি সম্পন্ন করা যায়নি। আবার চেষ্টা করুন।";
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
          setMessage("প্রোফাইলের তথ্যভান্ডারের সঙ্গে সংযোগ করা যাচ্ছে না। রোগ শনাক্তকরণ ব্যবহার করতে পারবেন।");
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
      setMessage("আপনার CABI প্রোফাইল তৈরি হয়েছে। এই পৃষ্ঠা ছাড়ার আগে পুনরুদ্ধার কোডটি সংরক্ষণ করুন।");
    } catch (error) {
      setMessage(profileErrorMessage(error));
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
      setMessage("এই ডিভাইসটি আপনার CABI প্রোফাইলের সঙ্গে যুক্ত হয়েছে।");
    } catch (error) {
      setMessage(profileErrorMessage(error));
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
      setMessage("প্রোফাইল হালনাগাদ হয়েছে এবং যুক্ত অন্যান্য ডিভাইসের সঙ্গে সমন্বয় করা হয়েছে।");
    } catch (error) {
      setMessage(profileErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const copyRecoveryCode = async () => {
    try {
      await navigator.clipboard.writeText(recoveryCode);
      setMessage("পুনরুদ্ধার কোড কপি হয়েছে। এটি নিরাপদ স্থানে রাখুন।");
    } catch {
      setMessage("পুনরুদ্ধার কোডটি নিজে কপি করে নিরাপদ স্থানে সংরক্ষণ করুন।");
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
              উদ্ভিদ গোয়েন্দা · প্রোফাইল
            </div>
            <h1 style={{ fontSize: 22, lineHeight: 1.25, fontWeight: 850, marginTop: 4 }}>
              {profile.name || "আপনার CABI প্রোফাইল"}
            </h1>
            <div style={{ fontSize: 12, opacity: 0.85, marginTop: 3 }}>
              {loading
                ? "এই ডিভাইস যাচাই করা হচ্ছে…"
                : linked
                  ? `CABI পরিচিতি নম্বর (ID): ${profile.userId || "যুক্ত"}`
                  : "ঐচ্ছিক প্রোফাইল · লগইন প্রয়োজন নেই"}
            </div>
          </div>
          {linked && <ShieldCheck size={22} aria-label="ডিভাইস যুক্ত হয়েছে" />}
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
          <h2 style={{ fontSize: 16, fontWeight: 800 }}>আপনার CABI পরিচিতি</h2>
        </div>
        <p style={{ fontSize: 12, lineHeight: 1.65, color: C?.textMuted || "#64748b", marginBottom: 14 }}>
          রোগ শনাক্তকরণ সবার জন্য উন্মুক্ত। চাইলে একটি প্রোফাইল তৈরি করে একাধিক ডিভাইসে আপনার পরিচিতি ও প্রোফাইলের তথ্য
          একই রাখতে পারবেন। Google অ্যাকাউন্ট, ইমেইল অনুমতি, পাসওয়ার্ড বা বারবার লগইনের প্রয়োজন নেই।
        </p>
        {linked ? (
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
            <div style={{ flex: 1, minWidth: 180, padding: 12, borderRadius: 12, background: C?.bgMuted || "#f1f5f9" }}>
              <div style={{ fontSize: 10, color: C?.textMuted || "#64748b", fontWeight: 700 }}>
                আপনার স্থায়ী CABI পরিচিতি নম্বর
              </div>
              <div style={{ fontSize: 17, fontWeight: 850, letterSpacing: 0.5, marginTop: 3 }}>{profile.userId}</div>
            </div>
            <span style={{ fontSize: 11, color: C?.textMuted || "#64748b" }}>
              অ্যাপের তথ্য মুছে ফেলা বা ডিভাইসের সংযোগ বাতিল না করা পর্যন্ত এই ডিভাইসটি যুক্ত থাকবে।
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
              {saving ? "অনুগ্রহ করে অপেক্ষা করুন…" : "CABI প্রোফাইল তৈরি করুন"}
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
              অন্য ডিভাইস যুক্ত করুন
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
              <span style={labelStyle}>CABI পরিচিতি নম্বর (ID)</span>
              <input
                value={linkForm.userId}
                onChange={(e) => setLinkForm((v) => ({ ...v, userId: e.target.value.toUpperCase() }))}
                placeholder="CABI-XXXXXXXXXXXXXXXX"
                style={fieldStyle}
                autoCapitalize="characters"
              />
            </label>
            <label>
              <span style={labelStyle}>পুনরুদ্ধার কোড</span>
              <input
                value={linkForm.recoveryCode}
                onChange={(e) => setLinkForm((v) => ({ ...v, recoveryCode: e.target.value }))}
                placeholder="আপনার পুনরুদ্ধার কোড লিখুন"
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
              এই ডিভাইসটি যুক্ত করুন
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
            <div style={{ fontSize: 12, fontWeight: 850 }}>এখনই পুনরুদ্ধার কোড সংরক্ষণ করুন</div>
            <p style={{ fontSize: 11, lineHeight: 1.55, margin: "5px 0 10px" }}>
              এই কোডটি শুধু একবার দেখানো হবে। এটি দিয়ে অন্য ডিভাইস যুক্ত করে আপনার প্রোফাইল ব্যবহার করতে পারবেন। আপনার
              CABI পরিচিতি নম্বর ও এই কোড—দুটিই যার কাছে থাকবে, সে নতুন ডিভাইস যুক্ত করতে পারবে।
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
                কপি করুন
              </button>
              <button
                type="button"
                onClick={() => setRecoveryCode("")}
                style={{ border: 0, background: "transparent", color: "#92400e", fontWeight: 700 }}
              >
                সংরক্ষণ করেছি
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
        <h2 style={{ fontSize: 16, fontWeight: 800, marginBottom: 15 }}>ব্যক্তিগত ও মাঠপর্যায়ের তথ্য</h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 13 }}>
          <label>
            <span style={labelStyle}>নাম *</span>
            <input
              autoComplete="name"
              value={profile.name}
              onChange={(e) => update("name", e.target.value)}
              placeholder="আপনার নাম লিখুন"
              style={fieldStyle}
            />
          </label>
          <label>
            <span style={labelStyle}>ইমেইল (ঐচ্ছিক)</span>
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
            <span style={labelStyle}>আপনার পরিচয়</span>
            <select value={profile.role} onChange={(e) => update("role", e.target.value)} style={fieldStyle}>
              <option value="farmer">কৃষক</option>
              <option value="extension">কৃষি সম্প্রসারণকর্মী</option>
              <option value="student">শিক্ষার্থী</option>
              <option value="researcher">গবেষক</option>
              <option value="other">অন্যান্য</option>
            </select>
          </label>
          <label>
            <span style={labelStyle}>জেলা</span>
            <input
              autoComplete="address-level1"
              value={profile.district}
              onChange={(e) => update("district", e.target.value)}
              placeholder="যেমন: কুড়িগ্রাম"
              style={fieldStyle}
            />
          </label>
          <label>
            <span style={labelStyle}>মোবাইল নম্বর (ঐচ্ছিক)</span>
            <input
              type="tel"
              autoComplete="tel"
              value={profile.phone}
              onChange={(e) => update("phone", e.target.value)}
              placeholder="01XXXXXXXXX"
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
              {saving ? "সংরক্ষণ হচ্ছে…" : "সংরক্ষণ ও সমন্বয় করুন"}
            </button>
            <span style={{ fontSize: 11, color: C?.textMuted || "#64748b" }}>
              পরিবর্তনগুলো আপনার যুক্ত ডিভাইসগুলোতেও হালনাগাদ হবে।
            </span>
          </div>
        )}
        {!linked && (
          <p style={{ fontSize: 11, color: C?.textMuted || "#64748b", marginTop: 12 }}>
            এই তথ্য সংরক্ষণ বা প্রোফাইল তৈরি না করেও রোগ শনাক্তকরণ ব্যবহার করতে পারবেন।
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
          আপনার প্রোফাইলে সুনির্দিষ্ট GPS অবস্থান সংরক্ষণ করা হয় না। কোনো সুবিধার জন্য প্রয়োজন হলেই শুধু অবস্থানের
          অনুমতি চাওয়া হয়।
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
            আমার কেসসমূহ →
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
