// Location position tests — the REGRESSION suite for the invented-district
// defect.
//
// The defect: when the IP-geolocation payload carried no coordinates, the
// app shell put a HARDCODED Dhaka coordinate into `coords` and left the
// location source unset. The wizard then mapped that position with the
// source "unknown", the context engine saw valid coordinates and derived
// the nearest district — so the diagnosis displayed "ঢাকা" as if it had
// been measured, together with Dhaka's weather risk.
//
// These tests pin the RULE at the helper/engine layer. The WIRING that
// applies it inside the app shell is pinned by the companion suite
// src/intelligence/__tests__/shellPositionRegression.test.mjs:
//   - an IP payload WITHOUT coordinates yields NO position (nothing is
//     invented);
//   - an IP payload WITH coordinates yields exactly those coordinates;
//   - a position with an unknown source yields NO district and NO
//     available geo block;
//   - the context built from such a position reports no district, no risk
//     score and NO numeric score anywhere;
//   - diagnose() with that context still returns a usable CANDIDATE and
//     names no district.
import {
  resolveIpPosition,
  toDiagnosisPosition,
  isTrustedPositionSource,
  TRUSTED_POSITION_SOURCES,
  UNKNOWN_POSITION_SOURCE,
} from "../../utils/locationPosition.js";
import { buildDiagnosisContext, resolveGeoContext, applyContextPriors } from "../diagnosisContext.js";
import { diagnose } from "../../components/diagnose/wizardLogic.js";
import { DISTRICT_COORDS } from "../districtCoords.js";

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

/** Every numeric value carried by a key that looks like a score. */
function collectScores(node, path = "", found = []) {
  if (!node || typeof node !== "object") return found;
  for (const [key, value] of Object.entries(node)) {
    const here = path ? path + "." + key : key;
    if (/score/i.test(key)) found.push({ path: here, value });
    if (value && typeof value === "object") collectScores(value, here, found);
  }
  return found;
}

// ── The IP payload decides the position — nothing else ────────────────────
// The exact payload ip-api returns when it refuses or rate-limits a client.
const emptyPayload = {};
assert(resolveIpPosition(emptyPayload) === null, "an IP payload without coordinates yields NO position");
assert(resolveIpPosition({ city: "Dhaka", regionName: "Dhaka" }) === null, "an IP payload of names only yields NO position");
assert(resolveIpPosition({ lat: null, lon: null }) === null, "an IP payload with null coordinates yields NO position");
assert(resolveIpPosition({ lat: "abc", lon: "90.4" }) === null, "an IP payload with junk coordinates yields NO position");
assert(resolveIpPosition({ lat: 120, lon: 400 }) === null, "an IP payload with impossible coordinates yields NO position");
assert(resolveIpPosition(null) === null, "a missing IP payload yields NO position");
assert(resolveIpPosition(undefined) === null, "an undefined IP payload yields NO position");

// The payload with real coordinates yields exactly those coordinates.
const ipPayload = { lat: 24.3, lon: 90.4, city: "Bogura", regionName: "Bogura" };
const ipPosition = resolveIpPosition(ipPayload);
assert(ipPosition !== null, "an IP payload with coordinates yields a position");
assert(ipPosition.lat === 24.3 && ipPosition.lon === 90.4, "the IP position carries the payload's coordinates");
assert(ipPosition.accuracy === null, "an IP position has no accuracy reading");

// ── The App shell's no-coordinate branch ─────────────────────────────────
// The regression: the IP branch used to fall back to a hardcoded Dhaka.
const noCoordsPosition = resolveIpPosition(emptyPayload);
assert(noCoordsPosition === null, "the IP fallback branch invents NO coordinate");
const wiredFromIp = toDiagnosisPosition(noCoordsPosition, "ip");
assert(wiredFromIp === null, "the IP fallback branch produces NO diagnosis position");

// ── toDiagnosisPosition ──────────────────────────────────────────────────
assert(toDiagnosisPosition(null, "gps") === null, "a null coordinate set yields NO position");
assert(toDiagnosisPosition(undefined, "gps") === null, "an undefined coordinate set yields NO position");
assert(toDiagnosisPosition({ lat: null }, "gps") === null, "a null latitude yields NO position");
assert(toDiagnosisPosition({ lat: 23.81, lon: null }, "gps") === null, "a null longitude yields NO position");
assert(toDiagnosisPosition({ lat: 23.81 }, "gps") === null, "a missing longitude yields NO position");
assert(toDiagnosisPosition({ lat: 23.81, lon: 90.41, accuracy: 12 }, "gps").source === "gps", "a GPS position keeps its source");
assert(
  toDiagnosisPosition({ lat: 23.81, lon: 90.41, accuracy: 12 }, "gps").accuracyMeters === 12,
  "the reported accuracy travels with the position",
);
assert(
  toDiagnosisPosition({ latitude: 23.81, longitude: 90.41, accuracyMeters: 8 }, "device_gps").latitude === 23.81,
  "the engine's own field shape is accepted",
);
assert(toDiagnosisPosition({ lat: 23.81, lon: 90.41 }, null).source === UNKNOWN_POSITION_SOURCE, "no source means an unknown origin");
assert(
  toDiagnosisPosition({ lat: 23.81, lon: 90.41 }, "").source === UNKNOWN_POSITION_SOURCE,
  "a blank source means an unknown origin",
);

// ── An unknown origin yields no district ─────────────────────────────────
assert(isTrustedPositionSource("gps") === true, "a GPS reading has an established origin");
assert(isTrustedPositionSource("device_gps") === true, "a device reading has an established origin");
assert(isTrustedPositionSource("ip") === true, "an IP reading has an established origin");
assert(isTrustedPositionSource("unknown") === false, "an unknown source has NO established origin");
assert(isTrustedPositionSource(null) === false, "a missing source has NO established origin");
assert(isTrustedPositionSource("") === false, "a blank source has NO established origin");
assert(TRUSTED_POSITION_SOURCES.includes("unknown") === false, "unknown is not a trusted source");

const unknownSourcePosition = toDiagnosisPosition({ lat: 23.685, lon: 90.356, accuracy: null }, null);
assert(unknownSourcePosition !== null, "the coordinate pair itself is still a position");
assert(unknownSourcePosition.source === UNKNOWN_POSITION_SOURCE, "the position carries the unknown origin");

const unknownGeo = resolveGeoContext(unknownSourcePosition);
assert(unknownGeo.district === null, "an unknown origin yields NO district");
assert(unknownGeo.available === false, "an unknown origin is not an available geo block");
assert(unknownGeo.usable === false, "an unknown origin is never usable as a prior");
assert(unknownGeo.source === UNKNOWN_POSITION_SOURCE, "an unknown origin is reported as unknown");
assert(unknownGeo.labelBn === "অবস্থান পাওয়া যায়নি", "an unknown origin reports the honest unavailable label");

// The trusted paths are untouched: a real reading keeps its district.
const ipGeo = resolveGeoContext(toDiagnosisPosition(ipPosition, "ip"));
assert(ipGeo.available === true, "an IP reading with coordinates is available");
assert(ipGeo.district !== null, "an IP reading with coordinates reports its nearest district");
assert(ipGeo.source === "ip", "an IP reading keeps its source");
assert(
  resolveGeoContext({ lat: 23.81, lng: 90.41, accuracy: 5000 }).district === "ঢাকা",
  "a position WITHOUT a source still resolves as a device reading",
);
assert(
  resolveGeoContext({ lat: 23.81, lng: 90.41, accuracy: 5000 }).usable === false,
  "a rejected reading is still excluded from the priors",
);

// ── The context built from an unknown-origin position ────────────────────
const unknownContext = buildDiagnosisContext({
  crop: "ধান (বোরো) / Rice - Boro",
  position: unknownSourcePosition,
  weather: null,
});
assert(unknownContext.geo.district === null, "the context reports NO district");
assert(unknownContext.geo.available === false, "the context reports no available geo block");
assert(unknownContext.risk.available === false, "no weather means no risk");
assert(unknownContext.risk.overallRiskScore === null, "no weather means no risk score");
const unknownScores = collectScores(unknownContext);
assert(
  unknownScores.every((s) => s.value === null || s.value === undefined),
  "no numeric risk score appears anywhere in the context",
);
assert(unknownContext.modelLimitations.length > 0, "the context still carries its model limitations");

// The same context WITHOUT a position is identical in shape.
const noPositionContext = buildDiagnosisContext({
  crop: "ধান (বোরো) / Rice - Boro",
  position: null,
  weather: null,
});
assert(noPositionContext.geo.district === null, "no position means no district");
assert(noPositionContext.geo.available === false, "no position means no available geo block");
assert(noPositionContext.risk.overallRiskScore === null, "no position means no risk score");

// ── The diagnosis still works — and names no district ────────────────────
const unknownResult = diagnose({
  cropId: "rice",
  partId: "leaf",
  symptomTypeId: "spots",
  context: unknownContext,
});
assert(!!unknownResult.top, "the diagnosis still returns a top candidate");
assert(unknownResult.candidatesCount > 0, "the candidate pool is intact");
assert(unknownResult.merged.diagnosisStatus === "candidate", "the result stays a CANDIDATE");
assert(unknownResult.context.geo.district === null, "the result carries no district");
assert(unknownResult.context.geo.available === false, "the result carries no available geo block");

// No candidate is credited with a district alignment — no district is named.
const noDistrictAlignment = applyContextPriors(
  { id: "rice_blast", districts: ["নাটোর", "বগুড়া"], seasonality: ["মাঘ", "ফাল্গুন"] },
  unknownContext,
  { baseConfidence: 50 },
);
assert(noDistrictAlignment.districtAligned === null, "no candidate gets a district alignment");
assert(noDistrictAlignment.confidence === 50, "no candidate is boosted by a district that was never known");

// The result text names no district of its own.
const contextJson = JSON.stringify(unknownResult.context.geo);
assert(!/\"district\":\"[^"]+\"/.test(contextJson), "the geo block carries no district name");
assert(Object.values(DISTRICT_COORDS).length > 0, "the district table is loaded");

console.log(`\nlocationPosition.test: ${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
