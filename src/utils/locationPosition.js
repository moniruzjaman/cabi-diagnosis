// ============================================================
// Plant Detective — Location position helpers
//
// PURE helpers that own the ONE rule about where a diagnosis
// position comes from:
//
//   resolveIpPosition(ipData)          → the coordinates an IP-geolocation
//                                        payload actually carries, or null.
//   resolveShellPosition(ipData)        → the decision the app shell makes
//                                        from an IP payload: the position
//                                        the diagnosis may be attributed
//                                        to (or null), its source, and
//                                        whether the home-screen widget
//                                        needs its own fallback.
//   toDiagnosisPosition(coords, source) → the position object the context
//                                        engine consumes, or null.
//
// The app shell FETCHES the position, the intake wizard CONSUMES it, and
// both go through these helpers — so there is exactly one implementation
// of the rule and the two sides cannot drift apart.
//
// HONESTY CONTRACT (the same contract as the rest of the intelligence layer)
//   - An IP payload without coordinates yields NO position. Nothing is
//     invented: a hardcoded fallback coordinate would be attributed to the
//     farmer as a real reading, and the diagnosis would then carry a
//     district nobody measured plus the weather of a place they are not in.
//   - A position whose source is not an established one ("unknown") has no
//     origin at all: the context engine reports NO district for it and the
//     UI shows the honest "unavailable" state.
//   - A source that IS established ("gps", "device_gps", "ip") keeps its
//     reading — including a low-precision one, which is reported as
//     rejected but still carries its nearest district.
// ============================================================

/** The sources that establish WHERE a reading came from. */
export const TRUSTED_POSITION_SOURCES = Object.freeze(["gps", "device_gps", "ip"]);

/** The source that means "nobody established where this reading came from". */
export const UNKNOWN_POSITION_SOURCE = "unknown";

/** Normalised source string, or null when there is none. */
function normalizeSource(source) {
  if (typeof source !== "string") return null;
  const trimmed = source.trim().toLowerCase();
  return trimmed === "" ? null : trimmed;
}

/**
 * A finite number, or null. Numeric strings are accepted (the engine
 * accepts them too), anything else is no reading at all.
 *
 * @param {*} value
 * @returns {number|null}
 */
function toFiniteNumber(value) {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

/** Are these coordinates inside the valid range of the globe? */
function inRange(lat, lon) {
  return lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180;
}

/**
 * Does this source establish an origin — i.e. is it a real reading from a
 * known source? "unknown" (and any unknown source) does not.
 *
 * @param {string|null|undefined} source
 * @returns {boolean}
 */
export function isTrustedPositionSource(source) {
  const normalized = normalizeSource(source);
  if (normalized === null || normalized === UNKNOWN_POSITION_SOURCE) return false;
  return TRUSTED_POSITION_SOURCES.includes(normalized);
}

/**
 * The position an IP-geolocation payload actually carries.
 *
 * Returns null when the payload has no usable coordinates — the caller
 * must then treat the location as UNKNOWN, never as a fallback point.
 *
 * @param {Object|null|undefined} ipData — the parsed ip-api payload
 *   ({lat, lon, city, regionName}).
 * @returns {{lat:number, lon:number, accuracy:null}|null}
 */
export function resolveIpPosition(ipData) {
  if (!ipData || typeof ipData !== "object") return null;
  const lat = toFiniteNumber(ipData.lat ?? ipData.latitude);
  const lon = toFiniteNumber(ipData.lon ?? ipData.lng ?? ipData.longitude);
  if (lat === null || lon === null) return null;
  if (!inRange(lat, lon)) return null;
  return { lat, lon, accuracy: null };
}

/**
 * The decision the APP SHELL makes after an IP-geolocation attempt.
 *
 * This is the one rule behind the shell's no-coordinate branch:
 *
 *   - "position"           — the reading the diagnosis may be attributed
 *                            to, or null when the payload carried no
 *                            coordinates;
 *   - "source"             — the origin of that reading ("ip"), or null
 *                            when there is no reading at all;
 *   - "needsWidgetFallback" — true when the home-screen weather widget
 *                            has to fall back to its own coordinate. That
 *                            coordinate is a SEPARATE concern and must
 *                            never reach "coords".
 *
 * @param {Object|null|undefined} ipData — the parsed ip-api payload.
 * @returns {{position: {lat:number, lon:number, accuracy:null}|null,
 *            source: string|null, needsWidgetFallback: boolean}}
 */
export function resolveShellPosition(ipData) {
  const position = resolveIpPosition(ipData);
  if (position) {
    return { position, source: "ip", needsWidgetFallback: false };
  }
  return { position: null, source: null, needsWidgetFallback: true };
}

/**
 * The position object the context engine consumes.
 *
 * Returns null when there is no position at all (no coordinates, or
 * coordinates that cannot be a reading). A position whose source is not
 * established is returned as-is with source "unknown" — the engine and the
 * UI then both refuse to name a district for it.
 *
 * @param {Object|null|undefined} coords — {lat, lon, accuracy} (the app's
 *   field-location shape) or {latitude, longitude, accuracyMeters}.
 * @param {string|null|undefined} locationSource — "gps" | "ip" | null.
 * @returns {{latitude:number, longitude:number, accuracyMeters:number|null, source:string}|null}
 */
export function toDiagnosisPosition(coords, locationSource) {
  if (!coords || typeof coords !== "object") return null;
  const lat = toFiniteNumber(coords.lat ?? coords.latitude);
  const lon = toFiniteNumber(coords.lon ?? coords.lng ?? coords.longitude);
  if (lat === null || lon === null) return null;
  if (!inRange(lat, lon)) return null;
  const accuracyMeters = toFiniteNumber(coords.accuracy ?? coords.accuracyMeters);
  return {
    latitude: lat,
    longitude: lon,
    accuracyMeters,
    source: normalizeSource(locationSource) ?? UNKNOWN_POSITION_SOURCE,
  };
}
