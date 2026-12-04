// MoAPesticideRegistryView — DAE-registered pesticide database with MoA lookup
// Extracted from App.jsx (UI/UX Enhancement Plan refactor)

import { useState, useEffect } from "react";
import { lightThemeFull } from "../../data/themes.js";
import { getRegisteredProducts } from "../../data/pesticideRegistry.js";
import { lookupMoA } from "../../data/moaDatabase.js";

// Module-level cache for the lazy-loaded DAE pesticide database
let _agrichemDatabasePromise = null;
let _agrichemDatabaseCache = null;
function loadAgrichemDatabase() {
  if (_agrichemDatabaseCache) return Promise.resolve(_agrichemDatabaseCache);
  if (!_agrichemDatabasePromise) {
    _agrichemDatabasePromise = import("../../agrichem/data/pesticideMapper.ts")
      .then((mod) => {
        _agrichemDatabaseCache = mod.PESTICIDES_DATABASE_OFFICIAL;
        return _agrichemDatabaseCache;
      })
      .catch((err) => {
        _agrichemDatabasePromise = null; // allow retry on failure
        throw err;
      });
  }
  return _agrichemDatabasePromise;
}

/**
 * @param {Object} props
 * @param {Object} [props.C=lightThemeFull] - Theme tokens
 */
export default function MoAPesticideRegistryView({ C = lightThemeFull }) {
  const [query, setQuery] = useState("");
  const [selectedMoaFilter, setSelectedMoaFilter] = useState("ALL");

  // Lazy-load the 5,624-record DAE database only when this component
  // is first mounted. Until then, `agrichemResults` is empty and the
  // "বালাইনাশক ডাটাবেস" section shows a small loading indicator.
  const [agrichemDatabase, setAgrichemDatabase] = useState(null);
  const [agrichemDbLoading, setAgrichemDbLoading] = useState(true);
  const [agrichemDbError, setAgrichemDbError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    loadAgrichemDatabase()
      .then((db) => {
        if (!cancelled) {
          setAgrichemDatabase(db);
          setAgrichemDbLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setAgrichemDbError(err?.message || "Failed to load");
          setAgrichemDbLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const results = getRegisteredProducts({
    crop: query,
    pest: query,
    activeIngredient: query,
  }).filter((p) => {
    if (selectedMoaFilter === "ALL") return true;
    const moa = lookupMoA(p.activeIngredient);
    return moa && moa.type === selectedMoaFilter;
  });

  // ── Pesticide guide database (DAE-approved, full registry) integration ──
  const q = query.trim().toLowerCase();
  const agrichemResults =
    q && agrichemDatabase
      ? agrichemDatabase.filter((p) => {
          const haystack = [
            p.commonName,
            p.tradeName,
            p.registrationNo,
            p.formulation,
            p.type,
            ...(p.crops || []),
            ...(p.pests || []),
          ]
            .filter(Boolean)
            .join(" ")
            .toLowerCase();
          return haystack.includes(q);
        })
      : [];

  return (
    <div
      style={{
        background: C.bgCard,
        borderRadius: 14,
        padding: 16,
        marginTop: 16,
        border: `1.5px solid ${C.borderPurple || "#c084fc"}`,
        boxShadow: "0 4px 14px rgba(124,58,237,0.08)",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
        <div>
          <div style={{ fontWeight: 800, fontSize: 15, color: "#6d28d9" }}>
            🧪 বাংলাদেশে নিবন্ধিত বালাইনাশক ও MoA ডাটাবেজ
          </div>
          <div style={{ fontSize: 11, color: C.textMuted, marginTop: 2 }}>
            কৃষি সম্প্রসারণ অধিদপ্তর (DAE) অনুমোদিত ট্রেড নাম, মাত্রা, রেজিস্টার নম্বর ও FRAC/IRAC গ্রুপ অনুসন্ধান
          </div>
        </div>
        <div style={{ display: "flex", gap: 4 }}>
          {["ALL", "FRAC", "IRAC"].map((filter) => (
            <button
              key={filter}
              onClick={() => setSelectedMoaFilter(filter)}
              style={{
                fontSize: 10,
                fontWeight: 700,
                padding: "3px 8px",
                borderRadius: 6,
                border: "none",
                cursor: "pointer",
                background: selectedMoaFilter === filter ? "#7c3aed" : C.bgMuted,
                color: selectedMoaFilter === filter ? "#ffffff" : C.text,
              }}
            >
              {filter === "ALL" ? "সব" : filter}
            </button>
          ))}
        </div>
      </div>

      <input
        type="text"
        placeholder="ফসল, পোকা/রোগ, সক্রিয় উপাদান বা ব্র্যান্ড নাম লিখুন (যেমন: ধান, ব্লাস্ট, কার্বেন্ডাজিম, Amistar Top)..."
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        style={{
          width: "100%",
          padding: "10px 14px",
          borderRadius: 10,
          border: `1px solid ${C.border}`,
          fontSize: 12,
          background: C.bgInput || C.bgMuted,
          color: C.text,
          outline: "none",
          marginBottom: 12,
        }}
      />

      <div style={{ display: "grid", gap: 10, maxHeight: 380, overflowY: "auto", paddingRight: 4 }}>
        {results.length === 0 ? (
          <div style={{ textAlign: "center", padding: "20px 0", fontSize: 12, color: C.textMuted }}>
            🔍 কোনো নিবন্ধিত বালাইনাশক পাওয়া যায়নি। অন্য নাম বা ফসল লিখে অনুসন্ধান করুন।
          </div>
        ) : (
          results.slice(0, 30).map((prod, idx) => {
            const moa = lookupMoA(prod.activeIngredient);
            return (
              <div
                key={idx}
                style={{
                  background: C.bgMuted || "#f8fafc",
                  border: `1px solid ${C.border}`,
                  borderRadius: 10,
                  padding: "10px 12px",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
                  <div>
                    <span
                      style={{
                        fontSize: 9,
                        fontWeight: 700,
                        padding: "2px 6px",
                        borderRadius: 4,
                        background: prod.category === "Fungicide" ? "#dcfce7" : "#feefc3",
                        color: prod.category === "Fungicide" ? "#166534" : "#92400e",
                        marginRight: 6,
                      }}
                    >
                      {prod.category}
                    </span>
                    <strong style={{ fontSize: 13, color: C.text }}>{prod.tradeName}</strong>
                    <span style={{ fontSize: 10, color: C.textMuted, marginLeft: 6 }}>({prod.regNo})</span>
                  </div>
                  {moa && (
                    <span
                      style={{
                        fontSize: 10,
                        fontWeight: 700,
                        padding: "2px 8px",
                        borderRadius: 999,
                        background: moa.type === "FRAC" ? "#ede9fe" : "#fef3c7",
                        color: moa.type === "FRAC" ? "#6d28d9" : "#b45309",
                        border: `1px solid ${moa.type === "FRAC" ? "#c084fc" : "#fcd34d"}`,
                      }}
                    >
                      {moa.code}
                    </span>
                  )}
                </div>

                <div style={{ fontSize: 11, color: C.text, marginTop: 4 }}>
                  🧪 <strong>সক্রিয় উপাদান:</strong> {prod.activeIngredient}
                </div>
                <div style={{ fontSize: 11, color: C.textMuted, marginTop: 2 }}>
                  🏢 <strong>কোম্পানি:</strong> {prod.company} · 🌾 <strong>ফসল:</strong> {prod.crops} · 🐛{" "}
                  <strong>লক্ষ্য:</strong> {prod.pest}
                </div>
                <div style={{ fontSize: 11, color: "#006A4E", fontWeight: 700, marginTop: 4 }}>
                  📏 <strong>সুপারিশকৃত মাত্রা:</strong> {prod.dosage}
                </div>

                {moa && (
                  <div
                    style={{
                      marginTop: 6,
                      padding: "6px 8px",
                      borderRadius: 6,
                      background: moa.type === "FRAC" ? "#f5f3ff" : "#fffbeb",
                      fontSize: 10,
                      color: C.text,
                      lineHeight: 1.4,
                    }}
                  >
                    💡 <strong>MoA ক্রিয়া পদ্ধতি ({moa.code}):</strong> {moa.subGroupBn}
                    <br />
                    🔄 <strong>রোটেশন নির্দেশিকা:</strong> {moa.rotationNoteBn}
                  </div>
                )}
              </div>
            );
          })
        )}

        {/* ── Pesticide guide database results (shared chemical database) ── */}
        {q && (
          <div style={{ marginTop: 14, borderTop: `1px dashed ${C.border}`, paddingTop: 12 }}>
            <div style={{ fontWeight: 800, fontSize: 13, color: "#047857", marginBottom: 2 }}>
              🌿 বালাইনাশক ডাটাবেস — মিল পাওয়া ফলাফল{" "}
              {agrichemDbLoading ? "(লোড হচ্ছে...)" : agrichemDbError ? "(লোড ব্যর্থ)" : `(${agrichemResults.length})`}
            </div>
            {agrichemDbLoading ? (
              <div style={{ fontSize: 11, color: C.textMuted, padding: "8px 0" }}>
                ⏳ নিবন্ধিত বালাইনাশক ডাটাবেস লোড হচ্ছে...
              </div>
            ) : agrichemDbError ? (
              <div style={{ fontSize: 11, color: "#dc2626", padding: "8px 0" }}>
                ❌ ডাটাবেস লোড করতে সমস্যা: {agrichemDbError}
              </div>
            ) : agrichemResults.length === 0 ? (
              <div style={{ fontSize: 11, color: C.textMuted, padding: "8px 0" }}>
                বালাইনাশক ডাটাবেসে এই অনুসন্ধানের জন্য কিছু পাওয়া যায়নি।
              </div>
            ) : (
              <div style={{ display: "grid", gap: 8, maxHeight: 300, overflowY: "auto", paddingRight: 4 }}>
                {agrichemResults.slice(0, 20).map((p) => (
                  <div
                    key={p.id}
                    style={{
                      background: "#f0fdf4",
                      border: "1px solid #bbf7d0",
                      borderRadius: 10,
                      padding: "9px 12px",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
                      <div>
                        <span
                          style={{
                            fontSize: 9,
                            fontWeight: 700,
                            padding: "2px 6px",
                            borderRadius: 4,
                            background: p.type === "Fungicide" ? "#dcfce7" : "#feefc3",
                            color: p.type === "Fungicide" ? "#166534" : "#92400e",
                            marginRight: 6,
                          }}
                        >
                          {p.type}
                        </span>
                        <strong style={{ fontSize: 13, color: C.text }}>{p.tradeName}</strong>
                        <span style={{ fontSize: 10, color: C.textMuted, marginLeft: 6 }}>
                          {p.commonName}
                          {p.formulation ? ` (${p.formulation})` : ""}
                        </span>
                      </div>
                      {p.moaCode && (
                        <span
                          style={{
                            fontSize: 10,
                            fontWeight: 700,
                            padding: "2px 8px",
                            borderRadius: 999,
                            background: String(p.moaCode).startsWith("F") ? "#ede9fe" : "#fef3c7",
                            color: String(p.moaCode).startsWith("F") ? "#6d28d9" : "#b45309",
                          }}
                        >
                          {p.moaCode}
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: 11, color: C.text, marginTop: 4 }}>
                      🌾 <strong>ফসল:</strong> {(p.crops || []).join(", ") || "—"} · 🐛 <strong>লক্ষ্য:</strong>{" "}
                      {(p.pests || []).join(", ") || "—"}
                    </div>
                    <div style={{ fontSize: 11, color: "#006A4E", fontWeight: 700, marginTop: 3 }}>
                      📏 <strong>মাত্রা:</strong> {p.dosageRate}
                      {p.phiDays != null ? (
                        <span style={{ fontWeight: 400, color: C.textMuted }}> · PHI: {p.phiDays} দিন</span>
                      ) : null}
                      {p.toxicityClass ? (
                        <span style={{ fontWeight: 400, color: C.textMuted }}> · WHO: {p.toxicityClass}</span>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
