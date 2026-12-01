// UrgencyBanner — urgency indicator for diagnosis results
// Extracted from App.jsx (UI/UX Enhancement Plan refactor)

import React from "react";
import { lightThemeFull } from "../../data/themes.js";

const URGENCY_ACTION_BN = {
  immediate: "আজই ব্যবস্থা নিন — প্রথমে নিরাপদ (সবুজ তালিকা) ব্যবস্থা; প্রয়োজনে নিবন্ধিত পণ্য, নিরাপত্তা মেনে।",
  within_3_days: "৩ দিনের মধ্যে ব্যবস্থা নিন এবং কেস হিসেবে সংরক্ষণ করে প্রতিদিন পর্যবেক্ষণ করুন।",
  within_week: "এই সপ্তাহে মাঠ পর্যবেক্ষণ করুন; লক্ষণ বাড়লে নিরাপদ ব্যবস্থা থেকে শুরু করুন।",
  monitor: "এখনই ব্যবস্থার দরকার নেই — নিয়মিত পর্যবেক্ষণ চালিয়ে যান এবং পরিবর্তন খেয়াল করুন।",
};
const URGENCY_TONES = { immediate: "danger", within_3_days: "warning", within_week: "warning", monitor: "success" };

/**
 * @param {Object} props
 * @param {string} props.urgency - Urgency level (immediate/within_3_days/within_week/monitor)
 * @param {boolean} props.actionRequired - Whether action is required
 * @param {boolean} props.etlExceeded - Whether ETL is exceeded
 * @param {Object} [props.C=lightThemeFull] - Theme tokens
 */
export default function UrgencyBanner({ urgency, actionRequired, etlExceeded, C = lightThemeFull }) {
  const cfg = {
    immediate: {
      bg: "#fef2f2",
      border: "#fca5a5",
      text: "#991b1b",
      icon: "🚨",
      label: "এখনই ব্যবস্থা নিন",
      sub: "তাৎক্ষণিক হস্তক্ষেপ প্রয়োজন",
    },
    within_3_days: {
      bg: "#fff7ed",
      border: "#fdba74",
      text: "#9a3412",
      icon: "⚠️",
      label: "৩ দিনের মধ্যে ব্যবস্থা নিন",
      sub: "দ্রুত সাড়া দিন",
    },
    within_week: {
      bg: "#fefce8",
      border: "#fde047",
      text: "#854d0e",
      icon: "📋",
      label: "এক সপ্তাহের মধ্যে ব্যবস্থা নিন",
      sub: "নজর রাখুন",
    },
    monitor: {
      bg: "#f0fdf4",
      border: "#86efac",
      text: "#14532d",
      icon: "👁️",
      label: "পর্যবেক্ষণ করুন",
      sub: "এখনই ব্যবস্থার দরকার নেই",
    },
  };
  const k = urgency || "monitor";
  const c = cfg[k] || cfg.monitor;
  return (
    <div
      style={{
        background: c.bg,
        border: `1px solid ${c.border}`,
        borderRadius: 14,
        padding: "10px 14px",
        display: "flex",
        alignItems: "center",
        gap: 12,
        marginBottom: 10,
      }}
    >
      <span style={{ fontSize: 22, flexShrink: 0 }}>{c.icon}</span>
      <div style={{ flex: 1 }}>
        <div style={{ fontWeight: 800, fontSize: 13, color: c.text }}>{c.label}</div>
        <div style={{ fontSize: 11, color: c.text, opacity: 0.8, marginTop: 1 }}>
          {c.sub}
          {etlExceeded ? " · ETL অতিক্রান্ত" : ""}
          {actionRequired ? "" : " · ETL-এর নিচে"}
        </div>
      </div>
    </div>
  );
}

export { URGENCY_ACTION_BN, URGENCY_TONES };