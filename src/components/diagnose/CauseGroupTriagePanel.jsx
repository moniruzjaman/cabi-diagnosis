// CauseGroupTriagePanel — cause-group screening display
// ============================================================
// Shows the UPSTREAM cause-group triage layer (port of the diagnostic
// field guide's own workbench): which KIND of cause the field
// observations point to (pest / fungal / bacterial / viral / nutrition /
// water / weather), how many clues matched, and — most importantly — HOW
// TO VERIFY it in the field.
//
// This panel deliberately shows NO disease name and NO pesticide: the
// triage layer answers "what kind of cause", the species layer answers
// "which disease", and the two are shown separately so a screening
// hypothesis is never mistaken for a confirmed diagnosis.
//
// Adapted from the diagnostic-field-guide project (CC BY-NC 4.0).
// ============================================================

import { lightThemeFull } from "../../data/themes.js";
import { DIAGNOSTIC_FIELD_GUIDE } from "../../data/ebookLinks.js";

const BAND_TONE = {
  high: { color: "#14532d", bg: "#f0fdf4", border: "#86efac", icon: "🎯" },
  medium: { color: "#92400e", bg: "#fffbeb", border: "#fcd34d", icon: "🔎" },
  low: { color: "#5f6672", bg: "#f9fafb", border: "#e2e5ea", icon: "❔" },
};

/**
 * @param {Object} props
 * @param {Object} props.triage — result of triageCauses()
 * @param {{hasSpecies:boolean, matchingIds:string[]}} [props.coverage]
 * @param {Object} [props.C=lightThemeFull] - Theme tokens
 */
export default function CauseGroupTriagePanel({ triage, coverage, C = lightThemeFull }) {
  if (!triage) return null;

  const groups = (triage.activeGroups || []).slice(0, 4);
  const top = triage.top;
  const maxScore = Math.max(1, ...groups.map((g) => g.score));

  return (
    <div
      data-testid="cause-group-triage-panel"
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
        <div style={{ fontWeight: 800, fontSize: 13, color: C.primaryDark }}>কারণগোষ্ঠী স্ক্রিনিং</div>
        {top && (
          <span
            style={{
              marginLeft: "auto",
              padding: "2px 10px",
              borderRadius: 999,
              background: (BAND_TONE[top.band] || BAND_TONE.low).bg,
              border: `1px solid ${(BAND_TONE[top.band] || BAND_TONE.low).border}`,
              color: (BAND_TONE[top.band] || BAND_TONE.low).color,
              fontSize: 10,
              fontWeight: 700,
            }}
          >
            {(BAND_TONE[top.band] || BAND_TONE.low).icon} {top.bandBn}
          </span>
        )}
      </div>
      <div style={{ fontSize: 10, color: C.textMuted, lineHeight: 1.5, marginBottom: 10 }}>
        মিলের ভিত্তিতে সাজানো সম্ভাব্য কারণগোষ্ঠী — স্কোর কোনো সম্ভাব্যতার শতাংশ নয়। শূন্য স্কোর মানেই কারণটি বাদ নয়।
      </div>

      {groups.length === 0 ? (
        <div
          style={{
            fontSize: 11,
            color: C.textMuted,
            background: C.bgMuted,
            borderRadius: 8,
            padding: "10px 12px",
            lineHeight: 1.6,
          }}
        >
          ❔ এখনো কোনো মিলের সূত্র পাওয়া যায়নি। মাঠ পর্যবেক্ষণ (ধাপ ৪) দিলে কারণগোষ্ঠী আরও নির্দিষ্ট হবে — কিন্তু এটি
          না জানা মানে কোনো কারণই নেই, এমন নয়।
        </div>
      ) : (
        groups.map((g) => {
          const tone = BAND_TONE[g.band] || BAND_TONE.low;
          return (
            <div
              key={g.id}
              style={{
                border: `1px solid ${C.border}`,
                borderLeft: `3px solid ${g.color}`,
                borderRadius: 10,
                padding: 10,
                marginBottom: 8,
                background: C.bgMuted,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 6 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6, minWidth: 0 }}>
                  <span style={{ fontSize: 15 }}>{g.icon}</span>
                  <span style={{ fontSize: 12.5, fontWeight: 800, color: C.text }}>{g.nameBn}</span>
                </div>
                <span style={{ fontSize: 10, fontWeight: 700, color: g.color, whiteSpace: "nowrap" }}>
                  {g.score}টি মিলের সূত্র
                </span>
              </div>

              {/* Clue-count bar */}
              <div style={{ height: 6, borderRadius: 3, background: C.bgCard, overflow: "hidden", margin: "6px 0" }}>
                <div
                  style={{
                    height: "100%",
                    width: `${Math.round((g.score / maxScore) * 100)}%`,
                    background: g.color,
                    borderRadius: 3,
                  }}
                />
              </div>

              {/* Matched observations */}
              {g.matched.length > 0 && (
                <div style={{ display: "flex", flexWrap: "wrap", gap: 4, marginBottom: 6 }}>
                  {g.matched.map((m, i) => (
                    <span
                      key={`${m.dimension}-${m.value}-${i}`}
                      style={{
                        fontSize: 9.5,
                        fontWeight: 600,
                        padding: "2px 8px",
                        borderRadius: 999,
                        background: C.bgCard,
                        border: `1px solid ${C.border}`,
                        color: C.textMuted,
                      }}
                    >
                      {m.labelBn}
                    </span>
                  ))}
                </div>
              )}

              {/* Why this group matched (the field guide's own reasoning) */}
              {g.reasons.length > 0 && (
                <ul style={{ margin: "0 0 6px", paddingLeft: 15, fontSize: 10.5, color: C.text, lineHeight: 1.55 }}>
                  {g.reasons.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              )}

              <div style={{ fontSize: 10.5, color: C.textMuted, lineHeight: 1.55, marginBottom: 5 }}>{g.aboutBn}</div>

              {/* Field verification — the field guide's core contribution */}
              <div
                style={{
                  fontSize: 10.5,
                  color: tone.color,
                  background: tone.bg,
                  border: `1px solid ${tone.border}`,
                  borderRadius: 8,
                  padding: "7px 9px",
                  lineHeight: 1.55,
                }}
              >
                <b>যাচাই করুন:</b> {g.verifyBn}
              </div>
            </div>
          );
        })
      )}

      {/* When the top group has no species-level entry (abiotic / pest) */}
      {coverage && !coverage.hasSpecies && top && (
        <div
          style={{
            fontSize: 10.5,
            color: "#92400e",
            background: "#fffbeb",
            border: "1px solid #fcd34d",
            borderRadius: 8,
            padding: "8px 10px",
            lineHeight: 1.55,
            marginBottom: 8,
          }}
        >
          ⚠️ <b>{top.nameBn}</b> গোষ্ঠীর জন্য এই ফসলে কোনো রোগের নাম নেই — অর্থাৎ সমস্যাটি রোগের নামধারণার মধ্যে নয়।
          উপরের যাচাই পদক্ষেপগুলো মাঠে করে সিদ্ধান্ত নিন।
        </div>
      )}

      {/* Deep reading — the e-book this layer was ported from */}
      <a
        href={DIAGNOSTIC_FIELD_GUIDE.url}
        target="_blank"
        rel="noreferrer"
        style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          marginTop: 4,
          padding: "9px 11px",
          borderRadius: 10,
          border: `1px solid ${C.border}`,
          background: C.bgMuted,
          color: C.primaryDark,
          textDecoration: "none",
          fontSize: 11,
          fontWeight: 700,
        }}
      >
        <span style={{ fontSize: 15 }}>{DIAGNOSTIC_FIELD_GUIDE.icon}</span>
        <span style={{ flex: 1, minWidth: 0 }}>
          ফিল্ড গাইডে বিস্তারিত পড়ুন
          <span style={{ display: "block", fontSize: 9.5, fontWeight: 600, color: C.textMuted }}>
            {DIAGNOSTIC_FIELD_GUIDE.subtitleBn} · অফলাইনে পড়া যায়
          </span>
        </span>
        <span style={{ fontSize: 13 }}>↗</span>
      </a>

      <div style={{ fontSize: 9, color: C.textLight, marginTop: 6, lineHeight: 1.5 }}>{triage.disclaimerBn}</div>
    </div>
  );
}
