// QuickCropRow — horizontal crop selector for diagnosis
// Extracted from App.jsx (UI/UX Enhancement Plan refactor)

import React from "react";
import { lightThemeFull } from "../../data/themes.js";

/** @type {Array<{id:string,en:string,label:string,emoji:string,color:string}>} */
const QUICK_CROPS_DEFAULT = [
  { id: "rice", en: "Rice", label: "ধান", emoji: "🌾", color: "#16a34a" },
  { id: "potato", en: "Potato", label: "আলু", emoji: "🥔", color: "#f59e0b" },
  { id: "tomato", en: "Tomato", label: "টমেটো", emoji: "🍅", color: "#dc2626" },
  { id: "brinjal", en: "Brinjal", label: "বেগুন", emoji: "🍆", color: "#7c3aed" },
  { id: "mustard", en: "Mustard", label: "সরিষা", emoji: "🌼", color: "#eab308" },
  { id: "jute", en: "Jute", label: "পাট", emoji: "🌿", color: "#65a30d" },
  { id: "mango", en: "Mango", label: "আম", emoji: "🥭", color: "#f97316" },
  { id: "banana", en: "Banana", label: "কলা", emoji: "🍌", color: "#eab308" },
  { id: "wheat", en: "Wheat", label: "গম", emoji: "🌾", color: "#a3e635" },
  { id: "maize", en: "Maize", label: "ভুট্টা", emoji: "🌽", color: "#f59e0b" },
  { id: "chilli", en: "Chilli", label: "মরিচ", emoji: "🌶️", color: "#ef4444" },
  { id: "onion", en: "Onion", label: "পেঁয়াজ", emoji: "🧅", color: "#f59e0b" },
  { id: "garlic", en: "Garlic", label: "রসুন", emoji: "🧄", color: "#a8a29e" },
  { id: "cabbage", en: "Cabbage", label: "বাঁধাকপি", emoji: "🥬", color: "#16a34a" },
  { id: "cauliflower", en: "Cauliflower", label: "ফুলকপি", emoji: "🥦", color: "#22c55e" },
  { id: "okra", en: "Okra", label: "ঢেঁড়স", emoji: "🫛", color: "#84cc16" },
  { id: "pumpkin", en: "Pumpkin", label: "কুমড়া", emoji: "🎃", color: "#f97316" },
  { id: "papaya", en: "Papaya", label: "পেঁপে", emoji: "🍈", color: "#eab308" },
  { id: "guava", en: "Guava", label: "পেয়ারা", emoji: "🍐", color: "#16a34a" },
];

/**
 * @param {Object} props
 * @param {Function} props.onSelect - Callback when crop selected
 * @param {string} props.selected - Currently selected crop
 * @param {Array} [props.crops=QUICK_CROPS_DEFAULT] - Crop list
 * @param {Object} [props.C=lightThemeFull] - Theme tokens
 */
export default function QuickCropRow({ onSelect, selected, crops = QUICK_CROPS_DEFAULT, C = lightThemeFull }) {
  return (
    <div style={{ display: "flex", gap: 8, overflowX: "auto", paddingBottom: 6, scrollbarWidth: "none" }}>
      {crops.map((crop) => {
        const active = (selected || "").includes(crop.en);
        return (
          <button
            key={crop.id}
            onClick={() => onSelect(crop.en + " / " + crop.label)}
            style={{
              flexShrink: 0,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 4,
              background: "none",
              border: "none",
              cursor: "pointer",
              padding: "2px 4px",
            }}
          >
            <div
              style={{
                width: 54,
                height: 54,
                borderRadius: "50%",
                border: `2.5px solid ${active ? crop.color : C.border}`,
                background: active ? crop.color + "18" : C.bgCard,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 24,
                transition: "all .2s",
                boxShadow: active ? `0 0 0 3px ${crop.color}33` : "none",
              }}
            >
              {crop.emoji}
            </div>
            <span
              style={{
                fontSize: 10,
                color: active ? C.primaryDark : C.textMuted,
                fontWeight: active ? 700 : 400,
                whiteSpace: "nowrap",
              }}
            >
              {crop.label}
            </span>
          </button>
        );
      })}
      <button
        onClick={() => onSelect("__more__")}
        style={{
          flexShrink: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 4,
          background: "none",
          border: "none",
          cursor: "pointer",
          padding: "2px 4px",
        }}
      >
        <div
          style={{
            width: 54,
            height: 54,
            borderRadius: "50%",
            border: `2px dashed ${C.border}`,
            background: C.bgMuted,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 20,
          }}
        >
          ➕
        </div>
        <span style={{ fontSize: 10, color: C.textMuted, whiteSpace: "nowrap" }}>আরও</span>
      </button>
    </div>
  );
}