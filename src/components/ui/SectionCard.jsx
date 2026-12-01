// SectionCard — collapsible card for diagnosis result sections
// Extracted from App.jsx (UI/UX Enhancement Plan refactor)

import React, { useState } from "react";
import { lightThemeFull } from "../../data/themes.js";
import { getMeta, getFriendlySectionTitle, simplifyFarmerText, renderInline } from "../shared/helpers.jsx";

/**
 * @param {Object} props
 * @param {string} props.title - Section title
 * @param {string[]} props.bodyLines - Array of body text lines
 * @param {boolean} [props.defaultOpen=true] - Initial open state
 * @param {Object} [props.C=lightThemeFull] - Theme tokens
 */
export default function SectionCard({ title, bodyLines, defaultOpen, C = lightThemeFull }) {
  const isExclusion = (title || "").includes("Exclusion") || (title || "").includes("বর্জন");
  const effectiveDefault = isExclusion ? false : defaultOpen !== false;
  const [open, setOpen] = useState(effectiveDefault);
  const meta = getMeta(title, C);
  const bodyText = simplifyFarmerText(bodyLines.join("\n").trim());
  if (!bodyText && !title) return null;

  return (
    <div
      style={{
        borderRadius: 14,
        border: `1px solid ${meta.border}`,
        marginBottom: 10,
        overflow: "hidden",
        animation: "fadeIn .3s ease",
      }}
    >
      {title && (
        <button
          onClick={() => setOpen((o) => !o)}
          style={{
            width: "100%",
            display: "flex",
            alignItems: "center",
            gap: 10,
            padding: "12px 16px",
            background: meta.bg,
            border: "none",
            cursor: "pointer",
            textAlign: "left",
          }}
        >
          <span style={{ fontSize: 19 }}>{meta.icon}</span>
          <span style={{ color: meta.color, fontWeight: 700, fontSize: 14, flex: 1 }}>
            {getFriendlySectionTitle(title)}
          </span>
          <span style={{ color: meta.color, fontSize: 13, opacity: 0.7 }}>{open ? "▲" : "▼"}</span>
        </button>
      )}
      {open && (
        <div style={{ padding: "14px 18px", background: C.bgCard, color: C.text, fontSize: 13.5, lineHeight: 1.85 }}>
          {renderInline(bodyText, C)}
        </div>
      )}
    </div>
  );
}