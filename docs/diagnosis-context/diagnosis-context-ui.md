# ডায়াগনোসিস কনটেক্সট — UI ওয়াইরিং (Diagnosis context — UI wiring)

Merged to `main` — engine via the PR #92 lineage, UI wiring and captures via PR #94.

> **ক্যাপচার রিফ্রেশ (২০২৬-১২-০৬, `main` = `f27208c` / PR #99):** PR #96 অ্যাপের চেল বদলেছে — নিচে ফ্লাশ বটম-নেভিগেশন,
> স্লাইড-ইন ড্রয়ার, আর ডায়াগনোসিস-ট্যাবে উইজার্ড এখন ইনলাইন (আগে ছিল একটি বাটনে খোলা প্যানেল)। ফলে PR #94-এ কমিট করা
> ৩৫টি ক্যাপচার আর অ্যাপের বর্তমান রেন্ডারিং-এর সঙ্গে আর মেলে না। এই ডকুমেন্টের **সব ক্যাপচার** `f27208c`-এর বিল্ড
> থেকে নতুন করে নেওয়া, আর টেক্সট যেখানে আগের রেন্ডারের সঙ্গে মেলত না সেখানে আসল DOM-আউটপুট বসানো হয়েছে।

এই ডকুমেন্টটি **ইঞ্জিন → UI** সংযোগটি বর্ণনা করে: ফসল-ডিবেস, লাইভ জিওলোকেশন ও আবহাওয়া-ঝুঁকি — এই তিনটি
ইনপুট এখন আসলেই নির্ণয় প্রক্রিয়ার ভেতরে কাজ করে এবং কৃষক তা দেখতে পায়।

ইঞ্জিনটি আলাদা ফাইলে (`src/intelligence/diagnosisContext.js`) — এই কাজটি সেই ইঞ্জিনের উপরে
**সম্পাদনা না করে** UI স্তর জুড়ে দিয়েছে।

---

## ১. কী বদলাল (What changed)

### ১.১ ফসল-ডিবেস এখন নির্ণয়ের ভেতরে সক্রিয়

- উইজার্ডের ধাপ ১-এর ১০টি দ্রুত-বাছাই **প্রতিটিই ফসল-ডিবেস দিয়ে রিজলভ** হয়
  (`resolveCanonicalCrop` → `resolveCropSelection`)। কেন্দ্রিক আইডি, বাংলা লেবেল, মৌসুম ও জাত
  সবই ডাটাবেস থেকে আসে।
- নতুন **"সব ফসল"** অ্যাফোর্ডেন্স: পুরো রেজিস্ট্রি (১৯টি ক্যাটাগরি, ২০৩টি সারি) বাংলা/ইংরেজিতে
  সার্চযোগ্য, ক্যাটাগরি অনুযায়ী গ্রুপ করা পিকার। বাছাই করা সারিটি রেজিস্ট্রি ডিসপ্লে স্ট্রিং
  ("ধান (বোরো) / Rice - Boro") হিসেবে ফসল-ডিবেসে গিয়ে রিজলভ হয় → মৌসুম/জাত ধরা পড়ে।
- **প্রার্থী পুল এখন দুই ডাটাবেসের ইউনিয়ন**:
  `diseaseEngine.getDiseasesByCrop(canonicalId)` ∪ `cropDiseases.getDiseasesForCrop(cropName)`।
  ফসল-ডিবেসের এন্ট্রিতে আইডি নেই, তাই নেমস্পেসড সিনথেটিক আইডি দেওয়া হয়
  (`cropdb:<crop>:<name>`, যেমন `cropdb:rice:rice-tungro`), আর `cause` → `causalType`
  ট্যাকসনমিতে ম্যাপ করা হয় (`"insect" → "pest"`)। প্রতিটি প্রার্থীর সাথে **সোর্স ফ্ল্যাগ**
  থাকে (`প্রজাতি ডেটাবেস` / `ফসল-ডিবেস` / `প্রজাতি + ফসল ডেটাবেস`)।
- ফসল-ডিবেসের প্রার্থী **`matchDiseasesBySymptoms(cropInput, userSymptoms)`** দিয়ে স্কোর হয়
  (IDF-ওয়েটেড সিম্পটম ওভারল্যাপ), যা একই ৪০–৮৫ ব্যান্ডে ম্যাপ করা হয়।
- যে প্রার্থীর জেলা/মাস ট্যাকসনমি অজানা, তার ট্যাকসনমি অ্যারে **খালি** রাখা হয় → কনটেক্সট প্রায়োর
  তাকে কখনো বুস্ট করে না, কখনো শাস্তি দেয় না।

### ১.২ লাইভ জিওলোকেশন সক্রিয়

- `App.jsx` এখন `coords` (এবং GPS-এর `accuracy`), `locationName`, `locationSource` উইজার্ডে
  পাঠায়। উইজার্ড `buildDiagnosisContext` দিয়ে জিও ব্লক বানায়, যেখানে
  `getAccuracyTier` / `tierLabelBn`-এর নির্ভুলতা-স্তর সৎভাবে দেখানো হয়।
- ২৫ মিটারের খারাপ রিডিং **প্রত্যাখ্যাত**: জেলা দেখানো হয়, কিন্তু স্পষ্টভাবে বলা হয় যে
  "এই অবস্থানটি রোগ-অগ্রাধিকার হিসেবে ব্যবহার করা হয়নি"।
- **কোনো জেলা কখনো বানানো হয় না** — জেলা আসে `nearestDistrict()` থেকে, ডেফল্ট ঢাকা নয়।

### ১.৩ ঝুঁকি ইঞ্জিন সক্রিয়

- উইজার্ড লাইভ কোঅর্ডিনেটের জন্য `fetchWeather(location)` (keyless Open-Meteo) দিয়ে
  আবহাওয়া আনে — `RiskRadarWidget.jsx`-এর প্রমাণিত প্যাটার্ন (fetch → compute → setState,
  আনমাউন্ট গার্ড, "unavailable" স্টেট)। App.jsx-এর সরলীকৃত `weather` স্টেট এখানে ব্যবহার করা হয়নি।
- ঝুঁকি ব্লক `buildDiagnosisContext` → `resolveRiskContext` → `computeRiskRadar` দিয়ে আসে।
- **নেটওয়ার্কে নির্ণয় আটকে না**: আবহাওয়া না আসা পর্যন্ত উইজার্ড পুরোপুরি ব্যবহারযোগ্য থাকে;
  ব্যর্থতায় "ঝুঁকি স্কোর পাওয়া যায়নি" দেখায় — কোনো বানানো স্কোর নয়।
- ঝুঁকি রাডারের শীর্ষ রোগ প্রার্থীদের মধ্যে থাকলে `applyContextPriors` ছোট বুস্ট দেয়
  (`CONTEXT_PRIOR_BOOSTS`: জেলা ৫ / মৌসুম ৩ / ঝুঁকি ৪; ইঞ্জিন সিলিং ১০০, উইজার্ড কল সাইটে ৯২)। মিল না থাকলে কোনো প্রার্থী **শাস্তি পায় না**।

### ১.৪ নতুন UI

| ফাইল | কী দেখায় |
| --- | --- |
| `src/components/diagnose/DiagnosisContextPanel.jsx` | এক কার্ডে তিনটি ইনপুট: ফসল-ডিবেস এন্ট্রি (কেন্দ্রিক আইডি, মৌসুম/জাত, রেজিস্ট্রি গ্রুপ), লাইভ অবস্থান (জেলা, gps/ip, নির্ভুলতা), ঝুঁকি (স্তর, স্কোর + "আনুমানিক, ক্যালিব্রেটেড সম্ভাবনা নয়" ক্যাভেট, তথ্যের অবস্থা)। তিনটিই আলাদাভাবে degrade করে এবং `modelLimitations` দেখায়। |
| `src/components/diagnose/DiagnosisContextStrip.jsx` | উইজার্ডের উপরে ছোট স্ট্রিপ: ফসল · জেলা · ঝুঁকি — প্রশ্নের আগেই কী-এর বিপরীতে নির্ণয় হচ্ছে তা দেখায়। |
| `src/components/diagnose/CropRegistryPicker.jsx` | "সব ফসল" পিকার: সার্চ + ক্যাটাগরি অ্যাকর্ডিয়ন (App.jsx-এর পদ্ধতির পুনরায় ব্যবহার)। |
| `src/components/diagnose/cropDatabase.js` | ফসল-ডিবেস স্তর (pure): রিজলভশন, রেজিস্ট্রি সার্চ, প্রার্থী-পুল ইউনিয়ন, ফসল-ডিবেস স্কোরার। |

### ১.৫ পাইপলাইন

- `wizardLogic.diagnose()` এখন **ঐচ্ছিক** `context` নেয়: কনটেক্সট দিলে প্রায়োর প্রার্থীর
  আস্থায় ছোট সমন্বয় যোগ হয়, ফলাফলের সাথে কনটেক্সটও ফিরে আসে। কনটেক্সট ছাড়া ফলাফল
  আগের মতোই — পুরোনো টেস্ট স্যুট অপরিবর্তিত।
- `src/components/diagnose/index.js` → নতুন তিনটি কম্পোনেন্ট ব্যারেল-এক্সপোর্ট করে।
- `src/App.jsx` → উইজার্ডে লোকেশন প্রপস পাঠায় + GPS `accuracy` সংরক্ষণ করে।

---

## ২. বদলানো ফাইলের তালিকা (Changed files)

নতুন:

- `src/components/diagnose/cropDatabase.js`
- `src/components/diagnose/DiagnosisContextPanel.jsx`
- `src/components/diagnose/DiagnosisContextStrip.jsx`
- `src/components/diagnose/CropRegistryPicker.jsx`
- `src/intelligence/__tests__/diagnosisContextWiring.test.mjs`
- `docs/diagnosis-context/diagnosis-context-ui.md` (এই ফাইল)
- `docs/diagnosis-context/wizard-*.png` (স্ক্রিনশট ক্যাপচার — এই ডিরেক্টরিতেই কমিট করা, নিচে তালিকা দেখুন)
- `docs/diagnosis-context/diagnosis-pipeline-{desktop,mobile}.png` (ব্যাখ্যামূলক পাতার রেন্ডার)

পরিবর্তিত:

- `src/components/diagnose/StructuredIntakeWizard.jsx`
- `src/components/diagnose/wizardLogic.js`
- `src/components/diagnose/index.js`
- `src/components/diagnose/CauseGroupTriagePanel.jsx` (শুধু `data-testid`)
- `src/App.jsx`

অপরিবর্তিত (ইঞ্জিন, অন্য এজেন্টের): `src/intelligence/diagnosisContext.js`,
`src/intelligence/__tests__/diagnosisContext.test.mjs`।
`src/buildMeta.js` ও `api/_lib/buildInfo.js` বিল্ড-পরে byte-for-byte ফিরিয়ে দেওয়া হয়েছে।

---

## ৩. যাচাই (Verification) — আসল আউটপুট

### `npm test`

```text
  PASS offline/test-ensemble.mjs              —     —  exit=0
  PASS auditDb.test.mjs                     26p    0f  exit=0
  PASS canonicalCrops.test.mjs            1078p    0f  exit=0
  PASS caseSyncApi.test.mjs                 29p    0f  exit=0
  PASS causeTriageEngine.test.mjs           93p    0f  exit=0
  PASS designTokens.test.mjs                74p    0f  exit=0
  PASS diagnosisContext.test.mjs           104p    0f  exit=0
  PASS diagnosisContextWiring.test.mjs      66p    0f  exit=0
  PASS diagnosisMerger.test.mjs             29p    0f  exit=0
  PASS diagnosisMergerEvidence.test.mjs     40p    0f  exit=0
  PASS diseaseEngine.test.mjs               16p    0f  exit=0
  PASS districtCoords.test.mjs              24p    0f  exit=0
  PASS fieldGeofence.test.mjs                 —     —  exit=0
  PASS gpsPrecision.test.mjs                23p    0f  exit=0
  PASS inboundContext.test.mjs             123p    0f  exit=0
  PASS integrationFlow.test.mjs             25p    0f  exit=0
  PASS locationPosition.test.mjs            59p    0f  exit=0
  PASS moaDatabase.test.mjs                120p    0f  exit=0
  PASS moaStewardship.test.mjs              32p    0f  exit=0
  PASS officerProfile.test.mjs              17p    0f  exit=0
  PASS pestEngine.test.mjs                  25p    0f  exit=0
  PASS productValidator.test.mjs            24p    0f  exit=0
  PASS productValidatorUpgrades.test.mjs    26p    0f  exit=0
  PASS protectionDecisionEngine.test.mjs    27p    0f  exit=0
  PASS protectionStatusLayer.test.mjs       34p    0f  exit=0
  PASS registryValidation.test.mjs          15p    0f  exit=0
  PASS riskEngine.test.mjs                  20p    0f  exit=0
  PASS riskRadar.test.mjs                   13p    0f  exit=0
  PASS shellPositionRegression.test.mjs     39p    0f  exit=0
  PASS syncQueue.test.mjs                   55p    0f  exit=0
  PASS validationApi.test.mjs               25p    0f  exit=0
  PASS visionRouting.test.mjs              370p    0f  exit=0
  PASS wizardCaseRoundTrip.test.mjs         22p    0f  exit=0
  PASS wizardNavigation.test.mjs            72p    0f  exit=0
─────────────────────────────────────────────────────────────
  TOTAL: 2745 passed, 0 failed across 34 suites

✓ All suites passed
```

(আগে ছিল ৩১ স্যুট / ২৫৫৮ অ্যাসার্শন — সেগুলো একটিও বদলায়নি; নতুন `diagnosisContextWiring`
স্যুটে ৬৬টি অ্যাসার্শন যোগ হয়েছে। উপরের সংখ্যাগুলো `main` = `f27208c` (PR #99) অবস্থায়
চালানো রানের।)

### `npx eslint src/ api/ --ext .js,.jsx --no-warn-ignored`

```text
(no output — clean)
```

### `npx prettier --check "src/**/*.{js,jsx,css}" "api/**/*.js"`

```text
Checking formatting...
All matched files use Prettier code style!
```

### `npm run build`

```text
dist/assets/react-vendor-C6gOGkci.js             141.93 kB │ gzip:  45.47 kB
dist/assets/onnxruntime-Ciz-JDKG.js              413.85 kB │ gzip: 113.59 kB
dist/assets/index-C4bXBDzG.js                  4,325.48 kB │ gzip: 579.65 kB

(!) Some chunks are larger than 1024 kB after minification. Consider:
- Using dynamic import() to code-split the application
- Use build.rollupOptions.output.manualChunks for better chunking
- Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
✓ built in 20.53s
[strip-crossorigin] dist/index.html is clean (no crossorigin on script/stylesheet)
[build-stamp] dist/index.html stamped: v5.0.0 @ 7450c81
[build-stamp] dist/manifest.json stamped: v5.0.0
```

(চাঁদের-বড় chunk-এর সতর্কবার্তা আগে থেকেই ছিল; এই কাজের সাথে সম্পর্কিত নয়।)

---

## ৪. ব্রাউজারে প্রমাণ (Playwright)

বিল্ড করে সার্ভ করা হয়েছে:

```bash
cd /workspace/cabi-diagnosis && npx vite preview --port 4173
```

Playwright (ESM):

```js
import pw from "/usr/local/lib/node_modules/playwright/index.js";
const { chromium } = pw;
const ctx = await browser.newContext({
  permissions: ["geolocation"],
  geolocation: { latitude: 24.85, longitude: 89.37, accuracy: 8 },
  viewport: { width: 430, height: 932 },
});
```

দুটি টেকনিক্যাল নোট (প্রমাণের পদ্ধতি, অ্যাপের আচরণ নয়):

- অ্যাপটি একটি PWA, তাই `dist/sw.js` রানটাইম ক্যাশে আবহাওয়া ধরে রাখে এবং
  `page.route()` ইন্টারসেপশন এড়িয়ে যায়। তাই E2E কনটেক্সটে
  `serviceWorkers: "block"` দেওয়া হয়েছে — তবে আবহাওয়া **সত্যিকারের** Open-Meteo থেকেই এসেছে।
- "আবহাওয়া ব্যর্থ" ও "জিওলোকেশন নেই" পরিস্থিতিতে শুধু ওই নির্দিষ্ট অনুরোধগুলো
  (`**open-meteo.com**`, `**ip-api.com**`) ব্লক করা হয়েছে — যাতে ডিগ্রেডেশন পাথ
  সত্যিকারের "নেটওয়ার্ক নেই" পরিস্থিতির মতোই হয়।

ব্রাউজার থেকে প্রকৃত আউটপুট (উইজার্ডের DOM থেকে):

```text
A STRIP BEFORE CROP: যার ভিত্তিতে নির্ণয়: 🌾 ফসল: নির্বাচিত হয়নি 📍 জেলা: বগুড়া (GPS) 🌦️ ঝুঁকি: পাওয়া যায়নি
A STRIP AFTER CROP:  যার ভিত্তিতে নির্ণয়: 🌾 ফসল: ধান 📍 জেলা: বগুড়া (GPS) 🌦️ ঝুঁকি: কম ঝুঁকি 17/১০০
A TRIAGE PRESENT: 1
A SPECIES CARD PRESENT: 3
B STRIP (no geo):   যার ভিত্তিতে নির্ণয়: 🌾 ফসল: ধান 📍 জেলা: অনুপস্থিত 🌦️ ঝুঁকি: পাওয়া যায়নি
B DIAGNOSIS COMPLETED: 1
C STRIP (weather failed): যার ভিত্তিতে নির্ণয়: 🌾 ফসল: ধান 📍 জেলা: বগুড়া (GPS) 🌦️ ঝুঁকি: কম ঝুঁকি 17/১০০
C DIAGNOSIS COMPLETED: 1
```

প্যানেলের প্রকৃত লেখা (গ্রান্ড প্যানেল, অ্যাকুরেসি ৮ মিটার, লাইভ আবহাওয়া):

```text
🧭 নির্ণয়ের প্রেক্ষাপট
🌾 ফসল-ডিবেস — ধান · কেন্দ্রিক আইডি: rice · রেজিস্ট্রি গ্রুপ: ধান · ডেটাবেস: প্রজাতি 4টি · ফসল-ডিবেস 1টি
📍 অবস্থান — জেলা: বগুড়া · উৎস: জিপিএস (GPS) · নির্ভুলতা: মাঝারি নির্ভুলতা (≈8 মিটার)
🌦️ আবহাওয়া ঝুঁকি — কম ঝুঁকি · 17/১০০
   এটি আবহাওয়াভিত্তিক আনুমানিক স্কোর — রোগ হওয়ার সম্ভাবনার শতাংশ নয়।
   তথ্যের অবস্থা: হালনাগাদ তথ্য · রাডারের শীর্ষ রোগ: ধানের ব্লাস্ট
```

---

## ৫. স্ক্রিনশটে কী দেখা যায়

ক্যাপচারগুলো এই ডিরেক্টরিতেই কমিট করা আছে — প্রতিটি ফাইলের নাম বাম কলামে, আর কী দেখায় তা ডান কলামে।

| ক্যাপচার | কী দেখায় |
| --- | --- |
| `wizard-01-context-strip-before-crop.png` | ধাপ ১: উপরে স্ট্রিপ — "ফসল: নির্বাচিত হয়নি · জেলা: বগুড়া (GPS) · ঝুঁকি: পাওয়া যায়নি"। ফসল বাছার আগে ঝুঁকি নেই, কারণ ঝুঁকি ফসল-নির্ভর। |
| `wizard-02-context-strip-crop-selected.png` | ধান বাছার পর স্ট্রিপ: "ফসল: ধান · জেলা: বগুড়া (GPS) · ঝুঁকি: কম ঝুঁকি 17/১০০"। |
| `wizard-03-crop-registry-picker.png` | "সব ফসল" পিকার: "203টি ফসল · 19টি ক্যাটাগরি", অ্যাকর্ডিয়নে সাজানো পুরো রেজিস্ট্রি। |
| `wizard-04-crop-registry-search.png` | "ধান" সার্চ → ৩টি ফসল মিলেছে: ধান (বোরো), ধান (আমন), ধান (আউশ) — প্রতিটির ইংরেজি ভ্যারাইটি লেখা আছে। |
| `wizard-04b-crop-registry-selection.png` | রেজিস্ট্রি থেকে "ধান (বোরো)" বাছার পর স্ট্রিপ: "ফসল: ধান (বোরো) · জেলা: বগুড়া (GPS) · ঝুঁকি: কম ঝুঁকি 17/১০০" — মানে বাছাই করা রেজিস্ট্রি স্ট্রিং ডেটাবেসে গিয়ে রিজলভ হয়েছে; কেন্দ্রিক আইডি ও মৌসুম দেখা যায় `wizard-04c`-এর প্যানেলে। |
| `wizard-04c-registry-selected-context-panel.png` | একই বাছাইয়ের ফলাফল-ধাপের প্যানেল: "ধান (বোরো) · কেন্দ্রিক আইডি: rice · মৌসুম: boro · রেজিস্ট্রি গ্রুপ: ধান"। |
| `wizard-05-result-step.png` | ফলাফল ধাপ (পুরো স্ক্রিন): স্ট্রিপ + "নির্ণয়ের প্রেক্ষাপট" প্যানেল (ফসল / অবস্থান / ঝুঁকি)। একই স্ক্রিনে নিচে PR #96-এর ফ্লাশ বটম-নেভিগেশন (শনাক্ত · প্রোফাইল · শিখুন · আরও)। |
| `wizard-05a-result-context-strip.png` | ফলাফল ধাপের কমপ্যাক্ট স্ট্রিপ (ক্লিপ করা)। |
| `wizard-05b-result-context-panel.png` | তিন ইনপুটের প্যানেল — ফসল-ডিবেস এন্ট্রি, জেলা + নির্ভুলতা-স্তর, ঝুঁকি + "আনুমানিক স্কোর, সম্ভাবনা নয়" ক্যাভেট, তথ্যের অবস্থা, আর নিচে সীমাবদ্ধতা। |
| `wizard-05c-result-cause-group-triage.png` | কারণগোষ্ঠী স্ক্রিনিং: ছত্রাকজনিত, পুষ্টি/মাটি ও ব্যাকটেরিয়াজনিত — প্রতিটির সঙ্গে ১টি মিলের সূত্র, মাঠে যাচাইয়ের নির্দেশনা ও ই-বুক লিংক। রোগের নাম নেই, আর স্কোর সম্ভাবনার শতাংশ নয়। |
| `wizard-05d-result-species-card.png` | প্রজাতি কার্ড: "ধানের ব্লাস্ট / Rice Blast" (৮৫%) + "উৎস: প্রজাতি + ফসল ডেটাবেস" (সোর্স ফ্ল্যাগ)। |
| `wizard-06-result-gps-low-precision.png` | **ডিগ্রেডেশন:** ৩০০ মিটারের রিডিং → "নির্ভুলতা: প্রত্যাখ্যাত (≈300 মিটার)" + "নির্ভুলতা কম হওয়ায় এই অবস্থানটি রোগ-অগ্রাধিকার হিসেবে ব্যবহার করা হয়নি"। |
| `wizard-07-result-no-geolocation.png` | **ডিগ্রেডেশন:** জিপিএস অনুমতি নেই ও IP-ফলব্যাকও নেই → "❔ অবস্থান পাওয়া যায়নি", "ঝুঁকি স্কোর পাওয়া যায়নি" — অথচ নির্ণয় সম্পূর্ণ হয়েছে। |
| `wizard-08-result-weather-failed.png` | **ডিগ্রেডেশন:** GPS আছে কিন্তু আবহাওয়া আসেনি → অবস্থান ব্লকে আসল জেলা আছে, ঝুঁকি ব্লকে "ঝুঁকি স্কোর পাওয়া যায়নি / আবহাওয়ার তথ্য আনা যায়নি (ইন্টারনেট সংযোগ দরকার)। কোনো স্কোর দেখানো হচ্ছে না।" — নির্ণয় সম্পূর্ণ হয়েছে। |

---

## ৬. সৎতার চুক্তি (Honesty contract) — কোথায় কী

- **ঝুঁকি স্কোর কখনো সম্ভাবনা নয়** — প্যানেলে স্কোরের সাথেই "এটি আবহাওয়াভিত্তিক আনুমানিক স্কোর —
  রোগ হওয়ার সম্ভাবনার শতাংশ নয়" লেখা থাকে; স্কোর না থাকলে কোনো সংখ্যা দেখানো হয় না।
- **কোনো জেলা বানানো হয় না** — জেলা শুধু `nearestDistrict()` থেকে; না পেলে "অবস্থান পাওয়া যায়নি"।
- **কোনো ফসল বানানো হয় না** — অজানা ফসলে "ফসল শনাক্ত করা যায়নি" + কারণ (empty/unknown/ambiguous)।
- **২৫ মিটারের খারাপ GPS** কখনো প্রায়োর হিসেবে বসে না; জেলা দেখানো হয় ঠিকই, কিন্তু
  "অগ্রাধিকার হিসেবে ব্যবহার করা হয়নি" বলে জানানো হয়।
- **প্রায়োর কখনো শাস্তি দেয় না** — শুধু ছোট বুস্ট (`applyContextPriors`), আর ট্যাকসনমি অজানা
  প্রার্থীকে ছোঁয়াই যায় না।
- **প্রতিটি প্যানেল `modelLimitations` দেখায়** (বাংলায় অনূদিত, ইঞ্জিনের মূল লেখাই সত্য)।
- **নির্ণয় সবসময় "প্রার্থী"** — মার্জারের `diagnosisStatus: "candidate"` ও "এটি প্রার্থী রোগ — নিশ্চিত
  শনাক্তকরণ নয়" ব্যাজ আপাতত অপরিবর্তিত।

---

## ৭. ডিফেক্ট ফিক্স (Defect fixes)

ভেরিফায়ার দুটি ডিফেক্ট ধরেছিল — এই অংশে সেগুলোর কারণ, ঠিকানা ও প্রমাণ।

### ৭.১ ডিফেক্ট ১ — নির্ণয়ে বানানো জেলা দেখানো হচ্ছিল (blocking)

**কী হতেছিল.** `ip-api.com` যখন কোনো ক্লায়েন্টকে স্থানাঙ্ক দিতে চায় না (HTTP 403, শরীরে `{}`) — যা এই
স্যান্ডবক্সেও ঘটে — `src/App.jsx`-এর `fetchByIP()`-এর else-ব্রাঞ্চ **হার্ডকোড করা ঢাকার স্থানাঙ্ক**
`coords`-এ বসাত, কিন্তু `locationSource` সেট করত না। উইজার্ড সেই পজিশনটাকে
`source: "unknown"` দিয়ে ইঞ্জিনে পাঠাত, আর ইঞ্জিন সত্যি স্থানাঙ্ক দেখে `nearestDistrict()` থেকে
**"ঢাকা"** বের করত। ফলে: স্ট্রিপে নগর "ঢাকা" দেখাত (কোনো উৎস-চিহ্ন ছাড়া), প্যানেলে
`উৎস: অজানা`, আর ঝুঁকি স্কোর ঢাকার আবহাওয়ার — অর্থাৎ কেউ যেখানে মাপেনি, সেখানকার নাম ও আবহাওয়া
কৃষককে দেখানো হচ্ছিল। এটি বিরল প্রান্তিক-ক্ষেত্র নয়: ip-api অনেক ক্লায়েন্টকে ঠকাতেই পারে।

**কী বদলাল (তিন স্তরেই — ইঞ্জিন, UI ও ওয়্যারিং)।**

| স্তর | পরিবর্তন |
| --- | --- |
| `src/utils/locationPosition.js` **(নতুন)** | দুটি pure হেল্পার: `resolveIpPosition(ipData)` → IP-পেলোডে স্থানাঙ্ক না থাকলে `null` (কিছু বানানো হয় না); `toDiagnosisPosition(coords, locationSource)` → ইঞ্জিনের পজিশন অথবা `null`; `isTrustedPositionSource(source)` → `gps`/`device_gps`/`ip` ছাড়া অন্য কিছু প্রতিষ্ঠিত উৎস নয়। |
| `src/App.jsx` | `fetchByIP()`-এর else-ব্রাঞ্চে আর কোনো স্থানাঙ্ক বানানো হয় না — `coords` থাকে `null`, কোনো উৎসও বসে না। হোম-স্ক্রিনের আবহাওয়া-উইজেটের নিজস্ব ফলব্যাক স্থানাঙ্ক (`FALLBACK_WEATHER_LAT`/`FALLBACK_WEATHER_LON`) রয়ে গেছে, কিন্তু সেটা কখনো `coords`-এ প্রবেশ করে না — এই দুটি এখন আলাদা জিনিস, কোডে মন্তব্য করা আছে। জিপিএস রিডিংও এখন একই হেল্পারের মধ্য দিয়ে যায়। |
| `src/intelligence/diagnosisContext.js` | `resolveGeoContext()`: উৎস "unknown" হলে কোনো জেলা নেই, `available: false`, `usable: false` — ঠিক "কোনো অবস্থান নেই"-এর মতো একই সৎ আকার। **সোর্স ছাড়া** দেওয়া স্থানাঙ্ক (ইঞ্জিনের ডিফল্ট `device_gps`) আগের মতোই কাজ করে — `roughGeo.district === "ঢাকা"` এখনও। |
| `src/components/diagnose/StructuredIntakeWizard.jsx` | পজিশন ম্যাপিং এখন `toDiagnosisPosition()` দিয়ে — অ্যাপ শেল আর উইজার্ডে নিয়মের **একটিমাত্র** বাস্তবায়ন। |
| `src/components/diagnose/DiagnosisContextStrip.jsx` | জেলা দেখানোর আগে UI নিজে যাচাই করে: উৎস প্রতিষ্ঠিত না হলে `অনুপস্থিত` — ইঞ্জিনের ওপর ভরসা করে না। |
| `src/components/diagnose/DiagnosisContextPanel.jsx` | `geoLines`-অ্যারে অবিশ্বস্ত জেলার লাইন ঢোকে না; অবস্থান ব্লক `❔ অবস্থান পাওয়া যায়নি` দেখায়। |
| `src/intelligence/__tests__/locationPosition.test.mjs` **(নতুন)** | হেল্পার ও ইঞ্জিন লেভেলের রিগ্রেশন স্যুট — ৫৯টি অ্যাসার্শন (আগে এই স্তরে কোনো টেস্ট ছিল না)। এটি **নিয়মটি** আটকায়, ওয়্যারিং নয় — ওয়্যারিং আটকায় নিচের স্যুট। |
| `src/intelligence/__tests__/shellPositionRegression.test.mjs` **(নতুন)** | **ওয়্যারিং লেভেলের** রিগ্রেশন স্যুট — ৩৯টি অ্যাসার্শন। `src/App.jsx`-এর সোর্স পড়ে দেখে যাচাই করে যে পজিশন স্টেটে কখনো কোনো স্থানাঙ্ক-লিটারেল বা উইজেটের ফলব্যাক ঢুকতে পারে না। হার্ডকোড করা ঢাকা-ফলব্যাক ফিরিয়ে আনলে এই স্যুট ব্যর্থ হয়। |

**যা বদলায়নি (সত্যতার চুক্তি অক্ষত).** প্রত্যাখ্যাত রিডিং (২৫ মিটারের বেশি ভুল) এখনও নিকটতম
কেন্দ্রবিন্দুর জেলা দেখায় — সেটি একটি তথ্য — কিন্তু রোগ-অগ্রাধিকার হিসেবে ব্যবহার হয় না, আর ঝুঁকি স্কোর
হিসাব হয়। ঝুঁকি স্কোর কখনো সম্ভাবনা নয়; আবহাওয়া না থাকলে কোনো সংখ্যা নেই; প্রায়োর কখনো শাস্তি দেয় না।

### ৭.২ ডিফেক্ট ২ — ব্যাখ্যামূলক পাতা আসল আচরণের বিপরীত বলছিল

`docs/diagnosis-context/diagnosis-pipeline.html`-এর GPS-ডিগ্রেডেশন বাক্সটি বলত "রিডিং প্রত্যাখ্যাত হলে অ্যাপ
জেলা বানিয়ে বসায় না" — যা **ভুল** ছিল (ইঞ্জিনের নিজস্ব টেস্ট উল্টোটাই দাবি করে)। এখন দুটি আলাদা বাক্স:

1. **`rejected`** — "রিডিং প্রত্যাখ্যাত — জেলা থাকে, অগ্রাধিকার থাকে না": জেলা দেখানো হয়, কিন্তু
   `usable false` আর `risk score computed`.
2. **`unavailable`** — "জেলা ঠিক করা যায়নি — অবস্থান অনুপস্থিত": কোনো অবস্থান না থাকলে (অথবা উৎস
   প্রতিষ্ঠিত না হলে) জেলা দেখানো হয় না, ঝুঁকি অংশও "অনুপস্থিত" থাকে।

সাথে "সতর্কতার চুক্তি" কার্ডের ভুল বাক্যটিও সংশোধিত, আর পাইপলাইনের ফাইল-সূত্র টেবিলে নতুন মডিউলটি যোগ হয়েছে।

---

## ৮. যাচাই (Verification) — ডিফেক্ট ফিক্সের আসল আউটপুট

### `npm test`

```text
─────────────────────────────────────────────────────────────
  TOTAL: 2745 passed, 0 failed across 34 suites

✓ All suites passed
```

(আগে ছিল ৩২ স্যুট / ২৬২৪ অ্যাসার্শন — একটিও বদলায়নি; নতুন `locationPosition.test.mjs` স্যুটে ৫৯টি এবং
`shellPositionRegression.test.mjs` স্যুটে ৩৯টি অ্যাসার্শন যোগ হয়েছে, মোট ৯৮টি।)

### `npx eslint src/ api/ --ext .js,.jsx --no-warn-ignored`

```text
(no output — clean)
```

### `npx prettier --check "src/**/*.{js,jsx,css}" "api/**/*.js"`

```text
Checking formatting...
All matched files use Prettier code style!
```

### `npm run build`

```text
dist/assets/index-ByGJeXgF.js                    4,248.74 kB │ gzip: 558.81 kB

(!) Some chunks are larger than 1024 kB after minification. Consider:
- Using dynamic import() to code-split the application
- Use build.rollupOptions.output.manualChunks to improve chunking: https://rollupjs.org/configuration-options/
- Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
✓ built in 19.86s
[strip-crossorigin] dist/index.html is clean (no crossorigin on script/stylesheet)
[build-stamp] dist/index.html stamped: v5.0.0 @ f27208c
[build-stamp] dist/manifest.json stamped: v5.0.0
```

(চাঁদের-বড় chunk-এর সতর্কবার্তা আগে থেকেই ছিল; এই কাজের সাথে সম্পর্কিত নয়।
`src/buildMeta.js` ও `api/_lib/buildInfo.js` বিল্ড-পরে byte-for-byte ফিরিয়ে দেওয়া হয়েছে —
md5 `a674b39565914d797535628fe77dc5ee` ও `15b75caeadbe7384194358e25bea405c`, HEAD-এর সঙ্গে হুবহু মিলেছে।)

---

## ৯. ব্রাউজারে প্রমাণ (Playwright) — ডিফেক্ট ফিক্সের পর

```bash
cd /workspace/cabi-diagnosis && npm run build
cd /workspace/cabi-diagnosis && npx vite preview --port 4173
```

Playwright (ESM):

```js
import pw from "/usr/local/lib/node_modules/playwright/index.js";
const { chromium } = pw;
const ctx = await browser.newContext({
  permissions: ["geolocation"],
  geolocation: { latitude, longitude, accuracy },
  viewport: { width: 430, height: 932 },
  serviceWorkers: "block",   // সার্ভিস ওয়ার্কার ব্লক করা, যাতে route() নেটওয়ার্ক নিয়ন্ত্রণ করতে পারে
});
```

- `ip-api.com`-এর পেলোড প্রতিটি পরিস্থিতিতে নিজে নিয়ন্ত্রণ করা (`{}` অথবা বগুড়ার স্থানাঙ্ক);
  `open-meteo.com` ব্লক করলে আবহাওয়া-ব্যর্থ পরিস্থিতি তৈরি হয়।
- একটিমাত্র পেজ-এরর আসে অ্যাপের নিজস্ব `index.html:96` সার্ভিস-ওয়ার্কার রেজিস্ট্রেশন থেকে
  (`registration.update()`) — এটি টেস্ট-হার্নেসের `serviceWorkers: "block"`-এর ফল, অ্যাপের ত্রুটি নয়;
  `index.html` এই পরিবর্তনে স্পর্শিত হয়নি।
- অন্য কোনো পেজ-এরর নেই (সব ৮টি পরিস্থিতিতে মোট ২৭টি অ্যাসার্শন, ০ টি ব্যর্থতা)।

প্রকৃত স্ট্রিপ-টেক্সট (DOM থেকে, whitespace স্বাভাবিক করে):

```text
A STRIP: যার ভিত্তিতে নির্ণয়: 🌾 ফসল: ধান 📍 জেলা: বগুড়া (GPS) 🌦️ ঝুঁকি: কম ঝুঁকি 17/১০০
B STRIP: যার ভিত্তিতে নির্ণয়: 🌾 ফসল: ধান 📍 জেলা: অনুপস্থিত 🌦️ ঝুঁকি: পাওয়া যায়নি
C STRIP: যার ভিত্তিতে নির্ণয়: 🌾 ফসল: ধান 📍 জেলা: বগুড়া (IP) 🌦️ ঝুঁকি: কম ঝুঁকি 17/১০০
D STRIP: যার ভিত্তিতে নির্ণয়: 🌾 ফসল: ধান 📍 জেলা: বগুড়া (GPS) 🌦️ ঝুঁকি: কম ঝুঁকি 17/১০০
E STRIP: যার ভিত্তিতে নির্ণয়: 🌾 ফসল: ধান 📍 জেলা: বগুড়া (GPS) 🌦️ ঝুঁকি: পাওয়া যায়নি
```

(ঝুঁকি-স্কোরটি **লাইভ আবহাওয়া** থেকে আসে, তাই সংখ্যাটি ক্যাপচারের সময়ের আবহাওয়ার সঙ্গে বদলায়; বাকি সব লেখা — জেলা, উৎস, নির্ভুলতা, অনুপস্থিত-অবস্থা — নির্ধারিত ও স্থির।)

**B-পরিস্থিতির প্যানেল** (অবস্থান অনুপস্থিত, ঝুঁকি অনুপস্থিত, অথচ নির্ণয় সম্পূর্ণ):

```text
📍 অবস্থান
❔ অবস্থান পাওয়া যায়নি
জিপিএস অনুমতি না থাকলে কোনো জেলার তথ্য থাকে না — কিছুই অনুমান করা হয়নি।
🌦️ আবহাওয়া ঝুঁকি
ঝুঁকি স্কোর পাওয়া যায়নি
আবহাওয়ার তথ্য নেই, তাই কোনো ঝুঁকি স্কোর নেই।
```

**D-পরিস্থিতির A/B প্রমাণ** (দুটো run-এই আবহাওয়া ব্লক, একই ফসল/লক্ষণ/তারিখ — শুধু নির্ভুলতা আলাদা):
ভালো নির্ভুলতা (৮ মিটার) → শীর্ষ প্রার্থীর আস্থা **৮১%**, প্রত্যাখ্যাত নির্ভুলতা (৩০০ মিটার) → **৭৬%** —
অর্থাৎ প্রত্যাখ্যাত রিডিং জেলা-অগ্রাধিকার হিসেবে ব্যবহার হয়নি।

---

## ১০. ডিফেক্ট-ফিক্সের স্ক্রিনশট

ক্যাপচারগুলো এই ডিরেক্টরিতেই কমিট করা আছে — প্রতিটি ফাইলের নাম বাম কলামে, আর কী দেখায় তা ডান কলামে।

| ক্যাপচার | কী দেখায় |
| --- | --- |
| `wizard-09-defect-fix-a-gps-valid-strip.png` | **(a)** বৈধ GPS (৮ মিটার) — স্ট্রিপ: "ফসল: ধান · জেলা: বগুড়া (GPS) · ঝুঁকি: কম ঝুঁকি 17/১০০"। |
| `wizard-09-defect-fix-a-gps-valid-panel.png` | **(a)** প্যানেল: ফসল-ডেবেস + অবস্থান (জেলা, উৎস, নির্ভুলতা) + ঝুঁকি + সীমাবদ্ধতা। |
| `wizard-09-defect-fix-a-gps-valid-result.png` | **(a)** পুরো ফলাফল-ধাপ — নির্ণয় সম্পূর্ণ, কোনো স্কোর ছাড়া নয়। |
| `wizard-10-defect-fix-b-no-district-strip.png` | **(b)** জিপিএস নেই + IP-পেলোড `{}` → স্ট্রিপে **কোনো জেলার নাম নেই**: "জেলা: অনুপস্থিত"। |
| `wizard-11-defect-fix-b-no-district-panel.png` | **(b)** প্যানেল: "❔ অবস্থান পাওয়া যায়নি" + "ঝুঁকি স্কোর পাওয়া যায়নি" — কোনো সংখ্যা নেই। |
| `wizard-12-defect-fix-b-no-district-result.png` | **(b)** নির্ণয় তবু সম্পূর্ণ ("ধানের ব্লাস্ট · ৭৬%") — অবস্থান ছাড়াই। |
| `wizard-13-defect-fix-c-ip-district-strip.png` | **(c)** IP-পেলোডে স্থানাঙ্ক থাকলে জেলা দেখায়, সৎভাবে চিহ্নিত: "বগুড়া (IP)"। |
| `wizard-14-defect-fix-c-ip-district-panel.png` | **(c)** প্যানেল: "জেলা: বগুড়া · উৎস: আইপি অনুমান"। IP-পেলোডে নির্ভুলতা থাকে না, তাই নির্ভুলতা-স্তর "প্রত্যাখ্যাত" এবং ওই অবস্থানটি অগ্রাধিকার হিসেবে ব্যবহার হয়নি। |
| `wizard-15-defect-fix-c-ip-district-result.png` | **(c)** পুরো ফলাফল-ধাপ। |
| `wizard-16-defect-fix-d-rejected-reading-strip.png` | **(d)** ৩০০ মিটারের রিডিং — স্ট্রিপে জেলা এখনও আছে (তথ্য), ঝুঁকিও হিসাব হয়েছে। |
| `wizard-17-defect-fix-d-rejected-reading-panel.png` | **(d)** প্যানেল: "নির্ভুলতা: প্রত্যাখ্যাত (≈300 মিটার)" + "⚠ নির্ভুলতা কম হওয়ায় এই অবস্থানটি রোগ-অগ্রাধিকার হিসেবে ব্যবহার করা হয়নি"। |
| `wizard-18-defect-fix-d-rejected-reading-result.png` | **(d)** পুরো ফলাফল-ধাপ। |
| `wizard-19-defect-fix-d-control-good-accuracy-strip.png` | **(d-কন্ট্রোল)** ৮ মিটারের রিডিং, আবহাওয়া ব্লক — A/B-র নিয়ন্ত্রণ দিক। |
| `wizard-20-defect-fix-d-control-good-accuracy-result.png` | **(d-কন্ট্রোল)** শীর্ষ প্রার্থীর আস্থা ৮১%। |
| `wizard-21-defect-fix-d-rejected-ab-strip.png` | **(d-পরীক্ষা)** ৩০০ মিটারের রিডিং, আবহাওয়া ব্লক — A/B-র পরীক্ষা দিক। |
| `wizard-22-defect-fix-d-rejected-ab-result.png` | **(d-পরীক্ষা)** শীর্ষ প্রার্থীর আস্থা ৭৬% — জেলা-অগ্রাধিকার ছাড়া। |
| `wizard-23-defect-fix-e-weather-blocked-strip.png` | **(e)** আবহাওয়া ব্লক — স্ট্রিপে ঝুঁকির কোনো সংখ্যা নেই: "ঝুঁকি: পাওয়া যায়নি"। |
| `wizard-24-defect-fix-e-weather-blocked-panel.png` | **(e)** প্যানেল: "ঝুঁকি স্কোর পাওয়া যায়নি / আবহাওয়ার তথ্য আসেনি … কোনো স্কোর দেখানো হচ্ছে না।" অবস্থান-ব্লকে আসল জেলা আছে। |
| `wizard-25-defect-fix-e-weather-blocked-result.png` | **(e)** নির্ণয় সম্পূর্ণ, ঝুঁকি ছাড়াই। |
