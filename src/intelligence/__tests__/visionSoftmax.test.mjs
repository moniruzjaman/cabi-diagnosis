// The on-device classifiers' softmax contract.
//
// THE BUG THIS SUITE PINS:
//   Both classifiers rank the model's probabilities with
//   `probs.map((p, idx) => ({ idx, confidence: p }))`. `softmax()` used to
//   return a Float32Array — and a typed array's `.map()` coerces every
//   returned value to a float. Each `{ idx, confidence }` record therefore
//   became NaN, the whole prediction list came out as NaN, and the
//   image-based diagnosis silently produced garbage (a NaN "confidence" and
//   an unclassifiable top-1). The probabilities themselves were always
//   correct; the TYPE was the bug.
//
//   The old test only checked that the values sum to 1 and rank correctly —
//   both of which a Float32Array passes. The type was never pinned, so the
//   bug shipped.
import { softmax } from "../../offline/onnxRuntime.js";
import { softmax as vitSoftmax } from "../../offline/vitClassifier.js";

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

// ── The shared (PlantVillage) softmax ─────────────────────────────────────
const probs = softmax([-1, 2, 0.5]);
assert(Array.isArray(probs), "the shared softmax returns a plain Array");
assert(!(probs instanceof Float32Array), "the shared softmax does not return a Float32Array");
assert(probs.length === 3, "one probability per class");
assert(Math.abs(probs.reduce((s, p) => s + p, 0) - 1) < 1e-5, "the probabilities sum to 1");
assert(probs[1] > probs[2] && probs[2] > probs[0], "the ranking is correct");
assert(probs.every((p) => typeof p === "number" && !Number.isNaN(p)), "every probability is a real number");

// ── The exact chain the classifiers run ───────────────────────────────────
const ranked = probs.map((p, idx) => ({ idx, confidence: p }));
assert(Array.isArray(ranked), "the ranked list is a plain Array");
assert(ranked.length === 3, "the ranked list has one record per class");
assert(
  ranked.every((r) => typeof r.idx === "number" && typeof r.confidence === "number" && !Number.isNaN(r.confidence)),
  "every ranked record keeps a real index and a real confidence",
);
assert(
  ranked.slice().sort((a, b) => b.confidence - a.confidence)[0].idx === 1,
  "the top pick is the class with the highest probability",
);
assert(
  ranked.map((r) => r.confidence).every((c) => c >= 0 && c <= 1),
  "every confidence is a 0..1 fraction",
);

// A Float32Array would fail exactly here — this is the regression itself.
const asTyped = new Float32Array([-1, 2, 0.5]);
const typedRanked = asTyped.map((p, idx) => ({ idx, confidence: p }));
assert(
  typedRanked instanceof Float32Array,
  "the trap is real: a typed array's .map() returns a typed array",
);
assert(
  Number.isNaN(typedRanked[0]),
  "the trap is real: a typed array's .map() coerces each record to NaN",
);

// ── The ViT's own softmax ─────────────────────────────────────────────────
const vitProbs = vitSoftmax([-1, 2, 0.5]);
assert(Array.isArray(vitProbs), "the ViT softmax returns a plain Array");
assert(!(vitProbs instanceof Float32Array), "the ViT softmax does not return a Float32Array");
assert(Math.abs(vitProbs.reduce((s, p) => s + p, 0) - 1) < 1e-5, "the ViT probabilities sum to 1");
const vitRanked = vitProbs.map((p, idx) => ({ idx, confidence: p }));
assert(vitRanked.length === 3, "the ViT ranked list has one record per class");
assert(
  vitRanked.every((r) => !Number.isNaN(r.confidence) && typeof r.confidence === "number"),
  "every ViT ranked record keeps a real confidence",
);

// ── Stability ─────────────────────────────────────────────────────────────
const big = softmax([1000, 1001, 999]);
assert(big.every((p) => !Number.isNaN(p)), "a large-logit input does not overflow to NaN");
assert(Math.abs(big.reduce((s, p) => s + p, 0) - 1) < 1e-5, "a large-logit input still sums to 1");
const single = softmax([3]);
assert(Math.abs(single[0] - 1) < 1e-6, "a single class gets probability 1");

console.log("\nvisionSoftmax.test: " + pass + " passed, " + fail + " failed");
if (fail > 0) process.exit(1);
