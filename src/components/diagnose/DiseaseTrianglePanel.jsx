// DiseaseTrianglePanel — disease triangle evaluation display
// Extracted from App.jsx (UI/UX Enhancement Plan refactor)

import React from "react";
import { lightThemeFull } from "../../data/themes.js";

/**
 * @param {Object} props
 * @param {Object} props.triangle - Triangle data { host_score, pathogen_score, environment_score, host_note, pathogen_note, environment_note, overall_risk }
 * @param {Object} [props.C=lightThemeFull] - Theme tokens
 */
export default function DiseaseTrianglePanel({ triangle, C = lightThemeFull }) {
  if (!triangle) return null;
  const bars = [
    {
      label: "পোষক (Host)",
      score: triangle.host_score,
      note: triangle.host_note,
      color: "#7c3aed",
      bg: "#faf5ff",
      icon: "🌱",
    },
    {
      label: "জীবাণু (Pathogen)",
      score: triangle.pathogen_score,
      note: triangle.pathogen_note,
      color: "#dc2626",
      bg: "#fef2f2",
      icon: "🦠",
    },
    {
      label: "পরিবেশ (Environment)",
      score: triangle.environment_score,
      note: triangle.environment_note,
      color: "#2563eb",
      bg: "#eff6ff",
      icon: "🌤️",
    },
  ];
  const overall =
    triangle.overall_risk ||
    (((triangle.host_score || 5) + (triangle.pathogen_score || 5) + (triangle.environment_score || 5)) / 3 >= 7
      ? "high"
      : ((triangle.host_score || 5) + (triangle.pathogen_score || 5) + (triangle.environment_score || 5)) / 3 >= 4
        ? "medium"
        : "low");
  const riskCfg = {
    high: { label: "উচ্চ ঝুঁকি", color: "#991b1b", bg: "#fef2f2" },
    medium: { label: "মাঝারি ঝুঁকি", color: "#92400e", bg: "#fffbeb" },
    low: { label: "কম ঝুঁকি", color: "#14532d", bg: "#f0fdf4" },
  };
  const rc = riskCfg[overall] || riskCfg.medium;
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
        <span style={{ fontSize: 16 }}>🔺</span>
        <div style={{ fontWeight: 800, fontSize: 13, color: C.primaryDark }}>রোগ ত্রিভুজ মূল্যায়ন</div>
        <span
          style={{
            marginLeft: "auto",
            padding: "2px 10px",
            borderRadius: 999,
            background: rc.bg,
            color: rc.color,
            fontSize: 10,
            fontWeight: 700,
          }}
        >
          {rc.label}
        </span>
      </div>
      {bars.map((b, i) => {
        const pct = Math.min(100, Math.max(0, (b.score || 5) * 10));
        return (
          <div key={i} style={{ marginBottom: i < 2 ? 10 : 0 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 3 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
                <span style={{ fontSize: 13 }}>{b.icon}</span>
                <span style={{ fontSize: 11, fontWeight: 700, color: C.text }}>{b.label}</span>
              </div>
              <span style={{ fontSize: 11, fontWeight: 700, color: b.color }}>{b.score || "?"}/10</span>
            </div>
            <div
              style={{
                height: 7,
                borderRadius: 4,
                background: C.bgMuted,
                overflow: "hidden",
                marginBottom: b.note ? 3 : 0,
              }}
            >
              <div
                style={{
                  height: "100%",
                  width: `${pct}%`,
                  background: b.color,
                  borderRadius: 4,
                  transition: "width .6s ease",
                }}
              />
            </div>
            {b.note && <div style={{ fontSize: 9.5, color: C.textMuted, lineHeight: 1.4 }}>{b.note}</div>}
          </div>
        );
      })}
    </div>
  );
}