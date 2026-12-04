// CABIGuideTab — CABI Plantwise guide with protocol, ETL, nutrients, IPM, resistance
// Extracted from App.jsx (UI/UX Enhancement Plan refactor)

import { useState, useEffect } from "react";
import { lightThemeFull } from "../../data/themes.js";
import { CABI_GUIDE } from "../../data/cabiGuide.js";
import { DIAGNOSTIC_FIELD_GUIDE } from "../../data/ebookLinks.js";
import useTTS from "../../games/useTTS.js";
import MoAPesticideRegistryView from "../pesticide/MoAPesticideRegistryView.jsx";

/**
 * @param {Object} props
 * @param {Object} [props.C=lightThemeFull] - Theme tokens
 */
export default function CABIGuideTab({ C = lightThemeFull }) {
  const [section, setSection] = useState("protocol");
  const [database, setDatabase] = useState(null);
  const [loading, setLoading] = useState(true);
  const { speak, stop: _stopGuide, speaking: _guideSpeaking, isSupported: guideTtsReady } = useTTS();
  const [_activeStep, _setActiveStep] = useState(null);

  useEffect(() => {
    fetch("/database.json")
      .then((res) => res.json())
      .then((data) => {
        setDatabase(data);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Failed to load database:", err);
        setLoading(false);
      });
  }, []);

  const sections = [
    { id: "protocol", label: "প্রোটোকল", icon: "📋" },
    { id: "etl", label: "ETL সীমা", icon: "📊" },
    { id: "nutrients", label: "পুষ্টি", icon: "🧪" },
    { id: "ipm", label: "IPM পিরামিড", icon: "🌿" },
    { id: "resistance", label: "প্রতিরোধ", icon: "🔄" },
  ];
  const resistanceData = {
    frac: [
      { group: "FRAC 1 (MBC)", ai: "কার্বেন্ডাজিম, থিওফানেট", risk: "উচ্চ", rotate: "FRAC 3 বা 11 এর সাথে" },
      {
        group: "FRAC 3 (Triazole)",
        ai: "ট্রাইসাইক্লাজোল, হেক্সাকোনাজোল",
        risk: "মাঝারি",
        rotate: "FRAC 11 বা 7 এর সাথে",
      },
      { group: "FRAC 4 (PA)", ai: "মেটালাক্সিল-এম", risk: "উচ্চ", rotate: "FRAC M3 (মানকোজেব) মিশিয়ে" },
      {
        group: "FRAC 11 (Strobilurin)",
        ai: "আজোক্সিস্ট্রোবিন, ট্রাইফ্লোক্সিস্ট্রোবিন",
        risk: "উच्च",
        rotate: "FRAC 3 এর সাথে, মৌসুমে ২ বার",
      },
      { group: "FRAC M3 (Dithiocarbamate)", ai: "মানকোজেব, জিনেব", risk: "কম", rotate: "যেকোনো সিস্টেমিকের সাথে" },
    ],
    irac: [
      {
        group: "IRAC 1A (Organophosphate)",
        ai: "ক্লোরপাইরিফস, ডাইমিথোয়েট",
        risk: "মাঝারি",
        rotate: "IRAC 3 বা 4 এর সাথে",
      },
      { group: "IRAC 3 (Pyrethroid)", ai: "সাইপারমেথ্রিন, ডেলটামেথ্রিন", risk: "উচ্চ", rotate: "IRAC 1 বা 4 এর সাথে" },
      {
        group: "IRAC 4A (Neonicotinoid)",
        ai: "ইমিডাক্লোপ্রিড, থিয়ামেথোক্সাম",
        risk: "উচ্চ",
        rotate: "IRAC 22 বা 28; মৌমাছি সতর্কতা",
      },
      { group: "IRAC 22 (Pymetrozine)", ai: "পাইমেট্রোজিন", risk: "কম", rotate: "নিম্যের বিকল্প" },
      { group: "IRAC 28 (Diamide)", ai: "ক্লোরান্ট্রানিলিপ্রোল", risk: "মাঝারি", rotate: "মৌসুমে ২ বারের বেশি নয়" },
    ],
  };

  // Function to get relevant images based on section
  const getRelevantImages = (db, sectionId) => {
    if (!db?.diagnostic_keys) return [];

    // Map section IDs to symptom categories in database
    const sectionToSymptomMap = {
      protocol: null, // Show general images for protocol
      etl: ["Drying/necrosis/blight", "Leaf spot", "Wilt"],
      nutrients: ["Yellowing of leaves", "Distortion of leaves"],
      ipm: ["Leaf spot", "Wilt", "Galls"],
      resistance: null,
    };

    const targetSymptoms = sectionToSymptomMap[sectionId];
    if (!targetSymptoms) return [];

    return db.diagnostic_keys
      .filter((page) =>
        targetSymptoms.some(
          (symptom) => page.symptom_category && page.symptom_category.toLowerCase().includes(symptom.toLowerCase()),
        ),
      )
      .flatMap((page) => page.images || [])
      .slice(0, 3); // Return at most 3 images
  };

  const renderReferenceImages = (sectionId) => {
    if (loading || !database) return null;
    const images = getRelevantImages(database, sectionId);
    if (!images.length) return null;
    const titles = {
      protocol: "🔍 প্রোটোকল সম্পর্কিত ছবি",
      etl: "🖼️ ETL সম্পর্কিত संदर्भ ছবি",
      nutrients: "🖼️ পুষ্টি অভাব সম্পর্কিত ছবি",
      ipm: "🖼️ IPM পিরামিড সম্পর্কিত ছবি",
      resistance: "🖼️ FRAC/IRAC রোটেশন সম্পর্কিত ছবি",
    };
    return (
      <div style={{ marginTop: 20 }}>
        <div style={{ fontWeight: 700, fontSize: 14, color: C.primaryDark, marginBottom: 8 }}>
          {titles[sectionId] || "Reference Images"}
        </div>
        <div style={{ display: "flex", gap: 10, overflowX: "auto", paddingBottom: 8 }}>
          {images.map((img, index) => (
            <div
              key={index}
              style={{
                flexShrink: 0,
                width: 100,
                height: 80,
                borderRadius: 8,
                overflow: "hidden",
                border: `2px solid ${C.border}`,
              }}
            >
              <img
                src={`/images/${img}`}
                alt={`Reference ${index + 1}`}
                style={{ width: "100%", height: "100%", objectFit: "cover" }}
              />
            </div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div>
      {/* Live companion e-book — the Bangla Plantwise Diagnostic Field Guide.
          This tab's protocol and exclusion method come from that book, so the
          full text (offline, illustrated, with TTS) lives one tap away. */}
      <a
        href={DIAGNOSTIC_FIELD_GUIDE.url}
        target="_blank"
        rel="noreferrer"
        style={{
          display: "flex",
          alignItems: "center",
          gap: 12,
          background: `linear-gradient(135deg,${C.primaryXDark},${C.primary})`,
          borderRadius: 18,
          padding: 16,
          marginBottom: 16,
          color: "#fff",
          textDecoration: "none",
          boxShadow: C.shadow,
          flexWrap: "wrap",
        }}
      >
        <span style={{ fontSize: 30 }}>{DIAGNOSTIC_FIELD_GUIDE.icon}</span>
        <span style={{ flex: 1, minWidth: 210 }}>
          <span style={{ display: "block", fontWeight: 800, fontSize: 15 }}>{DIAGNOSTIC_FIELD_GUIDE.titleBn}</span>
          <span style={{ display: "block", fontSize: 11.5, opacity: 0.85, marginTop: 2 }}>
            {DIAGNOSTIC_FIELD_GUIDE.subtitleBn}
          </span>
          <span style={{ display: "block", fontSize: 10.5, opacity: 0.75, marginTop: 3 }}>
            {DIAGNOSTIC_FIELD_GUIDE.stats} · অফলাইনে পড়া ও শোনা যায় · {DIAGNOSTIC_FIELD_GUIDE.license}
          </span>
        </span>
        <span
          style={{
            background: "rgba(255,255,255,0.18)",
            border: "1px solid rgba(255,255,255,0.3)",
            borderRadius: 10,
            padding: "8px 14px",
            fontSize: 12,
            fontWeight: 700,
            whiteSpace: "nowrap",
          }}
        >
          ↗ ই-বুক খুলুন
        </span>
      </a>
      <div
        style={{
          display: "flex",
          gap: 8,
          marginBottom: 16,
          overflowX: "auto",
          paddingBottom: 4,
          scrollbarWidth: "none",
        }}
      >
        {sections.map((s) => (
          <button
            key={s.id}
            onClick={() => setSection(s.id)}
            className="ud-headline"
            style={{
              flexShrink: 0,
              padding: "10px 15px",
              borderRadius: 999,
              border: `1px solid ${section === s.id ? C.primary : C.border}`,
              background: section === s.id ? C.primary : C.bgCard,
              color: section === s.id ? "#fff" : C.text,
              cursor: "pointer",
              fontSize: 12,
              fontWeight: 800,
              whiteSpace: "nowrap",
              transition: "all .15s",
            }}
          >
            {s.icon} {s.label}
          </button>
        ))}
      </div>
      {section === "protocol" && (
        <div>
          <div
            className="ud-editorial-shadow"
            style={{
              background: `linear-gradient(135deg,${C.primaryXDark},${C.primary})`,
              borderRadius: 24,
              padding: 22,
              marginBottom: 16,
              color: "#fff",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10 }}>
              <div>
                <div style={{ fontSize: 24, marginBottom: 8 }}>🔬</div>
                <div style={{ fontWeight: 800, fontSize: 17, marginBottom: 3 }}>{CABI_GUIDE.protocol.title}</div>
                <div style={{ opacity: 0.8, fontSize: 12 }}>{CABI_GUIDE.protocol.subtitle}</div>
              </div>
              {guideTtsReady && (
                <button
                  onClick={() => {
                    const allSteps = CABI_GUIDE.protocol.steps
                      .map((s) => "ধাপ " + s.num + ": " + s.title + ". " + s.desc)
                      .join(". ");
                    speak(CABI_GUIDE.protocol.title + ". " + allSteps, { prependFriendly: true });
                  }}
                  style={{
                    flexShrink: 0,
                    width: 38,
                    height: 38,
                    borderRadius: 10,
                    background: "rgba(255,255,255,0.18)",
                    border: "1.5px solid rgba(255,255,255,0.3)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    cursor: "pointer",
                    fontSize: 18,
                  }}
                >
                  🔊
                </button>
              )}
            </div>
          </div>
          {CABI_GUIDE.protocol.steps.map((step, i) => (
            <div
              key={i}
              style={{
                background: C.bgCard,
                borderRadius: 18,
                padding: 18,
                marginBottom: 12,
                border: `1px solid ${C[step.borderKey] || C.border}`,
                boxShadow: C.shadow,
                animation: `fadeIn .3s ease ${i * 0.05}s both`,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
                <div
                  style={{
                    width: 46,
                    height: 46,
                    borderRadius: 16,
                    background: C[step.bgKey] || C.bgMuted,
                    border: `2px solid ${C[step.borderKey] || C.border}`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 19,
                    flexShrink: 0,
                  }}
                >
                  {step.icon}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 800, fontSize: 14, color: step.color }}>
                    ধাপ {step.num}: {step.title}
                  </div>
                  <div style={{ fontSize: 11, color: C.textMuted }}>{step.en}</div>
                </div>
                {guideTtsReady && (
                  <button
                    onClick={() =>
                      speak("ধাপ " + step.num + ": " + step.title + ". " + step.desc, { prependFriendly: false })
                    }
                    style={{
                      flexShrink: 0,
                      width: 36,
                      height: 36,
                      borderRadius: 10,
                      background: C[step.bgKey] || C.bgMuted,
                      border: `1.5px solid ${C[step.borderKey] || C.border}`,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      cursor: "pointer",
                      fontSize: 16,
                    }}
                  >
                    🔊
                  </button>
                )}
              </div>
              <p style={{ fontSize: 13, color: C.text, lineHeight: 1.7, marginBottom: 10 }}>{step.desc}</p>
              {step.points.map((pt, j) => (
                <div key={j} style={{ display: "flex", gap: 8, fontSize: 12, color: C.text, padding: "3px 0" }}>
                  <span style={{ color: step.color, fontWeight: 700, flexShrink: 0 }}>✓</span>
                  <span>{pt}</span>
                </div>
              ))}
            </div>
          ))}
          {renderReferenceImages("protocol")}
        </div>
      )}
      {section === "etl" && (
        <div>
          <div
            style={{
              background: C.bgWarning,
              borderRadius: 12,
              padding: 12,
              marginBottom: 12,
              border: `1px solid ${C.borderWarning}`,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 700, fontSize: 13, color: C.warning, marginBottom: 3 }}>📊 ETL কী?</div>
                <div style={{ fontSize: 12, color: C.text, lineHeight: 1.7 }}>
                  ETL হলো সেই মাত্রা যখন কীটনাশক ব্যবহারের অর্থনৈতিক ন্যায্যতা থাকে। নিচে থাকলে প্রাকৃতিক নিয়ন্ত্রণই
                  যথেষ্ট।
                </div>
              </div>
              {guideTtsReady && (
                <button
                  onClick={() =>
                    speak(
                      "ই টি এল হলো সেই মাত্রা যখন কীটনাশক ব্যবহারের অর্থনৈতিক ন্যায্যতা থাকে। নিচে থাকলে প্রাকৃতিক নিয়ন্ত্রণই যথেষ্ট।",
                      { prependFriendly: true },
                    )
                  }
                  style={{
                    flexShrink: 0,
                    width: 36,
                    height: 36,
                    borderRadius: 10,
                    background: C.bgCard,
                    border: `1.5px solid ${C.borderWarning}`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    cursor: "pointer",
                    fontSize: 16,
                  }}
                >
                  🔊
                </button>
              )}
            </div>
          </div>
          {CABI_GUIDE.etl.map((e, i) => (
            <div
              key={i}
              style={{
                background: C.bgCard,
                borderRadius: 12,
                padding: 14,
                marginBottom: 9,
                border: `1px solid ${C.border}`,
                boxShadow: C.shadow,
              }}
            >
              <div
                style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8 }}
              >
                <div>
                  <div style={{ fontWeight: 700, fontSize: 13, color: C.primaryDark }}>{e.pest}</div>
                  <div style={{ color: C.textMuted, fontSize: 11 }}>{e.en}</div>
                </div>
                <span
                  style={{
                    background: C.badgeWarning,
                    border: `1px solid ${C.borderWarning}`,
                    color: C.textWarning,
                    borderRadius: 8,
                    padding: "2px 8px",
                    fontSize: 10,
                    fontWeight: 700,
                    flexShrink: 0,
                    marginLeft: 8,
                  }}
                >
                  ETL
                </span>
              </div>
              <div style={{ background: C.bgWarning, borderRadius: 8, padding: "7px 10px", marginBottom: 7 }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: C.warning, marginBottom: 2 }}>ব্যবস্থার সীমা:</div>
                <div style={{ fontSize: 12, color: C.text }}>{e.etl}</div>
              </div>
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <div style={{ fontSize: 11, color: C.textMuted }}>
                  📅 পর্যায়: <span style={{ color: C.text, fontWeight: 600 }}>{e.stage}</span>
                </div>
                <div style={{ fontSize: 11, color: C.textMuted }}>
                  🔍 <span style={{ color: C.text, fontWeight: 600 }}>{e.monitor}</span>
                </div>
              </div>
            </div>
          ))}
          {renderReferenceImages("etl")}
        </div>
      )}
      {section === "nutrients" && (
        <div>
          <div
            style={{
              background: C.bgSuccess,
              borderRadius: 12,
              padding: 12,
              marginBottom: 12,
              border: `1px solid ${C.borderSuccess}`,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 700, fontSize: 13, color: C.success, marginBottom: 3 }}>🧪 পুষ্টি উপাদান</div>
                <div style={{ fontSize: 12, color: C.text, lineHeight: 1.7 }}>
                  পুষ্টি অভাবের লক্ষণ প্রায়ই রোগের মতো দেখায়। CABI প্রোটোকলে এটি প্রথমেই বাদ দিতে হয়।
                </div>
              </div>
              {guideTtsReady && (
                <button
                  onClick={() =>
                    speak(
                      "পুষ্টি উপাদান। পুষ্টি অভাবের লক্ষণ প্রায়ই রোগের মতো দেখায়। সি এ বি আই প্রোটোকলে এটি প্রথমেই বাদ দিতে হয়।",
                      { prependFriendly: true },
                    )
                  }
                  style={{
                    flexShrink: 0,
                    width: 36,
                    height: 36,
                    borderRadius: 10,
                    background: C.bgCard,
                    border: `1.5px solid ${C.borderSuccess}`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    cursor: "pointer",
                    fontSize: 16,
                  }}
                >
                  🔊
                </button>
              )}
            </div>
          </div>
          {CABI_GUIDE.nutrients.map((n, i) => (
            <div
              key={i}
              style={{
                background: C.bgCard,
                borderRadius: 12,
                padding: 14,
                marginBottom: 9,
                border: `1px solid ${C.border}`,
                borderLeft: `4px solid ${n.color}`,
                boxShadow: C.shadow,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
                <div
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: "50%",
                    background: n.color + "20",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontWeight: 900,
                    fontSize: 13,
                    color: n.color,
                    flexShrink: 0,
                  }}
                >
                  {n.name.match(/\((.*?)\)/)?.[1] || n.name[0]}
                </div>
                <div>
                  <div style={{ fontWeight: 800, fontSize: 14, color: C.text }}>{n.name}</div>
                  <div style={{ fontSize: 11, color: C.textMuted }}>{n.en}</div>
                </div>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 7, marginBottom: 9 }}>
                <div style={{ fontSize: 11, color: C.textMuted }}>অভাবের লক্ষণ:</div>
                <div style={{ fontSize: 12, color: C.text }}>{n.deficiency}</div>
                <div style={{ fontSize: 11, color: C.textMuted }}>অতিক্রমের লক্ষণ:</div>
                <div style={{ fontSize: 12, color: C.text }}>{n.excess}</div>
              </div>
              <div style={{ fontSize: 11, color: C.textMuted }}>শ말로 পূরণ:</div>
              <div style={{ fontSize: 12, color: C.text }}>{n.fix}</div>
              {n.crops && (
                <div>
                  <div style={{ fontSize: 11, color: C.textMuted }}>প্রভাবিত ফসল:</div>
                  <div style={{ fontSize: 12, color: C.text }}>{n.crops.join(", ")}</div>
                </div>
              )}
            </div>
          ))}
          {renderReferenceImages("nutrients")}
        </div>
      )}
      {section === "ipm" && (
        <div>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
            <div style={{ fontWeight: 700, fontSize: 14, color: C.primaryDark }}>
              🌿 IPM পিরামিড — উদ্ভিদ সুরক্ষার পদ্ধতি
            </div>
            {guideTtsReady && (
              <button
                onClick={() => {
                  const levels = CABI_GUIDE.ipm_pyramid.map((l) => "লেভেল " + l.level + ": " + l.label).join(", ");
                  speak("আই পি এম পিরামিড। উদ্ভিদ সুরক্ষার পদ্ধতি। " + levels + ".", { prependFriendly: true });
                }}
                style={{
                  flexShrink: 0,
                  width: 36,
                  height: 36,
                  borderRadius: 10,
                  background: C.bgSuccess,
                  border: `1.5px solid ${C.borderSuccess}`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                  fontSize: 16,
                }}
              >
                🔊
              </button>
            )}
          </div>
          <div style={{ display: "flex", gap: 10, marginBottom: 12 }}>
            {[...CABI_GUIDE.ipm_pyramid].reverse().map((level, i) => (
              <div
                key={i}
                style={{
                  flex: 1,
                  minWidth: 0,
                  background: level.color + "15",
                  borderRadius: 12,
                  padding: 12,
                  position: "relative",
                }}
              >
                <div
                  style={{
                    position: "absolute",
                    top: -6,
                    left: 12,
                    background: level.color,
                    color: "#fff",
                    borderRadius: 10,
                    padding: "2px 6px",
                    fontSize: 10,
                    fontWeight: 700,
                  }}
                >
                  LEVEL {level.level}
                </div>
                <div style={{ fontWeight: 800, fontSize: 14, color: level.color, marginBottom: 8 }}>{level.label}</div>
                <div style={{ fontSize: 11, color: C.text, lineHeight: 1.6, marginBottom: 10 }}>
                  {level.items.map((item, j) => (
                    <div key={j} style={{ display: "flex", alignItems: "start", gap: 6, marginBottom: 4 }}>
                      <span style={{ color: level.color, flexShrink: 0 }}>▸</span>
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
          {renderReferenceImages("ipm")}
        </div>
      )}
      {section === "resistance" && (
        <div>
          <div
            style={{
              background: C.bgPurple,
              borderRadius: 12,
              padding: 12,
              marginBottom: 12,
              border: `1px solid ${C.borderPurple}`,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 700, fontSize: 13, color: "#7c3aed", marginBottom: 3 }}>
                  🔄 PRC/IRAC রোটেশন গাইড
                </div>
                <div style={{ fontSize: 12, color: C.text, lineHeight: 1.7 }}>
                  FRAC ও IRAC গ্রুপ অনুযায়ী ভিন্ন গোত্রের কীটনাশক পরিবর্তন করে ব্যবহার করুন। এতে রোগ ও পোকার রোধ ক্ষমতা
                  কমে।
                </div>
              </div>
              {guideTtsReady && (
                <button
                  onClick={() =>
                    speak(
                      "এফ আর এসি ও আই আর এ সি গ্রুপ অনুযায়ী ভিন্ন গোত্রের কীটনাশক পরিবর্তন করে ব্যবহার করুন। এতে রোগ ও পোকার রোধ ক্ষমতা কমে।",
                      { prependFriendly: true },
                    )
                  }
                  style={{
                    flexShrink: 0,
                    width: 36,
                    height: 36,
                    borderRadius: 10,
                    background: C.bgCard,
                    border: `1.5px solid ${C.borderPurple}`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    cursor: "pointer",
                    fontSize: 16,
                  }}
                >
                  🔊
                </button>
              )}
            </div>
          </div>
          <div style={{ display: "grid", gap: 10, marginBottom: 12 }}>
            <div>
              <div style={{ fontWeight: 700, fontSize: 13, color: "#7c3aed", marginBottom: 4 }}>FRAC (ছত্রাকনাশক)</div>
              <div style={{ background: C.bgCard, borderRadius: 10, padding: 12 }}>
                {resistanceData.frac.map((f, i) => (
                  <div
                    key={i}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      padding: "8px 0",
                      borderBottom: i === resistanceData.frac.length - 1 ? "none" : `1px solid ${C.border}`,
                    }}
                  >
                    <div>
                      <div style={{ fontSize: 11, color: C.textMuted }}>{f.group}</div>
                      <div style={{ fontSize: 10, color: C.text }}>{f.ai}</div>
                    </div>
                    <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                      <span
                        style={{
                          background: C.bgOrange,
                          borderRadius: 4,
                          padding: "1px 4px",
                          fontSize: 9,
                          color: C.warning,
                        }}
                      >
                        {f.risk}
                      </span>
                      <span style={{ fontSize: 10, color: C.text }}>{f.rotate}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <div style={{ fontWeight: 700, fontSize: 13, color: "#7c3aed", marginBottom: 4 }}>IRAC (কীটনাশক)</div>
              <div style={{ background: C.bgCard, borderRadius: 10, padding: 12 }}>
                {resistanceData.irac.map((i, idx) => (
                  <div
                    key={idx}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      padding: "8px 0",
                      borderBottom: idx === resistanceData.irac.length - 1 ? "none" : `1px solid ${C.border}`,
                    }}
                  >
                    <div>
                      <div style={{ fontSize: 11, color: C.textMuted }}>{i.group}</div>
                      <div style={{ fontSize: 10, color: C.text }}>{i.ai}</div>
                    </div>
                    <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                      <span
                        style={{
                          background: C.bgOrange,
                          borderRadius: 4,
                          padding: "1px 4px",
                          fontSize: 9,
                          color: C.warning,
                        }}
                      >
                        {i.risk}
                      </span>
                      <span style={{ fontSize: 10, color: C.text }}>{i.rotate}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
          {renderReferenceImages("resistance")}

          {/* Registered Pesticides & MoA Interactive Search Lookup */}
          <MoAPesticideRegistryView C={C} />
        </div>
      )}
    </div>
  );
}
