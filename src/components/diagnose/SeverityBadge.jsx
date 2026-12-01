// SeverityBadge — severity indicator for diagnosis results
// Extracted from App.jsx (UI/UX Enhancement Plan refactor)
// Note: Different from ui/SeverityBadge.jsx which is for case management

import React from "react";
import { lightThemeFull } from "../../data/themes.js";

/**
 * @param {Object} props
 * @param {string} props.severity - Severity level (severe/high/moderate/medium/low/mild)
 * @param {string} props.cause - Cause type (fungal/bacterial/viral/insect/nutrient)
 * @param {string} props.affectedArea - Affected area description
 * @param {Object} [props.C=lightThemeFull] - Theme tokens
 */
export default function SeverityBadge({ severity, cause, affectedArea, C = lightThemeFull }) {
  // Auto-fill severity from diagnosis data or affected area
  const autoLevel = ((sev) => {
    if (sev === "severe" || sev === "high")
      return { label: "মারাত্মক", icon: "🔴", bg: C.bgDanger, border: C.borderDanger, color: C.danger };
    if (sev === "moderate" || sev === "medium")
      return { label: "মাঝারি", icon: "🟡", bg: C.bgWarning, border: C.borderWarning, color: C.warning };
    if (sev === "low" || sev === "mild")
      return { label: "সামান্য", icon: "🟢", bg: C.bgSuccess, border: C.borderSuccess, color: C.success };
    // Infer from affected area chip
    if (affectedArea) {
      const a = affectedArea.toLowerCase();
      if (a.includes("৭৫%") || a.includes("সমস্ত"))
        return { label: "মারাত্মক", icon: "🔴", bg: C.bgDanger, border: C.borderDanger, color: C.danger };
      if (a.includes("৫০%") || a.includes("অর্ধেক"))
        return { label: "মাঝারি", icon: "🟡", bg: C.bgWarning, border: C.borderWarning, color: C.warning };
      return { label: "সামান্য", icon: "🟢", bg: C.bgSuccess, border: C.borderSuccess, color: C.success };
    }
    return { label: "অজানা", icon: "⚪", bg: C.bgMuted, border: C.border, color: C.textMuted };
  })(severity);
  const causeLabel = ((c) => {
    if (!c) return "";
    const cl = c.toLowerCase();
    if (cl.includes("fungal") || cl.includes("ছত্রাক")) return "ছত্রাকজনিত";
    if (cl.includes("bacterial") || cl.includes("ব্যাকটেরিয়া")) return "ব্যাকটেরিয়াজনিত";
    if (cl.includes("viral") || cl.includes("ভাইরাস")) return "ভাইরাসজনিত";
    if (cl.includes("insect") || cl.includes("পোকা")) return "পোকাজনিত";
    if (cl.includes("nutrient") || cl.includes("পুষ্টি")) return "পুষ্টিজনিত";
    return c;
  })(cause);
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 10,
        padding: "11px 14px",
        background: autoLevel.bg,
        border: `1px solid ${autoLevel.border}`,
        borderRadius: 12,
        marginTop: 10,
      }}
    >
      <span style={{ fontSize: 18 }}>{autoLevel.icon}</span>
      <div style={{ flex: 1 }}>
        <div style={{ fontWeight: 700, fontSize: 13, color: autoLevel.color }}>তীব্রতা: {autoLevel.label}</div>
        {causeLabel && <div style={{ fontSize: 11, color: C.textMuted, marginTop: 2 }}>কারণ: {causeLabel}</div>}
      </div>
    </div>
  );
}