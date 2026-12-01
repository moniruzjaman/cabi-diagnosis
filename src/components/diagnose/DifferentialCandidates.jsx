// DifferentialCandidates — differential diagnosis display
// Extracted from App.jsx (UI/UX Enhancement Plan refactor)

import React from "react";
import { lightThemeFull } from "../../data/themes.js";

/**
 * @param {Object} props
 * @param {Array} props.candidates - Candidate diagnoses array
 * @param {Object} [props.C=lightThemeFull] - Theme tokens
 */
export default function DifferentialCandidates({ candidates, C = lightThemeFull }) {
  if (!candidates || candidates.length === 0) return null;
  const causeIcon = (t) => {
    const cl = (t || "").toLowerCase();
    if (cl.includes("fungal")) return "🍄";
    if (cl.includes("bacteria")) return "🦠";
    if (cl.includes("viral") || cl.includes("virus")) return "🔬";
    if (cl.includes("insect")) return "🐛";
    if (cl.includes("mite")) return "🕷️";
    if (cl.includes("nutrient")) return "🌿";
    return "❓";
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
        <span style={{ fontSize: 16 }}>🎯</span>
        <div style={{ fontWeight: 800, fontSize: 13, color: C.primaryDark }}>ডিফারেনশিয়াল ডায়াগনোসিস</div>
        <span style={{ fontSize: 10, color: C.textLight, marginLeft: "auto" }}>সম্ভাবনার ক্রমানুযায়ী</span>
      </div>
      {candidates.slice(0, 3).map((c2, i) => {
        const pct = Math.min(100, Math.max(0, c2.confidence_pct || 0));
        const barColor = i === 0 ? C.success : i === 1 ? C.warning : C.textLight;
        return (
          <div
            key={i}
            style={{
              marginBottom: i < candidates.length - 1 ? 10 : 0,
              paddingBottom: i < candidates.length - 1 ? 10 : 0,
              borderBottom: i < candidates.length - 1 ? `1px solid ${C.border}` : "none",
            }}
          >
            <div style={{ display: "flex", alignItems: "flex-start", gap: 8, marginBottom: 4 }}>
              <div
                style={{
                  width: 22,
                  height: 22,
                  borderRadius: "50%",
                  background: i === 0 ? C.primary : C.bgMuted,
                  color: i === 0 ? "#fff" : C.textMuted,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 11,
                  fontWeight: 800,
                  flexShrink: 0,
                }}
              >
                {i + 1}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                  <span style={{ fontSize: 13, fontWeight: i === 0 ? 800 : 600, color: C.text }}>
                    {c2.name_bn || c2.name_en}
                  </span>
                  {c2.name_en && c2.name_bn && (
                    <span style={{ fontSize: 10, color: C.textMuted, fontStyle: "italic" }}>{c2.name_en}</span>
                  )}
                  {c2.scientific_name && c2.scientific_name !== "N/A" && (
                    <span style={{ fontSize: 9, color: C.textLight, fontStyle: "italic" }}>{c2.scientific_name}</span>
                  )}
                </div>
                {c2.key_feature && (
                  <div style={{ fontSize: 10, color: C.textMuted, marginTop: 2, lineHeight: 1.4 }}>
                    {c2.key_feature}
                  </div>
                )}
              </div>
              <div style={{ flexShrink: 0, textAlign: "right" }}>
                <div style={{ fontSize: 14, fontWeight: 800, color: barColor }}>{pct}%</div>
              </div>
            </div>
            <div style={{ height: 6, borderRadius: 3, background: C.bgMuted, overflow: "hidden", marginLeft: 30 }}>
              <div
                style={{
                  height: "100%",
                  width: `${pct}%`,
                  background: barColor,
                  borderRadius: 3,
                  transition: "width .6s ease",
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}