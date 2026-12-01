// DiagnosisHistory — recent diagnosis history carousel
// Extracted from App.jsx (UI/UX Enhancement Plan refactor)

import React from "react";
import { lightThemeFull } from "../../data/themes.js";

/**
 * @param {Object} props
 * @param {Array} props.history - Diagnosis history array
 * @param {Function} props.onLoad - Callback when history item clicked
 * @param {Object} [props.C=lightThemeFull] - Theme tokens
 */
export default function DiagnosisHistory({ history, onLoad, C = lightThemeFull }) {
  if (history.length === 0) return null;
  return (
    <div style={{ marginBottom: 12 }}>
      <div
        style={{
          fontSize: 11,
          color: C.textMuted,
          fontWeight: 700,
          marginBottom: 7,
          textTransform: "uppercase",
          letterSpacing: 0.5,
        }}
      >
        📋 সাম্প্রতিক নির্ণয়
      </div>
      <div style={{ display: "flex", gap: 8, overflowX: "auto", paddingBottom: 4, scrollbarWidth: "none" }}>
        {[...history]
          .reverse()
          .slice(0, 4)
          .map((h, i) => (
            <button
              key={i}
              onClick={() => onLoad(h)}
              style={{
                flexShrink: 0,
                padding: "7px 12px",
                borderRadius: 20,
                border: `1px solid ${C.border}`,
                background: C.bgCard,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: 7,
                boxShadow: C.shadow,
              }}
            >
              <span style={{ fontSize: 16 }}>🌾</span>
              <div style={{ textAlign: "left" }}>
                <div style={{ fontWeight: 700, fontSize: 11, color: C.text }}>
                  {h.crop?.split("/")[0]?.trim() || "Unknown"}
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 4, color: C.textMuted, fontSize: 10 }}>
                  {h.date}
                  {h.vitPrediction && (
                    <span title={`ছবি বিশ্লেষণ: ${h.vitPrediction.diseaseBn || h.vitPrediction.disease || ""}`}>
                      🛰️
                    </span>
                  )}
                </div>
              </div>
              <span
                style={{
                  background: C.badgeSuccess,
                  color: C.textSuccess,
                  borderRadius: 10,
                  padding: "1px 7px",
                  fontSize: 9,
                  fontWeight: 700,
                }}
              >
                ✓
              </span>
            </button>
          ))}
      </div>
    </div>
  );
}