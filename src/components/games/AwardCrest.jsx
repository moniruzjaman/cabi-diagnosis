// AwardCrest — game achievement badge
// Extracted from App.jsx (UI/UX Enhancement Plan refactor)

import React, { useState, useEffect } from "react";
import { lightThemeFull } from "../../data/themes.js";

/**
 * @param {Object} props
 * @param {Object} props.game - Game object { id }
 * @param {Object} [props.C=lightThemeFull] - Theme tokens
 */
export default function AwardCrest({ game, C = lightThemeFull }) {
  const STORAGE_KEY = `game-${game.id}-high`;
  const [highScore, setHighScore] = useState(() => {
    try {
      return Number(localStorage.getItem(STORAGE_KEY)) || 0;
    } catch {
      return 0;
    }
  });

  // Listen for storage changes (when game ends and saves new high score)
  useEffect(() => {
    const interval = setInterval(() => {
      try {
        const fresh = Number(localStorage.getItem(STORAGE_KEY)) || 0;
        if (fresh !== highScore) setHighScore(fresh);
      } catch {}
    }, 1000);
    return () => clearInterval(interval);
  }, [highScore, STORAGE_KEY]);

  const getTier = (score) => {
    if (score >= 80)
      return {
        label: " platinum",
        emoji: "💎",
        color: "#8b5cf6",
        bg: "linear-gradient(135deg,#1e1b4b,#4c1d95)",
        border: "#7c3aed",
      };
    if (score >= 60)
      return {
        label: " gold",
        emoji: "🏆",
        color: "#f59e0b",
        bg: "linear-gradient(135deg,#78350f,#d97706)",
        border: "#fbbf24",
      };
    if (score >= 40)
      return {
        label: " silver",
        emoji: "🥈",
        color: "#6b7280",
        bg: "linear-gradient(135deg,#1f2937,#4b5563)",
        border: "#9ca3af",
      };
    if (score >= 20)
      return {
        label: " bronze",
        emoji: "🥉",
        color: "#ea580c",
        bg: "linear-gradient(135deg,#7c2d12,#c2410c)",
        border: "#fb923c",
      };
    return {
      label: "",
      emoji: "🏅",
      color: "#9ca3af",
      bg: "linear-gradient(135deg,#f3f4f6,#d1d5db)",
      border: "#e5e7eb",
    };
  };

  const tier = getTier(highScore);
  const hasPlayed = highScore > 0;

  return (
    <div
      style={{
        width: 48,
        height: 48,
        borderRadius: "50%",
        flexShrink: 0,
        position: "relative",
        background: hasPlayed ? tier.bg : "linear-gradient(135deg,#f3f4f6,#e5e7eb)",
        border: `2.5px solid ${hasPlayed ? tier.border : "#d1d5db"}`,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: hasPlayed ? 18 : 16,
        boxShadow: hasPlayed ? `0 0 12px ${tier.color}44` : "none",
        transition: "all .3s ease",
      }}
    >
      <span>{hasPlayed ? tier.emoji : "🎮"}</span>
      {hasPlayed && (
        <div
          style={{
            position: "absolute",
            bottom: -4,
            right: -4,
            background: tier.color,
            color: "#fff",
            borderRadius: 8,
            fontSize: 8,
            fontWeight: 800,
            padding: "1px 4px",
            lineHeight: 1.2,
            boxShadow: "0 1px 4px rgba(0,0,0,0.2)",
            minWidth: 16,
            textAlign: "center",
          }}
        >
          {highScore}
        </div>
      )}
    </div>
  );
}