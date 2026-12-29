import { useState, useRef, useEffect, useCallback, lazy, Suspense } from "react";
import {
  Menu,
  X,
  Home,
  Microscope,
  ClipboardList,
  UserRound,
  BookOpen,
  LayoutGrid,
  CalendarDays,
  Radar,
  ShieldCheck,
  Pill,
  Compass,
  Settings,
  Info,
} from "lucide-react";

import { diagnoseOffline, enrichDiagnosisWithImages } from "./offline/index";
import VitSuggestions from "./offline/VitSuggestions";
import { lightThemeFull, darkThemeFull, outdoorThemeFull, getPreferredTheme } from "./data/themes";
import { resolveShellPosition, toDiagnosisPosition } from "./utils/locationPosition.js";
import { CROP_CALENDAR } from "./data/cropCalendar";
import {
  CROP_DISEASES,
  matchDiseasesBySymptoms,
  resolveCropKey,
  estimateInoculumPressure,
  getVarietySusceptibility,
} from "./data/cropDiseases";
import CropCalendarDashboard from "./components/CropCalendarDashboard";
import OnboardingFlow from "./components/OnboardingFlow";
const StructuredIntakeWizard = lazy(() => import("./components/diagnose/StructuredIntakeWizard.jsx"));
import OutbreakList from "./components/OutbreakList";
import UnifiedLearnResourceHub from "./components/UnifiedLearnResourceHub";
import PesticideNextPortal from "./components/PesticideNextPortal.jsx";
import { CROP_REGISTRY as CROPS, CROP_FLAT } from "./data/cropRegistry.js";
import JourneyProgress from "./components/JourneyProgress.jsx";
// Atomic UI kit (UI/UX Enhancement Plan Phase 2)
import {
  OfflineBanner,
  FontScaleControl,
  SectionCard,
  SprayingWidget,
  WeatherBar,
} from "./components/ui/index.js";
const CaseManager = lazy(() => import("./components/cases/CaseManager.jsx"));
const ProfileTab = lazy(() => import("./components/ProfileTab.jsx"));
import IdentificationWorkspace from "./components/IdentificationWorkspace.jsx";
import PreventionPlan from "./components/cases/PreventionPlan.jsx";
import RiskRadarWidget from "./components/cases/RiskRadarWidget.jsx";
import RiskProfileWorkspace from "./components/cases/RiskProfileWorkspace.jsx";
import SyncStatusChip from "./components/cases/SyncStatusChip.jsx";
import AboutPanel from "./components/AboutPanel.jsx";
import AuthErrorRecovery from "./components/AuthErrorRecovery.jsx";
import {
  getActiveCases,
  getCaseById,
} from "./data/cropHealthCases.js";
// Phase 5 — copilot case-awareness: appends an active case's context to the
// copilot system prompt (crop / stage / risk / scouting action / diagnosis).
// Extracted UI components (UI/UX Enhancement Plan refactor)
import {
  QuickCropRow,
  DiagnosisHistory,
  SeverityBadge,
  ProductRecommendations,
  FeedbackPanel,
  VoiceDiagnosis,
  ConfidenceDashboard,
  AICopilotTab,
} from "./components/diagnose/index.js";
import { EnhancedHomeTab, AppsHub } from "./components/home/index.js";
import { EnhancedLibrarySection, CABIGuideTab } from "./components/library/index.js";
import { ShareAndInstallBar, GameHub } from "./components/games/index.js";
import { SavedReportsView, SixPillarHomeDashboard } from "./components/dashboard/index.js";
// Shared helpers (extracted from inline functions)
import {
  getCurrentSeason,
  findDistrictMatch,
  simplifyFarmerText,
  guessCropFromText,
  weatherPromptText,
  renderInline,
  extractResultHighlights,
  parseIntoSections,
} from "./components/shared/helpers.jsx";
import {
  getSigningToken,
  postJson,
  signedFetch,
} from "./components/shared/apiUtils.js";
import "./styles/accessibility.css";

import { initPerformanceMonitoring } from "./utils/performanceTelemetry";

// ─── Global styles ────────────────────────────────────────────────────────────
const GLOBAL_STYLE = `
  /* Fonts loaded via <link> in index.html for faster rendering */
  :root {
    --c-primary: #046A1A;
    --c-primary-light: #2D9D14;
    --c-primary-dark: #023E11;
    --c-primary-x-dark: #011a08;
    --c-accent: #f59e0b;
    --c-accent-light: #fbbf24;
    --c-accent-dark: #d97706;
    --c-bg: #f4f6f8;
    --c-bg-card: #ffffff;
    --c-bg-muted: #f0f2f5;
    --c-bg-header: #ffffff;
    --c-bg-nav: #f0f2f5;
    --c-text: #1a1d21;
    --c-text-muted: #5f6672;
    --c-text-light: #8e95a2;
    --c-border: #e2e5ea;
    --c-border-focus: #1a8a5e;
    --c-success: #16a34a;
    --c-warning: #d97706;
    --c-danger: #E6010A;
    --c-blue: #2563eb;
    --c-shadow: 0 2px 8px rgba(0,0,0,0.06);
    --c-shadow-md: 0 4px 16px rgba(0,0,0,0.08);
    --c-shadow-lg: 0 8px 32px rgba(0,0,0,0.12);
    --c-scrollbar: #c1c7cf;
    --c-font-sans: 'Inter', 'Noto Sans Bengali', sans-serif;
    --c-font-headline: 'Plus Jakarta Sans', 'Noto Sans Bengali', sans-serif;
    --c-radius-sm: 10px;
    --c-radius-md: 14px;
    --c-radius-lg: 18px;
    --c-radius-xl: 24px;
    --c-transition: all 0.2s ease;
    --c-glow-color: rgba(26,138,94,0.3);
    --c-glow-color-strong: rgba(26,138,94,0.6);
    --c-nav-height: 60px;
    --c-safe-bottom: env(safe-area-inset-bottom, 0px);
    --c-font-scale: 1;
  }
  *{box-sizing:border-box;margin:0;padding:0}
  html{scroll-behavior:smooth}
  body{font-family:var(--c-font-sans);background:var(--c-bg);color:var(--c-text);overflow-x:hidden;-webkit-tap-highlight-color:transparent;padding-bottom:calc(var(--c-nav-height) + var(--c-safe-bottom) + 8px);font-size:calc(16px * var(--c-font-scale))}
  @keyframes pulse{0%,100%{opacity:1}50%{opacity:.3}}
  @keyframes spin{from{transform:rotate(0)}to{transform:rotate(360deg)}}
  @keyframes fadeIn{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}}
  @keyframes slideUp{from{opacity:0;transform:translateY(24px)}to{opacity:1;transform:translateY(0)}}
  @keyframes float{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}
  @keyframes shimmer{0%{background-position:-200% 0}100%{background-position:200% 0}}
  @keyframes popIn{0%{transform:scale(.85);opacity:0}70%{transform:scale(1.05)}100%{transform:scale(1);opacity:1}}
  @keyframes glow{0%,100%{box-shadow:0 0 8px var(--c-glow-color)}50%{box-shadow:0 0 20px var(--c-glow-color-strong)}}
  @keyframes scan{0%{transform:translateY(-120px)}100%{transform:translateY(260px)}}
  @keyframes leafFloat{0%,100%{transform:translateY(0) rotate(0deg)}25%{transform:translateY(-4px) rotate(2deg)}75%{transform:translateY(2px) rotate(-1deg)}}
  ::-webkit-scrollbar{width:3px;height:3px}
  ::-webkit-scrollbar-thumb{background:var(--c-scrollbar);border-radius:4px}
  input,select,textarea,button{font-family:inherit}
  button:active{transform:scale(0.97)}
  .ud-headline{font-family:var(--c-font-headline)}
  .ud-editorial-shadow{box-shadow:var(--c-shadow-md)}
  .bottom-nav{position:fixed;bottom:0;left:0;right:0;z-index:200;background:var(--c-bg-header);border-top:1px solid var(--c-border);display:flex;justify-content:space-around;align-items:stretch;height:calc(var(--c-nav-height) + var(--c-safe-bottom));padding:6px 6px var(--c-safe-bottom);box-shadow:0 -2px 12px rgba(0,0,0,0.06)}
  .bottom-nav-item{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;flex:1;padding:4px 2px;border:none;background:none;cursor:pointer;border-radius:12px;transition:all .2s;color:var(--c-text-light);font-size:10px;font-weight:500;position:relative;min-width:0}
  .bottom-nav-item.active{color:var(--c-primary);font-weight:700}
  .bottom-nav-item .nav-icon{display:flex;align-items:center;justify-content:center;width:44px;height:28px;border-radius:10px;transition:all .2s;color:inherit}
  .bottom-nav-item.active .nav-icon{background:var(--c-primary);color:#fff}
  @media (hover:hover){.bottom-nav-item:not(.active):hover{color:var(--c-text)}.bottom-nav-item:not(.active):hover .nav-icon{background:var(--c-bg-muted)}}
  /* ── Drawer (navigation menu): Home + every secondary tool ── */
  .drawer-overlay{position:fixed;inset:0;z-index:490;background:rgba(15,23,42,.45);backdrop-filter:blur(2px);animation:fadeIn .18s ease both}
  .drawer{position:fixed;top:0;bottom:0;left:0;z-index:500;width:min(86vw,340px);display:flex;flex-direction:column;background:var(--c-bg-header);border-right:1px solid var(--c-border);box-shadow:var(--c-shadow-lg);animation:drawerIn .24s cubic-bezier(.2,.8,.2,1) both}
  @keyframes drawerIn{from{transform:translateX(-102%)}to{transform:translateX(0)}}
  .drawer-scroll{flex:1;overflow-y:auto;padding:8px 10px 14px}
  .drawer-item{display:flex;align-items:center;gap:12px;width:100%;padding:10px 12px;border:none;background:none;cursor:pointer;border-radius:12px;text-align:left;color:var(--c-text);transition:background .15s,color .15s;min-height:48px}
  .drawer-item .drawer-icon{display:flex;align-items:center;justify-content:center;width:34px;height:34px;border-radius:10px;background:var(--c-bg-muted);color:var(--c-text-light);flex-shrink:0;transition:all .15s}
  .drawer-item.active{background:var(--c-bg-muted);background:color-mix(in srgb,var(--c-primary) 12%,transparent);color:var(--c-primary)}
  .drawer-item.active .drawer-icon{background:var(--c-primary);color:#fff}
  .drawer-item .drawer-text{display:flex;flex-direction:column;gap:1px;min-width:0}
  .drawer-item .drawer-label{font-size:13.5px;font-weight:600;line-height:1.3}
  .drawer-item .drawer-desc{font-size:10.5px;color:var(--c-text-light);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  @media (hover:hover){.drawer-item:hover{background:var(--c-bg-muted)}.drawer-item:not(.active):hover .drawer-icon{color:var(--c-primary)}}
  .drawer-group{font-size:9.5px;font-weight:800;letter-spacing:.8px;text-transform:uppercase;color:var(--c-text-light);margin:14px 10px 4px}
  .drawer-foot{padding:10px 16px;border-top:1px solid var(--c-border);font-size:9.5px;color:var(--c-text-light);line-height:1.5}
  /* ── Hover tooltip: full text for large/truncated labels (fine pointers only) ── */
  .has-tip{position:relative}
  .has-tip.below::after{bottom:auto;top:calc(100% + 8px)}
  @media (max-width:420px){.hd-sub{display:none}}
  /* Compact header on small phones: idle sync text + disabled manual-sync hide */
  @media (max-width:460px){.sync-idle{display:none}.sync-chip button:disabled{display:none}}
  @media (hover:hover) and (pointer:fine){
    .has-tip::after{content:attr(data-tip);position:absolute;left:0;bottom:calc(100% + 8px);z-index:600;background:#0f172a;color:#fff;font-size:11px;font-weight:500;line-height:1.45;padding:7px 10px;border-radius:8px;box-shadow:0 8px 24px rgba(0,0,0,.25);white-space:normal;max-width:300px;width:max-content;opacity:0;transform:translateY(4px);pointer-events:none;transition:opacity .15s ease,transform .15s ease;text-align:left}
    .has-tip:hover::after{opacity:1;transform:translateY(0)}
  }
  /* Narrow windows: tooltips would overflow horizontally — labels already fit there */
  @media (max-width:500px){.has-tip::after{display:none}}
  .hero-leaf{position:absolute;font-size:80px;opacity:.07;animation:leafFloat 6s ease-in-out infinite}

  /* Reduced motion support (Accessibility §8) */
  @media (prefers-reduced-motion: reduce) {
    *,*::before,*::after{
      animation-duration:0.01ms !important;
      animation-iteration-count:1 !important;
      transition-duration:0.01ms !important;
      scroll-behavior:auto !important;
    }
  }

  /* ============================================================
     RESPONSIVE BREAKPOINTS (UI/UX Enhancement Plan)
     Mobile-first: base styles are for < 640px
     Tablet: 640px - 1099px
     Desktop: 1100px+
     ============================================================ */

  /* Tablet (≥640px) */
  @media (min-width: 640px) {
    :root {
      --c-nav-height: 64px;
    }
    .bottom-nav-item {
      font-size: 11px;
      padding: 8px 6px;
    }
    .bottom-nav-item .nav-icon {
      font-size: 24px;
    }

    /* Two-column layout for diagnosis workspace */
    .diagnosis-workspace {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 16px;
      align-items: start;
    }
    .diagnosis-workspace .form-panel {
      position: sticky;
      top: 80px;
    }
    .diagnosis-workspace .preview-panel {
      position: sticky;
      top: 80px;
    }

    /* Dashboard grid */
    .dashboard-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 16px;
    }
    .dashboard-grid .full-width {
      grid-column: span 2;
    }

    /* Card grid */
    .card-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 12px;
    }
  }

  /* Desktop (≥1100px) */
  @media (min-width: 1100px) {
    :root {
      --c-nav-height: 64px;
    }

    /* Centered container with max width */
    .app-container {
      max-width: 1280px;
      margin: 0 auto;
      box-shadow: 0 0 40px rgba(0,0,0,0.08);
      min-height: 100vh;
      background: var(--c-bg);
    }

    /* Keep primary navigation horizontal on desktop as well as mobile. */
    .bottom-nav {
      position: fixed;
      left: 50%;
      right: auto;
      bottom: calc(12px + var(--c-safe-bottom));
      top: auto;
      width: min(calc(100vw - 32px), 760px);
      max-width: 760px;
      height: var(--c-nav-height);
      transform: translateX(-50%);
      margin: 0;
      border: 1px solid var(--c-border);
      border-radius: 18px;
      flex-direction: row;
      align-items: stretch;
      padding: 6px;
      gap: 4px;
      box-shadow: 0 8px 28px rgba(0,0,0,0.14);
      z-index: 200;
      background: var(--c-bg-header);
    }
    .bottom-nav-item {
      flex: 1;
      flex-direction: row;
      justify-content: center;
      min-width: 0;
      padding: 10px 12px;
      font-size: 12px;
      border-radius: 12px;
      gap: 8px;
    }
    .bottom-nav-item .nav-icon {
      font-size: 19px;
      flex-shrink: 0;
    }
    .drawer {
      width: 360px;
    }

    /* Main content uses the full desktop width; reserve space for the floating bar. */
    .main-content {
      margin-left: 0;
      padding: 24px;
      padding-bottom: calc(96px + var(--c-safe-bottom));
      min-height: 100vh;
    }

    /* Three-column dashboard */
    .dashboard-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 20px;
    }
    .dashboard-grid .full-width {
      grid-column: span 3;
    }
    .dashboard-grid .two-thirds {
      grid-column: span 2;
    }

    /* Three-column card grid */
    .card-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 16px;
    }

    /* Two-column diagnosis workspace */
    .diagnosis-workspace {
      display: grid;
      grid-template-columns: 420px 1fr;
      gap: 24px;
      align-items: start;
    }
    .diagnosis-workspace .form-panel {
      position: sticky;
      top: 100px;
      max-height: calc(100vh - 140px);
      overflow-y: auto;
    }
    .diagnosis-workspace .preview-panel {
      position: sticky;
      top: 100px;
    }

    /* Result dashboard two-column */
    .result-dashboard {
      display: grid;
      grid-template-columns: 1fr 380px;
      gap: 24px;
    }
    .result-dashboard .main-content {
      display: flex;
      flex-direction: column;
      gap: 16px;
    }
    .result-dashboard .sidebar-content {
      position: sticky;
      top: 100px;
      max-height: calc(100vh - 140px);
      overflow-y: auto;
    }

    /* Case manager two-column */
    .case-manager-layout {
      display: grid;
      grid-template-columns: 380px 1fr;
      gap: 24px;
    }
    .case-manager-layout .case-list {
      position: sticky;
      top: 100px;
      max-height: calc(100vh - 140px);
      overflow-y: auto;
    }
    .case-manager-layout .case-detail {
      max-height: calc(100vh - 140px);
      overflow-y: auto;
    }

    /* Learn hub three-column */
    .learn-hub-layout {
      display: grid;
      grid-template-columns: 280px 1fr;
      gap: 24px;
    }
    .learn-hub-layout .pillar-nav {
      position: sticky;
      top: 100px;
      max-height: calc(100vh - 140px);
      overflow-y: auto;
    }
    .learn-hub-layout .pillar-content {
      max-height: calc(100vh - 140px);
      overflow-y: auto;
    }

    /* Modal adjustments */
    .modal-fullscreen {
      max-width: 600px;
      margin: auto;
    }
  }

  /* Print styles */
  @media print {
    .bottom-nav, .skip-to-content, button, .modal-overlay { display: none !important; }
    body { padding-bottom: 0; font-size: 12pt; }
    .card-grid, .dashboard-grid { display: block; }
  }
`;
/* Reduced header/footer heights for better game visibility */
const _REDUCED_HEADER_HEIGHT = `60px`;
const _REDUCED_FOOTER_HEIGHT = `35px`;
if (typeof document !== "undefined" && !document.getElementById("ud-gs")) {
  const s = document.createElement("style");
  s.id = "ud-gs";
  s.textContent = GLOBAL_STYLE;
  document.head.appendChild(s);
}

// ─── Data ─────────────────────────────────────────────────────────────────────
const PLANT_PARTS = [
  { id: "leaf", bn: "পাতা", emoji: "🍃", hint: "পাতা ফ্রেমের মাঝে রাখুন" },
  { id: "stem", bn: "কাণ্ড", emoji: "🌿", hint: "কাণ্ড ফ্রেমের মাঝে রাখুন" },
  { id: "fruit", bn: "ফল", emoji: "🍅", hint: "ফল ফ্রেমের মাঝে রাখুন" },
  { id: "root", bn: "মূল", emoji: "🥔", hint: "মূল/শিকড় ফ্রেমের মাঝে রাখুন" },
  { id: "whole", bn: "পুরো গাছ", emoji: "🌱", hint: "পুরো গাছ ফ্রেমের মাঝে রাখুন" },
];
// CROPS now imported from ./data/cropRegistry.js (200+ crops).
const DISTRICTS = [
  "ঢাকা / Dhaka",
  "চট্টগ্রাম / Chattogram",
  "রাজশাহী / Rajshahi",
  "খুলনা / Khulna",
  "বরিশাল / Barisal",
  "সিলেট / Sylhet",
  "রংপুর / Rangpur",
  "ময়মনসিংহ / Mymensingh",
  "কুমিল্লা / Cumilla",
  "গাজীপুর / Gazipur",
  "নারায়ণগঞ্জ / Narayanganj",
  "টাঙ্গাইল / Tangail",
  "কিশোরগঞ্জ / Kishoreganj",
  "নেত্রকোণা / Netrokona",
  "জামালপুর / Jamalpur",
  "মৌলভীবাজার / Moulvibazar",
  "হবিগঞ্জ / Habiganj",
  "সুনামগঞ্জ / Sunamganj",
  "চাঁপাইনবাবগঞ্জ / Chapainawabganj",
  "নাটোর / Natore",
  "নওগাঁ / Naogaon",
  "বগুড়া / Bogura",
  "পাবনা / Pabna",
  "সিরাজগঞ্জ / Sirajganj",
  "দিনাজপুর / Dinajpur",
  "কুড়িগ্রাম / Kurigram",
  "গাইবান্ধা / Gaibandha",
  "নীলফামারী / Nilphamari",
  "পঞ্চগড় / Panchagarh",
  "বাগেরহাট / Bagerhat",
  "সাতক্ষীরা / Satkhira",
  "যশোর / Jashore",
  "ঝিনাইদহ / Jhenaidah",
  "কুষ্টিয়া / Kushtia",
  "পটুয়াখালী / Patuakhali",
  "বরগুনা / Barguna",
  "ভোলা / Bhola",
  "কক্সবাজার / Cox's Bazar",
  "ফেনী / Feni",
  "নোয়াখালী / Noakhali",
  "ব্রাহ্মণবাড়িয়া / Brahmanbaria",
  "বান্দরবান / Bandarban",
  "রাঙামাটি / Rangamati",
  "খাগড়াছড়ি / Khagrachhari",
];
const SEASONS = [
  "বোরো মৌসুম / Boro Season (Nov–May)",
  "আমন মৌসুম / Aman Season (Jun–Nov)",
  "আউশ মৌসুম / Aus Season (Mar–Aug)",
  "রবি মৌসুম / Rabi Season (Oct–Mar)",
  "খরিপ মৌসুম / Kharif Season (Apr–Sep)",
  "সারা বছর / Year-round",
];
const GROWTH_STAGES = [
  "বীজ অঙ্কুরোদগম / Germination",
  "চারা / Seedling",
  "কুশি / Tillering",
  "শাখা-প্রশাখা / Vegetative",
  "ফুল ফোটা / Flowering",
  "ফল ধারণ / Fruit Set",
  "পরিপক্বতা / Maturity",
  "ফসল কাটা / Harvesting",
];
const SYMPTOM_CHIPS = {
  "🍃 পাতা": [
    { label: "পাতা হলুদ", value: "পাতা হলুদ হয়ে যাচ্ছে" },
    { label: "বাদামি দাগ", value: "পাতায় বাদামি গোলাকার দাগ" },
    { label: "ধূসর দাগ (ব্লাস্ট)", value: "পাতায় ধূসর মাকু আকৃতির দাগ (ব্লাস্ট)" },
    { label: "পাতা পোড়া", value: "পাতার কিনারা পুড়ে যাওয়ার মতো বাদামি" },
    { label: "পাতা কুঁকড়ানো", value: "পাতা কুঁকড়িয়ে ও বাঁকিয়ে যাচ্ছে" },
    { label: "পাতা মোড়ানো", value: "পাতা লম্বালম্বিভাবে মোড়ানো (পাতামোড়া পোকা)" },
    { label: "পাতায় জাল", value: "পাতার নিচে সূক্ষ্ম জাল (মাইট)" },
  ],
  "🌿 কান্ড": [
    { label: "কান্ড পচা", value: "কান্ডের গোড়া পচে কালো বা বাদামি" },
    { label: "কান্ড ফাঁপা", value: "কান্ড টানলে সহজে উঠে আসে, ভেতর ফাঁকা" },
    { label: "শিকড় পচা", value: "শিকড় কালো ও পচা" },
  ],
  "🌸 ফল": [
    { label: "ফুল ঝরা", value: "ফুল অকালে ঝরে পড়ছে" },
    { label: "ফল পচা", value: "ফল পচে যাচ্ছে, কালো বা বাদামি দাগ" },
    { label: "শীষ চিটা", value: "ধানের শীষ চিটা, দানা পূর্ণ হচ্ছে না" },
    { label: "শীষ সাদা", value: "ধানের শীষ সম্পূর্ণ সাদা হয়ে গেছে" },
  ],
  "🐛 পোকা": [
    { label: "পোকা দেখা", value: "গাছে পোকা দেখা যাচ্ছে" },
    { label: "পাতায় ছিদ্র", value: "পাতায় ছিদ্র বা চিবানোর দাগ" },
    { label: "পিঁপড়া/মধুরস", value: "গাছে পিঁপড়া বা আঠালো মধুরস" },
  ],
  "💧 অন্যান্য": [
    { label: "গাছ নেতিয়ে", value: "গাছ দিনে নেতিয়ে পড়ে, রাতে সতেজ হয়" },
    { label: "গাছ মরছে", value: "গাছ হঠাৎ শুকিয়ে মারা যাচ্ছে" },
    { label: "সাদা গুঁড়া", value: "পাতায় সাদা গুঁড়া বা ছাতার মতো আবরণ" },
  ],
};
const AREA_CHIPS = [
  { label: "৫% এর কম", value: "৫% এর কম" },
  { label: "১০%", value: "প্রায় ১০%" },
  { label: "২৫%", value: "প্রায় ২৫%" },
  { label: "৫০%", value: "প্রায় ৫০%" },
  { label: "৭৫%+", value: "৭৫% এরও বেশি" },
  { label: "বিক্ষিপ্ত", value: "বিক্ষিপ্তভাবে ছড়িয়ে" },
  { label: "সমস্ত মাঠ", value: "সমস্ত মাঠ" },
];
const IMAGE_LABELS = ["সম্পূর্ণ গাছ", "পাতা সামনে", "পাতা পেছনে", "কাণ্ড/ডাল"];
// The fallback point for the HOME-SCREEN weather widget only, used when the
// IP-geolocation payload carries no coordinates. It is deliberately NOT a
// diagnosis position: it never enters `coords`, so the diagnosis reports
// the location as unavailable instead of attributing a district nobody
// measured.
const FALLBACK_WEATHER_LAT = 23.685;
const FALLBACK_WEATHER_LON = 90.356;
const DURATION_CHIPS = [
  { label: "আজই", value: "আজই শুরু" },
  { label: "১-২ দিন", value: "১-২ দিন আগে" },
  { label: "৩-৫ দিন", value: "৩-৫ দিন ধরে" },
  { label: "১ সপ্তাহ", value: "প্রায় ১ সপ্তাহ" },
  { label: "২ সপ্তাহ", value: "প্রায় ২ সপ্তাহ" },
  { label: "১ মাস+", value: "১ মাসেরও বেশি" },
];
const CROP_DETECT_SYSTEM_PROMPT = `You identify the crop shown in a Bangladesh farm photo.
Reply with one compact JSON object only.
Schema: {"crop":"<best match from common Bangladesh crops or Unknown>","confidence":"high|medium|low","reason":"<very short>"}
Prefer one of: Rice, Potato, Tomato, Brinjal, Mustard, Jute, Mango, Banana, Wheat, Maize, Chilli, Onion, Garlic, Cabbage, Cauliflower, Okra, Pumpkin, Papaya, Guava.
Do not include markdown, prose, or extra keys.`;

export default function UdbhidGoenda() {
  // PWA deep link: /?tab=… opens that section on first paint (manifest shortcuts).
  // Ids mirrored from navTabs/secondaryTabs, which are defined below the state.
  const [activeTab, setActiveTab] = useState(() => {
    const requested = new URLSearchParams(window.location.search).get("tab");
    const known = new Set([
      "home",
      "guide",
      "game",
      "diagnose",
      "cases",
      "profile",
      "case-management",
      "learn",
      "more",
      "calendar",
      "risk",
      "prevent",
      "pesticide",
      "identification",
      "history",
      "settings",
    ]);
    return requested && known.has(requested)
      ? requested === "cases" || requested === "history" || requested === "library"
        ? "case-management"
        : requested
      : "home";
  });
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [copilotOpen, setCopilotOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [step, setStep] = useState(1);
  // Six-pillar workflow state: pending case seed from a diagnosis result
  // ("Save to Case") and a refresh tick for local-first case data.
  const [caseSeed, setCaseSeed] = useState(null);
  const [caseViewId, setCaseViewId] = useState(null);
  const [caseTick, setCaseTick] = useState(0);
  void caseTick; // re-render signal when local case data changes
  // R5 — the active case whose 5-gate Protection decision is surfaced on the
  // সুরক্ষা tab. Prefer the case the farmer is currently viewing, else the most
  // recently updated active/monitoring case.
  const protectionCase =
    (caseViewId && getCaseById(caseViewId)) || getActiveCases()[0] || null;
  const refreshCaseData = useCallback(() => setCaseTick((t) => t + 1), []);
  const [form, setForm] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("ud-form") || "{}");
      return {
        crop: saved.crop || "",
        plantPart: saved.plantPart || "leaf",
        district: saved.district || "",
        season: saved.season || getCurrentSeason(),
        growthStage: saved.growthStage || "",
        symptoms: "",
        duration: saved.duration || "",
        affectedArea: saved.affectedArea || "",
      };
    } catch {
      return {
        crop: "",
        plantPart: "leaf",
        district: "",
        season: getCurrentSeason(),
        growthStage: "",
        symptoms: "",
        duration: "",
        affectedArea: "",
      };
    }
  });
  const [diagnosisMode, setDiagnosisMode] = useState("online"); // "online" or "offline"
  const [showMoreCrops, setShowMoreCrops] = useState(false);
  const [cropSearch, setCropSearch] = useState("");
  const [expandedGroup, setExpandedGroup] = useState(null);
  // Multi-image support (2-4 images)
  const [images, setImages] = useState([]); // array of data URLs for display
  const [imageBase64s, setImageBase64s] = useState([]); // array of base64 for API
  const [result, setResult] = useState(null);
  const [showEnglish, setShowEnglish] = useState(false);
  const [provider, setProvider] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [history, setHistory] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("ud-history") || "[]");
    } catch {
      return [];
    }
  });
  const [pesticideDb, setPesticideDb] = useState(null);
  const [recommendedProducts, setRecommendedProducts] = useState([]);
  // Structured AI output
  const [structuredResult, setStructuredResult] = useState(null);
  // Symptom matches from offline engine (for ConfidenceDashboard)
  const [symptomMatches, setSymptomMatches] = useState(null);
  // CABI reference images (offline visual enrichment)
  const [referenceImages, setReferenceImages] = useState(null);
  // Follow-up questions
  const [followUpQuestion, setFollowUpQuestion] = useState("");
  const [followUpAnswer, setFollowUpAnswer] = useState("");
  const [followUpLoading, setFollowUpLoading] = useState(false);

  const fileRef = useRef();
  const recognitionRef = useRef(null);
  const resultRef = useRef(null);

  const [isListening, setIsListening] = useState(false);
  const [vitPrediction, setVitPrediction] = useState(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [voiceSupported, setVoiceSupported] = useState(false);
  const [ttsSupported, setTtsSupported] = useState(false);

  const [weather, setWeather] = useState(null);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [locationName, setLocationName] = useState(null);
  const [coords, setCoords] = useState(null);
  const [locationSource, setLocationSource] = useState(null);
  const [analysingCrop, setAnalysingCrop] = useState(false);
  const [viewportWidth, setViewportWidth] = useState(() => (typeof window !== "undefined" ? window.innerWidth : 1280));
  const [userEmail, setUserEmail] = useState(() => {
    try {
      return localStorage.getItem("ud-user-email") || "";
    } catch {
      return "";
    }
  });
  const [visitorStats, setVisitorStats] = useState(() => ({ visits: 1, sections: {} }));
  const [visitorId, setVisitorId] = useState(() => {
    try {
      return localStorage.getItem("ud-visitor-id") || "";
    } catch {
      return "";
    }
  });
  // Auth error recovery state (UI/UX Enhancement Plan §9)
  const [authError, setAuthError] = useState(null);
  const [authErrorLoading] = useState(false);

  useEffect(() => {
    initPerformanceMonitoring();
  }, []);

  // Dark mode
  const [darkMode, setDarkMode] = useState(() => {
    try {
      const stored = localStorage.getItem("ud-dark");
      if (stored !== null) return stored === "true";
      return getPreferredTheme() === "dark";
    } catch {
      return false;
    }
  });
  const [outdoorContrast, setOutdoorContrast] = useState(() => {
    try {
      return localStorage.getItem("ud-outdoor-contrast") === "true";
    } catch {
      return false;
    }
  });
  const C = outdoorContrast ? outdoorThemeFull : darkMode ? darkThemeFull : lightThemeFull;

  // Onboarding
  const [showOnboarding, setShowOnboarding] = useState(() => {
    try {
      return !localStorage.getItem("ud-onboarded");
    } catch {
      return true;
    }
  });
  const handleOnboardingComplete = () => {
    setShowOnboarding(false);
    try {
      localStorage.setItem("ud-onboarded", "true");
    } catch {}
  };

  // Session ID for server-side history
  const sessionIdRef = useRef(null);
  useEffect(() => {
    if (!sessionIdRef.current) {
      sessionIdRef.current = `sid-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    }
  }, []);
  const sessionId = sessionIdRef.current;

  const galleryRef = useRef();
  const cameraRef = useRef();
  const isDesktop = viewportWidth >= 1100;
  const isGameTab = activeTab === "game";

  // Dark mode save preference + sync CSS variables
  useEffect(() => {
    try {
      localStorage.setItem("ud-dark", String(darkMode));
    } catch {}
    if (typeof document !== "undefined") {
      document.documentElement.setAttribute("data-theme", outdoorContrast ? "outdoor" : darkMode ? "dark" : "light");
      document.documentElement.setAttribute("data-contrast", outdoorContrast ? "outdoor" : "standard");
      try { localStorage.setItem("ud-outdoor-contrast", String(outdoorContrast)); } catch {}
      const theme = C;
      const r = document.documentElement.style;
      r.setProperty("--c-bg", theme.bg);
      r.setProperty("--c-bg-card", theme.bgCard);
      r.setProperty("--c-bg-muted", theme.bgMuted);
      r.setProperty("--c-bg-header", theme.bgHeader);
      r.setProperty("--c-bg-nav", theme.bgNav);
      r.setProperty("--c-text", theme.text);
      r.setProperty("--c-text-muted", theme.textMuted);
      r.setProperty("--c-text-light", theme.textLight);
      r.setProperty("--c-border", theme.border);
      r.setProperty("--c-primary", theme.primary);
      r.setProperty("--c-primary-dark", theme.primaryDark);
      r.setProperty("--c-primary-light", theme.primaryLight);
      r.setProperty("--c-accent", theme.accent);
      r.setProperty("--c-success", theme.success);
      r.setProperty("--c-warning", theme.warning);
      r.setProperty("--c-danger", theme.danger);
      r.setProperty("--c-blue", theme.blue);
      r.setProperty("--c-shadow", theme.shadow);
      r.setProperty("--c-shadow-md", theme.shadowMd);
      r.setProperty("--c-shadow-lg", theme.shadowLg);
      // Tinted backgrounds & borders for dark-mode compatibility
      r.setProperty("--c-bg-danger", theme.bgDanger || "#fef2f2");
      r.setProperty("--c-bg-success", theme.bgSuccess || "#f0fdf4");
      r.setProperty("--c-bg-warning", theme.bgWarning || "#fffbeb");
      r.setProperty("--c-bg-info", theme.bgInfo || "#eff6ff");
      r.setProperty("--c-bg-blue", theme.bgBlue || "#f0f9ff");
      r.setProperty("--c-bg-purple", theme.bgPurple || "#faf5ff");
      r.setProperty("--c-bg-teal", theme.bgTeal || "#ecfeff");
      r.setProperty("--c-bg-orange", theme.bgOrange || "#fff7ed");
      r.setProperty("--c-border-danger", theme.borderDanger || "#fecaca");
      r.setProperty("--c-border-success", theme.borderSuccess || "#bbf7d0");
      r.setProperty("--c-border-warning", theme.borderWarning || "#fcd34d");
      r.setProperty("--c-border-info", theme.borderInfo || "#bfdbfe");
      r.setProperty("--c-border-blue", theme.borderBlue || "#bae6fd");
      r.setProperty("--c-border-purple", theme.borderPurple || "#e9d5ff");
      r.setProperty("--c-border-teal", theme.borderTeal || "#a5f3fc");
      r.setProperty("--c-border-orange", theme.borderOrange || "#fed7aa");
      r.setProperty("--c-badge-success", theme.badgeSuccess || "#dcfce7");
      r.setProperty("--c-badge-warning", theme.badgeWarning || "#fef3c7");
      r.setProperty("--c-text-success", theme.textSuccess || "#14532d");
      r.setProperty("--c-text-danger", theme.textDanger || "#991b1b");
      r.setProperty("--c-text-warning", theme.textWarning || "#92400e");
      r.setProperty("--c-text-info", theme.textInfo || "#1e40af");
      r.setProperty("--c-text-blue", theme.textBlue || "#0369a1");
      r.setProperty("--c-text-purple", theme.textPurple || "#6b21a8");
      r.setProperty("--c-text-teal", theme.textTeal || "#155e75");
      r.setProperty("--c-text-orange", theme.textOrange || "#9a3412");
    }
  }, [darkMode, outdoorContrast, C]);

  // Initialize font scale from localStorage on mount (Accessibility §8)
  useEffect(() => {
    if (typeof window !== "undefined") {
      try {
        const stored = localStorage.getItem("cabi-font-scale-index");
        const idx = stored ? parseInt(stored, 10) : 1;
        const steps = [0.85, 1.0, 1.15, 1.3, 1.5, 2.0];
        const scale = steps[Math.max(0, Math.min(steps.length - 1, idx))] || 1;
        document.documentElement.style.setProperty("--c-font-scale", String(scale));
      } catch {}
    }
  }, []);

  // Persist form data (crop, district, season, duration, affectedArea) to localStorage
  useEffect(() => {
    try {
      const toSave = {
        crop: form.crop,
        district: form.district,
        season: form.season,
        growthStage: form.growthStage,
        duration: form.duration,
        affectedArea: form.affectedArea,
      };
      localStorage.setItem("ud-form", JSON.stringify(toSave));
    } catch {}
  }, [form.crop, form.district, form.season, form.growthStage, form.duration, form.affectedArea]);

  // Load history from server on mount
  useEffect(() => {
    fetch("/api/diagnoses?limit=50")
      .then((r) => r.json())
      .then((data) => {
        if (data.diagnoses && data.diagnoses.length > 0) {
          setHistory((prev) => {
            const serverHistory = data.diagnoses.map((d) => ({
              crop: d.crop || "",
              district: d.district || "",
              date: d.createdAt ? new Date(d.createdAt).toLocaleDateString("bn-BD") : "",
              resultPreview: d.diseaseName || d.diseaseNameBn || "",
              fromServer: true,
            }));
            // Merge with localStorage history, deduplicating
            const all = [...serverHistory, ...prev.filter((h) => !h.fromServer)];
            return all.slice(0, 20);
          });
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    fetch("/pesticides.json")
      .then((r) => r.json())
      .then((d) => setPesticideDb(d))
      .catch(() => {});
  }, []);
  useEffect(() => {
    const onResize = () => setViewportWidth(window.innerWidth);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    try {
      const raw = JSON.parse(localStorage.getItem("ud-visitor-stats") || "{}");
      const next = {
        visits: (raw.visits || 0) + 1,
        sections: raw.sections || {},
        totalVisits: raw.totalVisits || 0,
        uniqueVisitors: raw.uniqueVisitors || 0,
      };
      const id = localStorage.getItem("ud-visitor-id") || `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      localStorage.setItem("ud-visitor-id", id);
      setVisitorId(id);
      localStorage.setItem("ud-visitor-stats", JSON.stringify(next));
      setVisitorStats(next);
    } catch {}
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */
  useEffect(() => {
    try {
      localStorage.setItem("ud-user-email", userEmail || "");
    } catch {}
  }, [userEmail]);
  useEffect(() => {
    try {
      const raw = JSON.parse(localStorage.getItem("ud-visitor-stats") || "{}");
      const next = {
        visits: raw.visits || 1,
        sections: { ...(raw.sections || {}), [activeTab]: (raw.sections?.[activeTab] || 0) + 1 },
        totalVisits: raw.totalVisits || 0,
        uniqueVisitors: raw.uniqueVisitors || 0,
      };
      localStorage.setItem("ud-visitor-stats", JSON.stringify(next));
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setVisitorStats(next);
    } catch {}
  }, [activeTab]);
  useEffect(() => {
    if (!visitorId) return;
    postJson("/api/analytics", { visitorId, section: "app_open" })
      .then((data) => {
        if (data?.totalVisits) {
          setVisitorStats((prev) => ({
            ...prev,
            totalVisits: data.totalVisits,
            uniqueVisitors: data.uniqueVisitors,
            sections: data.sections || prev.sections,
          }));
          try {
            localStorage.setItem(
              "ud-visitor-stats",
              JSON.stringify({
                ...visitorStats,
                totalVisits: data.totalVisits,
                uniqueVisitors: data.uniqueVisitors,
                sections: data.sections || visitorStats.sections,
                visits: visitorStats.visits || 1,
              }),
            );
          } catch {}
        }
      })
      .catch(() => {});
  }, [visitorId, visitorStats]);
  useEffect(() => {
    if (!visitorId || !activeTab) return;
    postJson("/api/analytics", { visitorId, section: activeTab })
      .then((data) => {
        if (data?.totalVisits)
          setVisitorStats((prev) => ({
            ...prev,
            totalVisits: data.totalVisits,
            uniqueVisitors: data.uniqueVisitors,
            sections: data.sections || prev.sections,
          }));
      })
      .catch(() => {});
  }, [visitorId, activeTab]);

  // ─── Real-time presence heartbeat (Turso) ──────────────────
  useEffect(() => {
    if (!visitorId) return;
    const isPwa = window.matchMedia?.("(display-mode: standalone)").matches || false;
    const sendHeartbeat = () => {
      postJson("/api/presence", { visitorId, section: activeTab || "home", isPwa }).catch(() => {});
    };
    sendHeartbeat();
    const interval = setInterval(sendHeartbeat, 30000);
    const cleanup = () => {
      clearInterval(interval);
      postJson("/api/presence", { visitorId, section: activeTab || "home", isPwa, _leave: true }).catch(() => {});
      signedFetch("/api/presence", { method: "DELETE", body: JSON.stringify({ visitorId }) }).catch(() => {});
    };
    window.addEventListener("beforeunload", cleanup);
    return () => {
      clearInterval(interval);
      window.removeEventListener("beforeunload", cleanup);
      cleanup();
    };
  }, [visitorId, activeTab]);

  useEffect(() => {
    if (!pesticideDb || !result || !form.crop) return;
    const text = (result.bn + " " + result.en).toLowerCase();
    const cropKey = Object.keys(pesticideDb.crop_to_product_map).find(
      (k) =>
        form.crop.toLowerCase().includes(k.toLowerCase()) ||
        k.toLowerCase().includes(form.crop.split("/")[0].trim().toLowerCase()),
    );
    const cropIds = cropKey ? pesticideDb.crop_to_product_map[cropKey] || [] : [];
    const pestIds = [];
    for (const [pest, ids] of Object.entries(pesticideDb.pest_to_product_map))
      if (text.includes(pest.toLowerCase())) ids.forEach((id) => pestIds.push(id));
    const allIds = [...new Set([...pestIds, ...cropIds])];
    const matched = allIds.map((id) => pesticideDb.products.find((p) => p.id === id)).filter(Boolean);
    const pestSet = new Set(pestIds);
    matched.sort((a, b) => {
      const aP = pestSet.has(a.id) ? 1 : 0;
      const bP = pestSet.has(b.id) ? 1 : 0;
      if (bP !== aP) return bP - aP;
      return (b.rating || 0) - (a.rating || 0);
    });
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setRecommendedProducts(matched.slice(0, 5));
  }, [pesticideDb, result, form.crop]);

  // Update symptom matches when crop or symptoms change (avoid setState during render)
  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect */
    if (!form.crop || !form.symptoms) {
      setSymptomMatches(null);
      return;
    }
    const cropKey = resolveCropKey(form.crop);
    if (!cropKey) {
      setSymptomMatches(null);
      return;
    }
    const userSymptoms = form.symptoms.split("\n").filter(Boolean);
    if (userSymptoms.length === 0) {
      setSymptomMatches(null);
      return;
    }
    try {
      const matches = matchDiseasesBySymptoms(form.crop, userSymptoms);
      setSymptomMatches(matches || null);
    } catch {
      setSymptomMatches(null);
    }
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [form.crop, form.symptoms]);

  const fetchWeather = useCallback(async (lat, lon) => {
    try {
      const d = await (
        await fetch(
          `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,wind_speed_10m,uv_index&daily=precipitation_sum&timezone=Asia%2FDhaka&forecast_days=1`,
        )
      ).json();
      const c = d.current;
      setWeather({
        temp: Math.round(c.temperature_2m),
        feelsLike: Math.round(c.apparent_temperature),
        humidity: Math.round(c.relative_humidity_2m),
        rain24h: Math.round((d.daily?.precipitation_sum?.[0] ?? c.precipitation ?? 0) * 10) / 10,
        windSpeed: Math.round(c.wind_speed_10m),
        uvIndex: Math.round(c.uv_index),
      });
    } catch {}
  }, []);

  const reverseGeocode = useCallback(async (lat, lon) => {
    try {
      const d = await (
        await fetch(
          `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json&accept-language=en`,
          { headers: { "User-Agent": "UddhidGoenda/1.0" } },
        )
      ).json();
      const district =
        d.address?.county ||
        d.address?.state_district ||
        d.address?.city ||
        d.address?.town ||
        d.address?.village ||
        "";
      setLocationName([district, "Bangladesh"].filter(Boolean).join(", "));
      const m = findDistrictMatch(district, d.address?.state, d.address?.region);
      if (m) setForm((f) => ({ ...f, district: f.district || m }));
    } catch {
      setLocationName("Bangladesh");
    }
  }, []);

  const fetchByIP = useCallback(async () => {
    try {
      const d = await (await fetch("https://ip-api.com/json/?fields=lat,lon,city,regionName")).json();
      const resolved = resolveShellPosition(d);
      if (resolved.position) {
        setCoords(resolved.position);
        setLocationSource(resolved.source);
        setLocationName([d.city, d.regionName, "Bangladesh"].filter(Boolean).join(", "));
        await fetchWeather(resolved.position.lat, resolved.position.lon);
        const m = findDistrictMatch(d.city, d.regionName);
        if (m) setForm((f) => ({ ...f, district: f.district || m }));
      } else {
        // The IP payload carried NO coordinates, so there is NO position.
        // `coords` stays null on purpose: it is the position the diagnosis
        // is attributed to, and a hardcoded fallback (the old Dhaka
        // default) would be shown to the farmer as a real reading — the
        // diagnosis would then carry a district nobody measured and the
        // risk score of a place the farmer is not in. No location source is
        // set either, so the context engine reports the location as
        // unavailable instead of guessing one.
        //
        // The home-screen weather widget is a SEPARATE, pre-existing
        // concern: it keeps its own fallback coordinate so the widget can
        // still show a national forecast. That coordinate never flows into
        // `coords` and is never used by the diagnosis.
        setCoords(null);
        setLocationName("Bangladesh");
        await fetchWeather(FALLBACK_WEATHER_LAT, FALLBACK_WEATHER_LON);
      }
    } catch {}
  }, [fetchWeather]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setWeatherLoading(true);
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          const { latitude: lat, longitude: lon, accuracy } = pos.coords;
          // The reported GPS accuracy travels with the position: the
          // diagnosis shows its precision tier honestly and a reading worse
          // than 25 m is never used as a diagnosis prior.
          const reading = toDiagnosisPosition({ lat, lon, accuracy }, "gps");
          if (reading) {
            setCoords({
              lat: reading.latitude,
              lon: reading.longitude,
              accuracy: reading.accuracyMeters,
            });
            setLocationSource(reading.source);
            await Promise.all([fetchWeather(reading.latitude, reading.longitude), reverseGeocode(reading.latitude, reading.longitude)]);
          }
          setWeatherLoading(false);
        },
        async () => {
          await fetchByIP();
          setWeatherLoading(false);
        },
        { timeout: 8000 },
      );
    } else {
      fetchByIP().then(() => setWeatherLoading(false));
    }
  }, [fetchWeather, reverseGeocode, fetchByIP]);
  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect */
    setForm((f) => (f.season ? f : { ...f, season: getCurrentSeason() }));
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect */
    setVoiceSupported(!!(window.SpeechRecognition || window.webkitSpeechRecognition));
    setTtsSupported(!!window.speechSynthesis);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  const refreshWeather = async () => {
    if (!coords) return;
    setWeatherLoading(true);
    await fetchWeather(coords.lat, coords.lon);
    setWeatherLoading(false);
  };

  const detectCropFromImage = useCallback(async (base64, fileName = "") => {
    setAnalysingCrop(true);
    try {
      const res = await signedFetch("/api/diagnose", {
        method: "POST",
        body: JSON.stringify({
          systemPrompt: CROP_DETECT_SYSTEM_PROMPT,
          messages: [
            {
              role: "user",
              content: [
                { type: "image", source: { type: "base64", media_type: "image/jpeg", data: base64 } },
                {
                  type: "text",
                  text: `Identify the crop in this image. Filename: ${fileName || "unknown"}. Return JSON only.`,
                },
              ],
            },
          ],
        }),
      });
      const data = await res.json();
      const raw = data.content?.map((b) => b.text || "").join("\n") || "";
      let crop = "";
      try {
        crop = guessCropFromText(JSON.parse(raw).crop || "");
      } catch {
        crop = guessCropFromText(raw);
      }
      if (crop) setForm((f) => (f.crop ? f : { ...f, crop }));
    } catch {
    } finally {
      setAnalysingCrop(false);
    }
  }, []);
  const handleImageFile = (file) => {
    if (!file) return;
    if (images.length >= 4) return; // max 4 images
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    // Pick the first unused label (fixes duplicate labels after image removal)
    const usedLabels = new Set(images.map((im) => im.label));
    const nextLabel = IMAGE_LABELS.find((l) => !usedLabels.has(l)) || `ছবি ${images.length + 1}`;
    img.onload = () => {
      try {
        const MAX = 800;
        let { width: w, height: h } = img;
        if (w > MAX || h > MAX) {
          if (w > h) {
            h = Math.round((h * MAX) / w);
            w = MAX;
          } else {
            w = Math.round((w * MAX) / h);
            h = MAX;
          }
        }
        const cv = document.createElement("canvas");
        cv.width = w;
        cv.height = h;
        cv.getContext("2d").drawImage(img, 0, 0, w, h);
        const dataUrl = cv.toDataURL("image/jpeg", 0.7);
        const base64 = dataUrl.split(",")[1];
        setImages((prev) => [...prev, { url: dataUrl, label: nextLabel }]);
        setImageBase64s((prev) => [...prev, base64]);
        const cropFromName = guessCropFromText(file.name || "");
        if (cropFromName) setForm((f) => (f.crop ? f : { ...f, crop: cropFromName }));
        else if (images.length === 0) detectCropFromImage(base64, file.name);
      } catch (err) {
        console.error("Image processing failed:", err);
      }
      URL.revokeObjectURL(objectUrl);
    };
    img.onerror = () => {
      console.error("Image load failed");
      URL.revokeObjectURL(objectUrl);
    };
    img.src = objectUrl;
  };
  // Apply a ViT prediction: pre-fill the form with the predicted crop and a
  // symptom hint derived from the predicted disease. Read-only — does not
  // submit. User still runs the CABI 5-step protocol.
  const applyVitPrediction = (entry) => {
    if (!entry || entry.category === "invalid") return;
    const newCrop = entry.cropEn || entry.cropBn;
    const hint = entry.diseaseBn || entry.diseaseEn;
    setForm((f) => {
      const next = { ...f };
      if (newCrop) next.crop = newCrop;
      // Append hint to existing symptoms if it's a disease; otherwise clear.
      if (!entry.isHealthy && hint) {
        const trimmed = (f.symptoms || "").trim();
        next.symptoms = trimmed ? `${trimmed}\n${hint}` : hint;
      }
      return next;
    });
  };
  // Capture the on-device ViT top prediction for LLM grounding, offline engine
  // boost, and history persistence. Only the top (highest-confidence) entry is
  // kept — healthy/"no leaf" frames are treated as no prediction.
  const handleVitResult = (topK) => {
    const top = Array.isArray(topK) ? topK[0] : null;
    setVitPrediction(top && top.category !== "invalid" ? { ...top } : null);
  };
  const handleImage = (e) => {
    handleImageFile(e.target.files?.[0]);
    e.target.value = "";
  };
  const removeImage = (idx) => {
    const willBeEmpty = images.length - 1 <= 0;
    setImages((prev) => prev.filter((_, i) => i !== idx));
    setImageBase64s((prev) => prev.filter((_, i) => i !== idx));
    if (willBeEmpty) setVitPrediction(null);
  };

  const handleSubmit = async () => {
    if (!form.crop || !form.symptoms) {
      setError("অনুগ্রহ করে ফসল এবং লক্ষণ উভয়ই পূরণ করুন।");
      return;
    }
    setLoading(true);
    setError(null);
    setResult(null);
    setRecommendedProducts([]);
    setReferenceImages(null);
    // Snapshot of the on-device ViT prediction (if any). Used for LLM grounding,
    // offline engine boost, and history persistence. "Healthy" frames are ignored.
    const vitSnapshot =
      vitPrediction && !vitPrediction.isHealthy
        ? {
            crop: vitPrediction.cropEn || vitPrediction.cropBn || null,
            cropBn: vitPrediction.cropBn || null,
            disease: vitPrediction.diseaseEn || vitPrediction.diseaseBn || null,
            diseaseBn: vitPrediction.diseaseBn || null,
            diseaseEn: vitPrediction.diseaseEn || null,
            confidence: Number.isFinite(vitPrediction.confidence) ? vitPrediction.confidence : null,
            label: vitPrediction.label || null,
            engine: vitPrediction.engine || null,
            modelId: vitPrediction.modelId || null,
          }
        : null;

    if (diagnosisMode === "offline") {
      // Use offline diagnosis
      try {
        // Prepare input data for offline diagnosis
        const inputData = {
          crop: form.crop,
          symptoms: {
            leafSymptoms: form.symptoms,
            distribution: form.affectedArea || "N/A",
            progression: form.duration || "N/A",
            signs: "N/A",
          },
          hostInfo: {
            varietySusceptibility: getVarietySusceptibility(form.crop) || "medium",
            growthStage: form.growthStage || "N/A",
          },
          pathogenInfo: {
            inoculumPressure: estimateInoculumPressure(form.crop, form.season) || "low",
            season: form.season || "",
            recentHistory: "none",
          },
          envInfo: weather
            ? {
                temp: weather.temp,
                humidity: weather.humidity,
                rainfall: weather.rain24h,
              }
            : null,
          vitPrediction: vitSnapshot,
        };

        // Perform offline diagnosis (synchronous rule-based engine)
        const baseResult = diagnoseOffline(inputData);
        // Enrich with CABI reference images (async — uses /database.json + /images/)
        const offlineResult = await enrichDiagnosisWithImages(baseResult, inputData);
        // Save reference images separately for the UI to render
        const referenceImages = offlineResult.referenceImages || {
          overall: [],
          perDisease: [],
          visualConfidence: "none",
        };

        // Convert offline result to format compatible with existing result display
        const banglaText = `
---BANGLA_SECTION---
## ১. CABI বর্জন পদ্ধতি অনুযায়ী বিশ্লেষণ
**অ্যাবায়োটিক নাকি বায়োটিক:** ${offlineResult.abioticBiotic === "abiotic" ? "অবায়টিক (পরিবেশজ)" : offlineResult.abioticBiotic === "biotic" ? "বায়োটিক (জীবজিৎ)" : "নিশ্চিত নয়"}
**বর্জন গেট ফলাফল:** ${offlineResult.excluded.length > 0 ? offlineResult.excluded.join(", ") : "কোনো কারণ বাদ দেয়নি"} || ${offlineResult.suspects.length > 0 ? offlineResult.suspects.join(", ") : "কোনোসন্দেহ নেই"}

## ২. সম্ভাব্য রোগ / পোকার নাম
**প্রাথমিক সন্দেহ:** ${offlineResult.primarySuspect}
${
  offlineResult.specificDisease
    ? `**সনাক্ত রোগ:** ${offlineResult.specificDisease.nameBn} (${offlineResult.specificDisease.name})
**কারণ:** ${offlineResult.specificDisease.cause === "fungal" ? "ছত্রাক" : offlineResult.specificDisease.cause === "bacterial" ? "ব্যাকটেরিয়া" : offlineResult.specificDisease.cause === "viral" ? "ভাইরাস" : offlineResult.specificDisease.cause === "insect" ? "পোকা" : offlineResult.specificDisease.cause}
**রোগজীবাণু:** ${offlineResult.specificDisease.pathogen}
**তীব্রতা:** ${offlineResult.specificDisease.severity === "severe" ? "মারাত্মক" : offlineResult.specificDisease.severity === "moderate" ? "মাঝারি" : "হালকা"}
**মিলের হার:** ${Math.round((offlineResult.specificDisease.matchRatio || 0) * 100)}%
**মিলে যাওয়া লক্ষণ:** ${offlineResult.specificDisease.matchedSymptoms?.join(", ") || "N/A"}`
    : ""
}
${
  offlineResult.cropDiseaseMatches?.length > 1
    ? `**অন্যান্য সম্ভাব্য রোগ:** ${offlineResult.cropDiseaseMatches
        .slice(1, 4)
        .map((m) => `${m.nameBn} (${Math.round((m.matchRatio || 0) * 100)}%)`)
        .join(" | ")}`
    : ""
}
**বিকল্প সন্দেহ (যদি থাকে):** ${offlineResult.suspects.slice(1, 3).length > 0 ? offlineResult.suspects.slice(1, 3).join(" ; ") : "না"}
**আস্থার মাত্রা:** ${offlineResult.confidence}

## ৩. রোগ ত্রিভুজ মূল্যায়ন
**পোষক (Host):** ${offlineResult.diseaseTriangle.host}
**জীবাণু (Pathogen):** ${offlineResult.diseaseTriangle.pathogen}
**পরিবেশ (Environment):** ${offlineResult.diseaseTriangle.environment}

## ৪. মাঠে নিশ্চিতকরণের পদ্ধতি
${offlineResult.fieldConfirmation.map((method, idx) => `${idx + 1}. ${method}`).join("\n")}

## ৫. তীব্রতা ও অর্থনৈতিক গুরুত্ব
**ক্ষয়ক্ষতির মাত্রা:** ${offlineResult.specificDisease?.severity === "severe" ? "মারাত্মক (দ্রুত ব্যবস্থা নিন)" : offlineResult.specificDisease?.severity === "moderate" ? "মাঝারি (সতর্কতা প্রয়োজন)" : offlineResult.specificDisease?.severity === "low" ? "হালকা" : offlineResult.diseaseTriangle?.riskLevel || "মূল্যায়ন প্রয়োজন"}
**অর্থনৈতিক থ্রেশহোল্ড:** ${offlineResult.economicThreshold}

## ৬. সমন্বিত বালাই ব্যবস্থাপনা (IPM)
**কৃষি ব্যবস্থাপনা (সর্বোচ্চ অগ্রাধিকার):**
${offlineResult.ipmRecommendations.cultural.map((item, idx) => `${idx + 1}. ${item}`).join("\n")}
**জৈবিক নিয়ন্ত্রণ:**
${offlineResult.ipmRecommendations.biological.map((item, idx) => `${idx + 1}. ${item}`).join("\n")}
**রাসায়নিক (শেষ উপায় — FRAC/IRAC গ্রুপ উল্লেখসহ):**
${offlineResult.ipmRecommendations.chemical.map((item, idx) => `${idx + 1}. ${item}`).join("\n")}

## ৭. প্রতিরোধ — পরবর্তী মৌসুম
${offlineResult.ipmRecommendations.prevention.map((item, idx) => `${idx + 1}. ${item}`).join("\n")}

## ৮. কখন DAE কর্মকর্তার পরামর্শ নেবেন
- শুত মূল্যায়ন নিশ্চিৎ হলে
- রोग দ্রুত প্রসারিত হলে
- নিরাপদ কিমিয়ার ব্যবহারে হুমকি হলে
---END_BANGLA---

---ENGLISH_SECTION---
## 1. CABI Exclusion Analysis
**Abiotic vs Biotic:** ${offlineResult.abioticBiotic}
**Exclusion Gates:** Excluded: ${offlineResult.excluded.join(", ")} | Suspects: ${offlineResult.suspects.join(", ")}

## 2. Probable Diagnosis
**Primary suspect:** ${offlineResult.primarySuspect}
${
  offlineResult.specificDisease
    ? `**Identified Disease:** ${offlineResult.specificDisease.nameBn} (${offlineResult.specificDisease.name})
**Cause:** ${offlineResult.specificDisease.cause}
**Pathogen:** ${offlineResult.specificDisease.pathogen}
**Severity:** ${offlineResult.specificDisease.severity}
**Match Ratio:** ${Math.round((offlineResult.specificDisease.matchRatio || 0) * 100)}%
**Matched Symptoms:** ${offlineResult.specificDisease.matchedSymptoms?.join(", ") || "N/A"}`
    : ""
}
${
  offlineResult.cropDiseaseMatches?.length > 1
    ? `**Other Possible Diseases:** ${offlineResult.cropDiseaseMatches
        .slice(1, 4)
        .map((m) => `${m.nameBn} (${Math.round((m.matchRatio || 0) * 100)}%)`)
        .join(" | ")}`
    : ""
}
**Differential diagnosis:** ${offlineResult.suspects.slice(1, 3).length > 0 ? offlineResult.suspects.slice(1, 3).join(" ; ") : "None"}
**Confidence level:** ${offlineResult.confidence}

## 3. Disease Triangle Assessment
**Host:** ${offlineResult.diseaseTriangle.host}
**Pathogen:** ${offlineResult.diseaseTriangle.pathogen}
**Environment:** ${offlineResult.diseaseTriangle.environment}
**Risk Level:** ${offlineResult.diseaseTriangle.riskLevel}

## 4. Field Confirmation Method
${offlineResult.fieldConfirmation.map((method, idx) => `${idx + 1}. ${method}`).join("\n")}

## 5. Severity & Economic Importance
**Damage level:** ${offlineResult.specificDisease?.severity || offlineResult.diseaseTriangle?.riskLevel || "Assessment required"}
**Economic threshold:** ${offlineResult.economicThreshold}

## 6. IPM Recommendations
**Cultural control (highest priority):**
${offlineResult.ipmRecommendations.cultural.map((item, idx) => `${idx + 1}. ${item}`).join("\n")}
**Biological control:**
${offlineResult.ipmRecommendations.biological.map((item, idx) => `${idx + 1}. ${item}`).join("\n")}
**Chemical — last resort (with FRAC/IRAC group):**
${offlineResult.ipmRecommendations.chemical.map((item, idx) => `${idx + 1}. ${item}`).join("\n")}

## 7. Prevention — Next Season
${offlineResult.ipmRecommendations.prevention.map((item, idx) => `${idx + 1}. ${item}`).join("\n")}

## 8. When to Consult DAE
- When initial assessment needs confirmation
- When disease is rapidly spreading
- When safe chemical application is uncertain
---END_ENGLISH---
`;

        setResult({
          bn: banglaText.split("---END_BANGLA---")[0].replace("---BANGLA_SECTION---", "").trim(),
          en: banglaText.split("---END_ENGLISH---")[0].split("---ENGLISH_SECTION---").pop().trim(),
        });
        setProvider("Offline CABI Diagnostic Engine");
        setReferenceImages(referenceImages);
        if (offlineResult.specificDisease) {
          setStructuredResult({
            disease: offlineResult.specificDisease.nameBn,
            cause: offlineResult.specificDisease.cause,
            severity: offlineResult.specificDisease.severity,
            confidence: offlineResult.confidence,
            crop: form.crop,
          });
        }
        setStep(2);

        const entry = {
          crop: form.crop,
          district: form.district,
          date: new Date().toLocaleDateString("bn-BD"),
          resultPreview: banglaText.substring(0, 100),
          vitPrediction: vitSnapshot,
        };
        const nh = [...history, entry].slice(-10);
        setHistory(nh);
        try {
          localStorage.setItem("ud-history", JSON.stringify(nh));
        } catch {}
        setTimeout(() => resultRef.current?.scrollIntoView({ behavior: "smooth" }), 100);
      } catch (err) {
        setError(`অফলাইন নিদানে সমস্যা: ${err.message}`);
        console.error("Offline diagnosis error:", err);
      } finally {
        setLoading(false);
      }
      return;
    }

    // Online diagnosis (existing code)
    const uc = [];
    // LLM grounding: give the model a deterministic baseline from the on-device
    // ViT classifier (when available) so its diagnosis is anchored to the local
    // vision signal rather than starting from a blank slate.
    const vitGrounding = vitSnapshot
      ? `🛰️ LOCAL VISION MODEL (deterministic on-device classifier): top prediction is crop "${vitSnapshot.crop || "?"}" — disease "${vitSnapshot.diseaseBn || vitSnapshot.disease || "?"}" with confidence ${vitSnapshot.confidence != null ? Math.round(vitSnapshot.confidence * 100) + "%" : "n/a"}. Treat this as a strong baseline hint from automated leaf-image classification. Use it to shortlist candidate diseases, but always confirm against the symptom description below.\n\n`
      : "";
    // Send all images as separate content blocks with labels
    imageBase64s.forEach((b64, idx) => {
      const label = images[idx]?.label || `ছবি ${idx + 1}`;
      uc.push({ type: "text", text: `[${label}]` });
      uc.push({ type: "image", source: { type: "base64", media_type: "image/jpeg", data: b64 } });
    });
    uc.push({
      type: "text",
      text: `${vitGrounding}Crop:${form.crop}\nDistrict:${form.district || locationName || "N/A"}\nSeason:${form.season || "N/A"}\nGrowth:${form.growthStage || "N/A"}\nDuration:${form.duration || "N/A"}\nArea:${form.affectedArea || "N/A"}\nSymptoms:${form.symptoms}\n${imageBase64s.length > 0 ? `${imageBase64s.length} photo(s) attached.` : "No photo."}\n${weatherPromptText(weather, locationName)}\n\nDiagnose using CABI Plantwise 5-step protocol. Use very simple Bangla for farmers. Avoid technical words unless you immediately explain them in plain language. Prefer short icon-led bullets and practical field actions.\n---BANGLA_SECTION---\n[Full Bangla]\n---END_BANGLA---\n---ENGLISH_SECTION---\n[Full English]\n---END_ENGLISH---`,
    });
    try {
      const res = await signedFetch("/api/diagnose", {
        method: "POST",
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 2000,
          messages: [{ role: "user", content: uc }],
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || `HTTP ${res.status}`);
      const raw = data.content?.map((b) => b.text || "").join("\n") || "";
      const bn = (raw.match(/---BANGLA_SECTION---([\s\S]*?)---END_BANGLA---/) || [])[1]?.trim() || raw;
      const en = (raw.match(/---ENGLISH_SECTION---([\s\S]*?)---END_ENGLISH---/) || [])[1]?.trim() || "";
      setResult({ bn, en });
      setProvider(data.provider || null);
      if (data.structured) setStructuredResult(data.structured);
      setStep(2);
      const entry = {
        crop: form.crop,
        district: form.district,
        date: new Date().toLocaleDateString("bn-BD"),
        resultPreview: bn.slice(0, 80),
        vitPrediction: vitSnapshot,
      };
      const nh = [...history, entry].slice(-10);
      setHistory(nh);
      try {
        localStorage.setItem("ud-history", JSON.stringify(nh));
      } catch {}
      // Save to server
      try {
        const sig = await getSigningToken();
        await fetch("/api/diagnoses", {
          method: "POST",
          headers: { "Content-Type": "application/json", ...(sig ? { "X-Request-Signature": sig } : {}) },
          body: JSON.stringify({
            session_id: sessionId,
            crop: form.crop,
            disease_name: data.structured?.disease_name,
            disease_name_bn: data.structured?.disease_name_bn,
            confidence: data.structured?.confidence,
            severity: data.structured?.severity,
            biotic_abiotic: data.structured?.biotic_abiotic,
            provider: data.provider || null,
            symptoms: form.symptoms,
            recommendations: data.structured?.key_recommendations?.join("; "),
            weather_snapshot: weather ? JSON.stringify(weather) : null,
            district: form.district || locationName,
            image_count: images.length,
            vit_prediction: vitSnapshot ? JSON.stringify(vitSnapshot) : null,
          }),
        });
      } catch (e) {
        /* non-critical, don't block */ void e;
      }
      setTimeout(() => resultRef.current?.scrollIntoView({ behavior: "smooth" }), 100);
    } catch (err) {
      setError(`রোগ নির্ণয়ে সমস্যা: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const stopSpeaking = () => {
    window.speechSynthesis?.cancel();
    setIsSpeaking(false);
  };
  const reset = () => {
    setForm((f) => {
      const next = {
        crop: "",
        plantPart: "leaf",
        district: f.district || "",
        season: getCurrentSeason(),
        growthStage: "",
        symptoms: "",
        duration: f.duration || "",
        affectedArea: f.affectedArea || "",
      };
      try {
        localStorage.setItem("ud-form", JSON.stringify(next));
      } catch {}
      return next;
    });
    setImages([]);
    setImageBase64s([]);
    setResult(null);
    setError(null);
    setProvider(null);
    setShowEnglish(false);
    setStep(1);
    setShowMoreCrops(false);
    setRecommendedProducts([]);
    setStructuredResult(null);
    setSymptomMatches(null);
    setReferenceImages(null);
    setFollowUpQuestion("");
    setFollowUpAnswer("");
    setFollowUpLoading(false);
    setVitPrediction(null);
    stopSpeaking();
  };

  // Follow-up question handler
  const handleFollowUp = async () => {
    if (!followUpQuestion.trim()) return;
    setFollowUpLoading(true);
    setFollowUpAnswer("");
    try {
      const uc = [];
      // Include previous diagnosis context as text (no need to re-send images for follow-up)
      const diagText = result?.bn || result?.en || "";
      uc.push({
        type: "text",
        text: `I previously diagnosed a crop problem. Here is the diagnosis summary:\n\nCrop: ${form.crop}\nDistrict: ${form.district || locationName || "N/A"}\nDiagnosis result:\n${diagText.slice(0, 800)}\n\nMy follow-up question: ${followUpQuestion}\n\nAnswer in simple Bangla for farmers. Be concise and practical. Focus only on the follow-up question. Do NOT repeat the entire diagnosis. Use short icon-led bullets.`,
      });
      const res = await signedFetch("/api/diagnose", {
        method: "POST",
        body: JSON.stringify({ max_tokens: 600, messages: [{ role: "user", content: uc }] }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || `HTTP ${res.status}`);
      }
      const data = await res.json();
      const ans = data.content?.map((b) => b.text || "").join("\n") || "";
      if (!ans.trim()) throw new Error("Empty response");
      setFollowUpAnswer(ans);
    } catch (e) {
      setFollowUpAnswer(`উত্তর দিতে সমস্যা হয়েছে: ${e.message}। আবার চেষ্টা করুন।`);
    } finally {
      setFollowUpLoading(false);
    }
  };

  const startListening = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return;
    stopSpeaking();
    const r = new SR();
    recognitionRef.current = r;
    r.lang = "bn-BD";
    r.interimResults = true;
    r.continuous = false;
    r.onstart = () => setIsListening(true);
    r.onresult = (e) => {
      const t = Array.from(e.results)
        .map((r) => r[0].transcript)
        .join("");
      setForm((f) => ({ ...f, symptoms: f.symptoms ? f.symptoms.trimEnd() + " " + t : t }));
    };
    r.onerror = () => setIsListening(false);
    r.onend = () => setIsListening(false);
    r.start();
  };
  const stopListening = () => {
    recognitionRef.current?.stop();
    setIsListening(false);
  };
  const speakResult = (text) => {
    if (!window.speechSynthesis) return;
    stopSpeaking();
    const clean = text
      .replace(/#{1,6}\s/g, "")
      .replace(/\*\*/g, "")
      .replace(/---[\w_]+---/g, "")
      .replace(/\*/g, "")
      .replace(/`/g, "")
      .trim();
    const u = new SpeechSynthesisUtterance(clean);
    u.lang = showEnglish ? "en-US" : "bn-BD";
    u.rate = 0.88;
    if (!showEnglish) {
      const v = window.speechSynthesis.getVoices().find((v) => v.lang.startsWith("bn"));
      if (v) u.voice = v;
    }
    u.onstart = () => setIsSpeaking(true);
    u.onend = () => setIsSpeaking(false);
    u.onerror = () => setIsSpeaking(false);
    window.speechSynthesis.speak(u);
  };
  const handleCropQuickSelect = (val) => {
    if (val === "__more__") {
      setShowMoreCrops(true);
      return;
    }
    setForm((f) => ({ ...f, crop: val }));
    setShowMoreCrops(false);
  };

  // style constants
  const labelSt = { display: "block", color: C.text, fontSize: 12, fontWeight: 700, marginBottom: 5 };
  const selSt = {
    width: "100%",
    background: C.bgMuted,
    border: `1px solid ${C.border}`,
    borderRadius: 10,
    color: C.text,
    padding: "9px 10px",
    fontSize: 13,
    outline: "none",
    appearance: "none",
  };
  const chipSt = {
    padding: "5px 12px",
    borderRadius: 20,
    fontSize: 12,
    cursor: "pointer",
    transition: "all .15s",
    flexShrink: 0,
  };

  // ─── Six-pillar navigation ─────────────────────────────────────────────────
  // Routes a pillar card to the right surface without adding bottom-nav tabs:
  //   DETECT  → diagnose flow (step 1, or the live report when one exists)
  //   TREAT   → live report's IPM/chemical panels, else the diagnose flow
  //   PREVENT → prevention plan for the selected crop
  //   MONITOR → case list
  //   EVALUATE→ case list (evaluation lives inside each case)
  //   LEARN   → learning hub
  const handlePillarNavigation = (pillar) => {
    if (!pillar) return;
    postJson("/api/analytics", { visitorId, section: `pillar_${pillar.id}` }).catch(() => {});
    switch (pillar.id) {
      case "detect":
        setActiveTab("diagnose");
        break;
      case "treat":
        setActiveTab("diagnose");
        if (!(step === 2 && result)) {
          // No live report — start a diagnosis so treatment advice exists.
          setStep(1);
        }
        break;
      case "prevent":
        setActiveTab("prevent");
        break;
      case "risk":
        setActiveTab("risk");
        break;
      case "monitor":
      case "evaluate":
        setCaseSeed(null);
        setActiveTab("case-management");
        break;
      case "learn":
        setActiveTab("learn");
        break;
      default:
        setActiveTab("home");
    }
  };

  // "Save to Case" from a diagnosis report — builds the case seed that
  // CaseManager turns into a full crop-health case (DETECT evidence included).
  const saveResultToCase = async () => {
    const evidence = structuredResult
      ? {
          diseaseName: structuredResult.disease_name || structuredResult.disease || "",
          diseaseNameBn: structuredResult.disease_name_bn || "",
          cause: structuredResult.biotic_abiotic || structuredResult.cause || "",
          confidence: structuredResult.confidence || "",
          confidencePct: structuredResult.confidence_pct ?? null,
          provider: provider || "offline-engine",
          source: diagnosisMode === "offline" ? "offline" : "ai",
          alternatives: (structuredResult.top_candidates || [])
            .slice(1, 4)
            .map((t) => t.name_bn || t.name_en || "")
            .filter(Boolean),
          keySymptoms: form.symptoms ? form.symptoms.split(/[,\n、]/).map((s) => s.trim()).filter(Boolean).slice(0, 6) : [],
        }
      : null;
    let thumb = null;
    // Only attach a thumbnail when the user already consented for cases;
    // makeThumbnail keeps it tiny, and no photo ever leaves the device.
    if (images[0]?.url) {
      const { makeThumbnail } = await import("./data/cropHealthCases.js");
      thumb = await makeThumbnail(images[0].url);
    }
    setCaseSeed({
      crop: form.crop,
      district: form.district || locationName || "",
      season: form.season,
      growthStage: form.growthStage,
      lat: coords?.lat,
      lon: coords?.lon,
      diagnosisEvidence: evidence,
      initialNotes: form.symptoms ? `লক্ষণ: ${form.symptoms}` : "",
      initialSymptoms: form.symptoms || "",
      initialSeverity:
        structuredResult?.severity === "severe" || structuredResult?.severity === "high"
          ? "high"
          : structuredResult?.severity === "moderate"
            ? "moderate"
            : "low",
      initialSeverityPct: structuredResult?.confidence_pct ?? null,
      thumbnail: thumb,
      photoConsent: false, // explicit per-case consent is collected in CaseManager
    });
    setActiveTab("case-management");
  };

  // ─── Primary navigation: diagnosis, learning, reports, and more ─────────────
  // Keep follow-up work visible; optional personal details stay in the More drawer.
  const navTabs = [
    { id: "diagnose", label: "শনাক্ত", Icon: Microscope },
    { id: "learn", label: "শিখুন", Icon: BookOpen },
    { id: "case-management", label: "আমার রিপোর্ট", Icon: ClipboardList },
    { id: "more", label: "আরও", Icon: LayoutGrid },
  ];
  // Secondary tools grouped for scannability. Groups preserve first-appearance order.
  const secondaryTabs = [
    { id: "profile", label: "প্রোফাইল ও পরিচিতি", icon: "👤", Icon: UserRound, desc: "ঐচ্ছিক পরিচিতি ও পছন্দ; অ্যাকাউন্ট বাধ্যতামূলক নয়", group: "ব্যক্তিগত তথ্য" },
    { id: "calendar", label: "মৌসুম ও আবহাওয়া", icon: "📅", Icon: CalendarDays, desc: "ফসলের সময়, দাম ও রোগের ঝুঁকি", group: "পরিকল্পনা ও ঝুঁকি" },
    { id: "risk", label: "ঝুঁকি রাডার", icon: "⚠️", Icon: Radar, desc: "আপনার এলাকার ঝুঁকি প্রোফাইল", group: "পরিকল্পনা ও ঝুঁকি" },
    { id: "prevent", label: "প্রতিরোধ পরিকল্পনা", icon: "🛡️", Icon: ShieldCheck, desc: "রোগ হওয়ার আগেই পরিকল্পনা করুন", group: "পরিকল্পনা ও ঝুঁকি" },
    { id: "pesticide", label: "নিরাপদ বালাইনাশক", icon: "💊", Icon: Pill, desc: "নিবন্ধিত পণ্য ও নিরাপত্তা", group: "শনাক্তকরণ ও নিরাপদ প্রয়োগ" },
    { id: "identification", label: "চিত্র ও মাঠ শনাক্তকরণ", icon: "🧭", Icon: Compass, desc: "ছবি দেখে শিখুন, OSM মানচিত্রে ক্ষেত চিহ্নিত করুন", group: "শনাক্তকরণ ও নিরাপদ প্রয়োগ" },
    { id: "settings", label: "সেটিংস", icon: "⚙️", Icon: Settings, desc: "লেখার আকার, থিম ও অ্যাপ সেটিংস", group: "সেটিংস" },
  ];
  const toolGroups = secondaryTabs.reduce((acc, t) => {
    let g = acc.find((x) => x.label === t.group);
    if (!g) {
      g = { label: t.group, tools: [] };
      acc.push(g);
    }
    g.tools.push(t);
    return acc;
  }, []);
  const navigateFromJourney = (journeyId) => {
    const destination = { detect: "diagnose", treat: "prevent", monitor: "case-management", learn: "learn" }[journeyId] || "home";
    setDrawerOpen(false);
    setActiveTab(destination);
  };
  const feedbackContext =
    activeTab === "risk"
      ? "Risk Radar"
      : activeTab === "diagnose"
      ? step === 2
        ? "Diagnosis Report"
        : "Diagnosis Form"
      : activeTab === "calendar"
        ? "Crop Calendar"
        : activeTab === "library" || activeTab === "history"
          ? "Information Library"
          : activeTab === "pesticide"
            ? "Pesticide Guide"
            : activeTab === "learn"
              ? "Learn"
              : "Home";
  const feedbackSummary =
    activeTab === "diagnose" && result
      ? `${form.crop || "Unknown crop"} | ${form.district || locationName || "Unknown district"} | ${(result.bn || result.en || "").slice(0, 160)}`
      : activeTab === "calendar"
        ? "Crop Calendar with weather & price data"
        : activeTab === "library"
          ? "Saved diagnosis reports"
          : activeTab === "learn"
            ? "Learn section: Protocol, games & resources"
            : "General app feedback";

  // Drawer a11y: Esc closes it; body scroll locks while it is open.
  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e) => {
      if (e.key === "Escape") setDrawerOpen(false);
    };
    window.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [drawerOpen]);

  return (
    <div style={{ minHeight: "100svh", background: C.bg, width: "100%", display: "flex", flexDirection: "column" }}>
      {/* Onboarding */}
      {showOnboarding && <OnboardingFlow onComplete={handleOnboardingComplete} C={C} />}
      {!showOnboarding && (
        <>
          {/* ══ HEADER ══════════════════════════════════════════════════════════ */}
          <a href="#main-content" className="skip-to-content">
            মূল বিষয়বস্তুতে যান
          </a>
          <div
            style={{
              background: C.bgHeader,
              padding: isGameTab ? "8px 16px" : "10px 16px",
              position: "sticky",
              top: 0,
              zIndex: 100,
              boxShadow: C.shadow,
              borderBottom: `1px solid ${C.border}`,
            }}
          >
            <div
              style={{
                maxWidth: 1280,
                width: "100%",
                margin: "0 auto",
                display: "flex",
                alignItems: "center",
                gap: 10,
              }}
            >
              {/* Drawer trigger — Home & every secondary tool live in the drawer */}
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                aria-label="মেনু খুলুন"
                aria-expanded={drawerOpen}
                title="মেনু"
                style={{
                  flexShrink: 0,
                  width: 40,
                  height: 40,
                  borderRadius: 10,
                  border: "none",
                  cursor: "pointer",
                  padding: 0,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  background: "transparent",
                  color: C.text,
                  transition: "background .2s",
                }}
                onMouseEnter={(e) => (e.currentTarget.style.background = C.bgMuted)}
                onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
              >
                <Menu size={22} strokeWidth={2} />
              </button>
              {/* Home icon button — quick navigate to home */}
              <button
                onClick={() => setActiveTab("home")}
                aria-label="Home"
                style={{
                  flexShrink: 0,
                  width: 36,
                  height: 36,
                  borderRadius: 10,
                  overflow: "hidden",
                  border: "none",
                  cursor: "pointer",
                  padding: 0,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  background: activeTab !== "home" ? C.bgMuted : "transparent",
                  transition: "background .2s",
                }}
                title="হোম"
              >
                <img
                  src="/cabi-logo.png"
                  alt="CABI"
                  style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: 10 }}
                />
              </button>
              <div
                className="has-tip below"
                data-tip="Plant Detective · CABI Plantwise · বাংলাদেশ"
                style={{
                  flex: 1,
                  minWidth: 0,
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  whiteSpace: "nowrap",
                }}
              >
                <div
                  className="ud-headline has-tip below"
                  data-tip="উদ্ভিদ গোয়েন্দা — CABI Plantwise প্রোটোকলে ফসলের রোগ নির্ণয়"
                  style={{
                    color: C.primary,
                    fontWeight: 800,
                    fontSize: isGameTab ? 15 : 17,
                    letterSpacing: -0.5,
                    lineHeight: 1.2,
                    flexShrink: 0,
                  }}
                >
                  উদ্ভিদ গোয়েন্দা
                </div>
                {!isGameTab && (
                  <span
                    className="hd-sub"
                    style={{
                      color: C.textMuted,
                      fontSize: 10.5,
                      letterSpacing: 0.2,
                      fontWeight: 500,
                      minWidth: 0,
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                  >
                    Plant Detective · CABI Plantwise
                  </span>
                )}
              </div>
              {/* Dark mode toggle */}
              <button
                onClick={() => setDarkMode((d) => !d)}
                aria-label={darkMode ? "Switch to light mode" : "Switch to dark mode"}
                style={{
                  flexShrink: 0,
                  width: 36,
                  height: 36,
                  borderRadius: 10,
                  border: `1px solid ${C.border}`,
                  background: C.bgMuted,
                  cursor: "pointer",
                  fontSize: 16,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {darkMode ? "☀️" : "🌙"}
              </button>
              {/* Global sync status indicator (Accessibility §8: sync pending indicator) */}
              <SyncStatusChip C={C} />
              {/* System information lives in the drawer footer; Home lives in the drawer. */}
              {step === 2 && result && (
                <button
                  onClick={reset}
                  aria-label="New diagnosis"
                  style={{
                    flexShrink: 0,
                    background: C.bgMuted,
                    border: `1px solid ${C.border}`,
                    borderRadius: 10,
                    color: C.text,
                    padding: "6px 10px",
                    cursor: "pointer",
                    fontSize: 12,
                    fontWeight: 600,
                  }}
                >
                  🔁 নতুন
                </button>
              )}
            </div>
          </div>

          {/* ══ CONTENT ═════════════════════════════════════════════════════════ */}
          <div
            id="main-content"
            role="tabpanel"
            className="main-content"
            style={{
              flex: 1,
              padding: activeTab === "game" ? "10px 12px" : "14px",
              overflowY: activeTab === "game" ? "hidden" : "auto",
              overflowX: "hidden",
            }}
          >
            <div className="app-container" style={{ maxWidth: isDesktop ? 1280 : 1040, margin: "0 auto", width: "100%" }}>
              {/* Global offline state (plan §4 obj. 6 / §9) — shown on every tab */}
              <OfflineBanner C={C} />
              {activeTab !== "home" && activeTab !== "today" && (
                <JourneyProgress C={C} activeTab={activeTab} onNavigate={navigateFromJourney} />
              )}
              {/* ── HOME tab — daily decisions, market prices & seasonal risk.
                  (The old separate "today" tab was merged here so farmers
                  see one clear home page instead of two similar ones.) ── */}
              {(activeTab === "home" || activeTab === "today") && (
                <SixPillarHomeDashboard
                  C={C}
                  coords={coords}
                  locationName={locationName}
                  form={form}
                  history={history}
                  caseTick={caseTick}
                  onPillar={(p) => handlePillarNavigation(p)}
                  onDiagnose={() => setActiveTab("diagnose")}
                  onOpenCase={(id) => {
                    setCaseSeed(null);
                    setCaseViewId(id);
                    setActiveTab("case-management");
                  }}
                  onOpenLearn={() => setActiveTab("learn")}
                />
              )}

              {/* ── PROFILE tab — local profile + optional Google account consent ── */}
              {activeTab === "profile" && (
                <Suspense fallback={<div role="status" style={{ padding: 24, color: C.textMuted }}>প্রোফাইল লোড হচ্ছে…</div>}>
                  <ProfileTab C={C} onOpenCases={() => setActiveTab("case-management")} />
                </Suspense>
              )}

              {/* ── MY REPORTS — saved cases, monitoring, evaluation and learning ── */}
              {activeTab === "case-management" && (
                <div style={{ animation: "fadeIn .3s ease" }}>
                  <Suspense fallback={<div role="status" style={{ padding: 24, color: C.textMuted }}>আমার রিপোর্ট লোড হচ্ছে…</div>}>
                    <CaseManager
                    C={C}
                    seedCase={caseSeed}
                    openCaseId={caseViewId}
                    diagnosisHistory={history}
                    onCaseCreated={() => {
                      setCaseSeed(null);
                      refreshCaseData();
                    }}
                    onInsightAdded={() => refreshCaseData()}
                    />
                  </Suspense>
                </div>
              )}

              {/* ── PREVENT tab — preventive crop-health management (Pillar 3) ── */}
              {activeTab === "risk" && (
                <div style={{ animation: "fadeIn .3s ease" }}>
                  <RiskProfileWorkspace
                    C={C}
                    key={visitorId || "this-device"}
                    profileKey={visitorId || "this-device"}
                    defaultDistrict={form.district || locationName || ""}
                    defaultCrop={form.crop || ""}
                  />
                </div>
              )}

              {activeTab === "prevent" && (
                <div style={{ animation: "fadeIn .3s ease" }}>
                  <PreventionPlan
                    C={C}
                    crop={form.crop}
                    district={form.district || locationName}
                    weatherRisk={
                      weather && weather.main
                        ? `বর্তমান আবহাওয়া: ${Math.round(weather.main.temp)}°C, আর্দ্রতা ${weather.main.humidity}% — ছত্রাক রোগের ঝুঁকি বাড়ে যদি আর্দ্রতা ৮০%+ ও তাপমাত্রা ২০-৩০°C হয়।`
                        : null
                    }
                    onOpenProtection={() => setActiveTab("pesticide")}
                    profileKey={visitorId || "this-device"}
                  />
                </div>
              )}

              {/* ── IDENTIFICATION — Bangla-first visual trainer + OSM field geofence ── */}
              {activeTab === "identification" && <IdentificationWorkspace C={C} />}

              {/* ── CALENDAR tab (Crop Calendar + Weather + Price) ──────────── */}
              {activeTab === "calendar" && (
                <div style={{ display: "flex", flexDirection: "column", gap: 12, animation: "fadeIn .3s ease" }}>
                  <CropCalendarDashboard C={C} weather={weather} coords={coords} locationName={locationName} />
                  {/* Outbreak List */}
                  <div
                    style={{
                      background: C.bgCard,
                      borderRadius: 18,
                      padding: 18,
                      border: `1px solid ${C.border}`,
                      boxShadow: C.shadow,
                    }}
                  >
                    <div style={{ fontWeight: 800, fontSize: 16, color: C.primaryDark, marginBottom: 8 }}>
                      🚨 রোগ প্রাদুর্ভাব
                    </div>
                    <OutbreakList C={C} district={form.district || locationName} postJson={postJson} />
                  </div>
                </div>
              )}

              {/* ── LEARN hub — single page with 4 pillars (protocol, science,
                  videos, games). Old separate "guide" and "game" tabs were
                  merged here so learning lives in one place. ─────────────── */}
              {(activeTab === "learn" || activeTab === "guide" || activeTab === "game") && (
                <UnifiedLearnResourceHub initialPillar="learning" setActiveTab={setActiveTab} C={C} />
              )}

              {/* Copilot is now a floating FAB — see CopilotFAB component below */}

              {/* ── DIAGNOSE ─────────────────────────────────────────────── */}
              {activeTab === "diagnose" && (
                <div>
                  <section style={{ background: C.bgCard, border: `1px solid ${C.border}`, borderRadius: 18, padding: 14, marginBottom: 14 }}>
                    <div style={{ fontSize: 17, fontWeight: 850, color: C.primaryDark, marginBottom: 4 }}>৬ ধাপে ফসলের সমস্যা নির্ণয়</div>
                    <p style={{ fontSize: 12, color: C.textMuted, lineHeight: 1.6, marginBottom: 10 }}>ফসল → গাছের অংশ → লক্ষণ → মাঠ পর্যবেক্ষণ → ছবি → ফলাফল। প্রতিটি ধাপ একই মূল নির্ণয় প্রবাহের অংশ; আলাদা পপ-আপের প্রয়োজন নেই।</p>
                    <Suspense fallback={<div role="status" style={{ padding: 16, color: C.textMuted }}>নির্ণয় ফর্ম লোড হচ্ছে…</div>}>
                      <StructuredIntakeWizard
                      C={C}
                      onCaseCreated={(caseId) => {
                        setCaseViewId(caseId || null);
                        refreshCaseData();
                      }}
                      coords={coords}
                      locationName={locationName}
                      locationSource={locationSource}
                      />
                    </Suspense>
                  </section>
                  <details style={{ background: C.bgCard, border: `1px solid ${C.border}`, borderRadius: 16, padding: 12, marginBottom: 14 }}>
                    <summary style={{ cursor: "pointer", fontWeight: 800, fontSize: 13, color: C.primary }}>বিকল্প: AI ছবি-ভিত্তিক নির্ণয় ও পুরনো রিপোর্ট</summary>
                  <WeatherBar
                    weather={weather}
                    weatherLoading={weatherLoading}
                    locationName={locationName}
                    locationSource={locationSource}
                    onRefresh={refreshWeather}
                  />
                  <SprayingWidget weather={weather} weatherLoading={weatherLoading} />
                  <DiagnosisHistory
                    history={history}
                    onLoad={(h) => setForm((f) => ({ ...f, crop: h.crop || "", district: h.district || "" }))}
                  />

                  {step === 1 && (
                    <div>
                      {/* Leaf Frame Info Box with integrated image picker */}
                      <div
                        className="ud-editorial-shadow"
                        style={{
                          background: C.bgCard,
                          borderRadius: 28,
                          padding: 18,
                          marginBottom: 12,
                          border: `1px solid ${C.border}`,
                          overflow: "hidden",
                        }}
                      >
                        <div
                          style={{
                            display: "grid",
                            gridTemplateColumns: "repeat(auto-fit,minmax(260px,1fr))",
                            gap: 18,
                            alignItems: "stretch",
                          }}
                        >
                          {/* Left: Leaf frame + image picker */}
                          <div
                            style={{
                              minHeight: 280,
                              borderRadius: 26,
                              background: "linear-gradient(135deg,#d2e9d0,#f5fbf6)",
                              position: "relative",
                              overflow: "hidden",
                              display: "flex",
                              flexDirection: "column",
                            }}
                          >
                            <div
                              style={{
                                position: "absolute",
                                inset: 18,
                                border: `2px solid ${C.primary}55`,
                                borderRadius: 20,
                                pointerEvents: "none",
                              }}
                            >
                              <div
                                style={{
                                  position: "absolute",
                                  left: 12,
                                  top: 12,
                                  width: 28,
                                  height: 28,
                                  borderTop: `3px solid ${C.primary}`,
                                  borderLeft: `3px solid ${C.primary}`,
                                }}
                              />
                              <div
                                style={{
                                  position: "absolute",
                                  right: 12,
                                  top: 12,
                                  width: 28,
                                  height: 28,
                                  borderTop: `3px solid ${C.primary}`,
                                  borderRight: `3px solid ${C.primary}`,
                                }}
                              />
                              <div
                                style={{
                                  position: "absolute",
                                  left: 12,
                                  bottom: 12,
                                  width: 28,
                                  height: 28,
                                  borderBottom: `3px solid ${C.primary}`,
                                  borderLeft: `3px solid ${C.primary}`,
                                }}
                              />
                              <div
                                style={{
                                  position: "absolute",
                                  right: 12,
                                  bottom: 12,
                                  width: 28,
                                  height: 28,
                                  borderBottom: `3px solid ${C.primary}`,
                                  borderRight: `3px solid ${C.primary}`,
                                }}
                              />
                              <div
                                style={{
                                  position: "absolute",
                                  left: 18,
                                  right: 18,
                                  height: 2,
                                  background: "#9bf7a8",
                                  top: "22%",
                                  boxShadow: "0 0 18px rgba(26,122,58,0.55)",
                                  animation: images.length === 0 ? "scan 3.2s linear infinite" : "none",
                                  opacity: images.length === 0 ? 1 : 0,
                                }}
                              />
                            </div>
                            {/* Main image area */}
                            <div
                              style={{
                                flex: 1,
                                position: "relative",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                minHeight: 160,
                              }}
                            >
                              {images.length > 0 ? (
                                <img
                                  src={images[0].url}
                                  alt="preview"
                                  style={{
                                    position: "absolute",
                                    inset: 0,
                                    width: "100%",
                                    height: "100%",
                                    objectFit: "cover",
                                    borderRadius: "26px 26px 0 0",
                                  }}
                                />
                              ) : (
                                <div
                                  style={{
                                    display: "flex",
                                    flexDirection: "column",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    gap: 8,
                                    zIndex: 1,
                                  }}
                                >
                                  <div style={{ fontSize: 62 }}>
                                    {(PLANT_PARTS.find((p) => p.id === form.plantPart) || PLANT_PARTS[0]).emoji}
                                  </div>
                                  <div
                                    style={{
                                      display: "flex",
                                      gap: 6,
                                      flexWrap: "wrap",
                                      justifyContent: "center",
                                      marginTop: 8,
                                      maxWidth: 340,
                                    }}
                                  >
                                    {PLANT_PARTS.map((p) => (
                                      <button
                                        key={p.id}
                                        onClick={() => setForm((f) => ({ ...f, plantPart: p.id }))}
                                        style={{
                                          padding: "5px 11px",
                                          borderRadius: 999,
                                          border: `1px solid ${form.plantPart === p.id ? C.primary : C.border}`,
                                          background: form.plantPart === p.id ? C.primary : C.bgCard,
                                          color: form.plantPart === p.id ? "#fff" : C.textMuted,
                                          fontSize: 11.5,
                                          fontWeight: 700,
                                          cursor: "pointer",
                                        }}
                                      >
                                        {p.emoji} {p.bn}
                                      </button>
                                    ))}
                                  </div>
                                  <div
                                    className="ud-headline"
                                    style={{ fontWeight: 800, fontSize: 22, color: C.primaryDark }}
                                  >
                                    {(PLANT_PARTS.find((p) => p.id === form.plantPart) || PLANT_PARTS[0]).hint}
                                  </div>
                                  <div style={{ fontSize: 12, color: C.textMuted }}>
                                    ভালো আলো থাকলে ফল বেশি নির্ভুল হয়
                                  </div>
                                </div>
                              )}
                              {images.length > 0 && (
                                <div
                                  style={{
                                    position: "absolute",
                                    top: 14,
                                    right: 14,
                                    padding: "5px 10px",
                                    borderRadius: 999,
                                    background: "rgba(0,96,40,0.88)",
                                    color: "#fff",
                                    fontSize: 10,
                                    fontWeight: 800,
                                    zIndex: 2,
                                  }}
                                >
                                  {images.length}টি ছবি
                                </div>
                              )}
                            </div>
                            {/* Thumbnail strip + upload controls INSIDE leaf frame */}
                            <div
                              style={{
                                padding: "8px 10px",
                                display: "flex",
                                alignItems: "center",
                                gap: 6,
                                background: "rgba(255,255,255,0.7)",
                                backdropFilter: "blur(6px)",
                                borderRadius: "0 0 26px 26px",
                              }}
                            >
                              <input
                                ref={fileRef}
                                type="file"
                                accept="image/*"
                                onChange={handleImage}
                                style={{ display: "none" }}
                              />
                              <input
                                ref={galleryRef}
                                type="file"
                                accept="image/*"
                                onChange={handleImage}
                                style={{ display: "none" }}
                              />
                              <input
                                ref={cameraRef}
                                type="file"
                                accept="image/*"
                                capture="environment"
                                onChange={handleImage}
                                style={{ display: "none" }}
                              />
                              {images.length === 0 ? (
                                <>
                                  <button
                                    onClick={() => cameraRef.current?.click()}
                                    style={{
                                      flex: 1,
                                      padding: "8px 6px",
                                      borderRadius: 12,
                                      border: "none",
                                      background: `linear-gradient(135deg,${C.primary},${C.primaryLight})`,
                                      color: "#fff",
                                      cursor: "pointer",
                                      fontWeight: 700,
                                      fontSize: 12,
                                      display: "flex",
                                      alignItems: "center",
                                      justifyContent: "center",
                                      gap: 4,
                                    }}
                                  >
                                    📸 ক্যামেরা
                                  </button>
                                  <button
                                    onClick={() => galleryRef.current?.click()}
                                    style={{
                                      flex: 1,
                                      padding: "8px 6px",
                                      borderRadius: 12,
                                      border: `1px solid ${C.border}`,
                                      background: "rgba(255,255,255,0.8)",
                                      color: C.primaryDark,
                                      cursor: "pointer",
                                      fontWeight: 700,
                                      fontSize: 12,
                                      display: "flex",
                                      alignItems: "center",
                                      justifyContent: "center",
                                      gap: 4,
                                    }}
                                  >
                                    🖼️ গ্যালারি
                                  </button>
                                </>
                              ) : (
                                <>
                                  {images.map((img, idx) => (
                                    <div key={idx} style={{ position: "relative", flexShrink: 0 }}>
                                      <img
                                        src={img.url}
                                        alt={img.label}
                                        style={{
                                          width: 40,
                                          height: 40,
                                          objectFit: "cover",
                                          borderRadius: 8,
                                          border: `2px solid ${idx === 0 ? C.primary : C.border}`,
                                        }}
                                      />
                                      <button
                                        onClick={() => removeImage(idx)}
                                        style={{
                                          position: "absolute",
                                          top: -3,
                                          right: -3,
                                          width: 14,
                                          height: 14,
                                          borderRadius: "50%",
                                          background: C.danger,
                                          color: "#fff",
                                          border: "none",
                                          cursor: "pointer",
                                          fontSize: 8,
                                          display: "flex",
                                          alignItems: "center",
                                          justifyContent: "center",
                                          lineHeight: 1,
                                        }}
                                      >
                                        ✕
                                      </button>
                                    </div>
                                  ))}
                                  {images.length < 4 && (
                                    <button
                                      onClick={() => galleryRef.current?.click()}
                                      style={{
                                        width: 40,
                                        height: 40,
                                        borderRadius: 8,
                                        border: `2px dashed ${C.primary}`,
                                        background: "rgba(255,255,255,0.5)",
                                        color: C.primary,
                                        cursor: "pointer",
                                        fontSize: 18,
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        flexShrink: 0,
                                      }}
                                    >
                                      +
                                    </button>
                                  )}
                                </>
                              )}
                            </div>
                          </div>
                          {/* Right: Info text + quick stats */}
                          <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", gap: 10 }}>
                            <div
                              style={{
                                fontSize: 11,
                                color: C.primary,
                                fontWeight: 700,
                                letterSpacing: 0.5,
                                textTransform: "uppercase",
                              }}
                            >
                              নতুন নির্ণয়
                            </div>
                            <div
                              className="ud-headline"
                              style={{ fontWeight: 800, fontSize: 28, color: C.primaryDark, lineHeight: 1.08 }}
                            >
                              পাতার ছবি দিন, বাকি তথ্য সহজে পূরণ করুন
                            </div>
                            <div style={{ fontSize: 13, color: C.textMuted, lineHeight: 1.75 }}>
                              ফসল, জেলা, মৌসুম, লক্ষণ আর ছবি একসাথে দিলে ফল বেশি ভালো আসে। ছবি থাকলে সিস্টেম নিজে ফসল
                              ধরারও চেষ্টা করবে.
                            </div>
                            {images.length > 0 && (
                              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                                <span
                                  style={{
                                    fontSize: 11,
                                    background: C.bgSuccess,
                                    padding: "4px 9px",
                                    borderRadius: 8,
                                    color: C.success,
                                    fontWeight: 700,
                                  }}
                                >
                                  ✅ {images.length}টি ছবি যুক্ত
                                </span>
                                {analysingCrop && (
                                  <span
                                    style={{
                                      fontSize: 11,
                                      background: C.bgInfo,
                                      padding: "4px 9px",
                                      borderRadius: 8,
                                      color: C.blue,
                                    }}
                                  >
                                    🔍 ফসল চিনে দেখছে...
                                  </span>
                                )}
                              </div>
                            )}
                            {form.crop && (
                              <div
                                style={{
                                  fontSize: 11,
                                  background: C.bgMuted,
                                  padding: "4px 9px",
                                  borderRadius: 8,
                                  color: C.textMuted,
                                  alignSelf: "flex-start",
                                }}
                              >
                                🌱 {form.crop}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                      {/* ── On-device ViT suggestions (Phase 1, read-only) ─────── */}
                      <VitSuggestions
                        imageDataUrl={images[0]?.url || null}
                        onApply={applyVitPrediction}
                        onResult={handleVitResult}
                        theme={C}
                        cropHint={form.crop}
                      />
                      {/* crop */}
                      <div
                        style={{
                          background: C.bgCard,
                          borderRadius: 16,
                          padding: 14,
                          marginBottom: 10,
                          border: `1px solid ${C.border}`,
                          boxShadow: C.shadow,
                        }}
                      >
                        <div style={{ fontWeight: 700, fontSize: 13, color: C.text, marginBottom: 10 }}>
                          🌱 ফসল নির্বাচন *
                        </div>
                        {!form.crop && !showMoreCrops && (
                          <QuickCropRow onSelect={handleCropQuickSelect} selected={form.crop} />
                        )}
                        {form.crop && !showMoreCrops && (
                          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                            <div
                              style={{
                                background: C.bgSuccess,
                                border: `1.5px solid ${C.primary}`,
                                borderRadius: 12,
                                padding: "8px 14px",
                                color: C.primaryDark,
                                fontWeight: 700,
                                fontSize: 13,
                                flex: 1,
                              }}
                            >
                              ✅ {form.crop}
                            </div>
                            <button
                              onClick={() => {
                                setForm((f) => ({ ...f, crop: "" }));
                                setShowMoreCrops(false);
                              }}
                              style={{
                                background: C.bgDanger,
                                border: `1px solid ${C.borderDanger}`,
                                borderRadius: 10,
                                color: C.danger,
                                padding: "7px 12px",
                                cursor: "pointer",
                                fontSize: 12,
                                fontWeight: 600,
                              }}
                            >
                              পরিবর্তন
                            </button>
                          </div>
                        )}
                        {showMoreCrops && (
                          <div>
                            <button
                              onClick={() => setShowMoreCrops(false)}
                              style={{
                                background: "none",
                                border: "none",
                                color: C.primary,
                                cursor: "pointer",
                                fontSize: 13,
                                marginBottom: 8,
                                fontWeight: 600,
                              }}
                            >
                              ← ফিরুন
                            </button>
                            <input
                              type="text"
                              value={cropSearch}
                              onChange={(e) => setCropSearch(e.target.value)}
                              placeholder="🔍 ফসল খুঁজুন (২০৫টি)"
                              style={{
                                width: "100%",
                                padding: "9px 12px",
                                borderRadius: 10,
                                border: `1px solid ${C.border}`,
                                fontSize: 13,
                                marginBottom: 10,
                                background: C.bgCard,
                                color: C.text,
                                boxSizing: "border-box",
                              }}
                            />
                            {cropSearch.trim()
                              ? CROP_FLAT.filter((c) =>
                                  c.toLowerCase().includes(cropSearch.trim().toLowerCase()),
                                )
                                    .slice(0, 60)
                                    .map((crop) => (
                                      <div
                                        key={crop}
                                        onClick={() => {
                                          handleCropQuickSelect(crop);
                                          setCropSearch("");
                                        }}
                                        style={{
                                          padding: "9px 12px",
                                          cursor: "pointer",
                                          fontSize: 12.5,
                                          color: C.text,
                                          borderRadius: 8,
                                          background: C.bgCard,
                                          border: `1px solid ${C.border}`,
                                          marginBottom: 5,
                                        }}
                                      >
                                        {crop}
                                      </div>
                                    ))
                              : Object.keys(CROPS).map((group) => (
                              <div key={group} style={{ marginBottom: 7 }}>
                                <button
                                  onClick={() => setExpandedGroup(expandedGroup === group ? null : group)}
                                  style={{
                                    width: "100%",
                                    background: expandedGroup === group ? C.bgSuccess : C.bgMuted,
                                    border: `1px solid ${expandedGroup === group ? C.primary : C.border}`,
                                    borderRadius: 10,
                                    padding: "8px 12px",
                                    color: C.text,
                                    cursor: "pointer",
                                    textAlign: "left",
                                    fontSize: 12,
                                    fontWeight: 600,
                                  }}
                                >
                                  {group} {expandedGroup === group ? "▲" : "▼"}
                                </button>
                                {expandedGroup === group && (
                                  <div
                                    style={{
                                      background: C.bgCard,
                                      border: `1px solid ${C.border}`,
                                      borderTop: "none",
                                      borderRadius: "0 0 10px 10px",
                                      padding: 7,
                                      maxHeight: 190,
                                      overflowY: "auto",
                                    }}
                                  >
                                    {CROPS[group].map((crop) => (
                                      <div
                                        key={crop}
                                        onClick={() => {
                                          handleCropQuickSelect(crop);
                                          setExpandedGroup(null);
                                        }}
                                        style={{
                                          padding: "6px 10px",
                                          cursor: "pointer",
                                          fontSize: 12,
                                          color: C.text,
                                          borderRadius: 7,
                                        }}
                                        onMouseEnter={(e) => (e.currentTarget.style.background = C.bgSuccess)}
                                        onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
                                      >
                                        {crop}
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Diagnosis Mode Toggle */}
                        <div style={{ marginTop: 16, paddingTop: 12, borderTop: `1px solid ${C.border}` }}>
                          <div style={{ fontWeight: 600, fontSize: 13, color: C.text, marginBottom: 8 }}>নিদান মোড</div>
                          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                              <label style={{ cursor: "pointer", userSelect: "none" }}>
                                <input
                                  type="radio"
                                  name="diagnosisMode"
                                  value="online"
                                  checked={diagnosisMode === "online"}
                                  onChange={(e) => setDiagnosisMode(e.target.value)}
                                  style={{ margin: 0, width: 16, height: 16 }}
                                />
                                <span style={{ fontSize: 11, color: C.text }}>Online (AI-based)</span>
                              </label>
                              <div style={{ width: 1 }}></div>
                              <label style={{ cursor: "pointer", userSelect: "none" }}>
                                <input
                                  type="radio"
                                  name="diagnosisMode"
                                  value="offline"
                                  checked={diagnosisMode === "offline"}
                                  onChange={(e) => setDiagnosisMode(e.target.value)}
                                  style={{ margin: 0, width: 16, height: 16 }}
                                />
                                <span style={{ fontSize: 11, color: C.text }}>Offline (Rule-based)</span>
                              </label>
                            </div>
                          </div>
                        </div>

                        {/* Voice diagnosis — speak symptoms in Bangla */}
                        <VoiceDiagnosis
                          onResult={(text) => {
                            setForm((f) => ({ ...f, symptoms: f.symptoms ? f.symptoms + ", " + text : text }));
                          }}
                          activeCrop={form.crop}
                        />
                      </div>

                      {form.crop &&
                        (() => {
                          const calEntry = CROP_CALENDAR.find(
                            (c) => form.crop?.includes(c.crop) || form.crop?.includes(c.cropEn),
                          );
                          if (!calEntry) return null;
                          const currentMonth = new Date().getMonth() + 1;
                          const activeSeason = calEntry.seasons.find((s) => s.months.includes(currentMonth));
                          if (!activeSeason) return null;
                          return (
                            <div
                              style={{
                                background: C.bgWarning,
                                border: `1px solid ${C.borderWarning}`,
                                borderRadius: 12,
                                padding: "10px 14px",
                                marginBottom: 10,
                                fontSize: 12,
                              }}
                            >
                              <div style={{ fontWeight: 700, color: C.textWarning, marginBottom: 4 }}>
                                📅 বর্তমান মৌসুম: {activeSeason.name} ({activeSeason.nameEn})
                              </div>
                              {activeSeason.riskPeriod && (
                                <div style={{ color: "#b45309", marginBottom: 3 }}>
                                  ⚠️ ঝুঁকির সময়: {activeSeason.riskPeriod}
                                </div>
                              )}
                              {activeSeason.keyDiseases?.length > 0 && (
                                <div style={{ color: C.textWarning }}>
                                  🦠 প্রধান রোগ: {activeSeason.keyDiseases.join(", ")}
                                </div>
                              )}
                              {activeSeason.keyPests?.length > 0 && (
                                <div style={{ color: C.textWarning }}>
                                  🐛 প্রধান পোকা: {activeSeason.keyPests.join(", ")}
                                </div>
                              )}
                            </div>
                          );
                        })()}

                      {/* location/season */}
                      <div
                        style={{
                          background: C.bgCard,
                          borderRadius: 16,
                          padding: 14,
                          marginBottom: 10,
                          border: `1px solid ${C.border}`,
                          boxShadow: C.shadow,
                        }}
                      >
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 10 }}>
                          <div>
                            <label style={labelSt}>
                              📍 জেলা {locationSource && <span style={{ color: C.blue, fontSize: 9 }}>(auto)</span>}
                            </label>
                            <select
                              value={form.district}
                              onChange={(e) => setForm((f) => ({ ...f, district: e.target.value }))}
                              style={selSt}
                            >
                              <option value="">-- জেলা --</option>
                              {DISTRICTS.map((d) => (
                                <option key={d} value={d}>
                                  {d}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label style={labelSt}>🗓️ মৌসুম</label>
                            <select
                              value={form.season}
                              onChange={(e) => setForm((f) => ({ ...f, season: e.target.value }))}
                              style={selSt}
                            >
                              <option value="">-- মৌসুম --</option>
                              {SEASONS.map((s) => (
                                <option key={s} value={s}>
                                  {s}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                        <div>
                          <label style={labelSt}>🌿 বৃদ্ধির পর্যায়</label>
                          <select
                            value={form.growthStage}
                            onChange={(e) => setForm((f) => ({ ...f, growthStage: e.target.value }))}
                            style={selSt}
                          >
                            <option value="">-- পর্যায় --</option>
                            {GROWTH_STAGES.map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      {/* duration */}
                      <div
                        style={{
                          background: C.bgCard,
                          borderRadius: 16,
                          padding: 14,
                          marginBottom: 10,
                          border: `1px solid ${C.border}`,
                          boxShadow: C.shadow,
                        }}
                      >
                        <label style={labelSt}>⏱️ সমস্যার সময়কাল</label>
                        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                          {DURATION_CHIPS.map((chip) => {
                            const a = form.duration === chip.value;
                            return (
                              <button
                                key={chip.label}
                                onClick={() => setForm((f) => ({ ...f, duration: a ? "" : chip.value }))}
                                style={{
                                  ...chipSt,
                                  border: `1px solid ${a ? C.primary : C.border}`,
                                  background: a ? C.bgSuccess : C.bgMuted,
                                  color: a ? C.primaryDark : C.text,
                                  fontWeight: a ? 700 : 400,
                                }}
                              >
                                {chip.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* area */}
                      <div
                        style={{
                          background: C.bgCard,
                          borderRadius: 16,
                          padding: 14,
                          marginBottom: 10,
                          border: `1px solid ${C.border}`,
                          boxShadow: C.shadow,
                        }}
                      >
                        <label style={labelSt}>🗺️ আক্রান্ত এলাকা</label>
                        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                          {AREA_CHIPS.map((chip) => {
                            const a = form.affectedArea === chip.value;
                            return (
                              <button
                                key={chip.label}
                                onClick={() => setForm((f) => ({ ...f, affectedArea: a ? "" : chip.value }))}
                                style={{
                                  ...chipSt,
                                  border: `1px solid ${a ? C.primary : C.border}`,
                                  background: a ? C.bgSuccess : C.bgMuted,
                                  color: a ? C.primaryDark : C.text,
                                  fontWeight: a ? 700 : 400,
                                }}
                              >
                                {chip.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* symptoms */}
                      <div
                        style={{
                          background: C.bgCard,
                          borderRadius: 16,
                          padding: 14,
                          marginBottom: 10,
                          border: `1px solid ${C.border}`,
                          boxShadow: C.shadow,
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            marginBottom: 9,
                          }}
                        >
                          <label style={{ ...labelSt, marginBottom: 0 }}>🩺 লক্ষণ বর্ণনা *</label>
                          {voiceSupported && (
                            <button
                              onClick={isListening ? stopListening : startListening}
                              style={{
                                width: 40,
                                height: 40,
                                borderRadius: "50%",
                                border: `2px solid ${isListening ? C.danger : C.primary}`,
                                background: isListening ? C.bgDanger : C.bgSuccess,
                                cursor: "pointer",
                                fontSize: 17,
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                flexShrink: 0,
                              }}
                            >
                              {isListening ? <span style={{ animation: "pulse 1s infinite" }}>⏹</span> : "🎙️"}
                            </button>
                          )}
                        </div>
                        {Object.entries(SYMPTOM_CHIPS).map(([group, chips]) => (
                          <div key={group} style={{ marginBottom: 9 }}>
                            <div
                              style={{
                                color: C.textMuted,
                                fontSize: 10,
                                fontWeight: 700,
                                marginBottom: 5,
                                textTransform: "uppercase",
                                letterSpacing: 0.5,
                              }}
                            >
                              {group}
                            </div>
                            <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
                              {chips.map((chip) => {
                                const a = form.symptoms.includes(chip.value);
                                return (
                                  <button
                                    key={chip.label}
                                    onClick={() => {
                                      if (a)
                                        setForm((f) => ({
                                          ...f,
                                          symptoms: f.symptoms.replace(chip.value, "").replace(/\n\n+/g, "\n").trim(),
                                        }));
                                      else
                                        setForm((f) => ({
                                          ...f,
                                          symptoms: f.symptoms ? f.symptoms.trimEnd() + "\n" + chip.value : chip.value,
                                        }));
                                    }}
                                    style={{
                                      ...chipSt,
                                      border: `1px solid ${a ? C.primary : C.border}`,
                                      background: a ? C.bgSuccess : C.bgMuted,
                                      color: a ? C.primaryDark : C.textMuted,
                                      fontWeight: a ? 700 : 400,
                                      fontSize: 11,
                                    }}
                                  >
                                    {a ? "✓ " : ""}
                                    {chip.label}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        ))}
                        {form.crop &&
                          (() => {
                            const cropKey = resolveCropKey(form.crop);
                            if (!cropKey || !CROP_DISEASES[cropKey]) return null;
                            const allSymptoms = [
                              ...new Set(CROP_DISEASES[cropKey].diseases.flatMap((d) => d.symptoms)),
                            ];
                            const existingValues = new Set(
                              Object.values(SYMPTOM_CHIPS)
                                .flat()
                                .map((c) => c.value),
                            );
                            const cropSpecific = allSymptoms.filter((s) => !existingValues.has(s));
                            if (cropSpecific.length === 0) return null;
                            return (
                              <div style={{ marginBottom: 9 }}>
                                <div
                                  style={{
                                    color: C.primary,
                                    fontSize: 10,
                                    fontWeight: 700,
                                    marginBottom: 5,
                                    textTransform: "uppercase",
                                    letterSpacing: 0.5,
                                  }}
                                >
                                  🌱 {CROP_DISEASES[cropKey].en || cropKey}-এর নির্দিষ্ট লক্ষণ
                                </div>
                                <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
                                  {cropSpecific.slice(0, 8).map((sym, i) => {
                                    const a = form.symptoms.includes(sym);
                                    return (
                                      <button
                                        key={i}
                                        onClick={() => {
                                          if (a)
                                            setForm((f) => ({
                                              ...f,
                                              symptoms: f.symptoms.replace(sym, "").replace(/\n\n+/g, "\n").trim(),
                                            }));
                                          else
                                            setForm((f) => ({
                                              ...f,
                                              symptoms: f.symptoms ? f.symptoms.trimEnd() + "\n" + sym : sym,
                                            }));
                                        }}
                                        style={{
                                          ...chipSt,
                                          border: `1px solid ${a ? C.primary : C.border}`,
                                          background: a ? C.bgSuccess : C.bgMuted,
                                          color: a ? C.primaryDark : C.textMuted,
                                          fontWeight: a ? 700 : 400,
                                          fontSize: 11,
                                        }}
                                      >
                                        {a ? "✓ " : ""}
                                        {sym}
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            );
                          })()}
                        <textarea
                          value={form.symptoms}
                          onChange={(e) => setForm((f) => ({ ...f, symptoms: e.target.value }))}
                          placeholder="বিস্তারিত লিখুন বা উপরে ট্যাপ করুন..."
                          rows={3}
                          aria-label="Symptoms description"
                          style={{
                            width: "100%",
                            background: C.bgMuted,
                            border: `1px solid ${isListening ? C.danger : C.border}`,
                            borderRadius: 10,
                            color: C.text,
                            padding: "9px 12px",
                            fontSize: 13,
                            outline: "none",
                            resize: "vertical",
                            marginTop: 8,
                            boxSizing: "border-box",
                            lineHeight: 1.6,
                          }}
                        />
                      </div>

                      {/* Image picker is now integrated inside the leaf frame info box above */}

                      {error && (
                        <div
                          style={{
                            background: C.bgDanger,
                            border: `1px solid ${C.borderDanger}`,
                            borderRadius: 12,
                            padding: "12px 14px",
                            color: C.danger,
                            marginBottom: 10,
                            fontSize: 13,
                          }}
                        >
                          ⚠️ {error}
                        </div>
                      )}

                      {symptomMatches &&
                        symptomMatches.length > 0 &&
                        (() => {
                          return (
                            <div
                              style={{
                                background: C.bgCard,
                                borderRadius: 16,
                                padding: 14,
                                marginBottom: 10,
                                border: `1px solid ${C.border}`,
                                boxShadow: C.shadow,
                              }}
                            >
                              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                                <span style={{ fontSize: 16 }}>🔬</span>
                                <span style={{ fontWeight: 700, fontSize: 13, color: C.primaryDark }}>
                                  সম্ভাব্য রোগ (প্রাথমিক)
                                </span>
                              </div>
                              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                                {symptomMatches.slice(0, 3).map((m, i) => (
                                  <span
                                    key={i}
                                    style={{
                                      background: i === 0 ? C.bgSuccess : C.bgMuted,
                                      border: `1px solid ${i === 0 ? C.borderSuccess : C.border}`,
                                      borderRadius: 20,
                                      padding: "4px 10px",
                                      fontSize: 11,
                                      fontWeight: i === 0 ? 700 : 500,
                                      color: i === 0 ? C.primaryDark : C.text,
                                    }}
                                  >
                                    {m.disease.nameBn} {Math.round((m.matchRatio || 0) * 100)}%
                                  </span>
                                ))}
                              </div>
                            </div>
                          );
                        })()}

                      <button
                        onClick={handleSubmit}
                        disabled={loading}
                        aria-label="Submit diagnosis"
                        style={{
                          width: "100%",
                          padding: "15px",
                          borderRadius: 14,
                          border: "none",
                          background: loading
                            ? C.border
                            : `linear-gradient(135deg,${C.primaryXDark},${C.primaryLight})`,
                          color: "#fff",
                          fontWeight: 800,
                          fontSize: 15,
                          cursor: loading ? "not-allowed" : "pointer",
                          boxShadow: loading ? "none" : `0 4px 20px ${C.primary}55`,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          gap: 9,
                          transition: "all .2s",
                        }}
                      >
                        {loading ? (
                          <>
                            <span
                              style={{ display: "inline-block", animation: "spin 1s linear infinite", fontSize: 17 }}
                            >
                              ⟳
                            </span>
                            বিশ্লেষণ হচ্ছে...
                          </>
                        ) : (
                          <>
                            <span style={{ fontSize: 18 }}>🔍</span>রোগ নির্ণয় করুন
                          </>
                        )}
                      </button>
                    </div>
                  )}

                  {/* ── RESULT ──────────────────────────────────────────────── */}
                  {step === 2 && result && (
                    <div ref={resultRef} style={{ animation: "slideUp .4s ease" }}>
                      {/* Leaf Frame — image + info + upload */}
                      <div
                        className="ud-editorial-shadow"
                        style={{
                          background: C.bgCard,
                          borderRadius: 28,
                          padding: 18,
                          marginBottom: 12,
                          border: `1px solid ${C.border}`,
                          overflow: "hidden",
                        }}
                      >
                        <div style={{ display: "flex", gap: 16, alignItems: "stretch", flexWrap: "wrap" }}>
                          {/* Left: Leaf frame with image picker */}
                          <div
                            style={{
                              flex: "1 1 220px",
                              maxWidth: 320,
                              minHeight: 260,
                              borderRadius: 22,
                              background: "linear-gradient(135deg,#d2e9d0,#f5fbf6)",
                              position: "relative",
                              overflow: "hidden",
                              display: "flex",
                              flexDirection: "column",
                            }}
                          >
                            {/* Main image */}
                            <div
                              style={{
                                flex: 1,
                                position: "relative",
                                minHeight: 180,
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                              }}
                            >
                              {images.length > 0 ? (
                                <img
                                  src={images[0].url}
                                  alt="diagnosis preview"
                                  style={{
                                    position: "absolute",
                                    inset: 0,
                                    width: "100%",
                                    height: "100%",
                                    objectFit: "cover",
                                  }}
                                />
                              ) : (
                                <div style={{ fontSize: 64 }}>🍃</div>
                              )}
                              <div
                                style={{
                                  position: "absolute",
                                  inset: 14,
                                  border: "2px solid rgba(255,255,255,0.7)",
                                  borderRadius: 18,
                                  pointerEvents: "none",
                                }}
                              />
                              <div
                                style={{
                                  position: "absolute",
                                  top: 14,
                                  right: 14,
                                  padding: "5px 10px",
                                  borderRadius: 999,
                                  background: "rgba(0,96,40,0.88)",
                                  color: "#fff",
                                  fontSize: 10,
                                  fontWeight: 800,
                                }}
                              >
                                বিশ্লেষণ শেষ
                              </div>
                              {/* Structured result badges */}
                              {structuredResult && (
                                <div style={{ position: "absolute", bottom: 14, left: 14, display: "flex", gap: 5 }}>
                                  {structuredResult.severity && (
                                    <span
                                      style={{
                                        padding: "3px 9px",
                                        borderRadius: 999,
                                        background:
                                          structuredResult.severity === "severe" || structuredResult.severity === "high"
                                            ? "rgba(220,38,38,0.9)"
                                            : structuredResult.severity === "moderate" ||
                                                structuredResult.severity === "medium"
                                              ? "rgba(217,119,6,0.9)"
                                              : "rgba(22,163,74,0.9)",
                                        color: "#fff",
                                        fontSize: 9,
                                        fontWeight: 800,
                                      }}
                                    >
                                      {structuredResult.severity}
                                    </span>
                                  )}
                                  {structuredResult.confidence && (
                                    <span
                                      style={{
                                        padding: "3px 9px",
                                        borderRadius: 999,
                                        background: "rgba(0,0,0,0.6)",
                                        color: "#fff",
                                        fontSize: 9,
                                        fontWeight: 700,
                                      }}
                                    >
                                      {structuredResult.confidence}
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>
                            {/* Thumbnail strip + add more inside leaf frame */}
                            <div
                              style={{
                                padding: "8px 10px",
                                display: "flex",
                                alignItems: "center",
                                gap: 6,
                                background: "rgba(255,255,255,0.6)",
                                backdropFilter: "blur(6px)",
                              }}
                            >
                              {images.map((img, idx) => (
                                <div key={idx} style={{ position: "relative", flexShrink: 0 }}>
                                  <img
                                    src={img.url}
                                    alt={img.label}
                                    style={{
                                      width: 40,
                                      height: 40,
                                      objectFit: "cover",
                                      borderRadius: 8,
                                      border: `2px solid ${idx === 0 ? C.primary : C.border}`,
                                      cursor: "pointer",
                                    }}
                                  />
                                  <button
                                    onClick={() => removeImage(idx)}
                                    style={{
                                      position: "absolute",
                                      top: -3,
                                      right: -3,
                                      width: 14,
                                      height: 14,
                                      borderRadius: "50%",
                                      background: C.danger,
                                      color: "#fff",
                                      border: "none",
                                      cursor: "pointer",
                                      fontSize: 8,
                                      display: "flex",
                                      alignItems: "center",
                                      justifyContent: "center",
                                      lineHeight: 1,
                                    }}
                                  >
                                    ✕
                                  </button>
                                </div>
                              ))}
                              {images.length < 4 && (
                                <button
                                  onClick={() => galleryRef.current?.click()}
                                  style={{
                                    width: 40,
                                    height: 40,
                                    borderRadius: 8,
                                    border: `2px dashed ${C.primary}`,
                                    background: "rgba(255,255,255,0.5)",
                                    color: C.primary,
                                    cursor: "pointer",
                                    fontSize: 18,
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    flexShrink: 0,
                                  }}
                                >
                                  +
                                </button>
                              )}
                            </div>
                          </div>
                          {/* Right: Info */}
                          <div
                            style={{
                              flex: "1 1 240px",
                              display: "flex",
                              flexDirection: "column",
                              justifyContent: "center",
                              gap: 6,
                            }}
                          >
                            <div
                              style={{
                                fontSize: 11,
                                color: C.primary,
                                fontWeight: 700,
                                letterSpacing: 0.5,
                                textTransform: "uppercase",
                              }}
                            >
                              নির্ণয় সম্পন্ন
                            </div>
                            <div
                              className="ud-headline"
                              style={{ fontWeight: 800, fontSize: 26, color: C.primaryDark, lineHeight: 1.1 }}
                            >
                              {form.crop?.split("/")[0]?.trim() || "ফসল"} এর জন্য সহজ রিপোর্ট
                            </div>
                            <div style={{ fontSize: 13, color: C.textMuted, lineHeight: 1.7 }}>
                              কোন সমস্যা বেশি মনে হচ্ছে, কী লক্ষণ দেখা গেছে, আর এখন কী করলে ক্ষতি কমবে তা নিচে কার্ড
                              আকারে সাজানো আছে.
                            </div>
                            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 4 }}>
                              {form.district && (
                                <span
                                  style={{
                                    fontSize: 11,
                                    background: C.bgMuted,
                                    padding: "3px 8px",
                                    borderRadius: 8,
                                    color: C.textMuted,
                                  }}
                                >
                                  📍 {form.district?.split("/")[0]?.trim()}
                                </span>
                              )}
                              {weather && (
                                <span
                                  style={{
                                    fontSize: 11,
                                    background: C.bgBlue,
                                    padding: "3px 8px",
                                    borderRadius: 8,
                                    color: "#0369a1",
                                  }}
                                >
                                  🌡️{weather.temp}°C · 💧{weather.humidity}%
                                </span>
                              )}
                              {provider && (
                                <span
                                  style={{
                                    fontSize: 11,
                                    background: C.bgInfo,
                                    padding: "3px 8px",
                                    borderRadius: 8,
                                    color: C.blue,
                                  }}
                                >
                                  🤖 {provider}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                      <div
                        style={{
                          background: C.bgCard,
                          borderRadius: 16,
                          padding: 14,
                          marginBottom: 10,
                          border: `1px solid ${C.border}`,
                          boxShadow: C.shadow,
                        }}
                      >
                        <div
                          style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12, flexWrap: "wrap" }}
                        >
                          <div
                            style={{
                              width: 38,
                              height: 38,
                              borderRadius: 10,
                              background: `linear-gradient(135deg,${C.bgSuccess},${C.badgeSuccess})`,
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              fontSize: 20,
                              flexShrink: 0,
                            }}
                          >
                            📋
                          </div>
                          <div style={{ flex: 1 }}>
                            <div style={{ fontWeight: 800, fontSize: 15, color: C.primaryDark }}>
                              রোগ নির্ণয় প্রতিবেদন
                            </div>
                            <div style={{ fontSize: 11, color: C.textMuted }}>
                              {form.crop?.split("/")[0]?.trim()} ·{" "}
                              {form.district?.split("/")[0]?.trim() || locationName}
                            </div>
                          </div>
                          {provider && (
                            <span
                              style={{
                                background: C.bgInfo,
                                border: "1px solid #bfdbfe",
                                borderRadius: 20,
                                padding: "3px 9px",
                                color: C.blue,
                                fontSize: 10,
                                fontWeight: 700,
                              }}
                            >
                              {provider}
                            </span>
                          )}
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: 7, flexWrap: "wrap" }}>
                          <div style={{ display: "flex", background: C.bgMuted, borderRadius: 20, padding: 3, gap: 2 }}>
                            <button
                              onClick={() => {
                                setShowEnglish(false);
                                stopSpeaking();
                              }}
                              style={{
                                borderRadius: 16,
                                padding: "5px 14px",
                                border: "none",
                                cursor: "pointer",
                                fontSize: 12,
                                fontWeight: 700,
                                background: !showEnglish ? C.primary : "transparent",
                                color: !showEnglish ? "#fff" : C.textMuted,
                                transition: "all .2s",
                              }}
                            >
                              বাংলা
                            </button>
                            <button
                              onClick={() => {
                                setShowEnglish(true);
                                stopSpeaking();
                              }}
                              style={{
                                borderRadius: 16,
                                padding: "5px 14px",
                                border: "none",
                                cursor: "pointer",
                                fontSize: 12,
                                fontWeight: 700,
                                background: showEnglish ? C.primary : "transparent",
                                color: showEnglish ? "#fff" : C.textMuted,
                                transition: "all .2s",
                              }}
                            >
                              English
                            </button>
                          </div>
                          {ttsSupported && (
                            <button
                              onClick={() =>
                                isSpeaking ? stopSpeaking() : speakResult(showEnglish ? result.en : result.bn)
                              }
                              style={{
                                height: 34,
                                minWidth: 0,
                                borderRadius: 17,
                                paddingInline: "12px",
                                border: `1.5px solid ${isSpeaking ? C.warning : C.primary}`,
                                background: isSpeaking ? C.bgWarning : C.bgSuccess,
                                color: isSpeaking ? C.warning : C.primaryDark,
                                cursor: "pointer",
                                fontSize: 12,
                                fontWeight: 700,
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                gap: 5,
                                flexShrink: 0,
                              }}
                            >
                              <span style={{ fontSize: 15 }}>{isSpeaking ? "⏹️" : "🔊"}</span>
                              {isSpeaking ? "বন্ধ করুন" : "শুনুন"}
                            </button>
                          )}
                          {weather && (
                            <span
                              style={{
                                background: C.bgBlue,
                                border: `1px solid ${C.borderBlue}`,
                                borderRadius: 20,
                                padding: "3px 8px",
                                color: C.textBlue,
                                fontSize: 10,
                              }}
                            >
                              🌡️{weather.temp}°C·💧{weather.humidity}%
                            </span>
                          )}
                        </div>
                      </div>

                      {(() => {
                        const text = simplifyFarmerText(showEnglish ? result.en || "" : result.bn || result.en || "");
                        if (!text)
                          return (
                            <div style={{ color: C.textMuted, textAlign: "center", padding: 20 }}>
                              ফলাফল পাওয়া যায়নি।
                            </div>
                          );
                        const highlights = extractResultHighlights(text);
                        const sections = parseIntoSections(text);
                        if (sections.length <= 1 && !sections[0]?.title)
                          return (
                            <div
                              style={{
                                background: C.bgCard,
                                borderRadius: 14,
                                padding: 16,
                                color: C.text,
                                fontSize: 13.5,
                                lineHeight: 1.85,
                                border: `1px solid ${C.border}`,
                                boxShadow: C.shadow,
                              }}
                            >
                              {renderInline(text)}
                            </div>
                          );
                        if (highlights.length > 0) {
                          return (
                            <>
                              <div
                                style={{
                                  display: "grid",
                                  gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))",
                                  gap: 10,
                                  marginBottom: 10,
                                }}
                              >
                                {highlights.map((item) => (
                                  <div
                                    key={item.label}
                                    style={{
                                      background: C.bgCard,
                                      border: `1px solid ${C.border}`,
                                      borderRadius: 14,
                                      padding: 14,
                                      boxShadow: C.shadow,
                                    }}
                                  >
                                    <div style={{ fontSize: 20, marginBottom: 8 }}>{item.icon}</div>
                                    <div style={{ fontSize: 11, color: C.textMuted, marginBottom: 4 }}>
                                      {item.label}
                                    </div>
                                    <div style={{ fontWeight: 700, fontSize: 13, color: C.text, lineHeight: 1.5 }}>
                                      {item.value}
                                    </div>
                                  </div>
                                ))}
                              </div>
                              {sections.map((sec, i) => (
                                <SectionCard key={i} title={sec.title} bodyLines={sec.body} defaultOpen={i < 3} />
                              ))}
                            </>
                          );
                        }
                        return sections.map((sec, i) => (
                          <SectionCard key={i} title={sec.title} bodyLines={sec.body} defaultOpen={i < 3} />
                        ));
                      })()}

                      {/* ─── CABI Reference Images (offline visual enrichment) ──────── */}
                      {referenceImages &&
                        referenceImages.overall &&
                        referenceImages.overall.length > 0 &&
                        (() => {
                          const catColors = {
                            Wilt: { bg: "#fef3c7", fg: "#92400e" },
                            "Leaf spot": { bg: "#fee2e2", fg: "#991b1b" },
                            Mosaic: { bg: "#dbeafe", fg: "#1e40af" },
                            "Yellowing of leaves": { bg: "#fef9c3", fg: "#854d0e" },
                            "Distortion of leaves": { bg: "#f3e8ff", fg: "#6b21a8" },
                            "Little leaf": { bg: "#dcfce7", fg: "#166534" },
                            "Witches' broom": { bg: "#fce7f3", fg: "#9d174d" },
                            Canker: { bg: "#fed7aa", fg: "#9a3412" },
                            Galls: { bg: "#d1fae5", fg: "#065f46" },
                            "Drying/necrosis/blight": { bg: "#fee2e2", fg: "#7f1d1d" },
                          };
                          const confStyle =
                            referenceImages.visualConfidence === "high"
                              ? { bg: "#dcfce7", fg: "#166534" }
                              : referenceImages.visualConfidence === "medium"
                                ? { bg: "#fef9c3", fg: "#854d0e" }
                                : { bg: "#fee2e2", fg: "#991b1b" };
                          return (
                            <div
                              style={{
                                marginTop: 10,
                                background: C.bgCard,
                                borderRadius: 16,
                                padding: 14,
                                border: `1px solid ${C.border}`,
                                boxShadow: C.shadow,
                              }}
                            >
                              <div
                                style={{
                                  display: "flex",
                                  alignItems: "center",
                                  gap: 8,
                                  marginBottom: 8,
                                  flexWrap: "wrap",
                                }}
                              >
                                <div
                                  style={{
                                    width: 32,
                                    height: 32,
                                    borderRadius: 10,
                                    background: `linear-gradient(135deg,${C.bgInfo},${C.borderInfo})`,
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    fontSize: 16,
                                  }}
                                >
                                  📷
                                </div>
                                <div style={{ flex: 1 }}>
                                  <div style={{ fontWeight: 800, fontSize: 14, color: C.primaryDark }}>
                                    CABI রেফারেন্স ইমেজ
                                  </div>
                                  <div style={{ fontSize: 10, color: C.textMuted }}>
                                    CABI Plantwise Field Guide থেকে — সম্পূর্ণ অফলাইনে
                                  </div>
                                </div>
                                <span
                                  style={{
                                    background: confStyle.bg,
                                    color: confStyle.fg,
                                    borderRadius: 999,
                                    padding: "3px 10px",
                                    fontSize: 10,
                                    fontWeight: 700,
                                  }}
                                >
                                  ভিজ্যুয়াল আস্থা: {referenceImages.visualConfidence}
                                </span>
                              </div>
                              <div
                                style={{
                                  display: "grid",
                                  gridTemplateColumns: "repeat(auto-fill,minmax(110px,1fr))",
                                  gap: 8,
                                  marginTop: 8,
                                }}
                              >
                                {referenceImages.overall.slice(0, 12).map((entry, idx) => {
                                  const c = catColors[entry.category] || { bg: "#f1f5f9", fg: "#475569" };
                                  return (
                                    <div
                                      key={`ref-${idx}`}
                                      style={{
                                        border: `1px solid ${C.border}`,
                                        borderRadius: 10,
                                        overflow: "hidden",
                                        background: C.bgCard,
                                      }}
                                    >
                                      <img
                                        src={entry.url}
                                        alt={`CABI page ${entry.page}`}
                                        loading="lazy"
                                        style={{
                                          width: "100%",
                                          height: 90,
                                          objectFit: "cover",
                                          display: "block",
                                          background: C.bgMuted,
                                        }}
                                        onError={(e) => {
                                          e.target.style.display = "none";
                                        }}
                                      />
                                      <div style={{ padding: "4px 6px" }}>
                                        {entry.category && (
                                          <span
                                            style={{
                                              display: "inline-block",
                                              padding: "2px 6px",
                                              borderRadius: 999,
                                              fontSize: 9,
                                              fontWeight: 600,
                                              background: c.bg,
                                              color: c.fg,
                                              marginBottom: 2,
                                            }}
                                          >
                                            {entry.category}
                                          </span>
                                        )}
                                        <div style={{ fontSize: 9, color: C.textMuted }}>📄 পৃষ্ঠা {entry.page}</div>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                              {referenceImages.libraryStats && (
                                <div
                                  style={{
                                    marginTop: 8,
                                    fontSize: 10,
                                    color: C.textMuted,
                                    textAlign: "center",
                                    borderTop: `1px solid ${C.border}`,
                                    paddingTop: 6,
                                  }}
                                >
                                  📚 {referenceImages.libraryStats.totalImages} ইমেজ ·{" "}
                                  {referenceImages.libraryStats.totalPages} পৃষ্ঠা ·{" "}
                                  {referenceImages.libraryStats.totalCategories} ক্যাটেগরি
                                </div>
                              )}
                            </div>
                          );
                        })()}

                      {recommendedProducts.length > 0 && (
                        <ProductRecommendations products={recommendedProducts} crop={form.crop} />
                      )}

                      <SeverityBadge
                        severity={structuredResult?.severity || structuredResult?.severity_level}
                        cause={structuredResult?.cause_type || structuredResult?.biotic_abiotic}
                        affectedArea={form.affectedArea}
                      />

                      <ConfidenceDashboard
                        structuredResult={structuredResult}
                        cropKey={resolveCropKey(form.crop)}
                        weather={weather}
                        symptomMatches={symptomMatches}
                      />

                      <div
                        style={{
                          marginTop: 10,
                          padding: "10px 14px",
                          background: C.bgWarning,
                          border: `1px solid ${C.borderOrange}`,
                          borderRadius: 12,
                          color: C.warning,
                          fontSize: 12,
                        }}
                      >
                        ⚠️ এই রিপোর্ট প্রাথমিক গাইডেন্সের জন্য। চূড়ান্ত সিদ্ধান্তে DAE কর্মকর্তার পরামর্শ নিন।
                      </div>

                      {/* Six-pillar workflow: send this diagnosis into a
                          crop-health case (TREAT → MONITOR → EVALUATE) and
                          jump straight to its prevention plan. */}
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginTop: 10 }}>
                        <button
                          onClick={saveResultToCase}
                          style={{
                            padding: "12px 10px",
                            borderRadius: 12,
                            border: "none",
                            background: `linear-gradient(135deg, ${C.primaryDark}, ${C.primary})`,
                            color: "#fff",
                            fontWeight: 800,
                            fontSize: 12.5,
                            cursor: "pointer",
                          }}
                        >
                          📋 রিপোর্টে সংরক্ষণ করুন
                          <span style={{ display: "block", fontSize: 9, fontWeight: 600, opacity: 0.85, marginTop: 1 }}>
                            MONITOR · ফলো-আপ রাখুন
                          </span>
                        </button>
                        <button
                          onClick={() => setActiveTab("prevent")}
                          style={{
                            padding: "12px 10px",
                            borderRadius: 12,
                            border: `1px solid ${C.border}`,
                            background: C.bgCard,
                            color: C.primary,
                            fontWeight: 800,
                            fontSize: 12.5,
                            cursor: "pointer",
                          }}
                        >
                          🛡️ প্রতিরোধ দেখুন
                          <span style={{ display: "block", fontSize: 9, fontWeight: 600, color: C.textMuted, marginTop: 1 }}>
                            PREVENT · মৌসুমের ঝুঁকি
                          </span>
                        </button>
                      </div>

                      <button
                        onClick={reset}
                        aria-label="Reset form"
                        style={{
                          width: "100%",
                          marginTop: 10,
                          padding: "13px",
                          borderRadius: 14,
                          border: `1px solid ${C.border}`,
                          background: C.bgCard,
                          color: C.text,
                          fontWeight: 600,
                          fontSize: 14,
                          cursor: "pointer",
                          boxShadow: C.shadow,
                        }}
                      >
                        🔁 নতুন রোগ নির্ণয়
                      </button>

                      {/* Follow-up questions — dynamic & context-aware */}
                      <div
                        style={{
                          marginTop: 14,
                          padding: 16,
                          background: C.bgCard,
                          borderRadius: 18,
                          border: `1px solid ${C.border}`,
                          boxShadow: C.shadow,
                        }}
                      >
                        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
                          <div
                            style={{
                              width: 32,
                              height: 32,
                              borderRadius: 10,
                              background: `linear-gradient(135deg,${C.bgInfo},${C.borderInfo})`,
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              fontSize: 16,
                            }}
                          >
                            💬
                          </div>
                          <div>
                            <div style={{ fontWeight: 800, fontSize: 14, color: C.text }}>আরও জিজ্ঞাসা</div>
                            <div style={{ fontSize: 10, color: C.textMuted }}>
                              রোগ সম্পর্কে বিস্তারিত জানতে প্রশ্ন করুন
                            </div>
                          </div>
                        </div>
                        {/* Dynamic question chips — categorized */}
                        <div style={{ marginBottom: 10 }}>
                          {(() => {
                            const qs = [];
                            const crop = form.crop?.split("/")[0]?.trim() || "ফসল";
                            const disease = structuredResult?.disease_name_bn || structuredResult?.disease_name || "";
                            const cause = structuredResult?.cause_type || structuredResult?.biotic_abiotic || "";
                            const sev = structuredResult?.severity || "";
                            const _conf = structuredResult?.confidence || "";
                            const season = form.season || "";

                            // 🔬 Disease-specific (highest priority)
                            if (disease) {
                              qs.push({ q: `${disease} কিভাবে ছড়ায়?`, cat: "disease" });
                              qs.push({ q: `${disease} কোন মাসে বেশি হয়?`, cat: "disease" });
                              qs.push({ q: `${disease} প্রতিরোধে কী করব?`, cat: "disease" });
                              qs.push({ q: `${disease} কোন জাত বেশি প্রতিরোধী?`, cat: "disease" });
                            }
                            // 💊 Cause/treatment-specific
                            if (cause === "fungal" || cause === "biotic") {
                              qs.push({ q: "কোন ছত্রাকনাশক লাগবে ও কতদিন?", cat: "treatment" });
                              qs.push({ q: "ছত্রাকনাশক কখন স্প্রে করব?", cat: "treatment" });
                            }
                            if (cause === "bacterial") {
                              qs.push({ q: "ব্যাকটেরিয়াল রোগে কী করব?", cat: "treatment" });
                              qs.push({ q: "তামার ছত্রাকনাশক লাগবে কি?", cat: "treatment" });
                            }
                            if (cause === "viral") {
                              qs.push({ q: "ভাইরাস রোগে কী করব?", cat: "treatment" });
                              qs.push({ q: "ভাইরাস বাহক পোকা মারতে কী লাগবে?", cat: "treatment" });
                            }
                            if (cause === "insect") {
                              qs.push({ q: "কোন কীটনাশক সবচেয়ে কার্যকর?", cat: "treatment" });
                              qs.push({ q: "পোকা দমনে আইপিএম পদ্ধতি কী?", cat: "treatment" });
                            }
                            if (cause === "nutritional") {
                              qs.push({ q: "কোন সার দিলে ভালো হবে?", cat: "treatment" });
                              qs.push({ q: "সার কত পরিমাণ দিতে হবে?", cat: "treatment" });
                            }
                            // ⚠️ Severity-specific
                            if (sev === "severe" || sev === "high") {
                              qs.push({ q: "এখনই কী করতে হবে?", cat: "severity" });
                              qs.push({ q: "ফসল বাঁচানো সম্ভব কি?", cat: "severity" });
                              qs.push({ q: "কতদিনে সমস্ত মাঠে ছড়াবে?", cat: "severity" });
                            }
                            if (sev === "moderate" || sev === "medium") {
                              qs.push({ q: "কতদিনে সারবে?", cat: "severity" });
                              qs.push({ q: "আংশিক ক্ষতি হলে কী করব?", cat: "severity" });
                            }
                            if (sev === "low" || sev === "mild") {
                              qs.push({ q: "সামান্য ক্ষতি — কী সতর্কতা দরকার?", cat: "severity" });
                            }
                            // 🌾 Crop-specific
                            qs.push({ q: `${crop} এ আর কী সমস্যা হতে পারে?`, cat: "crop" });
                            // 🌡️ Season/weather context
                            if (season) qs.push({ q: `${season} এ এই রোগ কি সাধারণ?`, cat: "season" });
                            if (weather && weather.humidity > 80)
                              qs.push({ q: "বেশি আর্দ্রতায় কী করণীয়?", cat: "season" });
                            // 🛡️ Prevention & general
                            if (qs.length < 6) {
                              qs.push({ q: "অন্য ফসলেও ছড়াবে?", cat: "general" });
                              qs.push({ q: "পরবর্তী মৌসুমে কী সতর্কতা নেব?", cat: "general" });
                              qs.push({ q: "DAE অফিসার কখন ডাকব?", cat: "general" });
                            }

                            // Group by category with icons
                            const catMeta = {
                              disease: { icon: "🔬", label: "রোগ" },
                              treatment: { icon: "💊", label: "চিকিৎসা" },
                              severity: { icon: "⚠️", label: "তীব্রতা" },
                              crop: { icon: "🌾", label: "ফসল" },
                              season: { icon: "🌡️", label: "মৌসুম" },
                              general: { icon: "💡", label: "সাধারণ" },
                            };
                            // Deduplicate by question text
                            const seen = new Set();
                            const unique = qs.filter((item) => {
                              if (seen.has(item.q)) return false;
                              seen.add(item.q);
                              return true;
                            });
                            // Group
                            const groups = {};
                            unique.forEach((item) => {
                              if (!groups[item.cat]) groups[item.cat] = [];
                              groups[item.cat].push(item.q);
                            });

                            return Object.entries(groups).map(([cat, items]) => {
                              const meta = catMeta[cat] || { icon: "❓", label: cat };
                              return (
                                <div key={cat} style={{ marginBottom: 8 }}>
                                  <div
                                    style={{
                                      fontSize: 10,
                                      color: C.textLight,
                                      fontWeight: 700,
                                      marginBottom: 4,
                                      letterSpacing: 0.3,
                                      textTransform: "uppercase",
                                    }}
                                  >
                                    {meta.icon} {meta.label}
                                  </div>
                                  <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
                                    {items.slice(0, 3).map((q) => (
                                      <button
                                        key={q}
                                        onClick={() => setFollowUpQuestion(q)}
                                        style={{
                                          padding: "5px 10px",
                                          borderRadius: 20,
                                          border: `1px solid ${C.border}`,
                                          background: C.bgMuted,
                                          color: C.text,
                                          fontSize: 11,
                                          cursor: "pointer",
                                          fontWeight: 600,
                                          transition: "all .15s",
                                        }}
                                        onMouseEnter={(e) => {
                                          e.currentTarget.style.background = C.bgSuccess;
                                          e.currentTarget.style.borderColor = C.primary;
                                        }}
                                        onMouseLeave={(e) => {
                                          e.currentTarget.style.background = C.bgMuted;
                                          e.currentTarget.style.borderColor = C.border;
                                        }}
                                      >
                                        {q}
                                      </button>
                                    ))}
                                  </div>
                                </div>
                              );
                            });
                          })()}
                        </div>
                        {/* Input area */}
                        <div style={{ display: "flex", gap: 8 }}>
                          <input
                            value={followUpQuestion}
                            onChange={(e) => setFollowUpQuestion(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") handleFollowUp();
                            }}
                            placeholder="আপনার প্রশ্ন লিখুন..."
                            aria-label="Follow-up question"
                            style={{
                              flex: 1,
                              padding: "10px 14px",
                              borderRadius: 12,
                              border: `1px solid ${C.border}`,
                              fontSize: 13,
                              color: C.text,
                              background: C.bgMuted,
                              outline: "none",
                            }}
                          />
                          <button
                            onClick={handleFollowUp}
                            disabled={!followUpQuestion.trim() || followUpLoading}
                            aria-label="Ask follow-up question"
                            style={{
                              padding: "10px 16px",
                              borderRadius: 12,
                              border: "none",
                              background: C.primary,
                              color: "#fff",
                              fontWeight: 700,
                              fontSize: 13,
                              cursor: !followUpQuestion.trim() || followUpLoading ? "not-allowed" : "pointer",
                              opacity: !followUpQuestion.trim() || followUpLoading ? 0.6 : 1,
                              whiteSpace: "nowrap",
                            }}
                          >
                            {followUpLoading ? <>⟳ চলছে...</> : "প্রশ্ন করুন"}
                          </button>
                        </div>
                        {followUpLoading && (
                          <div
                            style={{
                              marginTop: 8,
                              fontSize: 12,
                              color: C.textMuted,
                              display: "flex",
                              alignItems: "center",
                              gap: 6,
                            }}
                          >
                            <span style={{ animation: "spin 1s linear infinite", display: "inline-block" }}>⟳</span> AI
                            আপনার প্রশ্নের উত্তর দিচ্ছে...
                          </div>
                        )}
                        {followUpAnswer && (
                          <div
                            style={{
                              marginTop: 10,
                              padding: 14,
                              background: C.bgMuted,
                              borderRadius: 12,
                              fontSize: 13,
                              color: C.text,
                              lineHeight: 1.8,
                              borderLeft: `3px solid ${C.primary}`,
                              animation: "fadeIn .3s ease",
                            }}
                          >
                            {renderInline(followUpAnswer)}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                  </details>
                </div>
              )}

              {/* ── LIBRARY — saved diagnosis reports.
                  (The media/video library now lives inside the Learn hub,
                  so this tab simply keeps the farmer's own report history.) */}
              {activeTab === "library" && <SavedReportsView history={history} setHistory={setHistory} C={C} />}

              {/* ── PESTICIDE NEXT — standalone source-of-truth app in a returnable portal ── */}
              {activeTab === "pesticide" && (
                <>
                  {protectionCase && (
                    <div style={{ padding: "12px 16px", borderBottom: `1px solid ${C.border}` }}>
                      <div style={{ fontSize: 13, fontWeight: 800, color: C.primaryDark, marginBottom: 6 }}>
                        🛡️ সক্রিয় সমস্যার সুরক্ষা সিদ্ধান্ত (৫-গেট ইঞ্জিন)
                      </div>
                      <div style={{ fontSize: 11, color: C.textMuted, marginBottom: 8 }}>
                        {protectionCase.crop || "ফসল"} · {protectionCase.district || "অবস্থান"} ·{" "}
                        {protectionCase.confirmationStatus === "confirmed" ? "রোগ নিশ্চিত" : "রোগ নিশ্চিত নয়"}
                      </div>
                      <RiskRadarWidget C={C} case={protectionCase} />
                    </div>
                  )}
                  <PesticideNextPortal onBack={() => setActiveTab("home")} />
                </>
              )}

              {/* ── SETTINGS ──────────────────────────────────────────────── */}
              {activeTab === "settings" && (
                <div style={{ padding: "16px", maxWidth: 480, margin: "0 auto" }}>
                  <div style={{ fontSize: 18, fontWeight: 800, color: C.text, marginBottom: 4 }}>
                    সেটিংস · Settings
                  </div>
                  <div style={{ fontSize: 12, color: C.textMuted, marginBottom: 20 }}>
                    অ্যাপের görün ও আচরণ কাস্টমাইজ করুন
                  </div>

                  <div
                    style={{
                      background: C.bgCard,
                      border: `1px solid ${C.border}`,
                      borderRadius: 16,
                      padding: 16,
                    }}
                  >
                    <FontScaleControl C={C} />
                  </div>

                  <div
                    style={{
                      marginTop: 16,
                      background: C.bgCard,
                      border: `1px solid ${C.border}`,
                      borderRadius: 16,
                      padding: 16,
                    }}
                  >
                    <div style={{ fontSize: 13, fontWeight: 700, color: C.text, marginBottom: 12 }}>
                      থিম · Theme
                    </div>
                    <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
                      <button
                        type="button"
                        onClick={() => { setOutdoorContrast(false); setDarkMode(false); }}
                        style={{
                          flex: 1,
                          minWidth: 140,
                          padding: "12px 16px",
                          borderRadius: 12,
                          border: `1.5px solid ${!darkMode && !outdoorContrast ? C.primary : C.border}`,
                          background: !darkMode && !outdoorContrast ? C.bgCard : C.bgMuted,
                          color: C.text,
                          fontWeight: 700,
                          fontSize: 13,
                          cursor: "pointer",
                        }}
                      >
                        ☀️ লাইট
                      </button>
                      <button
                        type="button"
                        onClick={() => { setOutdoorContrast(false); setDarkMode(true); }}
                        style={{
                          flex: 1,
                          minWidth: 140,
                          padding: "12px 16px",
                          borderRadius: 12,
                          border: `1.5px solid ${darkMode && !outdoorContrast ? C.primary : C.border}`,
                          background: darkMode && !outdoorContrast ? C.bgCard : C.bgMuted,
                          color: C.text,
                          fontWeight: 700,
                          fontSize: 13,
                          cursor: "pointer",
                        }}
                      >
                        🌙 ডার্ক
                      </button>
                    </div>
                    <div style={{ marginTop: 8, fontSize: 11, color: C.textMuted }}>
                      সিস্টেম সেটিংস অনুসরণ করতে ব্রাউজার রিফ্রেশ করুন
                    </div>
                  </div>

                  <div
                    style={{
                      marginTop: 16,
                      background: C.bgCard,
                      border: `1px solid ${C.border}`,
                      borderRadius: 16,
                      padding: 16,
                    }}
                  >
                    <div style={{ fontSize: 13, fontWeight: 700, color: C.text, marginBottom: 6 }}>
                      মাঠের আলোতে পড়া · Outdoor contrast
                    </div>
                    <div style={{ fontSize: 11, color: C.textMuted, lineHeight: 1.6, marginBottom: 12 }}>
                      রোদে বা উজ্জ্বল আলোতে লেখা ও বাটন আরও স্পষ্ট দেখাতে উচ্চ-কনট্রাস্ট মোড চালু করুন।
                    </div>
                    <button
                      type="button"
                      aria-pressed={outdoorContrast}
                      onClick={() => setOutdoorContrast((value) => !value)}
                      style={{
                        width: "100%",
                        minHeight: 48,
                        padding: "12px 16px",
                        borderRadius: 12,
                        border: `2px solid ${outdoorContrast ? C.primary : C.border}`,
                        background: outdoorContrast ? C.primary : C.bgMuted,
                        color: outdoorContrast ? "#fff" : C.text,
                        fontWeight: 800,
                        fontSize: 13,
                        cursor: "pointer",
                      }}
                    >
                      {outdoorContrast ? "✓ মাঠের উচ্চ-কনট্রাস্ট চালু" : "মাঠের উচ্চ-কনট্রাস্ট চালু করুন"}
                    </button>
                  </div>

                  <div
                    style={{
                      marginTop: 16,
                      background: C.bgCard,
                      border: `1px solid ${C.border}`,
                      borderRadius: 16,
                      padding: 16,
                    }}
                  >
                    <div style={{ fontSize: 13, fontWeight: 700, color: C.text, marginBottom: 12 }}>
                      ডেটা ও গোপনীয়তা · Data & Privacy
                    </div>
                    <div style={{ fontSize: 12, color: C.textMuted, lineHeight: 1.6, marginBottom: 12 }}>
                      • সব ফসলের ছবি ও রিপোর্ট ডেটা শুধু আপনার এই ডিভাইসে থাকে<br />
                      • সিঙ্ক করার সময়ই ডেটা সার্ভারে যায় (সাপোর্ট ইনেেবল থাকলে)<br />
                      • কোনো ব্যক্তিগত তথ্য তৃতীয় পক্ষের সাথে শেয়ার করা হয় না
                    </div>
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                      <button
                        type="button"
                        style={{
                          flex: 1,
                          minWidth: 140,
                          padding: "10px 14px",
                          borderRadius: 10,
                          border: `1px solid ${C.border}`,
                          background: C.bgMuted,
                          color: C.text,
                          fontWeight: 600,
                          fontSize: 12,
                          cursor: "pointer",
                        }}
                      >
                        🗑️ লোকাল ডেটা মুছুন
                      </button>
                      <button
                        type="button"
                        style={{
                          flex: 1,
                          minWidth: 140,
                          padding: "10px 14px",
                          borderRadius: 10,
                          border: `1px solid ${C.border}`,
                          background: C.bgMuted,
                          color: C.text,
                          fontWeight: 600,
                          fontSize: 12,
                          cursor: "pointer",
                        }}
                      >
                        📤 ডেটা এক্সপোর্ট
                      </button>
                    </div>
                  </div>

                  <div
                    style={{
                      marginTop: 16,
                      padding: "12px",
                      borderRadius: 12,
                      background: C.bgInfo,
                      border: `1px solid ${C.borderInfo}`,
                    }}
                  >
                    <div style={{ fontSize: 12, color: C.textInfo, fontWeight: 600 }}>
                      💡 টিপ: বড় লেখা মোড আউটডোরে সূর্যের আলোতে পড়তে সাহায্য করে
                    </div>
                  </div>
                </div>
              )}

              {/* ── HISTORY ──────────────────────────────────────────────── */}

            </div>
          </div>

          {!isGameTab && (
            <FeedbackPanel
              context={feedbackContext}
              summary={feedbackSummary}
              userEmail={userEmail}
              onEmailChange={setUserEmail}
              visitorStats={visitorStats}
              visitorId={visitorId}
            />
          )}
          {!isGameTab && (
            <div
              style={{
                textAlign: "center",
                padding: "8px 4px",
                color: C.textLight,
                fontSize: 10,
                borderTop: `1px solid ${C.border}`,
                background: C.bgCard,
                letterSpacing: 0.5,
              }}
            >
              উদ্ভিদ গোয়েন্দা · CABI Plantwise · BRRI · BARI · DAE Bangladesh
            </div>
          )}

          {/* ══ BOTTOM NAVIGATION ═════════════════════════════════════ */}
          {!isGameTab && (
            <nav className="bottom-nav" aria-label="Main navigation">
              {navTabs.map((t) => {
                let isActive = activeTab === t.id;
                if (t.id === "learn") isActive = activeTab === "learn" || activeTab === "guide" || activeTab === "game";
                if (t.id === "case-management") isActive = activeTab === "case-management";
                if (t.id === "more") isActive = drawerOpen;
                return (
                  <button
                    key={t.id}
                    onClick={() => {
                      if (t.id === "more") {
                        setDrawerOpen(true);
                        return;
                      }
                      setDrawerOpen(false);
                      setActiveTab(t.id);
                    }}
                    className={`bottom-nav-item ${isActive ? "active" : ""}`}
                    aria-label={`${t.label} tab`}
                  >
                    <span className="nav-icon">
                      <t.Icon size={20} strokeWidth={2} aria-hidden="true" />
                    </span>
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </nav>
          )}

          {drawerOpen && !isGameTab && (
            <>
              <div className="drawer-overlay" onClick={() => setDrawerOpen(false)} aria-hidden="true" />
              <aside className="drawer" role="dialog" aria-modal="true" aria-label="নেভিগেশন মেনু">
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    padding: "14px 14px 12px",
                    borderBottom: `1px solid ${C.border}`,
                  }}
                >
                  <img
                    src="/cabi-logo.png"
                    alt=""
                    style={{ width: 38, height: 38, borderRadius: 10, objectFit: "cover" }}
                  />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="ud-headline" style={{ fontWeight: 800, fontSize: 15, color: C.primary, lineHeight: 1.25 }}>
                      উদ্ভিদ গোয়েন্দা
                    </div>
                    <div
                      className="has-tip"
                      data-tip="Plant Detective · CABI Plantwise · বাংলাদেশের কৃষকের জন্য"
                      style={{ fontSize: 10.5, color: C.textMuted, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}
                    >
                      Plant Detective · CABI Plantwise
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDrawerOpen(false)}
                    aria-label="মেনু বন্ধ করুন"
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: 10,
                      border: "none",
                      background: C.bgMuted,
                      color: C.textMuted,
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0,
                    }}
                  >
                    <X size={18} />
                  </button>
                </div>
                <nav className="drawer-scroll" aria-label="সব সেকশন">
                  <button
                    type="button"
                    className={`drawer-item ${activeTab === "home" ? "active" : ""}`}
                    aria-current={activeTab === "home" ? "page" : undefined}
                    onClick={() => {
                      setDrawerOpen(false);
                      setActiveTab("home");
                    }}
                  >
                    <span className="drawer-icon">
                      <Home size={18} />
                    </span>
                    <span className="drawer-text">
                      <span className="drawer-label">হোম</span>
                      <span className="drawer-desc">আজকের সিদ্ধান্ত ও দ্রুত অ্যাক্সেস</span>
                    </span>
                  </button>
                  {toolGroups.map((g) => (
                    <div key={g.label}>
                      <div className="drawer-group">{g.label}</div>
                      {g.tools.map((tool) => {
                        const isOpen = activeTab === tool.id;
                        return (
                          <button
                            key={tool.id}
                            type="button"
                            className={`drawer-item ${isOpen ? "active" : ""}`}
                            aria-current={isOpen ? "page" : undefined}
                            onClick={() => {
                              setDrawerOpen(false);
                              setActiveTab(tool.id);
                            }}
                          >
                            <span className="drawer-icon">
                              <tool.Icon size={18} />
                            </span>
                            <span className="drawer-text has-tip" data-tip={tool.desc}>
                              <span className="drawer-label">{tool.label}</span>
                              <span className="drawer-desc">{tool.desc}</span>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  ))}
                </nav>
                {!isGameTab && (
                  <div style={{ padding: "6px 10px 2px", borderTop: `1px solid ${C.border}` }}>
                    <button
                      type="button"
                      className="drawer-item"
                      onClick={() => {
                        setDrawerOpen(false);
                        setAboutOpen(true);
                      }}
                    >
                      <span className="drawer-icon">
                        <Info size={18} />
                      </span>
                      <span className="drawer-text">
                        <span className="drawer-label">সিস্টেম তথ্য</span>
                        <span className="drawer-desc">ভার্সন, থিম ও অ্যাপ সম্পর্কে</span>
                      </span>
                    </button>
                    <div style={{ padding: "2px 4px" }}>
                      <ShareAndInstallBar C={C} />
                    </div>
                  </div>
                )}
                <div className="drawer-foot">উদ্ভিদ গোয়েন্দা · CABI Plantwise · BRRI · BARI · DAE Bangladesh</div>
              </aside>
            </>
          )}

          {/* ══ FLOATING COPILOT FAB ═══════════════════════════════════ */}
          {!isGameTab && !copilotOpen && (
            <button
              onClick={() => setCopilotOpen(true)}
              aria-label="AI Copilot"
              style={{
                position: "fixed",
                bottom: 76,
                right: 16,
                zIndex: 300,
                width: 52,
                height: 52,
                borderRadius: "50%",
                background: `linear-gradient(135deg,${C.primaryXDark},${C.primary})`,
                border: "none",
                cursor: "pointer",
                boxShadow: "0 4px 20px rgba(0,96,40,0.4)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                animation: "popIn .3s ease both",
                transition: "transform .2s, box-shadow .2s",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = "scale(1.08)";
                e.currentTarget.style.boxShadow = "0 6px 28px rgba(0,96,40,0.55)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = "scale(1)";
                e.currentTarget.style.boxShadow = "0 4px 20px rgba(0,96,40,0.4)";
              }}
            >
              <span style={{ fontSize: 24 }}>🤖</span>
            </button>
          )}

          {/* ══ COPILOT SLIDE-UP PANEL ═════════════════════════════════ */}
          {copilotOpen && (
            <div
              style={{
                position: "fixed",
                bottom: 0,
                left: 0,
                right: 0,
                zIndex: 350,
                maxHeight: "70vh",
                background: C.bgCard,
                borderRadius: "20px 20px 0 0",
                boxShadow: "0 -8px 40px rgba(0,0,0,0.15)",
                display: "flex",
                flexDirection: "column",
                animation: "slideUp .3s ease both",
                overflow: "hidden",
              }}
            >
              {/* Handle bar */}
              <div style={{ display: "flex", alignItems: "center", justifyContent: "center", padding: "8px 0 4px" }}>
                <div style={{ width: 40, height: 4, borderRadius: 2, background: C.border }} />
              </div>
              {/* Header with close */}
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  padding: "4px 16px 8px",
                  borderBottom: `1px solid ${C.border}`,
                }}
              >
                <span style={{ fontSize: 20, marginRight: 8 }}>🤖</span>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 800, fontSize: 15, color: C.text }}>AI কোপাইলট</div>
                  <div style={{ fontSize: 10, color: C.textMuted }}>প্রতিটি পৃষ্ঠায় সহায়তা</div>
                </div>
                <button
                  onClick={() => setCopilotOpen(false)}
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 10,
                    border: "none",
                    background: C.bgMuted,
                    cursor: "pointer",
                    fontSize: 16,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: C.textMuted,
                  }}
                  aria-label="Close copilot"
                >
                  ✕
                </button>
              </div>
              {/* Copilot content */}
              <div style={{ flex: 1, overflowY: "auto", padding: "0 0 16px" }}>
                <AICopilotTab
                  crop={form.crop}
                  district={form.district}
                  weather={weather}
                  locationName={locationName}
                  signedFetch={signedFetch}
                  caseObj={caseViewId ? getCaseById(caseViewId) : null}
                />
              </div>
            </div>
          )}
          {/* Backdrop for copilot panel */}
          {copilotOpen && (
            <div
              onClick={() => setCopilotOpen(false)}
              style={{
                position: "fixed",
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                zIndex: 340,
                background: "rgba(0,0,0,0.3)",
                animation: "fadeIn .2s ease both",
              }}
            />
          )}
          {/* System information modal */}
          <AboutPanel open={aboutOpen} onClose={() => setAboutOpen(false)} C={C} darkMode={darkMode} />
          {/* Auth error recovery modal (UI/UX Enhancement Plan §9) */}
          {authError && (
            <AuthErrorRecovery
              C={C}
              error={authError}
              onRetry={() => setAuthError(null)}
              onReLogin={() => setAuthError(null)}
              onContinueOffline={() => setAuthError(null)}
              isLoading={authErrorLoading}
            />
          )}
        </>
      )}
    </div>
  );
}
