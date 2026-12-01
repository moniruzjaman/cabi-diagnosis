// AICopilotTab — AI copilot for extension officers
// Extracted from App.jsx (UI/UX Enhancement Plan refactor)

import React, { useState, useCallback } from "react";
import { lightThemeFull } from "../../data/themes.js";
import { signedFetch } from "../shared/apiUtils.js";
import { buildCaseContext } from "../../intelligence/copilotContext.js";

/**
 * @param {Object} props
 * @param {string} props.crop - Crop name
 * @param {string} props.district - District name
 * @param {Object} props.weather - Weather data
 * @param {string} props.locationName - Location name (unused)
 * @param {Function} props.signedFetch - Signed fetch function
 * @param {Object} props.caseObj - Case object for context
 * @param {Object} [props.C=lightThemeFull] - Theme tokens
 */
export default function AICopilotTab({ crop, district, weather, locationName: _locationName, signedFetch, caseObj, C = lightThemeFull }) {
  const [query, setQuery] = useState("");
  const [conversation, setConversation] = useState([]);
  const [loading, setLoading] = useState(false);

  const quickPrompts = [
    { label: "রোগ প্রতিরোধী জাত", q: "বাংলাদেশের কোন জাতগুলো এই রোগের বিরুদ্ধে প্রতিরোধী?" },
    { label: "FRAC/IRAC রোটেশন", q: "এই রোগের জন্য কীভাবে কীটনাশক/ছত্রাকনাশক রোটেশন করব? FRAC/IRAC গ্রুপ বলুন।" },
    { label: "DAE রিপোর্ট", q: "এই রোগের জন্য DAE-তে রিপোর্ট লেখার ফরম্যাট দিন।" },
    { label: "ফসল ক্যালেন্ডার", q: "এই ফসলের মৌসুম ক্যালেন্ডার ও ঝুঁকি সময় কখন?" },
    { label: "IPM পিরামিড", q: "এই রোগের জন্য IPM পিরামিড বিস্তারিত বলুন।" },
    { label: "ETL মাত্রা", q: "এই পোকার Economic Threshold Level কত? কখন ব্যবস্থা নেব?" },
  ];

  const askCopilot = useCallback(
    async (question) => {
      if (!question.trim()) return;
      const userMsg = { role: "user", text: question };
      setConversation((prev) => [...prev, userMsg]);
      setLoading(true);
      setQuery("");
      try {
        const systemPrompt = `You are an AI Copilot for Bangladesh DAE extension officers. Provide expert agronomic advice in simple Bangla with English technical terms in brackets. Be specific to Bangladesh conditions, reference BRRI/BARI/DAE recommendations. Keep responses practical and actionable. Crop context: ${crop || "N/A"}, District: ${district || "N/A"}, Weather: ${weather ? `${weather.temp}°C, ${weather.humidity}% humidity` : "N/A"}.${
          buildCaseContext(caseObj) ? `\n\n${buildCaseContext(caseObj)}` : ""
        }`;
        const res = await signedFetch("/api/diagnose", {
          method: "POST",
          body: JSON.stringify({ systemPrompt, messages: [{ role: "user", content: question }] }),
        });
        const data = await res.json();
        const text = data.content?.map((b) => b.text || "").join("\n") || "উত্তর পাওয়া যায়নি।";
        setConversation((prev) => [...prev, { role: "assistant", text, provider: data.provider }]);
      } catch (e) {
        setConversation((prev) => [...prev, { role: "assistant", text: "ত্রুটি হয়েছে: " + e.message }]);
      } finally {
        setLoading(false);
      }
    },
    [crop, district, weather, caseObj, signedFetch],
  );

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12, animation: "fadeIn .3s ease" }}>
      <div
        style={{
          background: `linear-gradient(135deg,${C.primaryXDark},${C.primary})`,
          borderRadius: 18,
          padding: 16,
          color: "#fff",
        }}
      >
        <div style={{ fontWeight: 800, fontSize: 20, marginBottom: 6 }}>🤖 AI কোপাইলট</div>
        <div style={{ fontSize: 13, opacity: 0.9, lineHeight: 1.6 }}>
          DAE কর্মকর্তাদের জন্য — রোগ নির্ণয়, IPM, FRAC/IRAC, জাত নির্বাচন ও রিপোর্টিং সহায়তা।
        </div>
      </div>
      {/* Quick prompts */}
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        {quickPrompts.map((p) => (
          <button
            key={p.label}
            onClick={() => askCopilot(p.q)}
            style={{
              padding: "6px 10px",
              borderRadius: 999,
              border: `1px solid ${C.border}`,
              background: C.bgCard,
              cursor: "pointer",
              fontSize: 11,
              color: C.text,
              fontWeight: 600,
            }}
          >
            {p.label}
          </button>
        ))}
      </div>
      {/* Conversation */}
      <div style={{ maxHeight: 400, overflowY: "auto", display: "flex", flexDirection: "column", gap: 10 }}>
        {conversation.map((msg, i) => (
          <div
            key={i}
            style={{
              background: msg.role === "user" ? C.bgMuted : C.bgCard,
              border: `1px solid ${C.border}`,
              borderRadius: 14,
              padding: 12,
              fontSize: 13,
              lineHeight: 1.7,
              color: C.text,
            }}
          >
            <div style={{ fontSize: 10, color: C.textMuted, fontWeight: 600, marginBottom: 4 }}>
              {msg.role === "user" ? "👤 আপনি" : "🤖 কোপাইলট"}{" "}
              {msg.provider && <span style={{ fontSize: 9, color: C.textLight }}> · {msg.provider}</span>}
            </div>
            <div style={{ whiteSpace: "pre-wrap" }}>{msg.text}</div>
          </div>
        ))}
        {loading && (
          <div style={{ padding: 12, textAlign: "center", color: C.textMuted, fontSize: 12 }}>⏳ কোপাইলট ভাবছে...</div>
        )}
      </div>
      {/* Input */}
      <div style={{ display: "flex", gap: 8 }}>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && askCopilot(query)}
          placeholder="প্রশ্ন করুন... (Enter পাঠান)"
          style={{
            flex: 1,
            padding: "10px 14px",
            borderRadius: 12,
            border: `1px solid ${C.border}`,
            fontSize: 13,
            outline: "none",
          }}
        />
        <button
          onClick={() => askCopilot(query)}
          disabled={loading || !query.trim()}
          style={{
            padding: "10px 16px",
            borderRadius: 12,
            border: "none",
            background: query.trim() ? C.primary : C.border,
            color: "#fff",
            fontWeight: 700,
            cursor: query.trim() ? "pointer" : "not-allowed",
            fontSize: 13,
          }}
        >
          পাঠান
        </button>
      </div>
    </div>
  );
}