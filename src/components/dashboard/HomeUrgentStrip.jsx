// HomeUrgentStrip — urgent case/follow-up alert banner
// Extracted from App.jsx (UI/UX Enhancement Plan refactor)

import { lightThemeFull } from "../../data/themes.js";

/**
 * @param {Object} props
 * @param {Object} [props.C=lightThemeFull] - Theme tokens
 * @param {number} props.dueCount - Due reminder count
 * @param {number} props.activeCount - Active case count
 * @param {string} props.firstDueCaseId - First due case ID
 * @param {Function} props.onOpenCase - Open case callback
 * @param {Function} props.onPillar - Pillar navigation callback
 */
export default function HomeUrgentStrip({
  C = lightThemeFull,
  dueCount,
  activeCount,
  firstDueCaseId,
  onOpenCase,
  onPillar,
}) {
  const urgent = dueCount > 0;
  const bg = urgent ? C.bgDanger : C.bgWarning;
  const border = urgent ? C.borderDanger : C.borderWarning;
  const fg = urgent ? C.textDanger : C.textWarning;
  const label = urgent
    ? `এখন প্রয়োজন: ${dueCount}টি ফলো-আপ রিমাইন্ডার সময় হয়েছে`
    : `এখন প্রয়োজন: ${activeCount}টি চলমান কেস পর্যবেক্ষণ করুন`;
  return (
    <button
      type="button"
      onClick={() => (urgent && firstDueCaseId ? onOpenCase(firstDueCaseId) : onPillar({ id: "monitor" }))}
      style={{
        display: "flex",
        alignItems: "center",
        gap: 10,
        width: "100%",
        textAlign: "left",
        background: bg,
        border: `1px solid ${border}`,
        borderRadius: 14,
        padding: "12px 14px",
        cursor: "pointer",
        color: fg,
        minHeight: 44,
      }}
    >
      <span aria-hidden="true" style={{ fontSize: 20 }}>
        {urgent ? "🚨" : "👁️"}
      </span>
      <span style={{ flex: 1, fontSize: 12.5, fontWeight: 800, lineHeight: 1.5 }}>{label}</span>
      <span aria-hidden="true" style={{ fontSize: 14 }}>
        →
      </span>
    </button>
  );
}
