// ============================================================
// Plant Detective — Field-Guide Cause-Group Knowledge
// ============================================================
// Ported from the sibling project `diagnostic-field-guide`
// (https://github.com/moniruzjaman/diagnostic-field-guide), which is the
// Bangla offline PWA edition of the CABI Plantwise Diagnostic Field Guide.
//
// SOURCE OF TRUTH (port, not rewrite):
//   - js/cause-database.json → causeGroups[], symptoms[], scoringRules[]
//   - js/field-diagnosis.js   → the GROUPS/RULES match matrix
//   - js/diagnosis-wizard.js  → PART_LABELS / DIST_LABELS vocabularies
//
// Licence of the ported content: CC BY-NC 4.0 (the source project's
// licence). Attribution is carried in FIELD_GUIDE_SOURCE below and is
// surfaced in the UI wherever this knowledge is displayed.
//
// WHY THIS EXISTS IN THE APP
// The app's species engine (diseaseEngine.js) answers "which disease?".
// The field guide answers a *different, upstream* question: "what KIND of
// cause is this?" — pest / fungal / bacterial / viral / nutrition / water
// / weather — plus HOW TO VERIFY it in the field. This module carries that
// upstream layer so the app can screen causes before it commits to a
// disease name. The two are complementary, not competing:
//   species layer  → "rice blast"        (diseaseEngine.js)
//   cause-group layer → "fungal" + field verification checks (this module)
//
// Nothing here names a disease or recommends a pesticide — by design.
// ============================================================

/** Provenance + attribution for the ported content. */
export const FIELD_GUIDE_SOURCE = {
  titleBn: "উদ্ভিদ রোগনির্ণয় ফিল্ড গাইড",
  titleEn: "Plantwise Diagnostic Field Guide (Bangla edition)",
  repoUrl: "https://github.com/moniruzjaman/diagnostic-field-guide",
  liveUrl: "https://moniruzjaman.github.io/diagnostic-field-guide/",
  publisher: "CABI (UK), Plantwise-এর পক্ষে · সম্পাদক Phil Taylor",
  isbn: "978-1-78064-676-3",
  license: "CC BY-NC 4.0",
  translator: "বাংলা অনুবাদ ও অফলাইন PWA — Monir Uz Zaman",
};

/**
 * The seven cause groups (কারণগোষ্ঠী).
 * `causalTypes` bridges each group onto the taxonomies this app already
 * uses, so the group layer and the species layer can be compared:
 *   - diseaseEngine.js  → disease.causalType ('fungal'|'bacterial'|…)
 *   - cropDiseases.js   → disease.cause    ('fungal'|'bacterial'|'viral'|'insect')
 * A group may list several accepted spellings; unknown stays unknown
 * (never coerced).
 */
export const CAUSE_GROUPS = [
  {
    id: "pest",
    nameBn: "পোকা / মাইট / প্রাণিজ বালাই",
    nameShortBn: "পোকা-বালাই",
    icon: "🐛",
    color: "#8f5822",
    causalTypes: ["pest", "insect"],
    aboutBn:
      "পাতা খাওয়া, ছিদ্র, জাল, দৃশ্যমান পোকা বা মল থাকলে এই গোষ্ঠীকে সন্দেহ করুন। পাতার নিচে ডিম, লার্ভা বা জীবন্ত পোকা খুঁজুন।",
    verifyBn:
      "পাতার নিচে, কাণ্ড ও শিকড় পরীক্ষা করুন। জীবন্ত পোকা, ডিম বা মল পেলে পোকাবালাই-সংক্রান্ত রোগের সম্ভাবনা বেশি।",
    commonCropsBn: "প্রায় সব ফসল (ধান, আলু, বেগুন, টমেটো, মরিচ)",
  },
  {
    id: "fungal",
    nameBn: "ছত্রাকজনিত রোগ",
    nameShortBn: "ছত্রাক",
    icon: "🍄",
    color: "#4b6b78",
    causalTypes: ["fungal"],
    aboutBn:
      "পাতায় দাগ, পচন, গুঁড়া বা ছত্রাকের বৃদ্ধি এবং আর্দ্রতার মিল থাকলে ছত্রাকজনিত রোগের সম্ভাবনা বাড়ে। দাগের কিনারা ও মাইসেলিয়াম পরীক্ষা করুন।",
    verifyBn:
      "দাগের রং, কিনারার ধরণ (গোলাকার, অনিয়মিত) ও আর্দ্রতার সম্পর্ক দেখুন। কাণ্ড কেটে ভেতরে বর্ণপরিবর্তন আছে কিনা যাচাই করুন।",
    commonCropsBn: "আলু, টমেটো, ধান, বেগুন, মরিচ, পাট",
  },
  {
    id: "bacterial",
    nameBn: "ব্যাকটেরিয়াজনিত রোগ",
    nameShortBn: "ব্যাকটেরিয়া",
    icon: "🦠",
    color: "#b83230",
    causalTypes: ["bacterial"],
    aboutBn:
      "পানিভেজা ক্ষত, নরম পচন, নির্গমন বা দ্রুত ছড়ানো লক্ষণ থাকলে ব্যাকটেরিয়াজনিত রোগের সম্ভাবনা থাকতে পারে। গন্ধ ও ভেজা আবহাওয়ার সম্পর্ক দেখুন।",
    verifyBn:
      "ক্ষতের চেহারা, নির্গমন, দুর্গন্ধ ও আর্দ্র আবহাওয়ার সম্পর্ক পরীক্ষা করুন। নিশ্চিত হওয়ার জন্য ল্যাব যাচাই প্রয়োজন।",
    commonCropsBn: "আলু, টমেটো, বেগুন, মরিচ, পাতার শাকসবজি",
  },
  {
    id: "viral",
    nameBn: "ভাইরাস / ফাইটোপ্লাজমা-সদৃশ",
    nameShortBn: "ভাইরাস",
    icon: "🧬",
    color: "#7d476c",
    causalTypes: ["viral"],
    aboutBn:
      "মোজাইক, পাতা কুঁকড়ানো, খর্বাকৃতি বা বিকৃত নতুন বৃদ্ধি থাকলে ভাইরাসের সম্ভাবনা বিবেচনা করুন। লক্ষণ একা নিশ্চিত নয়—বাহক পোকা ও আক্রান্ত গাছের বিন্যাস দেখুন।",
    verifyBn:
      "নতুন বৃদ্ধি (কচি পাতা) লক্ষণ আছে কিনা, বাহক পোকা (এফিড, হপার) আছে কিনা, এবং আক্রান্ত গাছের বিন্যাস দেখুন। নির্ভরযোগ্য পরীক্ষা ছাড়া নিশ্চিত হবেন না।",
    commonCropsBn: "আলু, টমেটো, মরিচ, ধান, বেগুন, লাউ-কুমড়ো জাতীয় (cucurbits)",
  },
  {
    id: "nutrition",
    nameBn: "পুষ্টি / মাটির রাসায়নিক সমস্যা",
    nameShortBn: "পুষ্টির অভাব",
    icon: "🌱",
    color: "#8f5822",
    causalTypes: ["nutrient", "nutrition", "abiotic"],
    aboutBn:
      "পাতার বয়সভেদে হলুদ হওয়া, কিনারা পোড়া বা নির্দিষ্ট নকশার লক্ষণ থাকলে পুষ্টির অভাব বা মাটির রাসায়নিক সমস্যার সম্ভাবনা ভাবতে হবে।",
    verifyBn:
      "পুরোনো বনাম কচি পাতায় লক্ষণের শুরু দেখুন। মাটির pH/EC, সার প্রয়োগ ও মাটি/পাতা পরীক্ষার ফলাফল মিলিয়ে দেখুন।",
    commonCropsBn: "সব ফসল (বিশেষ করে ধান, গম, আলু, টমেটো)",
  },
  {
    id: "water",
    nameBn: "পানি / শিকড় / নিষ্কাশন সমস্যা",
    nameShortBn: "পানি-শিকড়",
    icon: "💧",
    color: "#4b6b78",
    causalTypes: ["water", "abiotic"],
    aboutBn:
      "ঢলে পড়া, পচন, নিচু স্থানে সমস্যা বা অতিরিক্ত শুষ্কতার সঙ্গে মিল থাকতে পারে। শিকড় বা কাণ্ডের ভিত্তি সংক্রমিত হতে পারে।",
    verifyBn:
      "মাটির আর্দ্রতা, পানি জমা, নিষ্কাশন ব্যবস্থা, শিকড়ের রং/গন্ধ ও সেচের পদ্ধতি পরীক্ষা করুন। নিচু জায়গায় সমস্যা বেশি হলে জলনিষ্কাশনের সমস্যা।",
    commonCropsBn: "ধান, আলু, শাকসবজি, পাট",
  },
  {
    id: "weather",
    nameBn: "আবহাওয়া / তাপ / লবণাক্ততা / অজৈব চাপ",
    nameShortBn: "আবহাওয়াজনিত",
    icon: "☀️",
    color: "#5c635c",
    causalTypes: ["abiotic", "weather", "environmental"],
    aboutBn:
      "হঠাৎ বা জমির নির্দিষ্ট অংশে একযোগে ক্ষতি, আবহাওয়া বা ইনপুটের পর লক্ষণ দেখা দিলে অজৈব চাপের সম্ভাবনা ভাবতে হবে। জমির উঁচু/নিচু অংশ, বাতাসের দিক দেখা দরকার।",
    verifyBn:
      "বাতাসের দিক, জমির উচ্চতা, স্প্রে/সার/সেচের সময়, তাপ ও লবণাক্ততার চিহ্ন মিলিয়ে দেখুন। সমমিত বা বড় এলাকায় একযোগে ক্ষতি হলে অজৈব কারণের সম্ভাবনা বেশি।",
    commonCropsBn: "সব ফসল (একসঙ্গে এক জোনে)",
  },
];

/** The 13 canonical symptoms (লক্ষণ) — the field guide's own taxonomy. */
export const TRIAGE_SYMPTOMS = [
  { id: "spots", labelBn: "পাতায় দাগ / ক্ষত", icon: "🟤", descriptionBn: "পাতার উপর তারতম্য বা গোল দাগ দেখা যাচ্ছে।" },
  { id: "yellow", labelBn: "হলুদ হওয়া", icon: "🟡", descriptionBn: "পাতা অকালে হলুদ হচ্ছে।" },
  {
    id: "wilting",
    labelBn: "ঢলে পড়া (উইল্ট)",
    icon: "🥀",
    descriptionBn: "গাছ বা পাতা ঝুঁকে পড়ছে, সোজা দাঁড়িয়ে থাকছে না।",
  },
  { id: "rot", labelBn: "পচন / নরম টিস্যু", icon: "🍂", descriptionBn: "পাতা, কাণ্ড বা ফল নরম হয়ে পচছে।" },
  {
    id: "mosaic",
    labelBn: "মোজাইক / পাতা কুঁকড়ানো",
    icon: "🟢",
    descriptionBn: "পাতায় হলুদ-সবুজ মিশ্র প্যাটার্ন বা কুঁকড়ে যাওয়া দেখা যাচ্ছে।",
  },
  { id: "holes", labelBn: "ছিদ্র / খাওয়ার দাগ", icon: "🕳️", descriptionBn: "পাতায় ছিদ্র বা পোকা খাওয়ার চিহ্ন আছে।" },
  {
    id: "webbing",
    labelBn: "জাল / দৃশ্যমান পোকা",
    icon: "🕸️",
    descriptionBn: "পাতায় মাকড়সার মতো জাল বা জীবন্ত পোকা দেখা যাচ্ছে।",
  },
  { id: "stunting", labelBn: "খর্বাকৃতি / বৃদ্ধি কম", icon: "📉", descriptionBn: "গাছের বৃদ্ধি ধীর বা অসম্ভব ছোট।" },
  { id: "dieback", labelBn: "ডগা শুকানো", icon: "✂️", descriptionBn: "শাখা-ডগার প্রান্ত শুকিয়ে যাচ্ছে।" },
  { id: "ooze", labelBn: "আঠালো রস / নির্গমন", icon: "💧", descriptionBn: "ক্ষত থেকে আঠালো তরল নির্গত হচ্ছে।" },
  {
    id: "powder",
    labelBn: "গুঁড়া / ছত্রাকের বৃদ্ধি",
    icon: "🪶",
    descriptionBn: "পাতার উপর সাদা গুঁড়ার মতো আস্তরণ আছে।",
  },
  {
    id: "margin",
    labelBn: "পাতার কিনারা পোড়া",
    icon: "🔥",
    descriptionBn: "পাতার কিনারা ধূস্ব বা কালো হয়ে পুড়ে যাচ্ছে।",
  },
  { id: "curling", labelBn: "পাতা মোড়ানো", icon: "🍃", descriptionBn: "পাতা বাঁকা বা কুঁকড়ে মোড়ানো হচ্ছে।" },
];

/** Affected plant part (আক্রান্ত অংশ) — diagnosis-wizard.js PART_LABELS. */
export const TRIAGE_PARTS = [
  { id: "young", labelBn: "কচি পাতা / ডগা", icon: "🌱" },
  { id: "old", labelBn: "পুরোনো পাতা", icon: "🍂" },
  { id: "root", labelBn: "শিকড় / গোড়া", icon: "🥔" },
  { id: "stem", labelBn: "কাণ্ড / শাখা", icon: "🌳" },
  { id: "flowerfruit", labelBn: "ফুল / ফল / দানা", icon: "🍅" },
  { id: "whole", labelBn: "পুরো গাছ", icon: "🌿" },
];

/** Field distribution (জমির বিস্তার) — diagnosis-wizard.js DIST_LABELS. */
export const TRIAGE_DISTRIBUTIONS = [
  { id: "patch", labelBn: "বিক্ষিপ্ত গাছ / ছোট দাগে", icon: "📍" },
  { id: "edge", labelBn: "জমির কিনারায় / এক পাশ থেকে", icon: "🏞️" },
  { id: "uniform", labelBn: "প্রায় সব জমিতে সমান", icon: "🟰" },
  { id: "rows", labelBn: "সারি / সেচ লাইনের বরাবর", icon: "📏" },
  { id: "low", labelBn: "নিচু / পানি জমে এমন স্থানে", icon: "💧" },
  { id: "random", labelBn: "অনিয়মিতভাবে ছড়াচ্ছে", icon: "🎲" },
];

/** Environment / moisture context (পরিবেশ) — field-diagnosis.js RULES.*.e */
export const TRIAGE_ENVIRONMENTS = [
  { id: "wet", labelBn: "আর্দ্র / বৃষ্টি বা সেচের পর", icon: "💧" },
  { id: "dry", labelBn: "শুষ্ক / বৃষ্টি নেই", icon: "🏜️" },
  { id: "hot", labelBn: "গরম / তাপীয় চাপ", icon: "🔥" },
  { id: "cold", labelBn: "ঠান্ডা / শীতের চাপ", icon: "🧊" },
  { id: "saline", labelBn: "লবণাক্ত / খারাপ পানি", icon: "🧂" },
];

/** Onset / timing (সময়) — diagnosis-wizard.js + field-diagnosis.js RULES.*.o */
export const TRIAGE_ONSETS = [
  { id: "sudden", labelBn: "হঠাৎ করেই শুরু", icon: "⚡" },
  { id: "after-weather", labelBn: "বৃষ্টি/তাপের পর", icon: "🌧️" },
  { id: "after-input", labelBn: "সার/স্প্রে/সেচের পর", icon: "🧪" },
  { id: "gradual", labelBn: "ধীরে ধীরে বাড়ছে", icon: "📈" },
];

/**
 * Leaf localization (পাতার কোন অংশে) — app-level extension.
 *
 * The guide's nutrition group explicitly screens for "নির্দিষ্ট নকশার
 * লক্ষণ" (characteristic pattern symptoms) and the viral group describes
 * mosaic/vein patterns, but the source PWA has no dedicated WHERE-ON-THE-LEAF
 * question — it only carries the edge-burn answer as the `margin` symptom.
 * This vocabulary lets the wizard ask that question natively so leaf
 * complaints can be localized exactly the way the guide reasons about them.
 *
 * "margin" (কিনারায়) is deliberately NOT listed: the guide models edge burn
 * as the canonical SYMPTOM `margin`, so the wizard's কিনারায় answer maps
 * onto that symptom id instead of a pattern.
 */
export const TRIAGE_LEAF_PATTERNS = [
  { id: "veins", labelBn: "শিরা বরাবর", icon: "🌿", descriptionBn: "লক্ষণ পাতার শিরা ধরে ধরে দেখা যাচ্ছে।" },
  {
    id: "interveinal",
    labelBn: "শিরার মাঝে",
    icon: "🟡",
    descriptionBn: "শিরার মাঝের অংশ হলুদ/ক্ষতিগ্রস্ত, শিরাগুলো তুলনামূলক সবুজ থাকে।",
  },
  { id: "wholeblade", labelBn: "পুরো পাতায়", icon: "🍃", descriptionBn: "লক্ষণ পাতার পুরো তলটিতেই ছড়িয়ে আছে।" },
];

/**
 * Match matrix: which observation dimensions count as evidence for each
 * cause group.
 *
 * Provenance per dimension:
 *   - symptoms / distributions / environments / onsets come from the
 *     field guide's RULES matrix (js/field-diagnosis.js);
 *   - the extra symptom entries (curling → pest/viral, ooze → bacterial,
 *     powder → fungal) and the fungal "after-weather" onset come from the
 *     richer conjunctive rules in cause-database.json scoringRules.
 *
 * A dimension counts ONCE per group, however many of its values match.
 */
export const CAUSE_GROUP_RULES = {
  pest: {
    symptoms: ["holes", "webbing", "curling"],
    parts: [],
    distributions: [],
    environments: [],
    onsets: [],
  },
  fungal: {
    symptoms: ["spots", "rot", "powder", "dieback"],
    parts: [],
    distributions: ["patch", "random"],
    environments: ["wet"],
    onsets: ["after-weather"],
  },
  bacterial: {
    symptoms: ["ooze", "rot", "spots", "wilting"],
    parts: [],
    distributions: ["patch", "random"],
    environments: ["wet"],
    onsets: [],
  },
  viral: {
    symptoms: ["mosaic", "stunting", "curling"],
    parts: ["young"],
    // App-level extension: mosaic viruses commonly show vein clearing /
    // vein-banding, i.e. symptoms following the veins (উপরের গোষ্ঠী-বর্ণনা
    // দেখুন: মোজাইক, পাতা কুঁকড়ানো).
    leafPatterns: ["veins"],
    distributions: [],
    environments: [],
    onsets: [],
  },
  nutrition: {
    symptoms: ["yellow", "margin", "stunting"],
    parts: ["old", "young"],
    // App-level extension: the group's own screening text asks for
    // "নির্দিষ্ট নকশার লক্ষণ" — interveinal chlorosis (শিরার মাঝে হলুদ)
    // is the characteristic nutrient-deficiency pattern.
    leafPatterns: ["interveinal"],
    distributions: ["uniform"],
    environments: [],
    onsets: [],
  },
  water: {
    symptoms: ["wilting", "rot", "dieback"],
    parts: ["root", "whole"],
    distributions: ["low", "rows"],
    environments: ["wet", "dry"],
    onsets: [],
  },
  weather: {
    symptoms: ["margin", "yellow", "wilting", "dieback"],
    parts: [],
    distributions: ["edge", "uniform", "rows"],
    environments: ["hot", "cold", "saline", "dry"],
    onsets: ["sudden", "after-input", "after-weather"],
  },
};

/**
 * Conjunctive signal rules — cause-database.json scoringRules.
 * Each rule fires only when EVERY stated dimension matches. These carry the
 * field guide's own reasoning strings, so a hit is explainable to the
 * farmer instead of being an opaque score.
 */
export const CAUSE_GROUP_SIGNALS = [
  {
    id: "wilting+young+wet",
    cause: "water",
    symptoms: ["wilting"],
    parts: ["young"],
    environments: ["wet"],
    confidence: "high",
    reasonBn: "কচি চারা ভেজা মাটিতে ঢলে পড়া—পানি/শিকড়ের সমস্যার সম্ভাবনা বেশি।",
  },
  {
    id: "spots+uniform+after_rain",
    cause: "fungal",
    symptoms: ["spots"],
    distributions: ["uniform"],
    onsets: ["after-weather"],
    confidence: "high",
    reasonBn: "পাতায় জল-ভেজা দাগ ও বৃষ্টির পর বিস্তার—ছত্রাকজনিত রোগের চিহ্ন।",
  },
  {
    id: "mosaic+young",
    cause: "viral",
    symptoms: ["mosaic"],
    parts: ["young"],
    confidence: "medium",
    reasonBn: "কচি পাতায় মোজাইক—ভাইরাসের সম্ভাবনা; বাহক পোকা আছে কিনা যাচাই করুন।",
  },
  {
    id: "yellow+old+uniform",
    cause: "nutrition",
    symptoms: ["yellow"],
    parts: ["old"],
    distributions: ["uniform"],
    confidence: "medium",
    reasonBn: "পুরোনো পাতা হলে হলুদ ও সব জমিতে সমান—পুষ্টির অভাবের সম্ভাবনা।",
  },
  {
    id: "holes+visible+pest",
    cause: "pest",
    symptoms: ["holes", "webbing"],
    confidence: "high",
    reasonBn: "ছিদ্র ও জাল—জীবন্ত পোকা-বালাই-সংক্রান্ত লক্ষণ।",
  },
  {
    id: "rot+ooze+wet",
    cause: "bacterial",
    symptoms: ["rot", "ooze"],
    environments: ["wet"],
    confidence: "high",
    reasonBn: "পচন ও আঠালো নির্গমন আর্দ্রতার সাথে—ব্যাকটেরিয়াজনিত রোগের ক্লাসিক লক্ষণ।",
  },
  {
    id: "dieback+hot+dry",
    cause: "weather",
    symptoms: ["dieback"],
    environments: ["hot", "dry"],
    onsets: ["after-weather"],
    confidence: "medium",
    reasonBn: "ডগার প্রান্ত শুকিয়ে যাওয়া ও শুষ্ক-গরম আবহাওয়া—অজৈব চাপের সম্ভাবনা।",
  },
  {
    id: "powder+wet+fungal",
    cause: "fungal",
    symptoms: ["powder"],
    environments: ["wet"],
    confidence: "medium",
    reasonBn: "সাদা গুঁড়ার আস্তরণ ও আর্দ্রতা—ছত্রাকজনিত রোগ।",
  },
  {
    id: "mosaic+stunting+viral",
    cause: "viral",
    symptoms: ["mosaic", "stunting"],
    parts: ["new", "young"],
    confidence: "high",
    reasonBn: "কচি পাতায় মোজাইক ছোপ ও গাছ খর্বাকৃতি—ভাইরাস বা ফাইটোপ্লাজমার প্রবল ইঙ্গিত (বাহক পোকা খুঁজুন)।",
  },
  {
    id: "margin+uniform+nutrition",
    cause: "nutrition",
    symptoms: ["margin"],
    distributions: ["uniform"],
    confidence: "medium",
    reasonBn: "জমিজুড়ে সমানভাবে পাতার কিনারা পোড়া—পটাশিয়াম ঘাটতি বা লবণাক্ততা/খরা চাপ যাচাই করুন।",
  },
  {
    id: "curling+new+pest_or_viral",
    cause: "pest",
    symptoms: ["curling"],
    parts: ["new", "young"],
    confidence: "medium",
    reasonBn:
      "কচি পাতা কুঁকড়ানো—প্রথমে পাতার নিচে ১০× লেন্সে মাইট, থ্রিপস বা এফিড পরীক্ষা করুন; পোকা না পেলে ভাইরাস ভাবুন।",
  },
];

/**
 * Crop priors from the field guide (cause-database.json crops[]).
 * `likelyCauses` biases a group upward when the crop is not otherwise
 * decisive; `seasonBn` is shown to the farmer as context.
 */
export const FIELD_GUIDE_CROPS = [
  {
    id: "rice",
    nameBn: "ধান",
    icon: "🌾",
    seasonBn: "আমন / বোরো মৌসুম",
    commonSymptoms: ["wilting", "spots", "yellow", "stunting", "dieback", "powder"],
    likelyCauses: ["fungal", "bacterial", "pest", "nutrition", "water"],
  },
  {
    id: "potato",
    nameBn: "আলু",
    icon: "🥔",
    seasonBn: "শীতকাল (নভেম্বর–মার্চ)",
    commonSymptoms: ["spots", "rot", "powder", "dieback", "yellow", "wilting"],
    likelyCauses: ["fungal", "bacterial", "pest", "weather"],
  },
  {
    id: "brinjal",
    nameBn: "বেগুন",
    icon: "🍆",
    seasonBn: "বর্ষা ও শীতকাল",
    commonSymptoms: ["holes", "spots", "wilting", "dieback", "mosaic", "stunting"],
    likelyCauses: ["pest", "fungal", "viral", "bacterial"],
  },
  {
    id: "tomato",
    nameBn: "টমেটো",
    icon: "🍅",
    seasonBn: "শীতকাল (নভেম্বর–ফেব্রুয়ারি)",
    commonSymptoms: ["spots", "yellow", "wilting", "mosaic", "dieback", "powder"],
    likelyCauses: ["fungal", "bacterial", "viral", "pest", "nutrition"],
  },
  {
    id: "chili",
    nameBn: "মরিচ",
    icon: "🌶️",
    seasonBn: "বর্ষা ও শীতকাল",
    commonSymptoms: ["mosaic", "stunting", "yellow", "spots", "holes", "curling"],
    likelyCauses: ["viral", "pest", "fungal", "nutrition"],
  },
  {
    id: "jute",
    nameBn: "পাট",
    icon: "🌿",
    seasonBn: "বর্ষাকাল (মার্চ–জুন)",
    commonSymptoms: ["wilting", "rot", "yellow", "dieback", "spots"],
    likelyCauses: ["fungal", "water", "bacterial", "nutrition"],
  },
  {
    id: "wheat",
    nameBn: "গম",
    icon: "🌾",
    seasonBn: "শীতকাল (নভেম্বর–মার্চ)",
    commonSymptoms: ["spots", "yellow", "powder", "dieback", "stunting"],
    likelyCauses: ["fungal", "nutrition", "weather", "pest"],
  },
  {
    id: "maize",
    nameBn: "ভুট্টা",
    icon: "🌽",
    seasonBn: "রবি ও খরিপ-১",
    commonSymptoms: ["holes", "spots", "rot", "yellow", "stunting"],
    likelyCauses: ["pest", "fungal", "nutrition", "water"],
  },
  {
    id: "mustard",
    nameBn: "সরিষা",
    icon: "🌼",
    seasonBn: "শীতকাল (অক্টোবর–ফেব্রুয়ারি)",
    commonSymptoms: ["spots", "yellow", "curling", "powder", "stunting"],
    likelyCauses: ["fungal", "pest", "nutrition", "weather"],
  },
  {
    id: "banana",
    nameBn: "কলা",
    icon: "🍌",
    seasonBn: "সারা বছর",
    commonSymptoms: ["spots", "yellow", "wilting", "stunting", "holes"],
    likelyCauses: ["fungal", "viral", "pest", "nutrition"],
  },
  {
    id: "mango",
    nameBn: "আম",
    icon: "🥭",
    seasonBn: "গ্রীষ্ম ও বর্ষা (জানুয়ারি–আগস্ট)",
    commonSymptoms: ["spots", "dieback", "rot", "curling", "powder"],
    likelyCauses: ["fungal", "pest", "bacterial", "nutrition"],
  },
];

/** Bangla disclaimer carried verbatim in spirit from the source project. */
export const TRIAGE_DISCLAIMER_BN =
  "এটি প্রাথমিক স্ক্রিনিং মাত্র। স্কোর কোনো সম্ভাব্যতার শতাংশ নয় এবং শূন্য স্কোর মানেই কারণটি বাদ নয়। একই লক্ষণে একাধিক কারণ থাকতে পারে, মিশ্র কারণও ঘটতে পারে। প্রমাণ না মেলা পর্যন্ত নির্দিষ্ট রোগের নাম বা বালাইনাশক নির্বাচন করবেন না।";

/** Fast lookup helpers. */
const SYMPTOM_BY_ID = new Map(TRIAGE_SYMPTOMS.map((s) => [s.id, s]));
const PART_BY_ID = new Map(TRIAGE_PARTS.map((p) => [p.id, p]));
const DIST_BY_ID = new Map(TRIAGE_DISTRIBUTIONS.map((d) => [d.id, d]));
const ENV_BY_ID = new Map(TRIAGE_ENVIRONMENTS.map((e) => [e.id, e]));
const ONSET_BY_ID = new Map(TRIAGE_ONSETS.map((o) => [o.id, o]));
const LEAF_PATTERN_BY_ID = new Map(TRIAGE_LEAF_PATTERNS.map((p) => [p.id, p]));
const GROUP_BY_ID = new Map(CAUSE_GROUPS.map((g) => [g.id, g]));

export const symptomLabelBn = (id) => SYMPTOM_BY_ID.get(id)?.labelBn || id;
export const partLabelBn = (id) => PART_BY_ID.get(id)?.labelBn || id;
export const distributionLabelBn = (id) => DIST_BY_ID.get(id)?.labelBn || id;
export const environmentLabelBn = (id) => ENV_BY_ID.get(id)?.labelBn || id;
export const onsetLabelBn = (id) => ONSET_BY_ID.get(id)?.labelBn || id;
export const leafPatternLabelBn = (id) => LEAF_PATTERN_BY_ID.get(id)?.labelBn || id;
export const causeGroupById = (id) => GROUP_BY_ID.get(id) || null;
export const fieldGuideCrop = (id) => FIELD_GUIDE_CROPS.find((c) => c.id === id) || null;
