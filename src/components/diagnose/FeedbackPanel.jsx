// FeedbackPanel — user feedback collection for diagnosis results
// Extracted from App.jsx (UI/UX Enhancement Plan refactor)

import { useState } from "react";
import { lightThemeFull } from "../../data/themes.js";
import { buildFeedbackMessage, postJson } from "../shared/apiUtils.js";

/**
 * @param {Object} props
 * @param {string} props.context - App section context
 * @param {string} props.summary - Diagnosis summary
 * @param {string} props.userEmail - User email
 * @param {Function} props.onEmailChange - Email change callback
 * @param {Object} props.visitorStats - Visitor statistics
 * @param {string} props.visitorId - Visitor ID
 * @param {Object} [props.C=lightThemeFull] - Theme tokens
 */
export default function FeedbackPanel({
  context,
  summary,
  userEmail,
  onEmailChange,
  visitorStats,
  visitorId,
  C = lightThemeFull,
}) {
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [feedback, setFeedback] = useState("");
  const [status, setStatus] = useState("");
  const quickNotes = [
    "খুব কাজে লেগেছে",
    "ভাষা আরও সহজ দরকার",
    "আরও ছবি/ইনফোগ্রাফ চাই",
    "এখানে বাগ আছে",
    "নতুন ফসল যোগ করুন",
  ];
  const payload = buildFeedbackMessage({
    context,
    rating,
    feedback,
    email: userEmail,
    summary,
    visits: visitorStats?.visits,
  });
  const saveFeedback = async () => {
    try {
      const items = JSON.parse(localStorage.getItem("ud-feedback-log") || "[]");
      items.push({ context, rating, feedback, email: userEmail, summary, date: new Date().toISOString() });
      localStorage.setItem("ud-feedback-log", JSON.stringify(items.slice(-50)));
    } catch {}
    try {
      await postJson("/api/feedback", { context, rating, feedback, email: userEmail, summary, visitorId });
    } catch {}
  };
  const handleCopy = async () => {
    await saveFeedback();
    try {
      await navigator.clipboard.writeText(payload);
      setStatus("কপি হয়েছে");
    } catch {
      setStatus("কপি করা যায়নি");
    }
  };
  const mailto = `mailto:?subject=${encodeURIComponent(`Udbhid Goenda feedback - ${context}`)}&body=${encodeURIComponent(payload)}`;
  return (
    <div
      className="ud-editorial-shadow"
      style={{
        marginTop: 16,
        background: `linear-gradient(135deg,${C.bgCard},${C.bgMuted})`,
        border: `1px solid ${C.border}`,
        borderRadius: 28,
        padding: 18,
        boxShadow: C.shadow,
      }}
    >
      <button
        onClick={() => setOpen((o) => !o)}
        style={{
          width: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 10,
          flexWrap: "wrap",
          background: "none",
          border: "none",
          cursor: "pointer",
          padding: 0,
        }}
      >
        <div style={{ textAlign: "left" }}>
          <div style={{ fontWeight: 800, fontSize: 15, color: C.primaryDark }}>⭐ রেটিং ও মতামত</div>
          <div style={{ fontSize: 12, color: C.textMuted }}>এই অংশ শেষে আপনার মতামত কপি করুন বা এক ক্লিকে পাঠান.</div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ fontSize: 11, color: C.textMuted }}>
            This browser: {visitorStats?.visits || 1} · Total: {visitorStats?.totalVisits || visitorStats?.visits || 1}
          </span>
          <span style={{ color: C.primary, fontSize: 13 }}>{open ? "▲" : "▼"}</span>
        </div>
      </button>
      {open && (
        <>
          <div style={{ marginTop: 10 }}>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 12 }}>
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  onClick={() => setRating(star)}
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 14,
                    border: `1px solid ${rating >= star ? "#fbbf24" : C.border}`,
                    background: rating >= star ? C.bgWarning : C.bgCard,
                    cursor: "pointer",
                    fontSize: 22,
                  }}
                >
                  {rating >= star ? "★" : "☆"}
                </button>
              ))}
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 10 }}>
              {quickNotes.map((note) => (
                <button
                  key={note}
                  onClick={() =>
                    setFeedback((prev) => (prev ? `${prev}${prev.includes(note) ? "" : "; " + note}` : note))
                  }
                  style={{
                    padding: "7px 10px",
                    borderRadius: 999,
                    border: `1px solid ${C.border}`,
                    background: C.bgMuted,
                    cursor: "pointer",
                    fontSize: 11,
                  }}
                >
                  {note}
                </button>
              ))}
            </div>
            <textarea
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              placeholder="কি ভালো লেগেছে, কোথায় সমস্যা, কী নতুন চাই..."
              rows={3}
              style={{
                width: "100%",
                border: `1px solid ${C.border}`,
                borderRadius: 12,
                padding: "10px 12px",
                resize: "vertical",
                marginBottom: 10,
                fontSize: 13,
              }}
            />
            <input
              name="email"
              autoComplete="email"
              inputMode="email"
              value={userEmail}
              onChange={(e) => onEmailChange(e.target.value)}
              placeholder="ইমেইল দিন (ব্রাউজার থাকলে নিজে ভরতে পারে)"
              style={{
                width: "100%",
                border: `1px solid ${C.border}`,
                borderRadius: 12,
                padding: "10px 12px",
                marginBottom: 10,
                fontSize: 13,
              }}
            />
            <div style={{ fontSize: 11, color: C.textLight, marginBottom: 12 }}>
              ব্রাউজার নিরাপত্তার কারণে ইমেইল সরাসরি পড়া যায় না। তবে `autocomplete=email` দেওয়া আছে, তাই সেভ করা ইমেইল
              থাকলে ব্রাউজার নিজে সাজেস্ট/অটোফিল করতে পারবে.
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button
                onClick={handleCopy}
                style={{
                  padding: "10px 14px",
                  borderRadius: 12,
                  border: "none",
                  background: C.primary,
                  color: "#fff",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                📋 কপি করুন
              </button>
              <a
                href={mailto}
                onClick={() => {
                  saveFeedback();
                }}
                style={{
                  padding: "10px 14px",
                  borderRadius: 12,
                  border: `1px solid ${C.border}`,
                  background: C.bgSuccess,
                  color: C.primary,
                  textDecoration: "none",
                  fontWeight: 700,
                }}
              >
                ✉️ ক্লিকে পাঠান
              </a>
              {status && <div style={{ padding: "10px 0", fontSize: 12, color: C.textMuted }}>{status}</div>}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
