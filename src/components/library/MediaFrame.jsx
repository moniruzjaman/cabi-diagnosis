// MediaFrame — iframe wrapper for Google Drive media
// Extracted from App.jsx (UI/UX Enhancement Plan refactor)

import React from "react";
import { lightThemeFull } from "../../data/themes.js";

/**
 * @param {Object} props
 * @param {string} props.title - Media title
 * @param {string} props.src - iframe source URL
 * @param {number} [props.height=520] - iframe height
 * @param {Object} [props.C=lightThemeFull] - Theme tokens
 */
export default function MediaFrame({ title, src, height = 520, C = lightThemeFull }) {
  return (
    <div
      style={{
        background: C.bgCard,
        border: `1px solid ${C.border}`,
        borderRadius: 24,
        padding: 12,
        boxShadow: C.shadow,
      }}
    >
      <div className="ud-headline" style={{ fontWeight: 800, fontSize: 14, color: C.primaryDark, marginBottom: 10 }}>
        {title}
      </div>
      <iframe
        src={src}
        title={title}
        style={{ width: "100%", height, border: "none", borderRadius: 18, background: "#f8fafc" }}
        allow="autoplay"
      />
    </div>
  );
}