// ProductRecommendations — pesticide/product selection for diagnosis results
// Extracted from App.jsx (UI/UX Enhancement Plan refactor)

import React, { useState } from "react";
import { lightThemeFull } from "../../data/themes.js";
import { InfoRow } from "../ui/index.js";

/**
 * @param {Object} props
 * @param {Array} props.products - Product array from DAE registry
 * @param {string} props.crop - Crop name
 * @param {Object} [props.C=lightThemeFull] - Theme tokens
 */
export default function ProductRecommendations({ products, crop, C = lightThemeFull }) {
  const [selected, setSelected] = useState(null);
  const typeColor = (t) =>
    ({
      insecticide: { bg: C.badgeWarning, border: C.borderWarning, color: C.textWarning, label: "কীটনাশক" },
      fungicide: { bg: C.bgInfo, border: C.borderInfo, color: C.textInfo, label: "ছত্রাকনাশক" },
      herbicide: { bg: C.bgPurple, border: C.borderPurple, color: C.textPurple, label: "আগাছানাশক" },
      acaricide: { bg: C.bgOrange, border: C.borderOrange, color: C.textOrange, label: "মাকড়নাশক" },
      bactericide: { bg: C.bgSuccess, border: C.borderSuccess, color: C.textSuccess, label: "ব্যাকটেরিয়ানাশক" },
      trap: { bg: C.bgBlue, border: C.borderBlue, color: C.textBlue, label: "ফাঁদ" },
      biocontrol: { bg: C.bgSuccess, border: C.borderSuccess, color: C.textSuccess, label: "জৈব নিয়ন্ত্রণ" },
      biofungicide: { bg: C.bgSuccess, border: C.borderSuccess, color: C.textSuccess, label: "জৈব ছত্রাকনাশক" },
      bioinsecticide: { bg: C.bgSuccess, border: C.borderSuccess, color: C.textSuccess, label: "জৈব কীটনাশক" },
      botanical: { bg: C.bgWarning, border: C.borderWarning, color: C.textWarning, label: "উদ্ভিজ্জ" },
      fertilizer: { bg: C.bgSuccess, border: C.borderSuccess, color: C.textSuccess, label: "সার" },
      soil_amendment: { bg: C.bgMuted, border: C.border, color: C.text, label: "মাটি সংশোধন" },
      pgr: { bg: C.bgPurple, border: C.borderPurple, color: C.textPurple, label: "বৃদ্ধি নিয়ন্ত্রক" },
    })[t] || { bg: C.bgMuted, border: C.border, color: C.text, label: t };
  const isBio = (t) => ["trap", "biocontrol", "bioinsecticide", "biofungicide", "botanical"].includes(t);
  if (selected) {
    const tc = typeColor(selected.type);
    return (
      <div
        style={{
          background: C.bgCard,
          borderRadius: 16,
          padding: 18,
          marginTop: 12,
          border: `1px solid ${C.border}`,
          boxShadow: C.shadow,
          animation: "fadeIn .3s ease",
        }}
      >
        <button
          onClick={() => setSelected(null)}
          style={{
            background: "none",
            border: "none",
            color: C.primary,
            cursor: "pointer",
            fontSize: 13,
            marginBottom: 12,
            display: "flex",
            alignItems: "center",
            gap: 4,
            fontWeight: 600,
          }}
        >
          ← ফিরুন
        </button>
        <div style={{ marginBottom: 14 }}>
          <div style={{ fontWeight: 800, fontSize: 16, color: C.primaryDark }}>{selected.trade_name}</div>
          <div style={{ color: C.textMuted, fontSize: 12, marginTop: 2 }}>{selected.company}</div>
          {selected.dae_reg && (
            <div style={{ fontSize: 11, color: C.blue, marginTop: 4 }}>🏛️ DAE রেজি: {selected.dae_reg}</div>
          )}
          <span
            style={{
              display: "inline-block",
              background: tc.bg,
              border: `1px solid ${tc.border}`,
              color: tc.color,
              borderRadius: 20,
              padding: "2px 10px",
              fontSize: 11,
              fontWeight: 700,
              marginTop: 6,
            }}
          >
            {tc.label}
          </span>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <InfoRow icon="🧪" label="সক্রিয় উপাদান" val={selected.active_ingredient} />
          <InfoRow
            icon="🎯"
            label="কার্যকর পোকা/রোগ"
            val={selected.target_bn?.join(", ") || selected.targets?.join(", ")}
          />
          <InfoRow icon="🌾" label="ফসল" val={selected.crops_bn?.join(", ") || selected.crops?.join(", ")} />
          <InfoRow icon="⚗️" label="প্রতি লিটারে মাত্রা" val={selected.dosage_per_litre} />
          <InfoRow icon="🌿" label="প্রতি বিঘায় মাত্রা" val={selected.dosage_per_bigha} />
          <InfoRow icon="📅" label="PHI (ফসল কাটার আগে)" val={`${selected.phi_days} দিন`} />
          <InfoRow icon="🔬" label="প্রয়োগ পদ্ধতি" val={selected.method} />
          {selected.frac_group && <InfoRow icon="🧬" label="FRAC গ্রুপ" val={selected.frac_group} />}
          {selected.irac_group && <InfoRow icon="🧬" label="IRAC গ্রুপ" val={selected.irac_group} />}
          {selected.resistance_risk && (
            <InfoRow
              icon="⚠️"
              label="প্রতিরোধ ঝুঁকি"
              val={
                selected.resistance_risk === "high"
                  ? "উচ্চ (রোটেশন বাধ্যতামূলক)"
                  : selected.resistance_risk === "medium"
                    ? "মাঝারি (রোটেশন সুপারিশ)"
                    : "কম (মাল্টিসাইট)"
              }
            />
          )}
        </div>
        {selected.ipm_note && (
          <div style={{ marginTop: 10, background: C.bgSuccess, borderRadius: 10, padding: 10 }}>
            <div style={{ fontWeight: 700, fontSize: 11, color: C.success, marginBottom: 3 }}>🌿 IPM পরামর্শ</div>
            <div style={{ fontSize: 12, color: C.text, lineHeight: 1.6 }}>{selected.ipm_note}</div>
          </div>
        )}
        <div style={{ marginTop: 8, background: C.bgWarning, borderRadius: 10, padding: 10 }}>
          <div style={{ fontWeight: 700, fontSize: 11, color: C.warning, marginBottom: 3 }}>⚠️ সতর্কতা</div>
          <div style={{ fontSize: 12, color: C.text, lineHeight: 1.6 }}>{selected.caution_bn || selected.caution}</div>
        </div>
        <div
          style={{
            marginTop: 10,
            padding: "8px 12px",
            background: C.bgDanger,
            borderRadius: 8,
            fontSize: 11,
            color: C.danger,
          }}
        >
          ⚠️ শুধুমাত্র একটি পণ্য ব্যবহার করুন। DAE কর্মকর্তার পরামর্শ নিন।
        </div>
      </div>
    );
  }
  return (
    <div
      style={{
        background: C.bgCard,
        borderRadius: 16,
        padding: 14,
        marginTop: 12,
        border: `1px solid ${C.border}`,
        boxShadow: C.shadow,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
        <span style={{ fontSize: 19 }}>💊</span>
        <div>
          <div style={{ fontWeight: 800, fontSize: 13, color: C.primaryDark }}>সুপারিশকৃত পণ্যসমূহ</div>
          <div style={{ fontSize: 10, color: C.textMuted }}>{crop?.split("/")[0]?.trim()} · DAE নিবন্ধিত</div>
        </div>
      </div>
      <div
        style={{
          background: C.bgWarning,
          border: `1px solid ${C.borderWarning}`,
          borderRadius: 8,
          padding: "7px 10px",
          marginBottom: 10,
          fontSize: 11,
          color: C.warning,
          fontWeight: 600,
        }}
      >
        ⚠️ শুধুমাত্র একটি পণ্য বেছে নিন
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
        {products.map((p, i) => {
          const tc = typeColor(p.type);
          return (
            <button
              key={p.id}
              onClick={() => setSelected(p)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 11,
                padding: "11px 12px",
                background: C.bgMuted,
                border: `1px solid ${C.border}`,
                borderRadius: 12,
                cursor: "pointer",
                textAlign: "left",
                transition: "all .15s",
              }}
              onMouseEnter={(e) => (e.currentTarget.style.borderColor = C.primary)}
              onMouseLeave={(e) => (e.currentTarget.style.borderColor = C.border)}
            >
              <div
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: "50%",
                  background: tc.bg,
                  border: `1.5px solid ${tc.border}`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 13,
                  fontWeight: 700,
                  color: tc.color,
                  flexShrink: 0,
                }}
              >
                {i + 1}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div
                  style={{
                    fontWeight: 700,
                    fontSize: 13,
                    color: C.text,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {p.trade_name}
                </div>
                <div style={{ color: C.textMuted, fontSize: 11, marginTop: 1 }}>
                  {p.active_ingredient?.split(" ").slice(0, 4).join(" ")}
                </div>
                <div style={{ display: "flex", gap: 5, marginTop: 4, flexWrap: "wrap" }}>
                  <span
                    style={{
                      background: tc.bg,
                      border: `1px solid ${tc.border}`,
                      color: tc.color,
                      borderRadius: 10,
                      padding: "1px 7px",
                      fontSize: 10,
                      fontWeight: 700,
                    }}
                  >
                    {tc.label}
                  </span>
                  <span
                    style={{
                      background: C.bgSuccess,
                      border: `1px solid ${C.borderSuccess}`,
                      color: C.textSuccess,
                      borderRadius: 10,
                      padding: "1px 7px",
                      fontSize: 10,
                    }}
                  >
                    PHI:{p.phi_days}d
                  </span>
                  {p.resistance_risk === "high" && (
                    <span
                      style={{
                        background: C.bgDanger,
                        border: `1px solid ${C.borderDanger}`,
                        color: C.textDanger,
                        borderRadius: 10,
                        padding: "1px 7px",
                        fontSize: 10,
                      }}
                    >
                      ⚠️R
                    </span>
                  )}
                  {isBio(p.type) && (
                    <span
                      style={{
                        background: C.bgSuccess,
                        border: `1px solid ${C.borderSuccess}`,
                        color: C.textSuccess,
                        borderRadius: 10,
                        padding: "1px 7px",
                        fontSize: 10,
                      }}
                    >
                      🌿IPM
                    </span>
                  )}
                </div>
              </div>
              <span style={{ color: C.textLight, fontSize: 16, flexShrink: 0 }}>›</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}