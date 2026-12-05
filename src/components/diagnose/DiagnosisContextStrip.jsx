// ============================================================
// DiagnosisContextStrip — the three inputs, at a glance
// ============================================================
// A compact one-line strip (crop · district · risk) shown near the top of
// the intake wizard, so the farmer can see WHAT the diagnosis is being made
// against before answering the questions.
//
// HONESTY CONTRACT
//   - Every chip states its own absence: "নির্বাচিত হয়নি", "অনুপস্থিত",
//     "পাওয়া যায়নি". Nothing is invented and no district is defaulted.
//   - The risk chip never shows a number it does not have.
//
// Style: plain inline styles, theme tokens from the `C` prop (default
// lightThemeFull) — the same conventions as CauseGroupTriagePanel.
// ============================================================

import { lightThemeFull } from "../../data/themes.js";
import { isTrustedPositionSource } from "../../utils/locationPosition.js";

const RISK_TONE = {
  low: { color: "#14532d", bg: "#f0fdf4", border: "#86efac", labelBn: "কম ঝুঁকি" },
  moderate: { color: "#92400e", bg: "#fffbeb", border: "#fcd34d", labelBn: "মাঝারি ঝুঁকি" },
  medium: { color: "#92400e", bg: "#fffbeb", border: "#fcd34d", labelBn: "মাঝারি ঝুঁকি" },
  high: { color: "#9a3412", bg: "#ffedd5", border: "#fdba74", labelBn: "বেশি ঝুঁকি" },
  very_high: { color: "#991b1b", bg: "#fee2e2", border: "#fca5a5", labelBn: "অনেক বেশি ঝুঁকি" },
  unknown: { color: "#5f6672", bg: "#f9fafb", border: "#e2e5ea", labelBn: "ঝুঁকি অজানা" },
};

const SOURCE_SHORT_BN = {
  gps: "GPS",
  ip: "IP",
  device_gps: "GPS",
  unknown: "",
};

/**
 * @param {Object} props
 * @param {Object} props.context — result of buildDiagnosisContext().
 * @param {"idle"|"loading"|"ready"|"error"} [props.weatherState]
 * @param {Object} [props.C=lightThemeFull] — theme tokens.
 */
export default function DiagnosisContextStrip({ context, weatherState = "idle", C = lightThemeFull }) {
  if (!context) return null;

  const crop = context.crop || {};
  const geo = context.geo || {};
  const risk = context.risk || {};

  const chip = (icon, label, value, tone) => {
    const t = tone || { color: C.textMuted, bg: C.bgMuted, border: C.border };
    return (
      <span
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 5,
          fontSize: 10.5,
          fontWeight: 700,
          padding: "3px 9px",
          borderRadius: 999,
          background: t.bg,
          border: `1px solid ${t.border}`,
          color: t.color,
          maxWidth: "100%",
        }}
      >
        <span aria-hidden="true">{icon}</span>
        <span style={{ color: C.textMuted, fontWeight: 600 }}>{label}:</span>
        <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{value}</span>
      </span>
    );
  };

  // Crop
  const cropValue = crop.ok ? crop.labelBn || crop.labelEn || crop.canonicalId : "নির্বাচিত হয়নি";
  const cropTone = crop.ok
    ? { color: C.primaryDark, bg: C.bgMuted, border: C.border }
    : { color: C.textMuted, bg: C.bgMuted, border: C.border };

  // District — never invented, never defaulted to Dhaka. The UI asserts
  // the rule itself: a position whose origin was never established has no
  // district to show, even if some other layer handed one over.
  let districtValue = "অনুপস্থিত";
  let districtTone = { color: C.textMuted, bg: C.bgMuted, border: C.border };
  if (geo.available && geo.district && isTrustedPositionSource(geo.source)) {
    const source = SOURCE_SHORT_BN[geo.source] ? ` (${SOURCE_SHORT_BN[geo.source]})` : "";
    districtValue = `${geo.district}${source}`;
    districtTone = geo.usable
      ? { color: C.primaryDark, bg: C.bgMuted, border: C.border }
      : { color: C.warning, bg: C.bgMuted, border: C.border };
  }

  // Risk
  const riskTone = RISK_TONE[risk.riskLevel] || RISK_TONE.unknown;
  let riskValue;
  if (risk.available && risk.overallRiskScore != null) {
    riskValue = `${riskTone.labelBn} ${risk.overallRiskScore}/১০০`;
  } else if (weatherState === "loading") {
    riskValue = "হিসাব হচ্ছে…";
  } else {
    riskValue = "পাওয়া যায়নি";
  }
  const riskChipTone =
    risk.available && risk.overallRiskScore != null
      ? riskTone
      : { color: C.textMuted, bg: C.bgMuted, border: C.border };

  return (
    <div
      data-testid="diagnosis-context-strip"
      aria-label="নির্ণয়ের প্রেক্ষাপট"
      style={{
        display: "flex",
        flexWrap: "wrap",
        gap: 6,
        alignItems: "center",
        padding: "8px 10px",
        borderRadius: 10,
        border: `1px solid ${C.border}`,
        background: C.bgMuted,
        marginBottom: 10,
      }}
    >
      <span style={{ fontSize: 10, fontWeight: 800, color: C.textMuted }}>যার ভিত্তিতে নির্ণয়:</span>
      {chip("🌾", "ফসল", cropValue, cropTone)}
      {chip("📍", "জেলা", districtValue, districtTone)}
      {chip("🌦️", "ঝুঁকি", riskValue, riskChipTone)}
    </div>
  );
}
