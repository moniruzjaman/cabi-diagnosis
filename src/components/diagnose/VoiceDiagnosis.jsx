// VoiceDiagnosis — voice input for symptoms (Bangla)
// Extracted from App.jsx (UI/UX Enhancement Plan refactor)

import { useState, useRef, useCallback } from "react";
import { lightThemeFull } from "../../data/themes.js";

/**
 * @param {Object} props
 * @param {Function} props.onResult - Callback with transcript
 * @param {string} [props.activeCrop] - Active crop (unused)
 * @param {Object} [props.C=lightThemeFull] - Theme tokens
 */
export default function VoiceDiagnosis({ onResult, activeCrop: _activeCrop, C = lightThemeFull }) {
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const recRef = useRef(null);

  const startListening = useCallback(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("আপনার ব্রাউজার ভয়েস সাপোর্ট করে না। Chrome ব্যবহার করুন।");
      return;
    }
    const rec = new SpeechRecognition();
    rec.lang = "bn-BD";
    rec.continuous = false;
    rec.interimResults = false;
    rec.onresult = (e) => {
      const t = Array.from(e.results)
        .map((r) => r[0].transcript)
        .join("");
      setTranscript(t);
      setListening(false);
      onResult(t);
    };
    rec.onerror = () => {
      setListening(false);
    };
    rec.onend = () => {
      setListening(false);
    };
    recRef.current = rec;
    rec.start();
    setListening(true);
  }, [onResult]);

  const stopListening = useCallback(() => {
    recRef.current?.stop();
    setListening(false);
  }, []);

  return (
    <div
      style={{ background: C.bgCard, border: `1px solid ${C.border}`, borderRadius: 14, padding: 14, marginTop: 10 }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
        <span style={{ fontSize: 18 }}>🎤</span>
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 700, fontSize: 13, color: C.text }}>ভয়েসে লক্ষণ বলুন</div>
          <div style={{ fontSize: 11, color: C.textMuted }}>বাংলায় বলুন — অটো ট্রান্সলেট হবে</div>
        </div>
      </div>
      <button
        onClick={listening ? stopListening : startListening}
        style={{
          width: "100%",
          padding: "10px",
          borderRadius: 12,
          border: "none",
          background: listening ? C.danger : `linear-gradient(135deg,${C.primary},${C.primaryLight})`,
          color: "#fff",
          fontWeight: 700,
          fontSize: 13,
          cursor: "pointer",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 6,
        }}
      >
        {listening ? "⏹ থামান" : "🎙️ শুনুন"}
      </button>
      {transcript && (
        <div
          style={{
            marginTop: 8,
            padding: 10,
            background: C.bgMuted,
            borderRadius: 10,
            fontSize: 12,
            color: C.text,
            lineHeight: 1.6,
          }}
        >
          {" "}
          "{transcript}"{" "}
        </div>
      )}
    </div>
  );
}
