// ============================================================
// DiagnosisContextPanel — what the diagnosis is made against
// ============================================================
// The crop database entry, the live location and the weather risk in ONE
// card, in Bangla, so the farmer can see the three inputs the diagnosis
// was built on.
//
// HONESTY CONTRACT (the same contract as the rest of the intelligence layer)
//   - Each of the three blocks degrades on its own: a crop that does not
//     resolve says "পাওয়া যায়নি", a missing position says "অবস্থান পাওয়া
//     যায়নি", a missing weather says "ঝুঁকি স্কোর পাওয়া যায়নি".
//     Nothing is ever invented and nothing defaults to Dhaka.
//   - The risk score is a weather HEURISTIC, never a calibrated probability.
//     The caveat travels with the number.
//   - A rejected GPS reading is shown as low precision and is reported as
//     NOT used as a diagnosis prior.
//   - The block always lists the model's limitations.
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

const SOURCE_LABEL_BN = {
  gps: "জিপিএস (GPS)",
  ip: "আইপি অনুমান",
  device_gps: "ডিভাইস জিপিএস",
  unknown: "অজানা",
};

const FRESHNESS_BN = {
  current: "হালনাগাদ তথ্য",
  stale: "পুরনো তথ্য",
  unavailable: "তথ্য অনুপস্থিত",
};

const ERROR_BN = {
  empty: "ফসলের নাম দেওয়া হয়নি",
  unknown: "ফসল-ডিবেসে এই ফসলটি পাওয়া যায়নি",
  ambiguous: "একাধিক ফসলের নাম মিলেছে — নির্দিষ্ট করতে হবে",
};
/**
 * Bangla wording for the context engine's known limitation strings. The
 * engine stays the single source of truth (its English wording is what the
 * suite asserts); this table only localises the display. An unknown string
 * is shown as it is — never dropped, never invented.
 */
const LIMITATION_BN = {
  "the crop identity is resolved from the crop database; an unknown crop is reported, never guessed":
    "ফসলের পরিচয় ফসল-ডিবেস থেকে নির্ধারিত; অজানা ফসল অনুমান করা হয় না",
  "a district is the nearest district centroid, not a field boundary; positions outside Bangladesh still map to the nearest Bangladeshi district":
    "জেলা মানে নিকটতম জেলা-কেন্দ্র, ক্ষেতের সীমানা নয়; বাংলাদেশের বাইরের অবস্থানও নিকটতম বাংলাদেশি জেলায় মানচিত্রিত হয়",
  "a GPS reading worse than 25 m is rejected and is never used as a diagnosis prior":
    "২৫ মিটারের বেশি ভুলের জিপিএস রিডিং প্রত্যাখ্যাত — রোগ-অগ্রাধিকার হিসেবে ব্যবহার হয় না",
  "the risk score is a weather heuristic, never a calibrated probability; without weather there is no score at all":
    "ঝুঁকি স্কোর আবহাওয়াভিত্তিক আনুমানিক হিসাব, ক্যালিব্রেটেড সম্ভাবনা নয়; আবহাওয়া ছাড়া কোনো স্কোর নেই",
  "the district, season and risk priors are small nudges; they never remove a candidate and never penalise one":
    "জেলা, মাস ও ঝুঁকি অগ্রাধিকার শুধু সামান্য সমন্বয়; কোনো প্রার্থীকে বাদ দেয় না, শাস্তিও দেয় না",
};

/** The Bangla wording of a limitation string (falls back to the original). */
function limitationBn(text) {
  return LIMITATION_BN[text] || text;
}

/**
 * @param {Object} props
 * @param {Object} props.context — result of buildDiagnosisContext().
 * @param {Object} [props.pool] — {speciesCount, cropDbCount} candidate counts.
 * @param {"idle"|"loading"|"ready"|"error"} [props.weatherState] — the state
 *   of the live weather fetch, so "loading" and "failed" can be told apart.
 * @param {Object} [props.C=lightThemeFull] — theme tokens.
 */
export default function DiagnosisContextPanel({ context, pool, weatherState = "idle", C = lightThemeFull }) {
  if (!context) return null;

  const crop = context.crop || {};
  const geo = context.geo || {};
  const risk = context.risk || {};
  const fieldWeather = context.fieldWeather || null;
  const limitations = Array.isArray(context.modelLimitations) ? context.modelLimitations : [];

  const blockStyle = {
    border: `1px solid ${C.border}`,
    borderRadius: 10,
    padding: "9px 11px",
    background: C.bgMuted,
    marginBottom: 8,
  };
  const blockTitle = {
    fontSize: 10.5,
    fontWeight: 800,
    color: C.textMuted,
    letterSpacing: 0.2,
    marginBottom: 4,
  };
  const lineStyle = { fontSize: 11.5, color: C.text, lineHeight: 1.6 };
  const mutedLine = { fontSize: 10.5, color: C.textMuted, lineHeight: 1.55, marginTop: 3 };

  // ── Crop block ──────────────────────────────────────────────────────────
  const cropTitle = crop.ok ? crop.labelBn || crop.labelEn || crop.canonicalId : "ফসল শনাক্ত করা যায়নি";
  const cropMeta = [];
  if (crop.ok) {
    cropMeta.push(`কেন্দ্রিক আইডি: ${crop.canonicalId}`);
    if (crop.season) cropMeta.push(`মৌসুম: ${crop.season}`);
    if (crop.variant) cropMeta.push(`কেন্দ্রিকা: ${crop.variant}`);
    if (crop.registryGroupBn) cropMeta.push(`রেজিস্ট্রি গ্রুপ: ${crop.registryGroupBn}`);
  }
  const poolLine =
    pool && (pool.speciesCount || pool.cropDbCount)
      ? `ডেটাবেস: প্রজাতি ${pool.speciesCount || 0}টি · ফসল-ডিবেস ${pool.cropDbCount || 0}টি`
      : null;

  // ── Geo block ───────────────────────────────────────────────────────────
  // A district is shown ONLY for a position whose origin is established —
  // the UI asserts the rule itself, it does not merely rely on the engine.
  const hasTrustedDistrict = !!(geo.available && geo.district && isTrustedPositionSource(geo.source));
  const geoLines = [];
  if (hasTrustedDistrict) {
    geoLines.push(`জেলা: ${geo.district}`);
    geoLines.push(`উৎস: ${SOURCE_LABEL_BN[geo.source] || geo.source}`);
    geoLines.push(
      `নির্ভুলতা: ${geo.accuracyTierBn}${geo.accuracyMeters != null ? ` (≈${Math.round(geo.accuracyMeters)} মিটার)` : ""}`,
    );
  }

  // ── Risk block ──────────────────────────────────────────────────────────
  const riskTone = RISK_TONE[risk.riskLevel] || RISK_TONE.unknown;
  let riskHeadline;
  let riskNote;
  if (risk.available && risk.overallRiskScore != null) {
    riskHeadline = `${riskTone.labelBn} · ${risk.overallRiskScore}/১০০`;
    riskNote = "এটি আবহাওয়াভিত্তিক আনুমানিক স্কোর — রোগ হওয়ার সম্ভাবনার শতাংশ নয়।";
  } else if (weatherState === "loading") {
    riskHeadline = "ঝুঁকি গণনা হচ্ছে…";
    riskNote = "আবহাওয়ার তথ্য আসছে। ততক্ষণ নির্ণয় চলতে পারে — ঝুঁকি শুধু একটি সহায়ক তথ্য।";
  } else if (weatherState === "error") {
    riskHeadline = "ঝুঁকি স্কোর পাওয়া যায়নি";
    riskNote = "আবহাওয়ার তথ্য আনা যায়নি (ইন্টারনেট সংযোগ দরকার)। কোনো স্কোর দেখানো হচ্ছে না।";
  } else {
    riskHeadline = "ঝুঁকি স্কোর পাওয়া যায়নি";
    riskNote = "আবহাওয়ার তথ্য নেই, তাই কোনো ঝুঁকি স্কোর নেই।";
  }
  const riskMeta = [];
  if (risk.available) {
    riskMeta.push(`তথ্যের অবস্থা: ${FRESHNESS_BN[risk.dataFreshness] || risk.dataFreshness}`);
    if (risk.topDiseaseNameBn) riskMeta.push(`রাডারের শীর্ষ রোগ: ${risk.topDiseaseNameBn}`);
    if (risk.topPestNameBn) riskMeta.push(`রাডারের শীর্ষ পোকা: ${risk.topPestNameBn}`);
  }

  return (
    <div
      data-testid="diagnosis-context-panel"
      style={{
        background: C.bgCard,
        border: `1px solid ${C.border}`,
        borderRadius: 14,
        padding: 14,
        marginBottom: 10,
        boxShadow: C.shadow,
      }}
    >
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4, flexWrap: "wrap" }}>
        <span style={{ fontSize: 16 }}>🧭</span>
        <div style={{ fontWeight: 800, fontSize: 13, color: C.primaryDark }}>নির্ণয়ের প্রেক্ষাপট</div>
        <span
          style={{
            marginLeft: "auto",
            padding: "2px 10px",
            borderRadius: 999,
            background: C.bgMuted,
            border: `1px solid ${C.border}`,
            color: C.textMuted,
            fontSize: 10,
            fontWeight: 700,
          }}
        >
          ফসল · অবস্থান · ঝুঁকি
        </span>
      </div>
      <div style={{ fontSize: 10, color: C.textMuted, lineHeight: 1.5, marginBottom: 10 }}>
        নিচের তিনটি তথ্য দিয়েই এই নির্ণয় দাঁড়ানো হয়েছে — কোনোটিই না থাকলে সেটি স্পষ্টভাবে বলা হচ্ছে।
      </div>

      {/* Crop */}
      <div style={blockStyle}>
        <div style={blockTitle}>🌾 ফসল-ডিবেস</div>
        <div style={{ ...lineStyle, fontWeight: 700 }}>{cropTitle}</div>
        {crop.ok ? (
          <>
            {cropMeta.length > 0 && <div style={mutedLine}>{cropMeta.join(" · ")}</div>}
            {poolLine && <div style={mutedLine}>{poolLine}</div>}
            {!crop.registry && (
              <div style={mutedLine}>⚠ ফসলটি প্রকাশিত রেজিস্ট্রিতে নেই — কেন্দ্রিক আইডি স্থানীয়ভাবে তৈরি।</div>
            )}
          </>
        ) : (
          <div style={mutedLine}>
            ❔ {ERROR_BN[crop.canonicalError] || "ফসল শনাক্ত করা যায়নি"} — কোনো ফসল-নির্ভর রোগ তালিকা ব্যবহার করা
            হয়নি।
          </div>
        )}
      </div>

      {/* Geo */}
      <div style={blockStyle}>
        <div style={blockTitle}>📍 অবস্থান</div>
        {hasTrustedDistrict ? (
          <>
            {geoLines.map((line) => (
              <div key={line} style={lineStyle}>
                {line}
              </div>
            ))}
            {!geo.usable && (
              <div style={{ ...mutedLine, color: C.warning }}>
                ⚠ নির্ভুলতা কম হওয়ায় এই অবস্থানটি রোগ-অগ্রাধিকার হিসেবে ব্যবহার করা হয়নি।
              </div>
            )}
          </>
        ) : (
          <>
            <div style={lineStyle}>❔ অবস্থান পাওয়া যায়নি</div>
            <div style={mutedLine}>জিপিএস অনুমতি না থাকলে কোনো জেলার তথ্য থাকে না — কিছুই অনুমান করা হয়নি।</div>
          </>
        )}
      </div>

      {/* Risk */}
      <div
        style={{
          border: `1px solid ${riskTone.border}`,
          background: riskTone.bg,
          borderRadius: 10,
          padding: "9px 11px",
          marginBottom: 8,
        }}
      >
        <div style={{ ...blockTitle, color: riskTone.color }}>🌦️ আবহাওয়া ঝুঁকি</div>
        <div style={{ ...lineStyle, fontWeight: 700, color: riskTone.color }}>{riskHeadline}</div>
        <div style={{ ...mutedLine, color: riskTone.color }}>{riskNote}</div>
        {riskMeta.map((line) => (
          <div key={line} style={mutedLine}>
            {line}
          </div>
        ))}
        {risk.scoutingAction && (risk.scoutingAction.reasonBn || risk.scoutingAction.descriptionBn) && (
          <div style={{ ...mutedLine, color: riskTone.color }}>
            🔎 {risk.scoutingAction.reasonBn || risk.scoutingAction.descriptionBn}
          </div>
        )}
      </div>

      {/* Field weather observations — manual readings are shown but not converted into a risk score */}
      {fieldWeather && (
        <div style={blockStyle}>
          <div style={blockTitle}>🌦️ মাঠের আবহাওয়া</div>
          <div style={lineStyle}>
            উৎস: {fieldWeather.source === "live" ? "Open-Meteo লাইভ" : "ব্যবহারকারীর দেওয়া পর্যবেক্ষণ"}
          </div>
          {[
            ["তাপমাত্রা", fieldWeather.values?.temperatureC, "°C"],
            ["আর্দ্রতা", fieldWeather.values?.humidity, "%"],
            ["গত ২৪ ঘণ্টার বৃষ্টি", fieldWeather.values?.rainfall24h, " mm"],
            ["পাতা ভেজা", fieldWeather.values?.leafWetnessHours, " ঘণ্টা"],
            ["বাতাসের গতি", fieldWeather.values?.windSpeed, " km/h"],
          ]
            .filter(([, value]) => typeof value === "number" && Number.isFinite(value))
            .map(([label, value, unit]) => (
              <div key={label} style={lineStyle}>
                {label}: {value}
                {unit}
              </div>
            ))}
          {fieldWeather.fetchedAt && (
            <div style={mutedLine}>তথ্য আনার সময়: {new Date(fieldWeather.fetchedAt).toLocaleString("bn-BD")}</div>
          )}
          <div style={mutedLine}>
            এই পর্যবেক্ষণ সহায়ক তথ্য; হাতে দেওয়া মান থেকে স্বয়ংক্রিয় ঝুঁকি স্কোর তৈরি করা হয়নি।
          </div>
        </div>
      )}

      {/* Limitations */}
      {limitations.length > 0 && (
        <div
          style={{
            fontSize: 9.5,
            color: C.textLight,
            background: C.bgMuted,
            borderRadius: 8,
            padding: "8px 10px",
            lineHeight: 1.55,
          }}
        >
          ⚠ সীমাবদ্ধতা: {limitations.map(limitationBn).join(" · ")}
        </div>
      )}
    </div>
  );
}
