// ============================================================
// Plant Detective — Atomic UI kit (UI/UX Enhancement Plan, Phase 4)
// FontScaleControl — user-controlled font size for Bengali text
// (Accessibility §8: Large Bengali text options, WCAG 1.4.4)
// Persists to localStorage; applies via --c-font-scale CSS var.
// ============================================================

import { lightThemeFull } from "../../data/themes.js";
import { FONT_SCALE, getFontScaleIndex, setFontScaleIndex } from "../../data/themes.js";

/**
 * @param {Object} props
 * @param {Object} [props.C] - active theme tokens; defaults to the light theme
 */
export default function FontScaleControl({ C = lightThemeFull }) {
  const [scaleIndex, setScaleIndexState] = React.useState(() => getFontScaleIndex());

  function handleChange(delta) {
    const newIndex = Math.max(0, Math.min(FONT_SCALE.steps.length - 1, scaleIndex + delta));
    setScaleIndexState(newIndex);
    setFontScaleIndex(newIndex);
  }

  const labels = ["ছোট", "নিয়মিত", "মাঝারি", "বড়", "খুব বড়"];
  const percents = ["85%", "100%", "115%", "130%", "150%"];

  return (
    <div
      style={{
        padding: "12px 0",
        borderTop: `1px solid ${C.border}`,
        borderBottom: `1px solid ${C.border}`,
      }}
    >
      <div style={{ fontSize: 13, fontWeight: 700, color: C.text, marginBottom: 10 }}>
        লেখার আকার · Font Size
      </div>
      <div style={{ fontSize: 11, color: C.textMuted, marginBottom: 12 }}>
        বাংলা পাঠ সুবিধাজনক পড়ার জন্য আকার বাড়ান
      </div>

      {/* Stepper buttons */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 8,
          flexWrap: "wrap",
        }}
      >
        {/* Decrease */}
        <button
          type="button"
          onClick={() => handleChange(-1)}
          disabled={scaleIndex === 0}
          aria-label="লেখার আকার কমান"
          style={{
            width: 44,
            height: 44,
            borderRadius: 12,
            border: `1px solid ${scaleIndex === 0 ? C.border : C.primary}`,
            background: scaleIndex === 0 ? C.bgMuted : C.primary,
            color: scaleIndex === 0 ? C.textLight : "#fff",
            fontSize: 18,
            fontWeight: 700,
            cursor: scaleIndex === 0 ? "not-allowed" : "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          −
        </button>

        {/* Scale indicators */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            flexWrap: "wrap",
            justifyContent: "center",
          }}
        >
          {FONT_SCALE.steps.map((step, idx) => (
            <span
              key={idx}
              style={{
                fontSize: 12,
                fontWeight: idx === scaleIndex ? 700 : 500,
                color: idx === scaleIndex ? C.primary : C.textMuted,
                padding: "4px 8px",
                borderRadius: 8,
                background: idx === scaleIndex ? `${C.primary}15` : "transparent",
                minWidth: 52,
                textAlign: "center",
              }}
            >
              {percents[idx]}
            </span>
          ))}
        </div>

        {/* Increase */}
        <button
          type="button"
          onClick={() => handleChange(1)}
          disabled={scaleIndex === FONT_SCALE.steps.length - 1}
          aria-label="লেখার আকার বাড়ান"
          style={{
            width: 44,
            height: 44,
            borderRadius: 12,
            border: `1px solid ${scaleIndex === FONT_SCALE.steps.length - 1 ? C.border : C.primary}`,
            background: scaleIndex === FONT_SCALE.steps.length - 1 ? C.bgMuted : C.primary,
            color: scaleIndex === FONT_SCALE.steps.length - 1 ? C.textLight : "#fff",
            fontSize: 18,
            fontWeight: 700,
            cursor: scaleIndex === FONT_SCALE.steps.length - 1 ? "not-allowed" : "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          +
        </button>
      </div>

      {/* Live preview */}
      <div
        style={{
          marginTop: 14,
          padding: "10px 12px",
          borderRadius: 10,
          background: C.bgMuted,
          border: `1px solid ${C.border}`,
        }}
      >
        <div style={{ fontSize: 13.5, fontWeight: 600, color: C.text, marginBottom: 4 }}>
          উদাহরণ পাঠ · Preview
        </div>
        <div style={{ fontSize: 13.5, color: C.text, lineHeight: 1.6, fontFamily: "var(--c-font-sans)" }}>
          ধান পাতায় করদুশ بيضاء রোগ দেখা গেছে। তৎক্ষণে ক কি করবেন?
        </div>
      </div>

      {/* Reset hint */}
      <div style={{ marginTop: 8, fontSize: 10, color: C.textLight, textAlign: "center" }}>
        ডিফল্টে ফিরতে "নিয়মিত" বেছে নিন
      </div>
    </div>
  );
}