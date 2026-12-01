// InfoRow — icon + label + value row for weather/crop info
// Extracted from App.jsx (UI/UX Enhancement Plan refactor)

import React from "react";
import { lightThemeFull } from "../../data/themes.js";

/**
 * @param {Object} props
 * @param {string} props.icon - Emoji/icon
 * @param {string} props.label - Label text
 * @param {string} props.val - Value text
 * @param {Object} [props.C=lightThemeFull] - Theme tokens
 */
export default function InfoRow({ icon, label, val, C = lightThemeFull }) {
  if (!val) return null;
  return (
    <div style={{ display: "flex", gap: 10, padding: "8px 0", borderBottom: `1px solid ${C.border}` }}>
      <span style={{ fontSize: 16, flexShrink: 0, marginTop: 1 }}>{icon}</span>
      <div style={{ flex: 1 }}>
        <div
          style={{
            fontSize: 10,
            color: C.textMuted,
            fontWeight: 600,
            textTransform: "uppercase",
            letterSpacing: 0.5,
            marginBottom: 2,
          }}
        >
          {label}
        </div>
        <div style={{ fontSize: 13, color: C.text, lineHeight: 1.5 }}>{val}</div>
      </div>
    </div>
  );
}