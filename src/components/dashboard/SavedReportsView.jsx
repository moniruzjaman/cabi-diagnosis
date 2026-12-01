// SavedReportsView — farmer's diagnosis report history
// Extracted from App.jsx (UI/UX Enhancement Plan refactor)

import React from "react";
import { lightThemeFull } from "../../data/themes.js";

/**
 * @param {Object} props
 * @param {Array} props.history - Diagnosis history
 * @param {Function} props.setHistory - Set history callback
 * @param {Object} [props.C=lightThemeFull] - Theme tokens
 */
export default function SavedReportsView({ history, setHistory, C = lightThemeFull }) {
  return (
    <div
      className="ud-editorial-shadow"
      style={{
        background: C.bgCard,
        borderRadius: 18,
        padding: 18,
        border: `1px solid ${C.border}`,
        boxShadow: C.shadowMd,
      }}
    >
      <div
        style={{
          fontSize: 11,
          color: C.primary,
          fontWeight: 700,
          letterSpacing: 0.5,
          textTransform: "uppercase",
          marginBottom: 6,
        }}
      >
        History
      </div>
      <div style={{ fontWeight: 800, fontSize: 15, color: C.primaryDark, marginBottom: 14 }}>
        📋 নির্ণয়ের ইতিহাস
      </div>
      {history.length === 0 ? (
        <div style={{ textAlign: "center", padding: "40px 0", color: C.textMuted }}>
          <div style={{ fontSize: 48, marginBottom: 12, animation: "float 2s ease-in-out infinite" }}>
            🌾
          </div>
          <div style={{ fontWeight: 700, fontSize: 15 }}>এখনো কোনো নির্ণয় নেই</div>
          <div style={{ fontSize: 12, marginTop: 4 }}>প্রথম নির্ণয় করুন!</div>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
          {[...history].reverse().map((h, i) => (
            <div
              key={i}
              style={{
                padding: "16px",
                background: C.bgMuted,
                borderRadius: 20,
                border: `1px solid ${C.border}`,
                boxShadow: "0 6px 18px rgba(0,33,9,0.05)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: 5,
                }}
              >
                <div className="ud-headline" style={{ fontWeight: 800, fontSize: 17, color: C.text }}>
                  {h.crop?.split("/")[0]?.trim()}
                </div>
                <span
                  style={{
                    background: C.badgeSuccess,
                    color: C.textSuccess,
                    borderRadius: 10,
                    padding: "2px 9px",
                    fontSize: 11,
                    fontWeight: 700,
                  }}
                >
                  সম্পন্ন
                </span>
              </div>
              <div style={{ color: C.textMuted, fontSize: 11 }}>
                📍 {h.district?.split("/")[0]?.trim() || "—"} · 📅 {h.date}
              </div>
              {h.resultPreview && (
                <div
                  style={{
                    color: C.textLight,
                    fontSize: 12,
                    marginTop: 8,
                    lineHeight: 1.6,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    display: "-webkit-box",
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: "vertical",
                  }}
                >
                  {h.resultPreview}...
                </div>
              )}
            </div>
          ))}
          <button
            onClick={() => {
              setHistory([]);
              try {
                localStorage.removeItem("ud-history");
              } catch {}
            }}
            style={{
              padding: "9px",
              borderRadius: 10,
              border: "1px solid #fecaca",
              background: C.bgDanger,
              color: C.danger,
              cursor: "pointer",
              fontSize: 12,
              fontWeight: 600,
              marginTop: 3,
            }}
          >
            🗑️ সব ইতিহাস মুছুন
          </button>
        </div>
      )}
    </div>
  );
}