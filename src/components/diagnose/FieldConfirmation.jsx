// FieldConfirmation — field confirmation steps display
// Extracted from App.jsx (UI/UX Enhancement Plan refactor)

import React from "react";
import { lightThemeFull } from "../../data/themes.js";

/**
 * @param {Object} props
 * @param {Object} props.confirmation - Confirmation data { test_bn, steps_bn }
 * @param {Object} [props.C=lightThemeFull] - Theme tokens
 */
export default function FieldConfirmation({ confirmation, C = lightThemeFull }) {
  if (!confirmation || !confirmation.steps_bn || confirmation.steps_bn.length === 0) return null;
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
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
        <span style={{ fontSize: 16 }}>🔎</span>
        <div style={{ fontWeight: 800, fontSize: 13, color: C.primaryDark }}>মাঠে নিশ্চিতকরণ পদ্ধতি</div>
      </div>
      {confirmation.test_bn && (
        <div
          style={{
            fontSize: 11,
            color: C.text,
            fontWeight: 600,
            marginBottom: 6,
            background: C.bgMuted,
            padding: "6px 10px",
            borderRadius: 8,
          }}
        >
          {confirmation.test_bn}
        </div>
      )}
      {confirmation.steps_bn.map((step, i) => (
        <div key={i} style={{ display: "flex", gap: 8, padding: "5px 0", alignItems: "flex-start" }}>
          <div
            style={{
              width: 20,
              height: 20,
              borderRadius: "50%",
              background: C.primary,
              color: "#fff",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 10,
              fontWeight: 700,
              flexShrink: 0,
              marginTop: 1,
            }}
          >
            {i + 1}
          </div>
          <div style={{ fontSize: 11, color: C.text, lineHeight: 1.5, flex: 1 }}>{step}</div>
        </div>
      ))}
    </div>
  );
}