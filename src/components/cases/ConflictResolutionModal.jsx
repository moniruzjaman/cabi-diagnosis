// ============================================================
// Plant Detective — Crop Health Intelligence (Phase 4)
// ConflictResolutionModal — resolves local ↔ server case conflicts
// (UI/UX Enhancement Plan §9: Sync conflict UI)
// ============================================================

import { lightThemeFull } from "../../data/themes.js";
import { Badge } from "../ui/index.js";

/**
 * @param {Object} props
 * @param {Object} [props.C] - active theme tokens
 * @param {Object} props.conflict - { local: Case, server: Case, field: string }
 * @param {(choice: 'local'|'server'|'merge', mergedData?: Object) => void} props.onResolve
 * @param {() => void} props.onDismiss
 */
export default function ConflictResolutionModal({
  C = lightThemeFull,
  conflict,
  onResolve,
  onDismiss,
}) {
  if (!conflict) return null;

  const { local, server, field } = conflict;
  const fieldLabel = field === "severity" ? "রোগের জোর" : field === "status" ? "কেস স্ট্যাটাস" : field;

  // Compute merged suggestion (for severity: take max; for status: prefer active)
  const getMerged = () => {
    if (field === "severity") {
      const levels = { none: 0, low: 1, moderate: 2, high: 3, severe: 4 };
      const lvl = levels[local.severity] >= levels[server.severity] ? local.severity : server.severity;
      return { ...local, severity: lvl };
    }
    if (field === "status") {
      const activeStatuses = ["active", "monitoring", "needs_attention"];
      const localActive = activeStatuses.includes(local.status);
      const serverActive = activeStatuses.includes(server.status);
      return { ...local, status: localActive ? local.status : server.status };
    }
    return { ...local, [field]: server[field] };
  };

  const merged = getMerged();

  return (
    <div
      onClick={onDismiss}
      role="dialog"
      aria-modal="true"
      aria-label="সিঙ্ক সংঘর্ষ সমাধান"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 600,
        background: "rgba(0,0,0,0.5)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: C.bgCard,
          borderRadius: 18,
          border: `1px solid ${C.border}`,
          width: "100%",
          maxWidth: 420,
          maxHeight: "85vh",
          overflowY: "auto",
          boxShadow: "0 24px 64px rgba(0,0,0,0.2)",
        }}
      >
        {/* Header */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            padding: "16px 18px",
            borderBottom: `1px solid ${C.border}`,
            position: "sticky",
            top: 0,
            background: C.bgCard,
          }}
        >
          <span style={{ fontSize: 24 }}>⚠️</span>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 16, fontWeight: 800, color: C.text }}>সিঙ্ক সংঘর্ষ · Sync Conflict</div>
            <div style={{ fontSize: 11, color: C.textMuted }}>একই কেস দুটি ডিভাইসে সম্পাদিত হয়েছে</div>
          </div>
        </div>

        <div style={{ padding: "16px 18px" }}>
          {/* Conflict summary */}
          <div
            style={{
              padding: "12px",
              borderRadius: 12,
              background: C.bgWarning,
              border: `1px solid ${C.borderWarning}`,
              marginBottom: 16,
            }}
          >
            <div style={{ fontSize: 12, fontWeight: 700, color: C.warning, marginBottom: 4 }}>
              {fieldLabel} ক্ষেত্রে পার্থক্য
            </div>
            <div style={{ fontSize: 11, color: C.text }}>
              লোকাল: <strong>{local[field] || "—"}</strong> · সার্ভার: <strong>{server[field] || "—"}</strong>
            </div>
          </div>

          {/* Three-way comparison */}
          <div style={{ marginBottom: 16 }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: C.textMuted, marginBottom: 8, letterSpacing: 0.5 }}>
              তির માર্গে তুলনা · THREE-WAY VIEW
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
              {/* Local */}
              <div
                style={{
                  padding: 12,
                  borderRadius: 12,
                  border: `1.5px solid ${C.primary}`,
                  background: C.bgCard,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 8 }}>
                  <Badge C={C} tone="info" icon="📱" size="sm">
                    লোকাল
                  </Badge>
                </div>
                <div style={{ fontSize: 13, fontWeight: 700, color: C.text }}>
                  {local[field] || "—"}
                </div>
                <div style={{ fontSize: 10, color: C.textMuted, marginTop: 4 }}>
                  আপডেট: {local.updatedAt ? new Date(local.updatedAt).toLocaleString("bn-BD") : "—"}
                </div>
              </div>

              {/* Server */}
              <div
                style={{
                  padding: 12,
                  borderRadius: 12,
                  border: `1.5px solid ${C.blue}`,
                  background: C.bgCard,
                }}
              >
                <div style={{ display: "flex", alignItems: center, gap: 6, marginBottom: 8 }}>
                  <Badge C={C} tone="info" icon="☁️" size="sm">
                    সার্ভার
                  </Badge>
                </div>
                <div style={{ fontSize: 13, fontWeight: 700, color: C.text }}>
                  {server[field] || "—"}
                </div>
                <div style={{ fontSize: 10, color: C.textMuted, marginTop: 4 }}>
                  আপডেট: {server.updatedAt ? new Date(server.updatedAt).toLocaleString("bn-BD") : "—"}
                </div>
              </div>

              {/* Merged suggestion */}
              <div
                style={{
                  padding: 12,
                  borderRadius: 12,
                  border: `1.5px solid ${C.success}`,
                  background: `${C.bgSuccess || "#f0fdf4"}`,
                }}
              >
                <div style={{ display: "flex", alignItems: center, gap: 6, marginBottom: 8 }}>
                  <Badge C={C} tone="success" icon="✨" size="sm">
                    প্রস্তাবিত
                  </Badge>
                </div>
                <div style={{ fontSize: 13, fontWeight: 700, color: C.success }}>
                  {merged[field] || "—"}
                </div>
                <div style={{ fontSize: 10, color: C.textMuted, marginTop: 4 }}>
                  স্মার্ট মার্জ
                </div>
              </div>
            </div>
          </div>

          {/* Full case context */}
          <details style={{ marginBottom: 16 }}>
            <summary style={{ fontSize: 11, color: C.textMuted, cursor: "pointer" }}>
              পুরো কেসের বিবরণ দেখুন
            </summary>
            <div style={{ marginTop: 8, fontSize: 11, color: C.text, lineHeight: 1.8 }}>
              <div><strong>ফসল:</strong> {local.crop || server.crop || "—"}</div>
              <div><strong>জেলা:</strong> {local.district || server.district || "—"}</div>
              <div><strong>স্ট্যাটাস:</strong> {local.status || server.status || "—"}</div>
              <div><strong>জোর:</strong> {local.severity || server.severity || "—"}</div>
              <div><strong>লক্ষণ:</strong> {local.symptomSummary || server.symptomSummary || "—"}</div>
            </div>
          </details>

          {/* Action buttons */}
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <button
              type="button"
              onClick={() => onResolve("local")}
              style={{
                width: "100%",
                padding: "12px 16px",
                borderRadius: 12,
                border: `1.5px solid ${C.primary}`,
                background: C.primary,
                color: "#fff",
                fontSize: 14,
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              লোকাল ভার্সন রাখুন · Keep Local
            </button>

            <button
              type="button"
              onClick={() => onResolve("server")}
              style={{
                width: "100%",
                padding: "12px 16px",
                borderRadius: 12,
                border: `1.5px solid ${C.blue}`,
                background: C.blue,
                color: "#fff",
                fontSize: 14,
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              সার্ভার ভার্সন নিন · Take Server
            </button>

            <button
              type="button"
              onClick={() => onResolve("merge", merged)}
              style={{
                width: "100%",
                padding: "12px 16px",
                borderRadius: 12,
                border: `1.5px solid ${C.success}`,
                background: C.success,
                color: "#fff",
                fontSize: 14,
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              স্মার্ট মার্জ ব্যবহার করুন · Smart Merge (Recommended)
            </button>

            <button
              type="button"
              onClick={onDismiss}
              style={{
                width: "100%",
                padding: "10px 16px",
                borderRadius: 12,
                border: `1px solid ${C.border}`,
                background: C.bgMuted,
                color: C.textMuted,
                fontSize: 13,
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              পরে সিদ্ধান্ত নেব · Decide Later
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}