// ============================================================
// CropRegistryPicker — the full crop registry ("সব ফসল")
// ============================================================
// The wizard's step 1 starts with ten common quick-picks. This picker
// reveals the WHOLE crop registry (205 rows in 19 categories), searchable
// in Bangla or English, grouped by category.
//
// The chosen row is a registry display string ("ধান (বোরো) / Rice - Boro").
// It is handed back unresolved — the crop database resolves it, so the
// canonical id, season and variety come from the database and not from the
// label.
//
// Style: plain inline styles, theme tokens from the `C` prop (default
// lightThemeFull) — the same conventions as CauseGroupTriagePanel.
// ============================================================

import { useState } from "react";
import { lightThemeFull } from "../../data/themes.js";
import { cropRegistryGroups, searchCropRegistry, CROP_REGISTRY_COUNT } from "./cropDatabase.js";

/**
 * @param {Object} props
 * @param {(display: string) => void} props.onSelect — called with the
 *   registry display string of the chosen crop.
 * @param {() => void} [props.onBack] — closes the picker.
 * @param {string|null} [props.selectedDisplay] — the currently chosen row.
 * @param {Object} [props.C=lightThemeFull] — theme tokens.
 */
export default function CropRegistryPicker({ onSelect, onBack, selectedDisplay, C = lightThemeFull }) {
  const [query, setQuery] = useState("");
  const [expandedGroup, setExpandedGroup] = useState(null);

  const groups = query.trim() ? searchCropRegistry(query) : cropRegistryGroups();
  const total = groups.reduce((sum, group) => sum + group.items.length, 0);

  const itemStyle = (item) => ({
    width: "100%",
    textAlign: "left",
    minHeight: 44,
    padding: "9px 11px",
    borderRadius: 9,
    border: `1px solid ${selectedDisplay === item.display ? C.primary : C.border}`,
    background: selectedDisplay === item.display ? `${C.primary}14` : C.bgCard,
    color: C.text,
    cursor: "pointer",
    fontSize: 12.5,
    fontWeight: 600,
    display: "flex",
    alignItems: "center",
    gap: 6,
    marginBottom: 5,
  });

  return (
    <div data-testid="crop-registry-picker">
      {/* Header */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          marginBottom: 8,
          flexWrap: "wrap",
        }}
      >
        <span style={{ fontSize: 15 }}>🌱</span>
        <div style={{ fontWeight: 800, fontSize: 12.5, color: C.primaryDark }}>সব ফসল</div>
        <span style={{ fontSize: 10, color: C.textMuted }}>
          {CROP_REGISTRY_COUNT}টি ফসল · {cropRegistryGroups().length}টি ক্যাটাগরি
        </span>
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            style={{
              marginLeft: "auto",
              minHeight: 44,
              padding: "8px 12px",
              borderRadius: 10,
              border: `1px solid ${C.border}`,
              background: C.bgMuted,
              color: C.primaryDark,
              cursor: "pointer",
              fontSize: 12,
              fontWeight: 700,
            }}
          >
            ← ১০টি সাধারণ ফসলে ফিরুন
          </button>
        )}
      </div>

      {/* Search */}
      <label
        htmlFor="crop-registry-search"
        style={{ display: "block", fontSize: 10.5, fontWeight: 700, color: C.textMuted, marginBottom: 4 }}
      >
        ফসল খুঁজুন (বাংলা বা ইংরেজি)
      </label>
      <input
        id="crop-registry-search"
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="🔍 ধান / রাইস / গম…"
        style={{
          width: "100%",
          minHeight: 44,
          padding: "9px 12px",
          borderRadius: 10,
          border: `1px solid ${C.border}`,
          background: C.bgCard,
          color: C.text,
          fontSize: 13,
          boxSizing: "border-box",
          marginBottom: 8,
        }}
      />

      {groups.length === 0 ? (
        <div
          style={{
            fontSize: 11.5,
            color: C.textMuted,
            background: C.bgMuted,
            borderRadius: 8,
            padding: "10px 12px",
            lineHeight: 1.6,
          }}
        >
          ❔ এই নামে কোনো ফসল পাওয়া যায়নি। অন্য নাম লিখে দেখুন — না পেলে উপরের ১০টি সাধারণ ফসল থেকে বেছে নিন।
        </div>
      ) : (
        <div>
          {query.trim() && (
            <div style={{ fontSize: 10, color: C.textMuted, marginBottom: 6 }}>{total}টি ফসল মিলেছে</div>
          )}
          {groups.map((group) => {
            const open = query.trim() ? true : expandedGroup === group.group;
            return (
              <div key={group.group} style={{ marginBottom: 7 }}>
                <button
                  type="button"
                  aria-expanded={open}
                  onClick={() => setExpandedGroup(open && !query.trim() ? null : group.group)}
                  style={{
                    width: "100%",
                    minHeight: 44,
                    background: open ? C.bgMuted : C.bgCard,
                    border: `1px solid ${open ? C.primary : C.border}`,
                    borderRadius: 10,
                    padding: "9px 12px",
                    color: C.text,
                    cursor: "pointer",
                    textAlign: "left",
                    fontSize: 12,
                    fontWeight: 700,
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  <span style={{ flex: 1, minWidth: 0 }}>{group.group}</span>
                  <span style={{ fontSize: 10, color: C.textMuted, fontWeight: 600 }}>{group.items.length}টি</span>
                  <span aria-hidden="true" style={{ fontSize: 10, color: C.textMuted }}>
                    {open ? "▲" : "▼"}
                  </span>
                </button>
                {open && (
                  <div
                    style={{
                      background: C.bgMuted,
                      border: `1px solid ${C.border}`,
                      borderTop: "none",
                      borderRadius: "0 0 10px 10px",
                      padding: 7,
                      maxHeight: 260,
                      overflowY: "auto",
                    }}
                  >
                    {group.items.map((item) => (
                      <button
                        type="button"
                        key={item.display}
                        onClick={() => onSelect(item.display)}
                        style={itemStyle(item)}
                      >
                        <span style={{ flex: 1, minWidth: 0 }}>{item.labelBn}</span>
                        <span style={{ fontSize: 10, color: C.textMuted, fontWeight: 600 }}>{item.labelEn}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
