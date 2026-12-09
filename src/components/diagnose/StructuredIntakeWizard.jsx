// ============================================================
// Plant Detective — Crop Health Intelligence
// Structured Intake Wizard (Phase 5) — a 5-step structured diagnostic
// intake adapted from the KrishiAI 5-step pattern (crop → part → symptom
// → photo → results). Implemented as an ORIGINAL React component for the
// host's plain React + Vite + inline-style conventions (no Next.js code
// ported; the pattern is reimplemented from scratch).
//
// License note: KrishiAI is ISC-licensed (permissive). This component
// adapts the 5-step PATTERN only; no KrishiAI source code is copied.
// The disease data shown comes from the host's diseaseEngine.js DB
// (enriched in Phase 5 with greenList/yellowList/similarDiseases/
// causalType/districts/seasonality), authored originally.
//
// Step 5 calls the host's disease matcher (diseaseEngine.js) via
// getDiseasesByCrop() + a symptom-type scorer, then pipes the ranked
// matches through the Phase 5 diagnosisMerger to surface agreement +
// modelLimitations. A "save case" button persists the verdict as a
// crop-health case via cropHealthCases.createCase.
//
// UI/UX Enhancement Plan (§7.2 wizard clarity):
//   - persistent step title + progress with per-step "why it matters"
//   - clear required/optional field states + inline validation
//   - fixed (sticky) Back / Continue actions, 44px touch targets
//   - information preview before submission (selected-so-far chips)
//   - meaningful analysis loading state + explicit offline behavior
//   - low-confidence uncertainty warning + one dominant next action
// All atoms come from the Phase 2 kit in components/ui.
// ============================================================

import { useState, useRef, useEffect, useMemo } from "react";
import { createCase } from "../../data/cropHealthCases.js";
import { resolveCanonicalCrop } from "../../data/canonicalCrops.js";
import { fetchWeather } from "../../intelligence/weatherProvider.js";
import { buildDiagnosisContext } from "../../intelligence/diagnosisContext.js";
import { planVisionEvidence } from "../../intelligence/visionEvidence.js";
import { Button, Badge, EmptyState, ActionBlock } from "../ui/index.js";
import {
  CROPS,
  WIZARD_PARTS,
  WIZARD_SYMPTOMS,
  LEAF_LOCALIZATION_OPTIONS,
  leafLocalizationLabelsBn,
  STEPS,
  STEP_ICONS,
  STEP_REQUIRED,
  STEP_HELP,
  STEP_WHY,
  STEP_ERROR_BN,
  OBSERVATION_DISTRIBUTIONS,
  OBSERVATION_ENVIRONMENTS,
  OBSERVATION_ONSETS,
  nextNav,
  backNav,
  completeAnalysis,
  diagnose,
} from "./wizardLogic.js";
import CauseGroupTriagePanel from "./CauseGroupTriagePanel.jsx";
import DiagnosisContextPanel from "./DiagnosisContextPanel.jsx";
import DiagnosisContextStrip from "./DiagnosisContextStrip.jsx";
import CropRegistryPicker from "./CropRegistryPicker.jsx";
import { resolveCropSelection, CROP_REGISTRY_COUNT } from "./cropDatabase.js";
import { toDiagnosisPosition } from "../../utils/locationPosition.js";

/**
 * Read an image file into a downscaled data URL.
 *
 * A modern phone photo is 4000x3000; keeping it full size means a ~10 MB
 * base64 string in memory on a low-RAM device. The model works on a
 * 224x224 tensor, so a 512 px copy loses nothing that matters.
 *
 * @param {File} file
 * @param {number} [maxSize]
 * @returns {Promise<string>}
 */
async function readImageFile(file, maxSize = 512) {
  const raw = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("read failed"));
    reader.readAsDataURL(file);
  });
  try {
    const img = await new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error("decode failed"));
      image.src = raw;
    });
    const scale = Math.min(1, maxSize / Math.max(img.width || 1, img.height || 1));
    if (scale >= 1) return raw;
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(img.width * scale));
    canvas.height = Math.max(1, Math.round(img.height * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) return raw;
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.85);
  } catch {
    // The browser could not decode it here. Hand the original over and let
    // the model report the real failure rather than pretending it works.
    return raw;
  }
}

/**
 * @param {Object} props
 * @param {Object} props.C - theme object (primary, primaryXDark, bgCard, bgMuted, border, text, textMuted, textLight, danger, warning, success, accent)
 * @param {(caseId: string) => void} [props.onCaseCreated]
 * @param {{lat:number, lon:number, accuracy?:number}} [props.coords] - live position
 * @param {string} [props.locationName] - human-readable place name
 * @param {"gps"|"ip"} [props.locationSource] - where the position came from
 */
export default function StructuredIntakeWizard({ C, onCaseCreated, coords, locationName, locationSource }) {
  const [step, setStep] = useState(1); // 1..5
  const [cropId, setCropId] = useState(null);
  // The raw crop selection: a quick-pick id ("rice") or a registry display
  // string ("ধান (বোরো) / Rice - Boro"). It is resolved through the crop
  // database, never trusted as an identity on its own.
  const [cropDisplay, setCropDisplay] = useState(null);
  const [showAllCrops, setShowAllCrops] = useState(false);
  // Field-guide-native MULTI-selects — the guide's own part & symptom grids.
  // কচি পাতা/ডগা (young) = upper leaves, পুরোনো পাতা (old) = lower leaves;
  // selecting both IS the guide's "both" answer.
  const [partIds, setPartIds] = useState([]);
  const [symptomIds, setSymptomIds] = useState([]);
  // পাতার কোথায়? — spatial follow-up (কিনারায় / শিরা বরাবর / শিরার মাঝে /
  // পুরো পাতায়) shown when a leaf part is selected.
  const [leafPatterns, setLeafPatterns] = useState([]);
  // Step 4 — field observation (optional). These three observations feed the
  // cause-group triage layer: they separate pest / fungal / bacterial /
  // viral / nutrition / water / weather far better than a symptom alone.
  // (Leaf position young/old now lives in the step-2 part grid, exactly as
  // the diagnostic-field-guide asks it.)
  const [observation, setObservation] = useState({
    distribution: null,
    environment: null,
    onset: null,
  });
  const [photoName, setPhotoName] = useState("");
  // ── Photo evidence ───────────────────────────────────────────────────
  // The photo is read on the device, downscaled and classified by the
  // VERIFIED on-device model. It never leaves the phone, and it is only
  // offered for the crops that model is verified for.
  const [photoDataUrl, setPhotoDataUrl] = useState(null);
  const [visionState, setVisionState] = useState("idle"); // idle | reading | running | done | failed
  const [visionNote, setVisionNote] = useState(null);
  const [visionPrediction, setVisionPrediction] = useState(null);
  const [savedCaseId, setSavedCaseId] = useState(null);
  const [result, setResult] = useState(null);
  const [showError, setShowError] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const analyzeTimer = useRef(null);

  // Clear any pending analysis timer if the wizard is unmounted mid-run.
  useEffect(() => () => clearTimeout(analyzeTimer.current), []);

  // ── Live context: position → geo block, weather → risk block ───────────
  // The position comes from the host app (GPS or its IP fallback) through
  // the SHARED helper, so the app shell and this wizard cannot drift
  // apart: no position means no position, and a position without an
  // established source keeps the honest "unknown" origin. Nothing is
  // invented here and no district is ever defaulted.
  const position = useMemo(() => toDiagnosisPosition(coords, locationSource), [coords, locationSource]);

  // Live weather for the live position — keyless Open-Meteo. The diagnosis
  // NEVER waits for it: the wizard stays usable while it loads, and a
  // failure shows an explicit "unavailable" state instead of a score.
  const [weatherState, setWeatherState] = useState({ status: "idle", data: null, key: null });
  const positionKey = position ? `${position.latitude},${position.longitude}` : null;

  useEffect(() => {
    if (!position || !positionKey) return undefined;
    let cancelled = false;
    fetchWeather({
      latitude: position.latitude,
      longitude: position.longitude,
      name: locationName || "অবস্থান",
      country: "BD",
    })
      .then((data) => {
        if (cancelled) return;
        setWeatherState({ status: "ready", data, key: positionKey });
      })
      .catch(() => {
        if (cancelled) return;
        // Honest failure: no weather, therefore no risk score. Nothing is
        // invented to fill the gap.
        setWeatherState({ status: "error", data: null, key: positionKey });
      });
    return () => {
      cancelled = true;
    };
  }, [position, positionKey, locationName]);

  // Only the weather that belongs to the CURRENT position is used — a
  // previous position's weather is never reused.
  const weather = weatherState.key === positionKey ? weatherState.data : null;
  const weatherStatus = !positionKey ? "idle" : weatherState.key === positionKey ? weatherState.status : "loading";

  // The crop selection resolved through the crop database.
  const cropSelection = useMemo(() => {
    if (!cropDisplay) return null;
    const quick = CROPS.find((c) => c.id === cropDisplay);
    return resolveCropSelection(cropDisplay, { fallbackLabelBn: quick ? quick.bn : null });
  }, [cropDisplay]);

  // One context object: crop database + live location + weather risk.
  const context = useMemo(
    () =>
      buildDiagnosisContext({
        crop: cropDisplay || null,
        position: position || undefined,
        weather,
      }),
    [cropDisplay, position, weather],
  );

  const theme = C || {};
  const T = {
    primary: theme.primary || "#046A1A",
    primaryXDark: theme.primaryXDark || "#011a08",
    bgCard: theme.bgCard || "#ffffff",
    bgMuted: theme.bgMuted || "#f0f2f5",
    border: theme.border || "#e2e5ea",
    text: theme.text || "#1f2933",
    textMuted: theme.textMuted || "#5f6672",
    textLight: theme.textLight || "#8e95a2",
    danger: theme.danger || "#E6010A",
    warning: theme.warning || "#d97706",
    success: theme.success || "#16a34a",
    accent: theme.accent || "#F0B90B",
  };

  // Multi-select toggles — the field guide's grids allow several answers,
  // which is what makes "upper AND lower leaves" a first-class reply.
  const togglePart = (id) => {
    setPartIds((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));
    setShowError(false);
  };
  const toggleSymptom = (id) => {
    setSymptomIds((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));
    setShowError(false);
  };
  const toggleLeafPattern = (id) => {
    setLeafPatterns((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));
  };

  // Which image analysis (if any) the selected crop may use. The router
  // fails closed: a crop with no validated model gets a truthful "not
  // available" state instead of a guess.
  const visionPlan = useMemo(() => planVisionEvidence(cropDisplay || cropId), [cropDisplay, cropId]);

  const onPhotoSelected = async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    setPhotoName(file.name || "");
    setVisionPrediction(null);
    setVisionNote(null);
    setVisionState("reading");
    try {
      setPhotoDataUrl(await readImageFile(file));
      setVisionState("idle");
    } catch {
      setPhotoDataUrl(null);
      setVisionState("failed");
      setVisionNote("ছবিটি পড়া যায়নি — অন্য একটি ছবি বেছে নিন।");
    }
  };

  const analyzePhoto = async () => {
    if (!photoDataUrl || visionState === "running") return;
    setVisionState("running");
    setVisionNote(null);
    try {
      // Loaded on demand — the ONNX runtime is a heavy chunk and only the
      // image-based path needs it.
      const { classifyLeafSmart } = await import("../../offline/leafEnsemble.js");
      const res = await classifyLeafSmart(photoDataUrl, { cropHint: cropDisplay || cropId });
      if (!res || !res.ok || !res.topK || res.topK.length === 0) {
        setVisionState("failed");
        setVisionPrediction(null);
        setVisionNote((res && res.reasonBn) || "ছবির মডেল চালানো যায়নি — লক্ষণের ভিত্তিতে নির্ণয় দেখানো হয়েছে।");
        return;
      }
      setVisionPrediction(res.topK[0]);
      setVisionState("done");
    } catch {
      setVisionState("failed");
      setVisionPrediction(null);
      setVisionNote("ছবির মডেল চালানো যায়নি — লক্ষণের ভিত্তিতে নির্ণয় দেখানো হয়েছে।");
    }
  };

  const next = () => {
    const s = nextNav({ step, cropId, partIds, symptomIds, showError });
    if (s.pendingAnalysis) {
      // Meaningful loading state (plan §7.2): the rule-based match runs
      // fully offline; the short delay communicates what is happening.
      setShowError(false);
      setAnalyzing(true);
      analyzeTimer.current = setTimeout(() => {
        setResult(
          diagnose({
            cropId,
            partIds,
            symptomIds,
            leafPatterns,
            observation,
            context,
            vision: visionPrediction ? { prediction: visionPrediction } : null,
          }),
        );
        setAnalyzing(false);
        // Land on the result step via the shared pure helper so the
        // component can never drift from wizardLogic's step model.
        setStep(completeAnalysis({ step, cropId, partIds, symptomIds, observation }).step);
      }, 650);
      return;
    }
    setShowError(s.showError);
    if (s.step !== step) setStep(s.step);
  };
  const back = () => {
    const s = backNav({ step, showError });
    setShowError(s.showError);
    if (s.step !== step) setStep(s.step);
  };

  // Choose a crop: a quick-pick id or a registry display string. Either way
  // the choice is resolved through the crop database — the canonical id, the
  // Bangla label, the season and the variety all come from there.
  const selectCrop = (raw) => {
    const resolved = resolveCropSelection(raw);
    const quick = CROPS.find((c) => c.id === raw);
    const id = resolved.ok ? resolved.canonicalId : quick ? quick.id : raw;
    setCropDisplay(raw);
    setCropId(id);
    setShowError(false);
  };

  const selectRegistryCrop = (display) => {
    selectCrop(display);
    setShowAllCrops(false);
  };

  const saveCase = () => {
    if (!result || !result.top) return;
    const top = result.top;
    const cropBn = cropSelection?.labelBn || CROPS.find((c) => c.id === cropId)?.bn || cropId;
    // A2 identity chain — the crop database already resolved the canonical
    // id, season and variety for this selection, so they are persisted as
    // they are. Additive/optional: an unresolved crop simply stores null.
    const canonical = cropSelection?.ok ? null : resolveCanonicalCrop(cropBn);
    const canonicalCropId = cropSelection?.ok ? cropSelection.canonicalId : canonical?.ok ? canonical.cropId : null;
    const cropSeason = cropSelection?.ok ? cropSelection.season : canonical?.ok ? canonical.season : null;
    const cropVariant = cropSelection?.ok ? cropSelection.variant : canonical?.ok ? canonical.variant : null;
    const { case: created } = createCase({
      crop: cropBn,
      diagnosisEvidence: {
        diseaseName: top.name || "",
        diseaseNameBn: top.nameBn || "",
        cause: top.causalType || top.cause || "",
        confidence: result.merged.agreement,
        confidencePct: result.merged.confidence,
        provider: "symptom-wizard",
        source: "manual",
        alternatives: result.alternatives.map((d) => ({ diseaseName: d.name, diseaseNameBn: d.nameBn })),
        keySymptoms: [
          ...symptomIds.map((id) => WIZARD_SYMPTOMS.find((s) => s.id === id)?.labelBn),
          ...partIds.map((id) => WIZARD_PARTS.find((p) => p.id === id)?.labelBn),
          ...leafLocalizationLabelsBn(leafPatterns),
          // Cause-group triage — the upstream "what KIND of cause?" screen.
          result.triage?.top?.nameBn,
          OBSERVATION_DISTRIBUTIONS.find((d) => d.id === observation.distribution)?.labelBn,
          OBSERVATION_ENVIRONMENTS.find((e) => e.id === observation.environment)?.labelBn,
          OBSERVATION_ONSETS.find((o) => o.id === observation.onset)?.labelBn,
        ].filter(Boolean),
        // Phase 5 merger field — read by copilotContext.buildCaseContext.
        topDisease: top.id,
        // A2 identity chain — stable canonical crop id (+ season/variant).
        canonicalCropId,
        cropSeason,
        cropVariant,
      },
    });
    setSavedCaseId(created?.id || null);
    if (onCaseCreated && created?.id) onCaseCreated(created.id);
  };

  const reset = () => {
    setStep(1);
    setCropId(null);
    setCropDisplay(null);
    setShowAllCrops(false);
    setPartIds([]);
    setSymptomIds([]);
    setLeafPatterns([]);
    setObservation({ distribution: null, environment: null, onset: null });
    setPhotoName("");
    setPhotoDataUrl(null);
    setVisionPrediction(null);
    setVisionNote(null);
    setVisionState("idle");
    setSavedCaseId(null);
    setResult(null);
    setShowError(false);
    setAnalyzing(false);
  };

  const cardStyle = {
    background: T.bgCard,
    border: `1px solid ${T.border}`,
    borderRadius: 16,
    padding: 16,
  };
  // 44px minimum touch target on every selectable pill (plan §8).
  const pillStyle = (active) => ({
    padding: "10px 14px",
    minHeight: 44,
    borderRadius: 12,
    border: `1.5px solid ${active ? T.primary : T.border}`,
    background: active ? T.primary : T.bgMuted,
    color: active ? "#fff" : T.text,
    cursor: "pointer",
    fontSize: 14,
    fontWeight: 600,
    display: "flex",
    alignItems: "center",
    gap: 8,
    minWidth: 0,
  });

  // Information preview before submission (plan §7.2) — shown on the
  // photo step so the user can verify inputs before analysis runs.
  const previewChip = (label, value) => (
    <span
      key={label}
      style={{
        fontSize: 11,
        fontWeight: 600,
        background: T.bgMuted,
        border: `1px solid ${T.border}`,
        color: T.text,
        borderRadius: 999,
        padding: "4px 10px",
        display: "inline-flex",
        gap: 5,
      }}
    >
      <span style={{ color: T.textMuted }}>{label}:</span>
      <span>{value}</span>
    </span>
  );
  const observationChip = (label, value) => (value ? previewChip(label, value) : null);
  const previewRow =
    step === 5 || step === 6
      ? [
          previewChip("ফসল", cropSelection?.labelBn || CROPS.find((c) => c.id === cropId)?.bn || "—"),
          previewChip(
            "অংশ",
            partIds
              .map((id) => WIZARD_PARTS.find((p) => p.id === id)?.labelBn)
              .filter(Boolean)
              .join(", ") || "—",
          ),
          previewChip(
            "লক্ষণ",
            symptomIds
              .map((id) => WIZARD_SYMPTOMS.find((s) => s.id === id)?.labelBn)
              .filter(Boolean)
              .join(", ") || "—",
          ),
          observationChip("পাতায় অবস্থান", leafLocalizationLabelsBn(leafPatterns).join(", ")),
          observationChip("বিস্তার", OBSERVATION_DISTRIBUTIONS.find((d) => d.id === observation.distribution)?.labelBn),
          observationChip("পরিবেশ", OBSERVATION_ENVIRONMENTS.find((e) => e.id === observation.environment)?.labelBn),
          observationChip("সময়", OBSERVATION_ONSETS.find((o) => o.id === observation.onset)?.labelBn),
        ].filter(Boolean)
      : null;

  return (
    <div
      data-testid="diagnosis-wizard"
      style={{ ...cardStyle, padding: 0, overflow: "hidden", maxWidth: 640, margin: "0 auto" }}
    >
      {/* Header + progress — persistent step title & progress (plan §7.2) */}
      <div
        style={{
          background: `linear-gradient(135deg,${T.primaryXDark},${T.primary})`,
          color: "#fff",
          padding: 14,
        }}
      >
        <div style={{ fontWeight: 800, fontSize: 17 }}>🩺 কাঠামোগত রোগ নির্ণয়</div>
        <div style={{ fontSize: 11, opacity: 0.9, marginTop: 2 }}>একবারে একটি প্রশ্ন — ৬ ধাপে সহজে এগোন</div>
        {/* Progress bar */}
        <div style={{ display: "flex", gap: 4, marginTop: 10 }}>
          {STEPS.map((s, i) => {
            const n = i + 1;
            const done = n < step;
            const cur = n === step;
            return (
              <div key={s} style={{ flex: 1 }}>
                <div
                  style={{
                    height: 4,
                    borderRadius: 2,
                    background: done || cur ? "rgba(255,255,255,0.95)" : "rgba(255,255,255,0.3)",
                  }}
                />
                <div
                  style={{
                    fontSize: 9,
                    marginTop: 3,
                    textAlign: "center",
                    opacity: cur ? 1 : 0.7,
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  {STEP_ICONS[i]} {n}. {s}
                </div>
              </div>
            );
          })}
        </div>
        <div style={{ fontSize: 10, opacity: 0.85, marginTop: 4 }}>
          {STEP_HELP[step - 1]} · ধাপ {step}/৬
        </div>
      </div>

      <div style={{ padding: 16 }}>
        {/* Compact context strip — what the diagnosis is being made against */}
        <DiagnosisContextStrip context={context} weatherState={weatherStatus} C={T} />

        {/* STEP 1 — crop (the crop database resolves every choice) */}
        {step === 1 && (
          <div>
            <StepHeader T={T} title="১. ফসল নির্বাচন করুন" required={STEP_REQUIRED[0]} why={STEP_WHY[0]} />
            {!showAllCrops ? (
              <>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(120px,1fr))", gap: 8 }}>
                  {CROPS.map((c) => {
                    const resolved = resolveCropSelection(c.id, { fallbackLabelBn: c.bn });
                    const active = cropDisplay === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => selectCrop(c.id)}
                        style={pillStyle(active)}
                      >
                        <span style={{ fontSize: 18 }}>{c.emoji}</span>
                        <span>{resolved.labelBn || c.bn}</span>
                      </button>
                    );
                  })}
                </div>
                <button
                  type="button"
                  onClick={() => setShowAllCrops(true)}
                  style={{
                    width: "100%",
                    minHeight: 44,
                    marginTop: 10,
                    padding: "10px 14px",
                    borderRadius: 12,
                    border: `1.5px solid ${T.border}`,
                    background: T.bgMuted,
                    color: T.primaryDark,
                    cursor: "pointer",
                    fontSize: 13,
                    fontWeight: 700,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 6,
                  }}
                >
                  🌱 সব ফসল দেখুন ({CROP_REGISTRY_COUNT}টি) →
                </button>
                {cropSelection && (
                  <div style={{ fontSize: 11, color: T.textMuted, marginTop: 8, lineHeight: 1.6 }}>
                    {cropSelection.ok ? (
                      <>
                        ✅ ফসল-ডিবেসে মিলেছে: {cropSelection.labelBn} ({cropSelection.canonicalId})
                        {cropSelection.season ? ` · মৌসুম ${cropSelection.season}` : ""}
                        {cropSelection.registryGroupBn ? ` · ${cropSelection.registryGroupBn}` : ""}
                      </>
                    ) : (
                      <>❔ ফসল-ডিবেসে এই ফসলটি পাওয়া যায়নি — নির্ণয় সাধারণ রোগের তালিকা দিয়ে হবে।</>
                    )}
                  </div>
                )}
              </>
            ) : (
              <CropRegistryPicker
                C={T}
                onSelect={selectRegistryCrop}
                onBack={() => setShowAllCrops(false)}
                selectedDisplay={cropDisplay}
              />
            )}
          </div>
        )}

        {/* STEP 2 — affected parts (the field guide's own grid, MULTI-select) */}
        {step === 2 && (
          <div>
            <StepHeader T={T} title="২. কোন কোন অংশ ক্ষতিগ্রস্ত?" required={STEP_REQUIRED[1]} why={STEP_WHY[1]} />
            <div style={{ fontSize: 11.5, color: T.textMuted, lineHeight: 1.6, marginBottom: 10 }}>
              একাধিক অংশ নির্বাচন করা যাবে। কচি পাতা = উপরের/নতুন পাতা, পুরোনো পাতা = নিচের পাতা — দুই ধরনের পাতাতেই
              থাকলে দুটোই নির্বাচন করুন (ফিল্ড গাইডের নিয়ম)।
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {WIZARD_PARTS.map((p) => {
                const active = partIds.includes(p.id);
                return (
                  <button key={p.id} onClick={() => togglePart(p.id)} style={pillStyle(active)}>
                    {p.icon} {p.labelBn}
                    {active ? " ✓" : ""}
                  </button>
                );
              })}
            </div>
            {(partIds.includes("young") || partIds.includes("old")) && (
              <div style={{ marginTop: 14 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: T.text, marginBottom: 6 }}>
                  🍃 পাতায় লক্ষণ কোথায় দেখা যাচ্ছে?{" "}
                  <span style={{ fontWeight: 400, color: T.textMuted }}>(ঐচ্ছিক — একাধিক নির্বাচন করা যাবে)</span>
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                  {LEAF_LOCALIZATION_OPTIONS.map((o) => {
                    const active = leafPatterns.includes(o.id);
                    return (
                      <button key={o.id} onClick={() => toggleLeafPattern(o.id)} style={pillStyle(active)}>
                        {o.icon} {o.labelBn}
                        {active ? " ✓" : ""}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* STEP 3 — symptoms (the field guide's 13 canonical, MULTI-select) */}
        {step === 3 && (
          <div>
            <StepHeader T={T} title="৩. কোন কোন লক্ষণ দেখা যাচ্ছে?" required={STEP_REQUIRED[2]} why={STEP_WHY[2]} />
            <div style={{ fontSize: 11.5, color: T.textMuted, lineHeight: 1.6, marginBottom: 10 }}>
              যতগুলো মিলে যায় নির্বাচন করুন — একাধিক লক্ষণ নির্ণয়কে নির্ভুল করে।
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(150px,1fr))", gap: 8 }}>
              {WIZARD_SYMPTOMS.map((s) => {
                const active = symptomIds.includes(s.id);
                return (
                  <button key={s.id} onClick={() => toggleSymptom(s.id)} style={pillStyle(active)}>
                    {s.icon} {s.labelBn}
                    {active ? " ✓" : ""}
                  </button>
                );
              })}
              <button onClick={() => toggleSymptom("not_sure")} style={pillStyle(symptomIds.includes("not_sure"))}>
                নিশ্চিত নই{symptomIds.includes("not_sure") ? " ✓" : ""}
              </button>
            </div>
          </div>
        )}

        {/* STEP 4 — field observation (optional) → cause-group triage */}
        {step === 4 && (
          <div>
            <StepHeader T={T} title="৪. মাঠ পর্যবেক্ষণ (ঐচ্ছিক)" required={STEP_REQUIRED[3]} why={STEP_WHY[3]} />
            <div style={{ fontSize: 11.5, color: T.textMuted, lineHeight: 1.6, marginBottom: 12 }}>
              এই পর্যবেক্ষণগুলো কারণগোষ্ঠী (পোকা / ছত্রাক / ব্যাকটেরিয়া / ভাইরাস / পুষ্টি / পানি / আবহাওয়া) আলাদা করতে
              সবচেয়ে বেশি কাজে লাগে। না জানলেও সমস্যা নেই — ছাড়িয়ে যেতে পারেন।
            </div>
            <ObservationGroup
              T={T}
              icon="📍"
              label="জমিতে কীভাবে ছড়িয়েছে?"
              options={OBSERVATION_DISTRIBUTIONS}
              value={observation.distribution}
              onChange={(v) => setObservation((o) => ({ ...o, distribution: v }))}
            />
            <ObservationGroup
              T={T}
              icon="🌧️"
              label="পরিবেশ কেমন ছিল?"
              options={OBSERVATION_ENVIRONMENTS}
              value={observation.environment}
              onChange={(v) => setObservation((o) => ({ ...o, environment: v }))}
            />
            <ObservationGroup
              T={T}
              icon="⏱️"
              label="সমস্যা কখন শুরু হয়েছে?"
              options={OBSERVATION_ONSETS}
              value={observation.onset}
              onChange={(v) => setObservation((o) => ({ ...o, onset: v }))}
            />
          </div>
        )}

        {/* STEP 5 — photo (optional) + preview before submission */}
        {step === 5 && (
          <div>
            <StepHeader T={T} title="৫. ছবি (ঐচ্ছিক)" required={STEP_REQUIRED[4]} why={STEP_WHY[4]} />
            {visionPlan.available ? (
              <>
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={onPhotoSelected}
                  style={{ fontSize: 13, width: "100%" }}
                />
                {photoName && (
                  <div
                    style={{
                      fontSize: 11,
                      color: T.success,
                      marginTop: 8,
                      padding: "7px 9px",
                      background: `${T.success}12`,
                      borderRadius: 8,
                    }}
                  >
                    ✓ ছবি পড়া হয়েছে: {photoName}
                  </div>
                )}
                {photoDataUrl && (
                  <img
                    src={photoDataUrl}
                    alt="নির্বাচিত ছবির প্রিভিউ"
                    style={{
                      display: "block",
                      width: "100%",
                      maxHeight: 170,
                      objectFit: "cover",
                      marginTop: 8,
                      borderRadius: 10,
                    }}
                  />
                )}
                {photoDataUrl && !visionPrediction && (
                  <div style={{ marginTop: 10 }}>
                    <Button
                      C={T}
                      variant="secondary"
                      icon="🖼️"
                      onClick={analyzePhoto}
                      disabled={visionState === "running"}
                    >
                      {visionState === "running" ? "মডেল চলছে…" : "ছবি বিশ্লেষণ করুন"}
                    </Button>
                  </div>
                )}
                {visionPrediction && (
                  <div
                    style={{
                      fontSize: 11,
                      color: T.textMuted,
                      marginTop: 8,
                      padding: "7px 9px",
                      background: T.bgMuted,
                      borderRadius: 8,
                      lineHeight: 1.6,
                    }}
                  >
                    🖼️ মডেলের ফল: {visionPrediction.diseaseBn || visionPrediction.diseaseEn || "অজানা"} (
                    {Math.round((Number(visionPrediction.confidence) || 0) * 100)}%) — ইঙ্গিত মাত্র, প্রমাণ নয়।
                    চূড়ান্ত নির্ণয়ে এটি আপনার বলা লক্ষণের সঙ্গে মিলিয়ে দেখা হবে।
                  </div>
                )}
                {visionState === "running" && (
                  <div style={{ fontSize: 11, color: T.textMuted, marginTop: 8, lineHeight: 1.6 }}>
                    মডেলটি প্রথমবার নামানো হচ্ছে (প্রায় ৪.৪ MB) — এরপর প্রতিবার দ্রুত কাজ করবে। ছবিটি ফোনেই থাকে, কোথাও
                    পাঠানো হয় না।
                  </div>
                )}
                {visionNote && (
                  <div
                    style={{
                      fontSize: 11,
                      color: T.textMuted,
                      marginTop: 8,
                      padding: "7px 9px",
                      background: T.bgMuted,
                      borderRadius: 8,
                      lineHeight: 1.6,
                    }}
                  >
                    {visionNote}
                  </div>
                )}
              </>
            ) : (
              <div
                style={{
                  fontSize: 11.5,
                  color: T.textMuted,
                  padding: "9px 11px",
                  background: T.bgMuted,
                  borderRadius: 8,
                  lineHeight: 1.6,
                }}
              >
                🖼️ {visionPlan.reasonBn} তাই এই ফসলের জন্য ছবি বিশ্লেষণ করা হয় না — লক্ষণের ভিত্তিতে নির্ণয় দেখানো
                হবে।
              </div>
            )}
            {previewRow && (
              <div style={{ marginTop: 12 }}>
                <div style={{ fontSize: 11.5, fontWeight: 800, color: T.textMuted, marginBottom: 6 }}>
                  জমা দেওয়ার আগে আপনার তথ্য দেখে নিন:
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>{previewRow}</div>
              </div>
            )}
            {/* Explicit offline behavior (plan §7.2) */}
            <div
              style={{
                fontSize: 10.5,
                color: T.textMuted,
                marginTop: 12,
                padding: "8px 10px",
                background: T.bgMuted,
                borderRadius: 8,
                lineHeight: 1.6,
              }}
            >
              📴 এই নির্ণয় সম্পূর্ণ অফলাইনে হয় — আপনার তথ্য বা ছবি কোথাও পাঠানো হয় না।
              {visionPlan.available ? " ছবির মডেলটি ডিভাইসেই চলে (প্রথমবার মডেলটি নামাতে হয়)।" : ""}
            </div>
          </div>
        )}

        {/* STEP 6 — results */}
        {step === 6 && (
          <div>
            <StepHeader T={T} title="৬. নির্ণয় ফলাফল" required={STEP_REQUIRED[5]} why={STEP_WHY[5]} />
            {!result || !result.top ? (
              <EmptyState
                C={T}
                icon="🌱"
                titleBn="কোনো রোগ মেলেনি"
                bodyBn="এই ফসলের জন্য ডাটাবেসে কোনো রোগ পাওয়া যায়নি। অন্য ফসল বা অংশ বেছে আবার চেষ্টা করুন।"
                actionLabelBn="আবার শুরু করুন"
                onAction={reset}
              />
            ) : (
              <>
                {/* Information review of the submitted inputs (plan §7.2) */}
                {previewRow && (
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 10 }}>{previewRow}</div>
                )}

                {/* The three context inputs: crop database, live location, risk */}
                {result.context && (
                  <DiagnosisContextPanel
                    context={result.context}
                    pool={result.pool}
                    weatherState={weatherStatus}
                    C={T}
                  />
                )}

                {/* Agreement badge */}
                <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 10, flexWrap: "wrap" }}>
                  <AgreementBadge agreement={result.merged.agreement} C={T} />
                  <span style={{ fontSize: 11, color: T.textMuted }}>আস্থা {result.merged.confidence}%</span>
                  <span style={{ fontSize: 11, color: T.textLight }}>· {result.candidatesCount}টি রোগ যাচাই</span>
                </div>

                {/* Candidate-status note: never a confirmed diagnosis (Phase 1) */}
                {result.merged.statusNoteBn && (
                  <div style={{ marginBottom: 10 }}>
                    <Badge C={T} tone="info" icon="🔍">
                      {result.merged.statusNoteBn}
                    </Badge>
                  </div>
                )}

                {/* What the photo contributed — or, just as important, why it
                    contributed nothing. A photo must never look like evidence
                    it was not. */}
                {result.vision && (
                  <div style={{ marginBottom: 10 }}>
                    <Badge
                      C={T}
                      tone={result.vision.ok ? "info" : "warning"}
                      icon="🖼️"
                      style={{ whiteSpace: "normal", textAlign: "left", lineHeight: 1.6 }}
                    >
                      {result.vision.ok
                        ? result.vision.reasonBn
                        : "ছবি প্রমাণ হিসেবে ব্যবহার করা হয়নি — " + result.vision.reasonBn}
                    </Badge>
                  </div>
                )}

                {/* Cause-group triage — the upstream "what KIND of cause?" screen */}
                {result.triage && (
                  <CauseGroupTriagePanel triage={result.triage} coverage={result.triageCoverage} C={T} />
                )}

                {/* Uncertainty (Phase 1): level + Bangla reasons */}
                {result.merged.uncertainty && (
                  <div
                    style={{ marginBottom: 10, padding: 8, background: T.bgMuted, borderRadius: 8, lineHeight: 1.5 }}
                  >
                    <div style={{ fontSize: 11, fontWeight: 700, color: T.text }}>
                      অনিশ্চয়তা:{" "}
                      {result.merged.uncertainty.level === "high"
                        ? "উচ্চ"
                        : result.merged.uncertainty.level === "medium"
                          ? "মাঝারি"
                          : "কম"}
                    </div>
                    <ul style={{ margin: "4px 0 0", paddingLeft: 16, fontSize: 11, color: T.textMuted }}>
                      {(result.merged.uncertainty.reasons || []).map((r, i) => (
                        <li key={i}>{r}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Supporting evidence, aggregated by the merger (Phase 1 review: must be visible) */}
                {result.merged.topDisease?.evidence?.length > 0 && (
                  <div style={{ marginBottom: 10, padding: 8, background: T.bgMuted, borderRadius: 8 }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: T.text, marginBottom: 4 }}>
                      সমর্থনকারী প্রমাণ
                    </div>
                    <ul style={{ margin: 0, paddingLeft: 16, fontSize: 11, color: T.textMuted, lineHeight: 1.6 }}>
                      {result.merged.topDisease.evidence.map((s, i) => (
                        <li key={i}>{s}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Contradictory evidence, when any source provided it */}
                {result.merged.topDisease?.evidenceAgainst?.length > 0 && (
                  <div style={{ marginBottom: 10 }}>
                    <Badge C={T} tone="warning" icon="⚠️">
                      বিরোধী লক্ষণ: {result.merged.topDisease.evidenceAgainst.join(" · ")}
                    </Badge>
                  </div>
                )}

                {/* Next verification steps (Phase 1, Bangla-first) */}
                {Array.isArray(result.merged.verificationSteps) && result.merged.verificationSteps.length > 0 && (
                  <div style={{ marginBottom: 10, padding: 8, background: T.bgMuted, borderRadius: 8 }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: T.text, marginBottom: 4 }}>
                      পরবর্তী যাচাই ধাপ
                    </div>
                    <ol style={{ margin: 0, paddingLeft: 16, fontSize: 11, color: T.textMuted, lineHeight: 1.6 }}>
                      {result.merged.verificationSteps.map((s, i) => (
                        <li key={i}>{s}</li>
                      ))}
                    </ol>
                  </div>
                )}

                {/* Low-confidence uncertainty warning (plan §7.3) */}
                {(result.merged.confidence < 40 || result.merged.agreement === "low") && (
                  <div style={{ marginBottom: 10 }}>
                    <Badge C={T} tone="warning" icon="⚠️">
                      নিশ্চয়তা কম — মাঠে লক্ষণ মিলিয়ে যাচাই করে সিদ্ধান্ত নিন
                    </Badge>
                  </div>
                )}

                {/* One dominant next action (plan §7.3 "Immediate action") */}
                <ActionBlock
                  C={T}
                  tone={result.merged.confidence >= 55 ? "info" : "warning"}
                  titleBn="এখন যা করবেন"
                  bodyBn={
                    result.top.greenList && result.top.greenList.length > 0
                      ? `প্রথম পদক্ষেপ: ${result.top.greenList[0]} — এটি নিরাপদ ব্যবস্থা। রাসায়নিকের আগে এটি চেষ্টা করুন।`
                      : "মাঠে লক্ষণ মিলিয়ে নিশ্চিত করুন, তারপর নিরাপদ ব্যবস্থা থেকে শুরু করুন।"
                  }
                />

                {/* Top disease card with enriched fields */}
                <DiseaseResultCard d={result.top} conf={result.merged.confidence} C={T} top />

                {/* Alternatives */}
                {result.alternatives.length > 0 && (
                  <div style={{ marginTop: 12 }}>
                    <div style={{ fontSize: 12, fontWeight: 700, color: T.textMuted, marginBottom: 6 }}>
                      সম্ভাব্য বিকল্প
                    </div>
                    {result.alternatives.map((d) => (
                      <DiseaseResultCard key={d.id} d={d} conf={0} C={T} />
                    ))}
                  </div>
                )}

                {/* modelLimitations */}
                <div
                  style={{
                    fontSize: 10,
                    color: T.textLight,
                    marginTop: 12,
                    padding: 8,
                    background: T.bgMuted,
                    borderRadius: 8,
                    lineHeight: 1.5,
                  }}
                >
                  ⚠ সীমাবদ্ধতা: {result.merged.modelLimitations.join(" · ")}
                </div>

                {/* Save case button */}
                <div style={{ marginTop: 12, display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                  <Button C={T} variant="primary" disabled={!!savedCaseId} onClick={saveCase}>
                    {savedCaseId ? "✓ কেস সংরক্ষিত হয়েছে" : "এই কেসটি সংরক্ষণ করুন"}
                  </Button>
                  {savedCaseId && <span style={{ fontSize: 11, color: T.success }}>আইডি: {savedCaseId}</span>}
                </div>
              </>
            )}
          </div>
        )}

        {/* Analysis loading state (plan §7.2) */}
        {analyzing && (
          <div
            style={{
              marginTop: 14,
              padding: 14,
              borderRadius: 12,
              background: T.bgMuted,
              border: `1px solid ${T.border}`,
              display: "flex",
              alignItems: "center",
              gap: 10,
            }}
          >
            <span
              aria-hidden="true"
              style={{ fontSize: 18, animation: "spin 1s linear infinite", display: "inline-block" }}
            >
              ⚙️
            </span>
            <div style={{ fontSize: 12, color: T.text, lineHeight: 1.6 }}>
              <b>বিশ্লেষণ চলছে…</b> আপনার নির্বাচিত লক্ষণ ও অংশকে রোগের তালিকার সাথে মিলানো হচ্ছে।
            </div>
          </div>
        )}

        {/* Inline validation error (plan §7.2) */}
        {showError && STEP_ERROR_BN[step] && (
          <div
            role="alert"
            style={{
              marginTop: 14,
              fontSize: 12,
              fontWeight: 700,
              color: T.danger,
              background: `${T.danger}0f`,
              border: `1px solid ${T.danger}44`,
              borderRadius: 10,
              padding: "8px 12px",
            }}
          >
            ⚠️ {STEP_ERROR_BN[step]}
          </div>
        )}

        {/* Fixed Back / Continue actions — sticky footer (plan §7.2) */}
        <div
          style={{
            position: "sticky",
            bottom: -16,
            margin: "16px -16px -16px",
            padding: "10px 16px calc(12px + env(safe-area-inset-bottom))",
            background: T.bgCard,
            borderTop: `1px solid ${T.border}`,
            display: "flex",
            justifyContent: "space-between",
            gap: 8,
            zIndex: 2,
          }}
        >
          <Button C={T} variant="secondary" icon="←" disabled={step === 1 || analyzing} onClick={back}>
            পেছনে
          </Button>
          {step < 6 ? (
            <Button C={T} variant="primary" disabled={analyzing} onClick={next}>
              {step === 5 ? "বিশ্লেষণ করুন →" : "পরবর্তী →"}
            </Button>
          ) : (
            <Button C={T} variant="secondary" icon="↻" onClick={reset}>
              আবার শুরু
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

/** One optional field-observation question (step 4) with its chip row. */
function ObservationGroup({ T, icon, label, options, value, onChange }) {
  return (
    <div style={{ marginBottom: 12 }}>
      <div style={{ fontSize: 12, fontWeight: 700, color: T.text, marginBottom: 6 }}>
        <span style={{ marginRight: 5 }}>{icon}</span>
        {label}
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
        {options.map((opt) => {
          const active = value === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(active ? null : opt.id)}
              style={{
                padding: "8px 12px",
                minHeight: 44,
                borderRadius: 999,
                border: `1.5px solid ${active ? T.primary : T.border}`,
                background: active ? T.primary : T.bgMuted,
                color: active ? "#fff" : T.text,
                cursor: "pointer",
                fontSize: 12.5,
                fontWeight: 600,
              }}
            >
              {opt.icon} {opt.labelBn || opt.bn}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Step title row with required/optional state + one-line "why it matters". */
function StepHeader({ T, title, required = false, why }) {
  return (
    <div style={{ marginBottom: 10 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <span style={{ fontWeight: 700, fontSize: 15, color: T.text }}>{title}</span>
        <Badge C={T} tone={required ? "danger" : "neutral"}>
          {required ? "বাধ্যতামূলক" : "ঐচ্ছিক"}
        </Badge>
      </div>
      {why && <div style={{ fontSize: 12, color: T.textMuted, marginTop: 4, lineHeight: 1.6 }}>কেন জরুরি: {why}</div>}
    </div>
  );
}

function AgreementBadge({ agreement, C }) {
  const map = {
    high: { tone: "success", label: "উচ্চ সম্মতি" },
    medium: { tone: "warning", label: "মাঝারি সম্মতি" },
    low: { tone: "danger", label: "নিম্ন সম্মতি" },
  };
  const m = map[agreement] || map.low;
  return (
    <Badge C={C} tone={m.tone} solid>
      {m.label}
    </Badge>
  );
}

function DiseaseResultCard({ d, conf, C, top }) {
  const titleStyle = { fontWeight: 800, fontSize: 14, color: C.text };
  const fieldRow = (label, value, color) => (
    <div style={{ display: "flex", gap: 6, fontSize: 11, marginTop: 4, flexWrap: "wrap", alignItems: "baseline" }}>
      <span style={{ color: C.textMuted, fontWeight: 600 }}>{label}:</span>
      <span style={{ color: color || C.text }}>{value || "—"}</span>
    </div>
  );
  const listRow = (label, items, color) =>
    items && items.length > 0 ? (
      <div style={{ fontSize: 11, marginTop: 4 }}>
        <span style={{ color: C.textMuted, fontWeight: 600 }}>{label}: </span>
        <span style={{ color: color || C.text }}>{items.join(", ")}</span>
      </div>
    ) : null;
  return (
    <div
      data-testid="diagnosis-species-card"
      style={{
        border: `1px solid ${top ? C.primary : C.border}`,
        borderRadius: 12,
        padding: 12,
        marginTop: top ? 0 : 8,
        background: top ? `${C.primary}10` : C.bgMuted,
      }}
    >
      <div
        style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", flexWrap: "wrap", gap: 4 }}
      >
        <span style={titleStyle}>
          {top ? "🎯 " : ""}
          {d.nameBn}
        </span>
        {conf > 0 && <span style={{ fontSize: 11, color: C.textMuted, fontWeight: 700 }}>{conf}%</span>}
      </div>
      <div style={{ fontSize: 11, color: C.textLight, marginTop: 2 }}>{d.name}</div>
      {fieldRow("উৎস", d.sourceLabelBn, C.textMuted)}
      {fieldRow("ধরন", causalTypeBn(d.causalType), C.primary)}
      {listRow("নিরাপদ চিকিৎসা", d.greenList, C.success)}
      {listRow("সতর্কতামূলক চিকিৎসা", d.yellowList, C.warning)}
      {listRow("সাদৃশ্য রোগ", (d.similarDiseases || []).map(similarIdBn), C.text)}
      {listRow("প্রচলিত জেলা", d.districts, C.text)}
      {listRow("ঝুঁকি মৌসুম", d.seasonality, C.accent)}
    </div>
  );
}

// Bangla label for causalType.
function causalTypeBn(t) {
  return (
    {
      fungal: "ছত্রাকজনিত",
      bacterial: "ব্যাকটেরিয়াজনিত",
      viral: "ভাইরাসজনিত",
      pest: "পোকাজনিত",
      abiotic: "অজৈব (পরিবেশজনিত)",
    }[t] ||
    t ||
    "—"
  );
}

// Bangla label for a similar-disease id (best-effort; falls back to the id).
function similarIdBn(id) {
  const map = {
    rice_blast: "ধানের ব্লাস্ট",
    bacterial_leaf_blight: "ব্যাকটেরিয়াল পাতা পোড়া",
    sheath_blight: "পাতার আবরণ পোড়া",
    rice_brown_spot: "বাদামি দাগ",
    wheat_rust: "গমের মরিচা",
    powdery_mildew: "ধুলো ছাতা রোগ",
    jute_stem_rot: "পাটের কাণ্ড পচা",
    potato_late_blight: "আলুর লেট ব্লাইট",
    tomato_early_blight: "টমেটোর আর্লি ব্লাইট",
    chili_anthracnose: "মরিচের অ্যানথ্রাকনোজ",
    mustard_alternaria: "সরিষার অল্টারনারিয়া",
    onion_purple_blotch: "পেঁয়াজের বেগুনি দাগ",
    maize_downy_mildew: "ভুট্টার ডাউনি মিলডিউ",
    brinjal_phomopsis: "বেগুনের ফোমোপসিস পচা",
  };
  return map[id] || id;
}
