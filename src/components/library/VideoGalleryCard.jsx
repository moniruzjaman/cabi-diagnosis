// VideoGalleryCard — video card for library video gallery
// Extracted from App.jsx (UI/UX Enhancement Plan refactor)

import React from "react";
import { lightThemeFull } from "../../data/themes.js";

/**
 * @param {Object} props
 * @param {Object} props.video - Video object { id, title, desc, emoji, size }
 * @param {Function} props.onPlay - Play callback
 * @param {Object} [props.C=lightThemeFull] - Theme tokens
 */
export default function VideoGalleryCard({ video, onPlay, C = lightThemeFull }) {
  return (
    <div
      onClick={() => onPlay(video)}
      style={{
        display: "flex",
        gap: 14,
        alignItems: "center",
        padding: "14px 16px",
        background: C.bgCard,
        border: `1px solid ${C.border}`,
        borderRadius: 18,
        cursor: "pointer",
        transition: "all 0.2s ease",
        boxShadow: C.shadow,
      }}
      className="video-card"
    >
      <div
        style={{
          width: 52,
          height: 52,
          borderRadius: 14,
          background: "linear-gradient(135deg," + C.primaryLight + "," + C.primary + ")",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: 24,
          flexShrink: 0,
        }}
      >
        {video.emoji}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div
          style={{
            fontWeight: 700,
            fontSize: 14,
            color: C.text,
            lineHeight: 1.3,
            marginBottom: 3,
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          {video.title}
        </div>
        <div
          style={{
            fontSize: 11.5,
            color: C.textMuted,
            lineHeight: 1.5,
            display: "-webkit-box",
            WebkitLineClamp: 1,
            WebkitBoxOrient: "vertical",
            overflow: "hidden",
          }}
        >
          {video.desc}
        </div>
        <div style={{ fontSize: 10, color: C.textLight, marginTop: 3 }}>📦 {video.size}</div>
      </div>
      <div
        style={{
          width: 36,
          height: 36,
          borderRadius: 50,
          background: "linear-gradient(135deg," + C.accent + "," + C.accentDark + ")",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
          boxShadow: "0 4px 12px rgba(245,158,11,0.3)",
        }}
      >
        <span style={{ color: "#fff", fontSize: 14, marginLeft: 2 }}>▶</span>
      </div>
    </div>
  );
}