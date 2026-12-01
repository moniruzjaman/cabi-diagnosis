// EnhancedHomeTab — home tab with stakeholder hero, weather, hub cards, learning path, recent activity
// Extracted from App.jsx (UI/UX Enhancement Plan refactor)

import { lightThemeFull } from "../../data/themes.js";
import { HeroStakeholderSection } from "../HeroStakeholderSection.jsx";
import WeatherDecisionSummary from "../WeatherDecisionSummary.jsx";
import { assessWeatherRisks, getCurrentSeason } from "../shared/helpers.jsx";

/**
 * @param {Object} props
 * @param {Function} props.setActiveTab - Tab change callback
 * @param {Array} props.history - Diagnosis history
 * @param {Object} props.weather - Weather data
 * @param {string} props.locationName - Location name
 * @param {Object} props.coords - Coordinates
 * @param {Object} [props.C=lightThemeFull] - Theme tokens
 */
export default function EnhancedHomeTab({ setActiveTab, history, weather, locationName, coords, C = lightThemeFull }) {
  const risk = weather ? assessWeatherRisks(weather)[0] : null;
  const season = getCurrentSeason();

  const hubCards = [
    {
      icon: "📅",
      title: "ফসল ক্যালেন্ডার",
      desc: "আবহাওয়া ও মূল্য",
      color: "#f59e0b",
      bg: C.bgWarning,
      tab: "calendar",
    },
    { icon: "📖", title: "CABI গাইড+গেম", desc: "শিখুন ও অনুশীলন", color: "#7c3aed", bg: C.bgPurple, tab: "learn" },
    {
      icon: "🔍",
      title: "ছবি দিয়ে নির্ণয়",
      desc: "রোগ চিহ্নিত করুন",
      color: "#dc2626",
      bg: C.bgDanger,
      tab: "diagnose",
    },
    { icon: "📚", title: "তথ্যভান্ডার", desc: "ভিডিও ও পড়ার উপকরণ", color: "#0891b2", bg: C.bgTeal, tab: "library" },
  ];

  const learningPath = [
    {
      step: "১",
      icon: "👁️",
      title: "পর্যবেক্ষণ",
      desc: "লক্ষণ ও লক্ষণ চিনুন",
      color: "#2563eb",
      bg: C.bgInfo,
      tab: "learn",
    },
    {
      step: "২",
      icon: "🔬",
      title: "বর্জন পদ্ধতি",
      desc: "কারণ সংকুচিত করুন",
      color: "#7c3aed",
      bg: C.bgPurple,
      tab: "learn",
    },
    {
      step: "৩",
      icon: "🔺",
      title: "রোগ ত্রিভুজ",
      desc: "রোগের শর্ত বুঝুন",
      color: "#d97706",
      bg: C.bgWarning,
      tab: "learn",
    },
    {
      step: "৪",
      icon: "🧪",
      title: "নিশ্চিতকরণ",
      desc: "মাঠে যাচাই করুন",
      color: "#16a34a",
      bg: C.bgSuccess,
      tab: "learn",
    },
    {
      step: "৫",
      icon: "🌿",
      title: "IPM সিদ্ধান্ত",
      desc: "ব্যবস্থাপনা পরিকল্পনা",
      color: "#0891b2",
      bg: C.bgTeal,
      tab: "library",
    },
  ];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14, animation: "fadeIn .3s ease", paddingBottom: 8 }}>
      {/* ── Stakeholder Persona Hero Section (Farmers, Extension Providers, Input Sellers) ── */}
      <HeroStakeholderSection
        setActiveTab={setActiveTab}
        C={C}
        tts={{ speak: () => {}, stop: () => {}, speaking: false, isSupported: false }}
      />

      {/* ── Local Conditions / Weather Card ──────────────────────── */}
      <div
        style={{
          background: C.bgCard,
          borderRadius: 18,
          padding: "18px 16px",
          boxShadow: C.shadow,
          border: `1px solid ${C.border}`,
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
          <div className="ud-headline" style={{ fontWeight: 800, fontSize: 16, color: C.text }}>
            🌦️ স্থানীয় অবস্থা
          </div>
          <div style={{ fontSize: 12, color: C.textLight, fontWeight: 500 }}>
            {locationName || "অবস্থান নির্ণয় হচ্ছে..."}
          </div>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10 }}>
          <div
            style={{
              textAlign: "center",
              padding: "12px 8px",
              borderRadius: 14,
              background: `linear-gradient(135deg, ${C.bgInfo}, ${C.bgBlue})`,
            }}
          >
            <div style={{ fontSize: 28, fontWeight: 800, color: "#2563eb", lineHeight: 1 }}>
              {weather ? weather.temp + "°" : "--"}
            </div>
            <div style={{ fontSize: 11, color: C.textMuted, marginTop: 4 }}>তাপমাত্রা</div>
          </div>
          <div
            style={{
              textAlign: "center",
              padding: "12px 8px",
              borderRadius: 14,
              background: `linear-gradient(135deg, ${C.bgSuccess}, ${C.bgMuted})`,
            }}
          >
            <div style={{ fontSize: 28, fontWeight: 800, color: "#16a34a", lineHeight: 1 }}>
              {weather ? weather.humidity + "%" : "--"}
            </div>
            <div style={{ fontSize: 11, color: C.textMuted, marginTop: 4 }}>আর্দ্রতা</div>
          </div>
          <div
            style={{
              textAlign: "center",
              padding: "12px 8px",
              borderRadius: 14,
              background: `linear-gradient(135deg, ${C.bgWarning}, ${C.bgMuted})`,
            }}
          >
            <div style={{ fontSize: 28, fontWeight: 800, color: "#d97706", lineHeight: 1 }}>
              {weather ? weather.rain24h + "mm" : "--"}
            </div>
            <div style={{ fontSize: 11, color: C.textMuted, marginTop: 4 }}>বৃষ্টি</div>
          </div>
        </div>
        {risk && (
          <div
            style={{
              marginTop: 12,
              padding: "10px 14px",
              borderRadius: 12,
              background: risk.level === "high" ? C.bgDanger : risk.level === "medium" ? C.bgWarning : C.bgSuccess,
              border: `1px solid ${risk.level === "high" ? C.borderDanger : risk.level === "medium" ? C.borderWarning : C.borderSuccess}`,
              fontSize: 12,
              fontWeight: 600,
              color: risk.level === "high" ? C.danger : risk.level === "medium" ? C.warning : C.success,
              display: "flex",
              alignItems: "center",
              gap: 6,
            }}
          >
            {risk.icon} {risk.text}
            <button
              onClick={() => setActiveTab("risk")}
              style={{
                marginLeft: "auto",
                background: "none",
                border: "none",
                color: "inherit",
                fontSize: 11,
                fontWeight: 700,
                cursor: "pointer",
                textDecoration: "underline",
              }}
            >
              বিস্তারিত →
            </button>
          </div>
        )}
        <div
          style={{ marginTop: 12, fontSize: 12, color: C.textLight, display: "flex", justifyContent: "space-between" }}
        >
          <span>🗓️ {season.split("/")[0].trim()}</span>
        </div>
      </div>

      {/* ── Today's Decision Summary ─────────────────────────────── */}
      <WeatherDecisionSummary C={C} coords={coords} history={history} onOpenDetail={() => setActiveTab("today")} />

      {/* ── Knowledge Hub ────────────────────────────────────────── */}
      <div>
        <div
          className="ud-headline"
          style={{ fontWeight: 800, fontSize: 17, color: C.text, marginBottom: 12, paddingLeft: 2 }}
        >
          📚 জ্ঞান কেন্দ্র
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 10 }}>
          {hubCards.map((card, i) => (
            <button
              key={card.tab}
              onClick={() => setActiveTab(card.tab)}
              style={{
                background: C.bgCard,
                border: `1px solid ${C.border}`,
                borderRadius: 18,
                padding: "18px 14px",
                textAlign: "left",
                cursor: "pointer",
                boxShadow: C.shadow,
                animation: `popIn .4s ease ${i * 0.06}s both`,
                display: "flex",
                flexDirection: "column",
                gap: 10,
                width: "100%",
                transition: "box-shadow .2s",
              }}
            >
              <div
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 13,
                  background: card.bg,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 22,
                  border: `1.5px solid ${card.color}18`,
                }}
              >
                {card.icon}
              </div>
              <div>
                <div
                  className="ud-headline"
                  style={{ fontWeight: 800, fontSize: 14.5, color: C.text, lineHeight: 1.3 }}
                >
                  {card.title}
                </div>
                <div style={{ fontSize: 11.5, color: C.textMuted, marginTop: 3, lineHeight: 1.4 }}>{card.desc}</div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* ── Learning Path ────────────────────────────────────────── */}
      <div
        style={{
          background: C.bgCard,
          borderRadius: 18,
          padding: "18px 16px",
          boxShadow: C.shadow,
          border: `1px solid ${C.border}`,
        }}
      >
        <div className="ud-headline" style={{ fontWeight: 800, fontSize: 16, color: C.text, marginBottom: 14 }}>
          🎯 শেখার পথ
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 0, position: "relative" }}>
          <div
            style={{
              position: "absolute",
              left: 18,
              top: 28,
              bottom: 28,
              width: 2.5,
              background: `linear-gradient(to bottom, ${C.primary}, ${C.primaryLight}, ${C.accent})`,
              borderRadius: 4,
            }}
          />
          {learningPath.map((item, i) => (
            <button
              key={i}
              onClick={() => setActiveTab(item.tab)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 14,
                padding: "10px 12px",
                border: "none",
                background: i % 2 === 0 ? C.bgCard : C.bgMuted,
                cursor: "pointer",
                borderRadius: 14,
                width: "100%",
                textAlign: "left",
              }}
            >
              <div
                style={{
                  position: "relative",
                  zIndex: 1,
                  width: 36,
                  height: 36,
                  borderRadius: "50%",
                  background: item.bg,
                  border: `2px solid ${item.color}`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 16,
                  flexShrink: 0,
                }}
              >
                {item.icon}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 700, fontSize: 13.5, color: C.text }}>{item.title}</div>
                <div style={{ fontSize: 11.5, color: C.textMuted }}>{item.desc}</div>
              </div>
              <span style={{ fontSize: 14, color: C.textLight }}>›</span>
            </button>
          ))}
        </div>
      </div>

      {/* ── Recent Activity ──────────────────────────────────────── */}
      {history.length > 0 && (
        <div
          style={{
            background: C.bgCard,
            borderRadius: 18,
            padding: "18px 16px",
            boxShadow: C.shadow,
            border: `1px solid ${C.border}`,
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
            <div className="ud-headline" style={{ fontWeight: 800, fontSize: 16, color: C.text }}>
              🕐 সাম্প্রতিক কার্যক্রম
            </div>
            <button
              onClick={() => setActiveTab("history")}
              style={{
                background: "none",
                border: "none",
                color: C.primary,
                fontWeight: 700,
                cursor: "pointer",
                fontSize: 12,
              }}
            >
              সব দেখুন →
            </button>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {[...history]
              .reverse()
              .slice(0, 3)
              .map((item, index) => (
                <div
                  key={index}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    padding: "12px",
                    borderRadius: 14,
                    background: C.bgMuted,
                    border: `1px solid ${C.border}`,
                  }}
                >
                  <div
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 12,
                      background: `linear-gradient(135deg, ${C.primary}18, ${C.primaryLight}18)`,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: 20,
                      flexShrink: 0,
                    }}
                  >
                    🌿
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      className="ud-headline"
                      style={{ fontWeight: 700, fontSize: 13.5, color: C.text, marginBottom: 2 }}
                    >
                      {item.crop?.split("/")[0]?.trim() || "ফসল"}
                    </div>
                    <div style={{ fontSize: 11, color: C.textMuted }}>
                      {item.district?.split("/")[0]?.trim() || "জেলা নেই"} · {item.date}
                    </div>
                  </div>
                  <span style={{ fontSize: 16, color: C.textLight }}>›</span>
                </div>
              ))}
          </div>
        </div>
      )}
    </div>
  );
}
