// DiagnosisResultDashboard — main diagnosis result display component
// Extracted from App.jsx (UI/UX Enhancement Plan refactor)

import { useState } from "react";
import { lightThemeFull } from "../../data/themes.js";
import { computeEnsembleScore } from "../../data/agronomicEngine.js";
import { TokenBadge, NextActionBlock } from "../ui/index.js";
import UrgencyBanner from "./UrgencyBanner.jsx";
import DifferentialCandidates from "./DifferentialCandidates.jsx";
import ExclusionGatesPanel from "./ExclusionGatesPanel.jsx";
import DiseaseTrianglePanel from "./DiseaseTrianglePanel.jsx";
import IPMRecommendations from "./IPMRecommendations.jsx";
import ChemicalOptions from "./ChemicalOptions.jsx";
import FieldConfirmation from "./FieldConfirmation.jsx";

/**
 * @param {Object} props
 * @param {Object} props.structuredResult - Structured diagnosis result
 * @param {string} props.cropKey - Crop key
 * @param {Object} props.weather - Weather data
 * @param {Array} props.symptomMatches - Symptom matches
 * @param {Object} [props.C=lightThemeFull] - Theme tokens
 */
export default function DiagnosisResultDashboard({
  structuredResult,
  cropKey,
  weather,
  symptomMatches,
  C = lightThemeFull,
}) {
  const [expanded, setExpanded] = useState(false);
  if (!structuredResult) return null;
  const month = new Date().getMonth() + 1;
  let ensembleData = null;
  if (cropKey && symptomMatches && symptomMatches.length > 0) {
    try {
      ensembleData = computeEnsembleScore(cropKey, symptomMatches, weather, month);
    } catch {}
  }

  // Backward compat: if old 7-field schema, build minimal display
  const hasRichData = !!(
    structuredResult.gate_results ||
    structuredResult.top_candidates ||
    structuredResult.ipm_recommendations
  );

  // Primary candidate confidence (rich or legacy)
  const confPct =
    structuredResult.confidence_pct ||
    (structuredResult.confidence === "high" ? 85 : structuredResult.confidence === "medium" ? 55 : 25);
  const confColor = confPct >= 70 ? C.success : confPct >= 40 ? C.warning : C.danger;

  // Build legacy top_candidates from old schema if needed
  const candidates = structuredResult.top_candidates || [
    {
      rank: 1,
      name_bn: structuredResult.disease_name_bn || "অজানা",
      name_en: structuredResult.disease_name || "Unknown",
      scientific_name: "",
      confidence_pct: confPct,
      key_feature: "",
    },
  ];

  // One dominant next action (plan §7.3 item 5).
  // URGENCY_TONES maps the urgency key to a valid ActionBlock tone
  // (danger/warning/success); URGENCY_ACTION_BN holds the Bangla message.
  // These were swapped before — the Bangla sentence was passed as `tone`,
  // which made ActionBlock's palette lookup return undefined and crashed the
  // whole app ("কিছু একটা সমস্যা হয়েছে") the moment a diagnosis returned a
  // structured result (both the offline rule engine and the online AI path).
  const urgencyKey = URGENCY_ACTION_BN[structuredResult.urgency] ? structuredResult.urgency : "monitor";
  return (
    <div style={{ animation: "fadeIn .3s ease" }}>
      {/* Urgency banner */}
      <UrgencyBanner
        urgency={structuredResult.urgency}
        actionRequired={structuredResult.action_required}
        etlExceeded={structuredResult.etl_exceeded}
        C={C}
      />

      {/* Differential diagnosis */}
      <DifferentialCandidates candidates={candidates} C={C} />

      {/* Low-confidence uncertainty note (plan §7.3 item 3) */}
      {confPct < 40 && (
        <div style={{ marginBottom: 10 }}>
          <TokenBadge C={C} tone="warning" icon="⚠️">
            নিশ্চয়তা কম — মাঠে লক্ষণ মিলিয়ে যাচাই করে সিদ্ধান্ত নিন
          </TokenBadge>
        </div>
      )}

      <NextActionBlock
        C={C}
        tone={URGENCY_TONES[urgencyKey] || "info"}
        titleBn="এখন যা করবেন"
        bodyBn={URGENCY_ACTION_BN[urgencyKey]}
      />

      {/* Expandable detail panels */}
      {hasRichData && (
        <>
          <button
            onClick={() => setExpanded((e) => !e)}
            style={{
              width: "100%",
              background: C.bgMuted,
              border: `1px solid ${C.border}`,
              borderRadius: 10,
              padding: "8px 14px",
              cursor: "pointer",
              fontSize: 12,
              fontWeight: 700,
              color: C.textMuted,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: 10,
            }}
          >
            <span>🔬 বিস্তারিত বিশ্লেষণ (CABI গেট · রোগ ত্রিভুজ · IPM)</span>
            <span
              style={{ fontSize: 14, transition: "transform .2s", transform: expanded ? "rotate(180deg)" : "none" }}
            >
              ⌄
            </span>
          </button>

          {expanded && (
            <div style={{ animation: "slideUp .25s ease" }}>
              <ExclusionGatesPanel gateResults={structuredResult.gate_results} C={C} />
              <DiseaseTrianglePanel triangle={structuredResult.disease_triangle} C={C} />
              <IPMRecommendations recommendations={structuredResult.ipm_recommendations} C={C} />
              <ChemicalOptions chemicals={structuredResult.chemical_options} C={C} />
              <FieldConfirmation confirmation={structuredResult.field_confirmation} C={C} />

              {/* Ensemble scores from agronomic engine */}
              {ensembleData && ensembleData.length > 0 && (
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
                  <div style={{ fontWeight: 800, fontSize: 12, color: C.textMuted, marginBottom: 8 }}>
                    🔢 এনসেম্বল স্কোর (লক্ষণ + মৌসুম + আবহাওয়া)
                  </div>
                  {ensembleData.slice(0, 3).map((d, i) => (
                    <div
                      key={i}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 8,
                        padding: "5px 0",
                        borderBottom: i < 2 ? `1px solid ${C.border}` : "none",
                      }}
                    >
                      <div style={{ flex: 1, fontSize: 11, color: C.text, fontWeight: 600 }}>
                        {d.disease.nameBn || d.disease.name}
                      </div>
                      <div style={{ display: "flex", gap: 3 }}>
                        <span
                          style={{
                            fontSize: 9,
                            padding: "1px 5px",
                            borderRadius: 6,
                            background: C.bgSuccess,
                            color: C.textSuccess,
                          }}
                        >
                          {Math.round(d.symptomScore * 100)}%
                        </span>
                        <span
                          style={{
                            fontSize: 9,
                            padding: "1px 5px",
                            borderRadius: 6,
                            background: C.bgInfo,
                            color: C.textInfo,
                          }}
                        >
                          {Math.round(d.seasonScore * 100)}%
                        </span>
                        <span
                          style={{
                            fontSize: 9,
                            padding: "1px 5px",
                            borderRadius: 6,
                            background: C.bgWarning,
                            color: C.textWarning,
                          }}
                        >
                          {Math.round(d.weatherScore * 100)}%
                        </span>
                      </div>
                      <div
                        style={{ minWidth: 36, fontSize: 12, fontWeight: 800, color: confColor, textAlign: "right" }}
                      >
                        {Math.round(d.combinedScore * 100)}%
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Prevention + DAE consult */}
              {(structuredResult.prevention_bn || structuredResult.dae_consult_bn) && (
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 10 }}>
                  {structuredResult.prevention_bn && (
                    <div
                      style={{
                        background: C.bgSuccess,
                        border: `1px solid ${C.borderSuccess}`,
                        borderRadius: 10,
                        padding: "10px 12px",
                      }}
                    >
                      <div style={{ fontWeight: 700, fontSize: 11, color: C.textSuccess, marginBottom: 4 }}>
                        🛡️ প্রতিরোধ
                      </div>
                      <div style={{ fontSize: 10, color: C.textSuccess, lineHeight: 1.5 }}>
                        {structuredResult.prevention_bn}
                      </div>
                    </div>
                  )}
                  {structuredResult.dae_consult_bn && (
                    <div
                      style={{
                        background: C.bgInfo,
                        border: `1px solid ${C.borderInfo}`,
                        borderRadius: 10,
                        padding: "10px 12px",
                      }}
                    >
                      <div style={{ fontWeight: 700, fontSize: 11, color: C.textInfo, marginBottom: 4 }}>
                        📞 DAE পরামর্শ
                      </div>
                      <div style={{ fontSize: 10, color: C.textInfo, lineHeight: 1.5 }}>
                        {structuredResult.dae_consult_bn}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* Legacy fallback: simple confidence bar if no rich data */}
      {!hasRichData && (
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
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
            <span style={{ fontSize: 11, color: C.textMuted }}>নিশ্চয়তা</span>
            <span style={{ fontSize: 11, fontWeight: 700, color: confColor }}>{confPct}%</span>
          </div>
          <div style={{ height: 8, borderRadius: 4, background: C.bgMuted, overflow: "hidden" }}>
            <div
              style={{
                height: "100%",
                width: `${confPct}%`,
                background: confColor,
                borderRadius: 4,
                transition: "width .5s ease",
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}

// Re-export constants from UrgencyBanner for backward compat
import { URGENCY_ACTION_BN, URGENCY_TONES } from "./UrgencyBanner.jsx";
export { URGENCY_ACTION_BN, URGENCY_TONES };
