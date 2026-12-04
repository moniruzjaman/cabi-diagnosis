// Shell position regression tests — pin the APP SHELL's no-coordinate
// branch, which is where the invented-district defect actually lived.
//
// THE DEFECT: when the IP-geolocation payload carried no coordinates, the
// app shell put a HARDCODED Dhaka coordinate into the position state and
// left the location source unset. The wizard then mapped that position with
// the source "unknown", the context engine saw valid coordinates and derived
// the nearest district — so the diagnosis displayed "ঢাকা" as if it had
// been measured, together with Dhaka's weather risk.
//
// TWO SUITES PIN THIS, and both are needed:
//   - locationPosition.test.mjs pins the RULE (the helpers and the engine).
//   - THIS suite pins the WIRING that applies the rule. The shell is a
//     React component, so the only way a plain-node suite can pin its
//     branch is to read its source. Reinstating the hardcoded fallback
//     therefore fails THIS suite instead of passing silently.
import { readFileSync } from "node:fs";
import { resolveShellPosition } from "../../utils/locationPosition.js";
import { buildDiagnosisContext } from "../diagnosisContext.js";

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

// ── The shell's decision ─────────────────────────────────────────────────
// The exact payload ip-api returns when it refuses or rate-limits a client.
const refused = resolveShellPosition({});
assert(refused.position === null, "a refused IP payload yields NO position");
assert(refused.source === null, "a refused IP payload yields NO location source");
assert(refused.needsWidgetFallback === true, "the home widget falls back on its own");

const namesOnly = resolveShellPosition({ city: "Dhaka", regionName: "Dhaka" });
assert(namesOnly.position === null, "a payload of names only yields NO position");

assert(resolveShellPosition({ lat: null, lon: null }).position === null, "null coordinates yield NO position");
assert(resolveShellPosition({ lat: "abc", lon: "90.4" }).position === null, "junk coordinates yield NO position");
assert(resolveShellPosition({ lat: 120, lon: 400 }).position === null, "impossible coordinates yield NO position");
assert(resolveShellPosition(null).position === null, "a missing payload yields NO position");
assert(resolveShellPosition(undefined).position === null, "an undefined payload yields NO position");

const located = resolveShellPosition({ lat: 24.3, lon: 90.4, city: "Bogura" });
assert(located.position !== null, "a payload with coordinates yields a position");
assert(located.position.lat === 24.3 && located.position.lon === 90.4, "the position carries the payload's coordinates");
assert(located.position.accuracy === null, "the position carries no accuracy reading");
assert(located.source === "ip", "the position keeps its origin");
assert(located.needsWidgetFallback === false, "the widget does not need its fallback");

// ── The shell's no-position decision, all the way down ───────────────────
const shellContext = buildDiagnosisContext({
  crop: "ধান (বোরো) / Rice - Boro",
  position: refused.position,
  weather: null,
});
assert(shellContext.geo.district === null, "the shell's no-position decision yields NO district");
assert(shellContext.geo.available === false, "the shell's no-position decision yields no available geo block");
assert(shellContext.risk.available === false, "no weather means no risk");
assert(shellContext.risk.overallRiskScore === null, "no weather means no risk score");

// ── The wiring inside App.jsx ────────────────────────────────────────────
const appSource = readFileSync(new URL("../../App.jsx", import.meta.url), "utf8");

/** Every argument of every call to `name(...)`, with nesting respected. */
function callArguments(source, name) {
  const needle = name + "(";
  const args = [];
  let from = 0;
  for (;;) {
    const start = source.indexOf(needle, from);
    if (start === -1) break;
    let depth = 0;
    let end = start + needle.length - 1;
    for (; end < source.length; end++) {
      const ch = source[end];
      if (ch === "(") depth++;
      else if (ch === ")") {
        depth--;
        if (depth === 0) break;
      }
    }
    args.push(source.slice(start + needle.length, end));
    from = end + 1;
  }
  return args;
}

assert(/resolveShellPosition\s*\(/.test(appSource), "the shell resolves its position through the shared helper");

const positionWrites = callArguments(appSource, "setCoords");
assert(positionWrites.length > 0, "the shell still writes its position state");
assert(
  positionWrites.length === 3,
  "the shell writes its position exactly three times (GPS, IP, no-position) — a fourth write could smuggle one in",
);
for (const arg of positionWrites) {
  const trimmed = arg.trim();
  assert(!/\d/.test(trimmed), "a position write carries no numeric literal: " + trimmed);
  assert(!/fallback/i.test(trimmed), "a position write never uses the widget fallback: " + trimmed);
  if (trimmed.startsWith("{")) {
    const values = [...trimmed.matchAll(/:\s*([^,}]+)/g)].map((m) => m[1].trim());
    for (const value of values) {
      assert(
        /^[A-Za-z_$][\w$.]*$/.test(value),
        "a written coordinate comes from a measured reading, never from a literal: " + value,
      );
    }
  } else {
    assert(/^(null|[A-Za-z_$][\w$.]*)$/.test(trimmed), "a position write is null or a plain value: " + trimmed);
  }
}

assert(/setCoords\(\s*null\s*\)/.test(appSource), "the no-coordinate branch leaves the position empty");

// The widget's own fallback coordinate still exists — it is the NATIONAL
// forecast fallback, not a diagnosis position. What must never happen is
// that it reaches the position state, and the checks above rule that out.
assert(/FALLBACK_WEATHER_LAT\s*=/.test(appSource), "the home widget keeps its own fallback coordinate");
assert(/FALLBACK_WEATHER_LON\s*=/.test(appSource), "the home widget keeps its own fallback coordinate");
const weatherCalls = callArguments(appSource, "fetchWeather");
assert(
  weatherCalls.some((arg) => /FALLBACK_WEATHER_LAT/.test(arg)),
  "the widget still asks for the national fallback forecast",
);
for (const arg of positionWrites) {
  assert(!/FALLBACK_WEATHER/.test(arg), "the widget fallback never becomes a diagnosis position");
}

console.log("\nshellPositionRegression.test: " + pass + " passed, " + fail + " failed");
if (fail > 0) process.exit(1);
