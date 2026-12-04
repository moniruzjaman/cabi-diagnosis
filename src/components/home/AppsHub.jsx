// AppsHub — external apps and YouTube channel section
// Extracted from App.jsx (UI/UX Enhancement Plan refactor)

import { lightThemeFull } from "../../data/themes.js";
import { DIAGNOSTIC_FIELD_GUIDE } from "../../data/ebookLinks.js";

const OTHER_APPS = [
  {
    name: "ফিল্ড গাইড ই-বুক",
    desc: "রোগনির্ণয় ফিল্ড গাইড — অফলাইন বাংলা ই-বুক",
    icon: "📖",
    url: DIAGNOSTIC_FIELD_GUIDE.url,
  },
  {
    name: "Plantix",
    desc: "AI crop disease detection",
    icon: "🌿",
    url: "https://plantix.net",
  },
  {
    name: "Fertilizer Calculator",
    desc: "বSONা হিসাব ও সার সুপারিশ",
    icon: "🧪",
    url: "https://play.google.com/store/apps/details?id=com.fertilizer",
  },
  {
    name: "Weather BD",
    desc: "বাংলাদেশের আবহাওয়া তথ্য",
    icon: "🌤️",
    url: "https://www.bmd.gov.bd",
  },
];

/**
 * @param {Object} props
 * @param {Object} [props.C=lightThemeFull] - Theme tokens
 */
export default function AppsHub({ C = lightThemeFull }) {
  const linearGradient = (a, b) => `linear-gradient(135deg,${a},${b})`;

  return (
    <div style={{ animation: "fadeIn .3s ease" }}>
      {/* YouTube Channel Section */}
      <div
        style={{
          background: linearGradient("#1a1a2e", "#16213e"),
          borderRadius: 18,
          padding: 20,
          marginBottom: 16,
          overflow: "hidden",
          position: "relative",
        }}
      >
        <div
          style={{
            position: "absolute",
            top: 0,
            right: 0,
            width: 120,
            height: 120,
            background: "radial-gradient(circle,rgba(255,0,0,0.15) 0%,transparent 70%)",
            borderRadius: "0 0 0 100%",
          }}
        />
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 14 }}>
          <div
            style={{
              width: 48,
              height: 48,
              borderRadius: 12,
              background: "linear-gradient(135deg,#ff0000,#cc0000)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 24,
              boxShadow: "0 4px 12px rgba(255,0,0,0.3)",
              flexShrink: 0,
            }}
          >
            ▶
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 800, fontSize: 16, color: "#fff", marginBottom: 2 }}>🎬 AgriWisdom BD</div>
            <div style={{ fontSize: 12, color: "rgba(255,255,255,0.7)" }}>YouTube চ্যানেল — কৃষি শেখার ভিডিও</div>
          </div>
          <a
            href="https://www.youtube.com/@AgriWisdomBd"
            target="_blank"
            rel="noreferrer"
            style={{
              flexShrink: 0,
              background: "rgba(255,255,255,0.15)",
              backdropFilter: "blur(8px)",
              border: "1px solid rgba(255,255,255,0.25)",
              borderRadius: 10,
              padding: "8px 14px",
              color: "#fff",
              textDecoration: "none",
              fontSize: 12,
              fontWeight: 700,
              display: "flex",
              alignItems: "center",
              gap: 6,
            }}
          >
            ↗ চ্যানেল খুলুন
          </a>
        </div>
        {/* Plant Detective Playlist — future playlist embed area */}
        <div style={{ background: "rgba(0,0,0,0.3)", borderRadius: 14, padding: 4, overflow: "hidden" }}>
          <iframe
            style={{ width: "100%", height: 240, border: "none", borderRadius: 12 }}
            src="https://www.youtube.com/embed?listType=user_uploads&list=AgriWisdomBd"
            title="AgriWisdom BD ভিডিও"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            marginTop: 10,
            paddingTop: 10,
            borderTop: "1px solid rgba(255,255,255,0.1)",
          }}
        >
          <span style={{ fontSize: 14 }}>📹</span>
          <span style={{ fontSize: 12, color: "rgba(255,255,255,0.8)", flex: 1 }}>
            শীঘ্রই <strong style={{ color: "#fff" }}>Plant Detective</strong> প্লেইলিস্ট আসছে — রোগ নির্ণয়ের ধাপে ধাপে
            ভিডিও গাইড!
          </span>
        </div>
      </div>

      {/* Quick Info Cards */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit,minmax(140px,1fr))",
          gap: 10,
          marginBottom: 16,
        }}
      >
        <div style={{ background: C.bgSuccess, borderRadius: 14, padding: 14, textAlign: "center" }}>
          <div style={{ fontSize: 24, marginBottom: 6 }}>🔬</div>
          <div style={{ fontWeight: 700, fontSize: 12, color: C.primaryDark }}>CABI প্রোটোকল</div>
          <div style={{ fontSize: 10, color: C.textMuted, marginTop: 4 }}>৫-ধাপ নির্ণয়</div>
        </div>
        <div style={{ background: C.bgInfo, borderRadius: 14, padding: 14, textAlign: "center" }}>
          <div style={{ fontSize: 24, marginBottom: 6 }}>🎮</div>
          <div style={{ fontWeight: 700, fontSize: 12, color: "#1d4ed8" }}>গেম হাব</div>
          <div style={{ fontSize: 10, color: C.textMuted, marginTop: 4 }}>৫টি শেখার গেম</div>
        </div>
        <div style={{ background: C.bgPurple, borderRadius: 14, padding: 14, textAlign: "center" }}>
          <div style={{ fontSize: 24, marginBottom: 6 }}>📚</div>
          <div style={{ fontWeight: 700, fontSize: 12, color: "#7c3aed" }}>তথ্য ভান্ডার</div>
          <div style={{ fontSize: 10, color: C.textMuted, marginTop: 4 }}>ভিডিও, পিডিএফ, অডিও</div>
        </div>
      </div>

      {/* Apps Section */}
      <div style={{ fontWeight: 700, fontSize: 13, color: C.text, marginBottom: 10 }}>🌐 আমাদের অন্য অ্যাপ</div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 12 }}>
        {OTHER_APPS.map((app) => (
          <a
            key={app.url}
            href={app.url}
            target="_blank"
            rel="noreferrer"
            style={{
              background: C.bgCard,
              border: `1px solid ${C.border}`,
              borderRadius: 16,
              padding: 16,
              textDecoration: "none",
              boxShadow: C.shadow,
              display: "flex",
              alignItems: "center",
              gap: 12,
            }}
          >
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 12,
                background: C.bgMuted,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 22,
                flexShrink: 0,
              }}
            >
              {app.icon}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 700, fontSize: 13, color: C.primaryDark, marginBottom: 2 }}>{app.name}</div>
              <div
                style={{
                  fontSize: 11,
                  color: C.textMuted,
                  lineHeight: 1.4,
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {app.desc}
              </div>
            </div>
            <span style={{ flexShrink: 0, fontSize: 16, color: C.primary }}>↗</span>
          </a>
        ))}
      </div>
    </div>
  );
}
