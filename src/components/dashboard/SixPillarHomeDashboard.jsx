// SixPillarHomeDashboard — main home dashboard with six-pillar workflow
// Extracted from App.jsx (UI/UX Enhancement Plan refactor)

import { lightThemeFull } from "../../data/themes.js";
import { getCaseStats, getActiveCases, getDueReminders, getLearningInsights } from "../../data/cropHealthCases.js";
import { getCurrentRiskAlerts } from "../../data/cropCalendar.js";
import TodayDecisionView from "../TodayDecisionView.jsx";
import SixPillarGrid from "./SixPillarGrid.jsx";
import MarketPriceTicker from "./MarketPriceTicker.jsx";
import HomeUrgentStrip from "./HomeUrgentStrip.jsx";

/**
 * @param {Object} props
 * @param {Object} [props.C=lightThemeFull] - Theme tokens
 * @param {Object} props.coords - Coordinates
 * @param {string} props.locationName - Location name
 * @param {Object} props.form - Form state
 * @param {Array} props.history - Diagnosis history
 * @param {number} props.caseTick - Case refresh tick
 * @param {Function} props.onPillar - Pillar navigation callback
 * @param {Function} props.onDiagnose - Diagnose callback
 * @param {Function} props.onOpenCase - Open case callback
 * @param {Function} props.onOpenLearn - Open learn callback
 */
export default function SixPillarHomeDashboard({
  C = lightThemeFull,
  coords,
  locationName,
  form,
  history,
  caseTick,
  onPillar,
  onDiagnose,
  onOpenCase,
  onOpenLearn,
}) {
  void caseTick; // re-render signal when local case data changes
  const caseStats = getCaseStats();
  const allActiveCases = getActiveCases();
  const allDueReminders = getDueReminders();
  const activeCaseCount = allActiveCases.length;
  const dueReminderCount = allDueReminders.length;
  const activeCases = allActiveCases.slice(0, 3);
  const dueReminders = allDueReminders.slice(0, 3);
  const insights = getLearningInsights().slice(0, 2);
  const alerts = getCurrentRiskAlerts().slice(0, 3);
  const recentHistory = [...(history || [])].slice(-3).reverse();
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "শুভ সকাল" : hour < 17 ? "শুভ অপরাহ্ন" : "শুভ সন্ধ্যা";

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      {/* A/B — branded welcome header with crop & location context */}
      <div
        className="ud-editorial-shadow"
        style={{
          borderRadius: 18,
          padding: "16px 18px",
          background: `linear-gradient(135deg, ${C.primaryXDark || "#023E11"} 0%, ${C.primaryDark} 55%, ${C.primary} 100%)`,
          color: "#fff",
          position: "relative",
          overflow: "hidden",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <img
            src="/cabi-logo.png"
            alt="উদ্ভিদ গোয়েন্দা"
            style={{
              width: 46,
              height: 46,
              borderRadius: 12,
              objectFit: "cover",
              border: "2px solid rgba(255,255,255,0.35)",
            }}
          />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 16, fontWeight: 800, letterSpacing: -0.3 }}>{greeting} 👋</div>
            <div
              style={{
                fontSize: 11,
                opacity: 0.9,
                marginTop: 1,
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              উদ্ভিদ গোয়েন্দা · Crop Health Intelligence
            </div>
          </div>
        </div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 10 }}>
          {(form.crop || locationName || form.season) && (
            <span
              style={{
                fontSize: 10.5,
                background: "rgba(255,255,255,0.16)",
                borderRadius: 999,
                padding: "3px 10px",
                fontWeight: 600,
              }}
            >
              🌾 {form.crop || "ফসল নির্বাচন করুন"}
            </span>
          )}
          <span
            style={{
              fontSize: 10.5,
              background: "rgba(255,255,255,0.16)",
              borderRadius: 999,
              padding: "3px 10px",
              fontWeight: 600,
            }}
          >
            📍 {locationName || form.district || "অবস্থান অজানা"}
          </span>
          <span
            style={{
              fontSize: 10.5,
              background: "rgba(255,255,255,0.16)",
              borderRadius: 999,
              padding: "3px 10px",
              fontWeight: 600,
            }}
          >
            🗓️ {form.season || "মৌসুম"}
          </span>
        </div>
        {/* D — prominent Scan & Diagnose action */}
        <button
          onClick={onDiagnose}
          style={{
            marginTop: 12,
            width: "100%",
            padding: "13px 16px",
            borderRadius: 14,
            border: "none",
            background: C.accent || "#F0B90B",
            color: "#231a00",
            fontSize: 15,
            fontWeight: 800,
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 8,
            boxShadow: "0 4px 14px rgba(0,0,0,0.25)",
          }}
        >
          <span aria-hidden="true" style={{ fontSize: 18 }}>
            📷
          </span>
          স্ক্যান ও নির্ণয় করুন — Scan & Diagnose
        </button>
      </div>

      {/* 3 — urgent case / alert strip (plan §7.1 item 3) */}
      {(dueReminderCount > 0 || activeCaseCount > 0) && (
        <HomeUrgentStrip
          C={C}
          dueCount={dueReminderCount}
          activeCount={activeCaseCount}
          firstDueCaseId={dueReminders[0]?.case?.id || null}
          onOpenCase={onOpenCase}
          onPillar={onPillar}
        />
      )}

      {/* 4 — today's decision card (plan §7.1 item 4) */}
      <TodayDecisionView C={C} coords={coords} locationName={locationName} history={history} />

      {/* 5 — six-pillar workflow summary (plan §7.1 item 5) */}
      <SixPillarGrid C={C} onPillar={onPillar} caseStats={caseStats} />

      {/* 6 — weather & seasonal disease risk (plan §7.1 item 6) */}
      {alerts.length > 0 && (
        <div
          style={{
            background: C.bgDanger,
            borderRadius: 14,
            padding: 14,
            border: `1px solid ${C.borderDanger}`,
          }}
        >
          <div style={{ fontWeight: 700, fontSize: 13, color: C.danger, marginBottom: 6 }}>
            ⚠️ এই মৌসুমে ঝুঁকি (PREVENT)
          </div>
          {alerts.map((a, i) => (
            <button
              key={i}
              onClick={() => onPillar({ id: "prevent" })}
              style={{
                display: "block",
                width: "100%",
                textAlign: "left",
                background: "none",
                border: "none",
                cursor: "pointer",
                padding: 0,
                marginBottom: 3,
              }}
            >
              <span style={{ fontSize: 12, color: C.text }}>
                {a.icon} {a.crop}: {a.keyDiseases.join(", ")}
              </span>
            </button>
          ))}
          <div style={{ fontSize: 10, color: C.textDanger, marginTop: 4 }}>প্রতিরোধ পরিকল্পনা দেখতে ট্যাপ করুন →</div>
          <button
            onClick={() => onPillar({ id: "risk" })}
            style={{
              display: "block",
              width: "100%",
              textAlign: "left",
              background: "none",
              border: "none",
              cursor: "pointer",
              padding: 0,
              marginTop: 6,
            }}
          >
            <span style={{ fontSize: 12, color: C.danger, fontWeight: 700 }}>⚠️ ঝুঁকি রাডার দেখুন →</span>
          </button>
        </div>
      )}

      {/* 7 — follow-up reminders + active cases + recent diagnoses */}
      {dueReminders.length > 0 && (
        <div
          style={{
            background: C.bgWarning,
            border: `1px solid ${C.borderWarning}`,
            borderRadius: 14,
            padding: 14,
          }}
        >
          <div style={{ fontWeight: 800, fontSize: 13, color: C.textWarning, marginBottom: 8 }}>
            ⏰ ফলো-আপ রিমাইন্ডার ({dueReminders.length})
          </div>
          {dueReminders.map(({ case: c, reminder }) => (
            <button
              key={reminder.id}
              onClick={() => onOpenCase(c.id)}
              style={{
                display: "flex",
                justifyContent: "space-between",
                gap: 8,
                width: "100%",
                textAlign: "left",
                background: C.bgCard,
                border: `1px solid ${C.borderWarning}`,
                borderRadius: 10,
                padding: "8px 10px",
                marginBottom: 6,
                cursor: "pointer",
                color: C.text,
              }}
            >
              <span style={{ fontSize: 12, fontWeight: 700 }}>
                {c.crop} — {c.diagnosisEvidence?.diseaseNameBn || "কেস"}
              </span>
              <span style={{ fontSize: 10, color: C.textMuted, whiteSpace: "nowrap" }}>
                {new Date(reminder.dueAt).toLocaleDateString("bn-BD", { day: "numeric", month: "short" })}
              </span>
            </button>
          ))}
        </div>
      )}

      <div
        style={{
          background: C.bgCard,
          border: `1px solid ${C.border}`,
          borderRadius: 16,
          padding: 14,
          boxShadow: C.shadow,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
          <div style={{ fontWeight: 800, fontSize: 13.5, color: C.primaryDark }}>📋 চলমান ক্ষেতের কেস (MONITOR)</div>
          {activeCases.length > 0 && (
            <button
              onClick={() => onPillar({ id: "monitor" })}
              style={{
                fontSize: 11,
                fontWeight: 700,
                color: C.primary,
                background: "none",
                border: "none",
                cursor: "pointer",
              }}
            >
              সব দেখুন →
            </button>
          )}
        </div>
        {activeCases.length === 0 ? (
          <div style={{ fontSize: 11.5, color: C.textMuted, lineHeight: 1.6 }}>
            কোনো চলমান কেস নেই। রোগ নির্ণয়ের পর রিপোর্ট থেকে <b>“কেসে সংরক্ষণ”</b> করলে এখানে ফলো-আপ দেখা যাবে।
          </div>
        ) : (
          activeCases.map((c) => (
            <button
              key={c.id}
              onClick={() => onOpenCase(c.id)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                width: "100%",
                textAlign: "left",
                background: C.bgMuted,
                border: `1px solid ${C.border}`,
                borderRadius: 10,
                padding: "9px 12px",
                marginBottom: 6,
                cursor: "pointer",
                color: C.text,
              }}
            >
              <span aria-hidden="true" style={{ fontSize: 18 }}>
                🌾
              </span>
              <span style={{ flex: 1, minWidth: 0 }}>
                <span style={{ display: "block", fontSize: 12.5, fontWeight: 700 }}>
                  {c.crop} {c.diagnosisEvidence?.diseaseNameBn ? `— ${c.diagnosisEvidence.diseaseNameBn}` : ""}
                </span>
                <span style={{ display: "block", fontSize: 10, color: C.textMuted }}>
                  {c.status === "monitoring" ? "পর্যবেক্ষণে" : "চলমান"} ·{" "}
                  {new Date(c.updatedAt).toLocaleDateString("bn-BD", { day: "numeric", month: "short" })} ·{" "}
                  {c.observations?.length || 0} পর্যবেক্ষণ
                </span>
              </span>
              <span aria-hidden="true" style={{ color: C.textLight }}>
                →
              </span>
            </button>
          ))
        )}
      </div>

      {recentHistory.length > 0 && (
        <div
          style={{
            background: C.bgCard,
            border: `1px solid ${C.border}`,
            borderRadius: 16,
            padding: 14,
            boxShadow: C.shadow,
          }}
        >
          <div style={{ fontWeight: 800, fontSize: 13.5, color: C.primaryDark, marginBottom: 8 }}>
            🕘 সাম্প্রতিক নির্ণয় (DETECT)
          </div>
          {recentHistory.map((h, i) => (
            <div
              key={i}
              style={{
                fontSize: 11.5,
                color: C.text,
                padding: "6px 0",
                borderBottom: i < recentHistory.length - 1 ? `1px dashed ${C.border}` : "none",
              }}
            >
              <span style={{ fontWeight: 700 }}>{h.crop || "ফসল"}</span>{" "}
              <span style={{ color: C.textMuted }}>
                · {h.date} · {(h.resultPreview || "").slice(0, 46)}
                {(h.resultPreview || "").length > 46 ? "…" : ""}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* 8 — recommended learning resources (plan §7.1 item 8) */}
      <div
        style={{
          background: C.bgCard,
          border: `1px solid ${C.border}`,
          borderRadius: 16,
          padding: 14,
          boxShadow: C.shadow,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
          <div style={{ fontWeight: 800, fontSize: 13.5, color: C.primaryDark }}>🎓 আপনার জন্য শেখা (LEARN)</div>
          <button
            onClick={onOpenLearn}
            style={{
              fontSize: 11,
              fontWeight: 700,
              color: C.primary,
              background: "none",
              border: "none",
              cursor: "pointer",
            }}
          >
            সব দেখুন →
          </button>
        </div>
        {insights.length > 0 ? (
          insights.map((ins) => (
            <div
              key={ins.id}
              style={{
                background: C.bgPurple,
                border: `1px solid ${C.borderPurple}`,
                borderRadius: 10,
                padding: "8px 10px",
                marginBottom: 6,
              }}
            >
              <div style={{ fontSize: 11.5, fontWeight: 700, color: C.textPurple, lineHeight: 1.5 }}>
                🧑‍🌾 আপনার মাঠ-শিক্ষা: {ins.crop} — {ins.diseaseNameBn || ins.diseaseName}
              </div>
              {ins.lesson && (
                <div style={{ fontSize: 10.5, color: C.textMuted, marginTop: 2, lineHeight: 1.5 }}>{ins.lesson}</div>
              )}
            </div>
          ))
        ) : (
          <div style={{ fontSize: 11.5, color: C.textMuted, lineHeight: 1.6 }}>
            CABI ৫-ধাপ নির্ণয় প্রোটোকল, ভিজ্যুয়াল রোগ লাইব্রেরি ও ৫টি গেম — “শিখুন” স্তম্ভে। কেস সম্পন্ন হলে আপনার
            নিজের মাঠ-শিক্ষাও এখানে যুক্ত হবে।
          </div>
        )}
      </div>

      {/* 9 — supporting market information (plan §7.1 item 9) */}
      <MarketPriceTicker C={C} />
    </div>
  );
}
