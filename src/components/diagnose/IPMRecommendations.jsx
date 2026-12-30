// IPMRecommendations — IPM recommendations display
// Extracted from App.jsx (UI/UX Enhancement Plan refactor)

import { lightThemeFull } from "../../data/themes.js";

/**
 * @param {Object} props
 * @param {Array} props.recommendations - IPM recommendations array
 * @param {Object} [props.C=lightThemeFull] - Theme tokens
 */
export default function IPMRecommendations({ recommendations, C = lightThemeFull }) {
  if (!recommendations || recommendations.length === 0) return null;
  const typeCfg = {
    cultural: { icon: "🌾", label: "কৃষি ব্যবস্থাপনা", color: "#065f46", bg: "#ecfdf5", border: "#6ee7b7" },
    biological: { icon: "🌿", label: "জৈবিক নিয়ন্ত্রণ", color: "#1e40af", bg: "#eff6ff", border: "#93c5fd" },
    chemical: {
      icon: "⚗️",
      label: "রাসায়নিক (শেষ উপায় — লেবেল, PHI ও PPE যাচাই)",
      color: "#92400e",
      bg: "#fffbeb",
      border: "#fcd34d",
    },
    monitoring: { icon: "👁️", label: "পর্যবেক্ষণ", color: "#5f6672", bg: "#f9fafb", border: "#e2e5ea" },
  };
  const priorityOrder = ["cultural", "biological", "monitoring", "chemical"];
  const sorted = [...recommendations].sort((a, b) => priorityOrder.indexOf(a.type) - priorityOrder.indexOf(b.type));
  return (
    <div
      style={{
        background: C.bgCard,
        border: `1px solid ${C.border}`,
        borderRadius: 14,
        padding: 14,
        marginBottom: 10,
        boxShadow: C.shadow,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
        <span style={{ fontSize: 16 }}>🛡️</span>
        <div style={{ fontWeight: 800, fontSize: 13, color: C.primaryDark }}>সমন্বিত বালাই ব্যবস্থাপনা (IPM)</div>
      </div>
      {sorted.map((r, i) => {
        const tc = typeCfg[r.type] || typeCfg.monitoring;
        return (
          <div
            key={i}
            style={{
              display: "flex",
              gap: 10,
              padding: "8px 0",
              borderBottom: i < sorted.length - 1 ? `1px solid ${C.border}` : "none",
              alignItems: "flex-start",
            }}
          >
            <div
              style={{
                width: 28,
                height: 28,
                borderRadius: 8,
                background: tc.bg,
                border: `1px solid ${tc.border}`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 14,
                flexShrink: 0,
              }}
            >
              {tc.icon}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 2, flexWrap: "wrap" }}>
                <span
                  style={{
                    fontSize: 9,
                    fontWeight: 700,
                    padding: "1px 7px",
                    borderRadius: 999,
                    background: tc.bg,
                    border: `1px solid ${tc.border}`,
                    color: tc.color,
                  }}
                >
                  {tc.label}
                </span>
                {r.timing && <span style={{ fontSize: 9, color: C.textLight }}>⏱ {r.timing}</span>}
              </div>
              <div style={{ fontSize: 12, color: C.text, lineHeight: 1.5 }}>{r.action_bn}</div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
