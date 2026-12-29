const STORAGE_KEY = "cabi-diagnosis-wizard-draft-v1";
const DRAFT_VERSION = 1;
const MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;

const ALLOWED_OBSERVATION_KEYS = ["distribution", "environment", "onset"];

export function sanitizeDiagnosisDraft(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const step = Math.min(5, Math.max(1, Number(value.step) || 1));
  const observation = {};
  for (const key of ALLOWED_OBSERVATION_KEYS) {
    const item = value.observation?.[key];
    observation[key] = typeof item === "string" ? item.slice(0, 80) : null;
  }
  const strings = (items) =>
    Array.isArray(items)
      ? [...new Set(items.filter((item) => typeof item === "string").map((item) => item.slice(0, 80)))].slice(0, 40)
      : [];
  return {
    version: DRAFT_VERSION,
    step,
    cropId: typeof value.cropId === "string" ? value.cropId.slice(0, 120) : null,
    cropDisplay: typeof value.cropDisplay === "string" ? value.cropDisplay.slice(0, 160) : null,
    partIds: strings(value.partIds),
    symptomIds: strings(value.symptomIds),
    leafPatterns: strings(value.leafPatterns),
    observation,
    savedAt: Number.isFinite(value.savedAt) ? value.savedAt : Date.now(),
  };
}

export function readDiagnosisDraft(storage = globalThis.localStorage, now = Date.now()) {
  try {
    const raw = storage?.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed?.version !== DRAFT_VERSION || !Number.isFinite(parsed.savedAt)) {
      storage.removeItem(STORAGE_KEY);
      return null;
    }
    if (now - parsed.savedAt > MAX_AGE_MS || parsed.savedAt > now + 60_000) {
      storage.removeItem(STORAGE_KEY);
      return null;
    }
    return sanitizeDiagnosisDraft(parsed);
  } catch {
    return null;
  }
}

export function writeDiagnosisDraft(value, storage = globalThis.localStorage, now = Date.now()) {
  try {
    const draft = sanitizeDiagnosisDraft({ ...value, savedAt: now });
    if (!draft || (!draft.cropId && !draft.cropDisplay && !draft.partIds.length && !draft.symptomIds.length)) {
      storage?.removeItem(STORAGE_KEY);
      return false;
    }
    storage?.setItem(STORAGE_KEY, JSON.stringify(draft));
    return true;
  } catch {
    return false;
  }
}

export function clearDiagnosisDraft(storage = globalThis.localStorage) {
  try {
    storage?.removeItem(STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}

export const DIAGNOSIS_DRAFT_STORAGE_KEY = STORAGE_KEY;
