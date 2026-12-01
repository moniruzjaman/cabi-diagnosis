// ExclusionGatesPanel — CABI exclusion gates display
// Extracted from App.jsx (UI/UX Enhancement Plan refactor)

import React from "react";
import { lightThemeFull } from "../../data/themes.js";

/**
 * @param {Object} props
 * @param {Object} props.gateResults - Gate results object
 * @param {Object} [props.C=lightThemeFull] - Theme tokens
 */
export default function ExclusionGatesPanel({ gateResults, C = lightThemeFull }) {
  if (!gateResults) return null;
  const gates = [
    { key: "a_insects", reasonKey: "a_reason", label: "গেট A", sub: "পোকা/মাইট", icon: "🐛" },
    { key: "b_virus", reasonKey: "b_reason", label: "গেট B", sub: "ভাইরাস", icon: "🔬" },
    { key: "c_bacteria", reasonKey: "c_reason", label: "গেট C", sub: "ব্যাকটেরিয়া", icon: "🦠" },
    { key: "d_fungi", reasonKey: "d_reason", label: "গেট D", sub: "ছত্রাক", icon: "🍄" },
  ];
  const statusCfg = {
    excluded: { icon: "✅", color: "#14532d", bg: "#f0fdf4", border: "#86efac", label: "বাদ" },
    confirmed: { icon: "🎯", color: "#1e40af", bg: "#eff6ff", border: "#bfdbfe", label: "নিশ্চিত" },
    retained: { icon: "⚠️", color: "#92400e", bg: "#fffbeb", border: "#fcd34d", label: "সন্দেহভাজন" },
    uncertain: { icon: "❓", color: "#5f6672", bg: "#f9fafb", border: "#e2e5ea", label: "অনিশ্চিত" },
  };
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
        <span style={{ fontSize: 16 }}>🔍</span>
        <div style={{ fontWeight: 800, fontSize: 13, color: C.primaryDark }}>CABI বর্জন গেট</div>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
        {gates.map((g) => {
          const status = gateResults[g.key] || "uncertain";
          const sc = statusCfg[status] || statusCfg.uncertain;
          const reason = gateResults[g.reasonKey] || "";
          return (
            <div
              key={g.key}
              style={{ background: sc.bg, border: `1px solid ${sc.border}`, borderRadius: 10, padding: "8px 10px" }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: reason ? 4 : 0 }}>
                <span style={{ fontSize: 14 }}>{g.icon}</span>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 10, fontWeight: 700, color: sc.color }}>
                    {g.label} — {g.sub}
                  </div>
                  <div style={{ fontSize: 10, color: sc.color, opacity: 0.85 }}>
                    {sc.icon} {sc.label}
                  </div>
                </div>
              </div>
              {reason && (
                <div style={{ fontSize: 9, color: sc.color, opacity: 0.75, lineHeight: 1.4, marginTop: 2 }}>
                  {reason}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}