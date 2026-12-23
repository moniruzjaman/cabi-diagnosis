// ============================================================
// Plant Detective — Companion e-book links
// ============================================================
// The Bangla offline PWA edition of the CABI Plantwise Diagnostic Field
// Guide lives in the sibling repository `diagnostic-field-guide` and is
// published on GitHub Pages. These are the canonical, verified live URLs.
//
// The e-book is the *source* of this app's cause-group triage layer
// (src/intelligence/causeTriageEngine.js) — so every place the app shows
// a triage result should also offer the deeper reading it came from.
//
// All URLs verified live (HTTP 200).
// ============================================================

export const DIAGNOSTIC_FIELD_GUIDE = {
  id: "diagnostic-field-guide",
  icon: "📖",
  titleBn: "উদ্ভিদ রোগনির্ণয় ফিল্ড গাইড",
  subtitleBn: "CABI Plantwise Diagnostic Field Guide — বাংলা অফলাইন ই-বুক",
  /** Main e-book (reader + TOC + TTS + install prompt). */
  url: "https://moniruzjaman.github.io/diagnostic-field-guide/",
  /** Illustrated symptom handbook (Appendix 5). */
  handbookUrl: "https://moniruzjaman.github.io/diagnostic-field-guide/handbook.html",
  /** Printable PDF of the handbook. */
  pdfUrl: "https://moniruzjaman.github.io/diagnostic-field-guide/handbook.pdf",
  /** Guided self-diagnosis wizard. */
  wizardUrl: "https://moniruzjaman.github.io/diagnostic-field-guide/diagnosis-wizard.html",
  /** Photo / symptom matcher. */
  matcherUrl: "https://moniruzjaman.github.io/diagnostic-field-guide/symptom-matcher.html",
  /** Field diagnostic workbench (cause-group comparison + checklists). */
  workbenchUrl: "https://moniruzjaman.github.io/diagnostic-field-guide/field-diagnosis.html",
  repoUrl: "https://github.com/moniruzjaman/diagnostic-field-guide",
  license: "CC BY-NC 4.0",
  stats: "৯ অধ্যায় · ২৬৫ রোগনির্ণয়ের ছবি · ১১ তথ্য-সারণি",
  offlineReady: true,
};

/** This app's own live deployment (linked from the companion e-book). */
export const PLANT_DETECTIVE_LIVE = {
  id: "plant-detective",
  icon: "🩺",
  titleBn: "উদ্ভিদ গোয়েন্দা (Plant Detective)",
  subtitleBn: "রোগ নির্ণয় ও ব্যবস্থাপনার প্রশিক্ষণ অ্যাপ",
  url: "https://cabi-diagnosis.vercel.app",
};

export default DIAGNOSTIC_FIELD_GUIDE;
