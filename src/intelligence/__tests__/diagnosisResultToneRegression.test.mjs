// Diagnosis result tone regression tests — pin the fix for the
// "কিছু একটা সমস্যা হয়েছে" (something went wrong) crash on the results
// screen of BOTH diagnosis engines.
//
// THE DEFECT: DiagnosisResultDashboard passed URGENCY_ACTION_BN — a map of
// BANGLA SENTENCES — into NextActionBlock's `tone` prop. ActionBlock looked
// its palette up with that Bangla string, got `undefined`, and reading
// `.bg` threw TypeError → React unmounted the whole app behind the
// top-level error boundary the moment a diagnosis produced a structured
// result (offline rule engine: whenever a specific disease matched; online
// AI: whenever the provider returned `structured`). The results screen was
// therefore unreachable exactly when the engine had an answer.
//
// The dashboard is a React component, so a plain-node suite pins the fix by
// reading the sources (same technique as shellPositionRegression.test.mjs):
//   - the call site must map urgency → tone through URGENCY_TONES;
//   - the Bangla message must land in bodyBn, not tone;
//   - ActionBlock itself must degrade an unknown tone instead of crashing;
//   - every URGENCY_TONES value must be a tone ActionBlock actually knows.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

let pass = 0,
  fail = 0;
function assert(cond, msg) {
  if (cond) {
    pass++;
  } else {
    fail++;
    console.error("FAIL:", msg);
  }
}
function readSrc(rel) {
  return readFileSync(fileURLToPath(new URL(rel, import.meta.url)), "utf8");
}

// ── 1. The call site: tone comes from URGENCY_TONES, never the message map ─
const dashboard = readSrc("../../components/diagnose/DiagnosisResultDashboard.jsx");

assert(
  /tone=\{URGENCY_TONES\[[^\]]*\]\s*\|\|\s*["']info["']\}/.test(dashboard),
  "NextActionBlock tone must come from URGENCY_TONES with an 'info' fallback",
);
assert(
  !/tone=\{URGENCY_ACTION_BN\[/.test(dashboard),
  "the Bangla MESSAGE map must never be passed as a tone again",
);
assert(/bodyBn=\{URGENCY_ACTION_BN\[/.test(dashboard), "the Bangla message belongs in bodyBn");
assert(
  /URGENCY_ACTION_BN\[structuredResult\.urgency\]\s*\?/.test(dashboard),
  "an unknown urgency key must fall back to 'monitor', not produce undefined",
);

// ── 2. ActionBlock: an unknown tone degrades instead of crashing ──────────
const actionBlock = readSrc("../../components/ui/ActionBlock.jsx");
assert(
  /TONE_PALETTES\[tone\]\s*\|\|\s*TONE_PALETTES\.info/.test(actionBlock),
  "ActionBlock must fall back to the info palette for an unknown tone",
);
assert(
  /\}\[tone\]\s*\|\|\s*["']👉["']/.test(actionBlock),
  "ActionBlock's icon lookup must also have a final fallback",
);

// ── 3. The maps themselves: every tone value is one ActionBlock knows ─────
const urgencyBanner = readSrc("../../components/diagnose/UrgencyBanner.jsx");
const tonesSrc = urgencyBanner.match(/const URGENCY_TONES = \{([\s\S]*?)\};/)?.[1] || "";
const actionTones = [...actionBlock.matchAll(/^\s{4}(success|warning|danger|info|neutral):/gm)].map((m) => m[1]);
const toneValues = [...tonesSrc.matchAll(/:\s*["'](\w+)["']/g)].map((m) => m[1]);
assert(toneValues.length >= 4, "URGENCY_TONES defines a value for each urgency key");
for (const v of toneValues) {
  assert(actionTones.includes(v), `URGENCY_TONES value "${v}" is a palette ActionBlock knows`);
}

// ── 4. CauseGroupTriagePanel: the header band lookup is guarded ───────────
const triagePanel = readSrc("../../components/diagnose/CauseGroupTriagePanel.jsx");
assert(
  !/BAND_TONE\[top\.band\]\.bg/.test(triagePanel),
  "the triage header band lookup must not read BAND_TONE[top.band] unguarded",
);
assert(
  /\(BAND_TONE\[top\.band\]\s*\|\|\s*BAND_TONE\.low\)/.test(triagePanel),
  "the triage header band lookup falls back to the low band",
);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
