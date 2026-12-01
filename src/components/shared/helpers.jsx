// Shared helper functions extracted from App.jsx
// Used by multiple extracted components

import { lightThemeFull } from "../../data/themes.js";

/** Format seconds as MM:SS */
export function formatTime(seconds) {
  if (!Number.isFinite(seconds)) return "00:00";
  const mm = Math.floor(seconds / 60)
    .toString()
    .padStart(2, "0");
  const ss = Math.floor(seconds % 60)
    .toString()
    .padStart(2, "0");
  return `${mm}:${ss}`;
}

/** Current season label for Bangladesh */
export function getCurrentSeason() {
  const month = new Date().getMonth() + 1;
  if (month >= 10 || month <= 3) return "রবি মৌসুম / Rabi Season (Oct–Mar)";
  return "খরিপ মৌসুম / Kharif Season (Apr–Sep)";
}

/** District matching helper */
export function findDistrictMatch(...values) {
  const checks = values
    .flat()
    .filter(Boolean)
    .map((v) => String(v).toLowerCase());
  // DISTRICTS would need to be imported from cropRegistry or passed in
  // For now, return empty - components should pass district list
  return "";
}

/** Google Drive URL helpers */
export function extractDriveId(url) {
  if (!url) return "";
  const match = String(url).match(/\/d\/([^/]+)/);
  return match?.[1] || url;
}
export function toDrivePreviewUrl(id) {
  return `https://drive.google.com/file/d/${extractDriveId(id)}/preview`;
}
export function toDriveDownloadUrl(id) {
  return `https://drive.google.com/uc?export=download&id=${extractDriveId(id)}`;
}
export function toDriveViewUrl(id) {
  return `https://drive.google.com/file/d/${extractDriveId(id)}/view`;
}

/** Simplify technical terms for farmer-friendly display */
export function simplifyFarmerText(text) {
  if (!text) return "";
  return text
    .replace(/Abiotic vs Biotic/gi, "সমস্যার উৎস")
    .replace(/Abiotic/gi, "পরিবেশ/খাবারের ঘাটতিজনিত")
    .replace(/Biotic/gi, "পোকা/রোগজীবাণুজনিত")
    .replace(/Exclusion/gi, "কি কি বাদ গেল")
    .replace(/Host/gi, "গাছের অবস্থা")
    .replace(/Pathogen/gi, "রোগ/পোকার চাপ")
    .replace(/Environment/gi, "আবহাওয়া ও মাঠের অবস্থা")
    .replace(/Confidence level/gi, "কতটা নিশ্চিত")
    .replace(/High/gi, "উচ্চ")
    .replace(/Medium/gi, "মাঝারি")
    .replace(/Low/gi, "কম");
}

/** Friendly section titles for diagnosis results */
export const FRIENDLY_SECTION_LABELS = {
  Diagnosis: "রোগ নির্ণয়",
  "Immediate Action": "তৎক্ষণ কী করবেন",
  "Severity & Economic Importance": "ক্ষতির মাত্রা",
  "IPM Recommendations": "কি করবেন এখন",
  Prevention: "পরের বার কীভাবে ঠেকাবেন",
  "When to Consult DAE": "কখন কৃষি অফিসে বলবেন",
};

export function getFriendlySectionTitle(title) {
  return FRIENDLY_SECTION_LABELS[title] || title;
}

/** Weather risk assessment */
export function assessWeatherRisks(w) {
  const r = [];
  if (!w) return r;
  if (w.humidity >= 80 && w.temp >= 26 && w.temp <= 36)
    r.push({ level: "high", icon: "🔴", text: "Blast ও Sheath Blight ঝুঁকি বেশি" });
  if (w.rain24h >= 50) r.push({ level: "high", icon: "�2️⃣", text: "মাজরা পোকা ও শিকড় পচা ঝুঁকি বেশি" });
  if (w.rain24h === 0 && w.humidity < 55) r.push({ level: "medium", icon: "🟡", text: "মাইট ও থ্রিপস ঝুঁকি (শুষ্ক)" });
  if (w.temp < 20) r.push({ level: "medium", icon: "🟡", text: "টুংরো ভাইরাস ঝুঁকি (ঠান্ডা)" });
  if (w.humidity >= 85) r.push({ level: "high", icon: "🔴", text: "BLB ব্যাকটেরিয়াল ব্লাইট ঝুঁকি বেশি" });
  if (r.length === 0) r.push({ level: "low", icon: "🟢", text: "আবহাওয়া স্বাভাবিক — চাপ কম" });
  return r;
}

/** Spraying condition checker */
export function getSprayingCondition(w) {
  if (!w) return null;
  if (w.windSpeed > 20) return { ok: false, reason: `বাতাসের গতি বেশি (${w.windSpeed}km/h)`, until: "বাতাস কমলে" };
  if (w.rain24h > 5) return { ok: false, reason: "বৃষ্টির সম্ভাবনা", until: "বৃষ্টি থামলে" };
  if (w.temp > 38) return { ok: false, reason: "তাপমাত্রা অতিরিক্ত", until: "বিকালে" };
  if (w.uvIndex > 8) return { ok: false, reason: "UV বেশি", until: "সন্ধ্যায়" };
  return { ok: true, reason: "স্প্রে করার উপযুক্ত সময়", until: null };
}

/** Weather prompt for AI */
export function weatherPromptText(w, loc) {
  if (!w) return "";
  return `REAL-TIME WEATHER:\nLocation:${loc || "Bangladesh"}\nTemp:${w.temp}°C | Humidity:${w.humidity}% | Rain24h:${w.rain24h}mm | Wind:${w.windSpeed}km/h | UV:${w.uvIndex}\nRisks:${assessWeatherRisks(
    w,
  )
    .map((x) => x.text)
    .join("; ")}\nFactor this into diagnosis.`;
}

/** Markdown-like token renderer */
export function renderTokens(text, C = lightThemeFull) {
  return text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g).map((p, i) => {
    if (p.startsWith("**") && p.endsWith("**"))
      return (
        <strong key={i} style={{ color: C.primaryDark }}>
          {p.slice(2, -2)}
        </strong>
      );
    if (p.startsWith("*") && p.endsWith("*"))
      return (
        <em key={i} style={{ color: C.warning }}>
          {p.slice(1, -1)}
        </em>
      );
    if (p.startsWith("`") && p.endsWith("`"))
      return (
        <code
          key={i}
          style={{ background: C.bgMuted, borderRadius: 4, padding: "1px 6px", fontSize: 12, color: C.primary }}
        >
          {p.slice(1, -1)}
        </code>
      );
    return p;
  });
}

/** Inline markdown renderer */
export function renderInline(text, C = lightThemeFull) {
  return text.split("\n").map((line, li) => {
    if (/^#{1,4}\s/.test(line)) {
      const t = line.replace(/^#{1,4}\s/, "");
      return (
        <div key={li} style={{ fontWeight: 700, color: C.primaryDark, fontSize: 14, marginTop: 10, marginBottom: 4 }}>
          {renderTokens(t, C)}
        </div>
      );
    }
    if (/^[-•*]\s/.test(line))
      return (
        <div key={li} style={{ display: "flex", gap: 8, marginTop: 4 }}>
          <span style={{ color: C.primary, flexShrink: 0 }}>▸</span>
          <span>{renderTokens(line.replace(/^[-•*]\s/, ""), C)}</span>
        </div>
      );
    if (line.trim() === "") return <div key={li} style={{ height: 8 }} />;
    return (
      <div key={li} style={{ marginTop: 3 }}>
        {renderTokens(line, C)}
      </div>
    );
  });
}

/** Section metadata for diagnosis results */
export function getSectionMeta() {
  return {
    Diagnosis: { icon: "🧾", color: "#046A1A", bg: "#f0fdf4", border: "#86efac" },
    "Immediate Action": { icon: "⚡", color: "#dc2626", bg: "#fef2f2", border: "#fca5a5" },
    "Severity & Economic Importance": { icon: "📊", color: "#d97706", bg: "#fffbeb", border: "#fcd34d" },
    "IPM Recommendations": { icon: "🛡️", color: "#2563eb", bg: "#eff6ff", border: "#93c5fd" },
    Prevention: { icon: "🌱", color: "#16a34a", bg: "#f0fdf4", border: "#86efac" },
    "When to Consult DAE": { icon: "🏢", color: "#6b7280", bg: "#f9fafb", border: "#d1d5db" },
    Exclusion: { icon: "🚫", color: "#991b1b", bg: "#fef2f2", border: "#fca5a5" },
    Host: { icon: "🌿", color: "#047857", bg: "#ecfdf5", border: "#6ee7b7" },
    Pathogen: { icon: "🦠", color: "#7c2d12", bg: "#fef3e2", border: "#fdba74" },
    Environment: { icon: "🌤️", color: "#1e40af", bg: "#eff6ff", border: "#93c5fd" },
    "Confidence level": { icon: "🎯", color: "#7c3aed", bg: "#faf5ff", border: "#c4b5fd" },
    default: { icon: "📄", color: "#374151", bg: "#f9fafb", border: "#d1d5db" },
  };
}

export function getMeta(title, C = lightThemeFull) {
  const meta = getSectionMeta();
  for (const [k, v] of Object.entries(meta)) if ((title || "").includes(k)) return v;
  return { icon: "📄", color: C.text, bg: C.bgMuted, border: C.border };
}

/** Crop guessing from text */
export function guessCropFromText(text, QUICK_CROPS = [], CROPS = {}) {
  const source = (text || "").toLowerCase();
  const known = [
    "Rice / ধান",
    "Potato / আলু",
    "Tomato / টমেটো",
    "Brinjal / বেগুন",
    "Mustard / সরিষা",
    "Jute / পাট",
    "Mango / আম",
    "Banana / কলা",
    "Wheat / গম",
    "Maize / ভুট্টা",
    "Chilli / মরিচ",
    "Onion / পেঁয়াজ",
    "Garlic / রসুন",
    "Cabbage / বাঁধাকপি",
    "Cauliflower / ফুলকপি",
    "Okra / ঢেঁড়স",
    "Pumpkin / কুমড়া",
    "Papaya / পেঁপে",
    "Guava / পেয়ারা",
  ];
  const fromData = [...QUICK_CROPS.map((c) => `${c.en} / ${c.label}`), ...Object.values(CROPS).flat()];
  for (const crop of [...new Set([...known, ...fromData])]) {
    const parts = crop
      .split("/")
      .map((p) => p.trim().toLowerCase())
      .filter(Boolean);
    if (parts.some((part) => part.length > 1 && source.includes(part))) return crop;
  }
  return "";
}

/** Extract key highlights from diagnosis result text */
export function extractResultHighlights(text) {
  const body = simplifyFarmerText(text || "");
  const find = (patterns) => {
    for (const pattern of patterns) {
      const match = body.match(pattern);
      if (match?.[1]) return match[1].trim();
    }
    return "";
  };
  return [
    {
      icon: "🧾",
      label: "সমস্যা",
      value: find([/\*\*প্রাথমিক সন্দেহ:\*\*\s*([^\n]+)/, /\*\*Primary suspect:\*\*\s*([^\n]+)/]),
    },
    {
      icon: "📍",
      label: "ধরন",
      value: find([/\*\*অ্যাবায়োটিক নাকি বায়োটিক:\*\*\s*([^\n]+)/, /\*\*Abiotic vs Biotic:\*\*\s*([^\n]+)/]),
    },
    {
      icon: "📊",
      label: "নিশ্চয়তা",
      value: find([/\*\*আস্থার মাত্রা:\*\*\s*([^\n]+)/, /\*\*Confidence level:\*\*\s*([^\n]+)/]),
    },
    {
      icon: "⚠️",
      label: "ক্ষতি",
      value: find([/\*\*ক্ষয়ক্ষতির মাত্রা:\*\*\s*([^\n]+)/, /\*\*Damage level:\*\*\s*([^\n]+)/]),
    },
  ].filter((item) => item.value);
}

/** Parse diagnosis result text into sections */
export function parseIntoSections(text) {
  if (!text) return [];
  const lines = text.split("\n"),
    sections = [];
  let current = null;
  for (const line of lines) {
    const h = line.match(/^#{1,2}\s+(.+)/);
    if (h) {
      if (current) sections.push(current);
      current = { title: h[1].replace(/^\d+\.\s*/, ""), body: [] };
    } else if (current) current.body.push(line);
  }
  if (current) sections.push(current);
  if (sections.length === 0) return [{ title: null, body: text.split("\n") }];
  return sections;
}