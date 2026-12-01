// ChemicalOptions — chemical control options display
// Extracted from App.jsx (UI/UX Enhancement Plan refactor)

import React from "react";
import { lightThemeFull } from "../../data/themes.js";

/**
 * @param {Object} props
 * @param {Array} props.chemicals - Chemical options array
 * @param {Object} [props.C=lightThemeFull] - Theme tokens
 */
export default function ChemicalOptions({ chemicals, C = lightThemeFull }) {
  if (!chemicals || chemicals.length === 0) return null;
  return (
    <div
      style={{
        background: C.bgCard,
        border: `1px solid ${C.borderWarning}`,
        borderRadius: 14,
        padding: 14,
        marginBottom: 10,
        boxShadow: C.shadow,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
        <span style={{ fontSize: 16 }}>⚗️</span>
        <div style={{ fontWeight: 800, fontSize: 13, color: "#92400e" }}>রাসায়নিক বিকল্প</div>
        <span
          style={{
            marginLeft: "auto",
            fontSize: 9,
            color: "#92400e",
            background: "#fffbeb",
            border: "1px solid #fcd34d",
            padding: "2px 8px",
            borderRadius: 999,
            fontWeight: 600,
          }}
        >
          শেষ উপায় — FRAC রোটেশন মানুন
        </span>
      </div>
      <div style={{ fontSize: 10, color: C.textMuted, marginBottom: 8, lineHeight: 1.4 }}>
        ⚠️ একই FRAC গ্রুপ পরপর ব্যবহার করবেন না — প্রতিরোধ ক্ষমতা তৈরি হয়।
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        {chemicals.map((ch, i) => (
          <div
            key={i}
            style={{ background: "#fffbeb", border: "1px solid #fde68a", borderRadius: 10, padding: "8px 10px" }}
          >
            <div style={{ display: "flex", alignItems: "flex-start", gap: 8, flexWrap: "wrap" }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 700, fontSize: 12, color: C.text }}>{ch.name_bn || ch.name}</div>
                {ch.trade_name && <div style={{ fontSize: 10, color: C.textMuted }}>ব্র্যান্ড: {ch.trade_name}</div>}
                {ch.dose && <div style={{ fontSize: 10, color: C.textMuted }}>মাত্রা: {ch.dose}</div>}
              </div>
              <div style={{ textAlign: "right", flexShrink: 0 }}>
                {ch.frac_irac_group && (
                  <div
                    style={{
                      fontSize: 9,
                      fontWeight: 700,
                      padding: "2px 7px",
                      borderRadius: 999,
                      background: "#fef3c7",
                      border: "1px solid #fcd34d",
                      color: "#92400e",
                      marginBottom: 2,
                    }}
                  >
                    {ch.frac_irac_group}
                  </div>
                )}
                {ch.phi_days > 0 && (
                  <div style={{ fontSize: 9, color: "#991b1b", fontWeight: 600 }}>PHI: {ch.phi_days} দিন</div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}