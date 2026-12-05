# রোগ নির্ণয় পাইপলাইন — ভিজ্যুয়াল ব্যাখ্যা পাতা

**What this is**

A single, self-contained HTML page that explains the Plant Detective diagnosis pipeline to
the project owner and to the farmers / extension officers who read the app's documentation.
It shows the five stages in the order the data actually flows, the hand-off between them,
and — deliberately, visibly — the limits of what each stage can honestly claim.

```
ফসল ডেটাবেস → লাইভ জিওলোকেশন → রিস্ক ইঞ্জিন → কারণগোষ্ঠী ট্রায়াজ → রোগ নির্ণয়
```

Three of those engines — the **crop database**, **live geolocation** and the **risk
engine** — were blind to the diagnosis flow; `src/intelligence/diagnosisContext.js` now
assembles them into one diagnosis-context object, so they run inside a single
farmer-facing diagnosis. They are marked **"নতুন"** on the pipeline visual. The
cause-group triage is a separate, later stage (added by commit `7450c81 feat(diagnosis):
add field-guide cause-group triage layer`) and is marked **"নতুন স্তর"**. Species
diagnosis (stage 5) predates both.

## Where it lives

| File | What it is |
| --- | --- |
| `docs/diagnosis-context/diagnosis-pipeline.html` | The page itself. One file, ~383 KB, all CSS/JS/fonts inlined. |
| `docs/diagnosis-context/diagnosis-pipeline.md` | This note. |
The two full-page screenshots (1280 px and 390 px) are capture artifacts. They are attached
to the pull request instead of being committed: the branch transport available for this
change carries text only and would corrupt binary files.
The two full-page screenshots (1280 px and 390 px) are capture artifacts. They are attached
to the pull request instead of being committed: the branch transport available for this
change carries text only and would corrupt binary files.

## How to open it

It is plain HTML with **zero external requests** — no stylesheet, script, font or image URL.
Open it straight from disk:

```bash
xdg-open docs/diagnosis-context/diagnosis-pipeline.html      # Linux
open docs/diagnosis-context/diagnosis-pipeline.html          # macOS
start docs/diagnosis-context/diagnosis-pipeline.html         # Windows
```

or serve it over HTTP if you prefer a URL:

```bash
python3 -m http.server 8000 --directory docs/diagnosis-context
# → http://localhost:8000/diagnosis-pipeline.html
```

It also renders correctly with the network disabled — that is verified, see below.

## Where every fact came from

Every number, name, colour and URL on the page was derived programmatically from these
modules (counts were computed by importing the real ES modules, not by reading comments):

| Fact on the page | Source |
| --- | --- |
| 7 cause groups — Bangla name, icon, colour, English id | `src/data/fieldGuideCauseGroups.js` → `CAUSE_GROUPS` |
| 13 canonical symptoms | same file → `TRIAGE_SYMPTOMS` |
| 5 observation axes: 6 parts / 6 distributions / 5 environments / 4 onsets | same file → `TRIAGE_PARTS`, `TRIAGE_DISTRIBUTIONS`, `TRIAGE_ENVIRONMENTS`, `TRIAGE_ONSETS` |
| 34 observation options (13+6+6+5+4) | sum of the four axis lists above |
| 11 conjunctive signal rules | same file → `CAUSE_GROUP_SIGNALS` |
| Which axes carry evidence for which group (the matrix) | same file → `CAUSE_GROUP_RULES` |
| Verbatim screening disclaimer | same file → `TRIAGE_DISCLAIMER_BN` |
| CABI attribution, ISBN 978-1-78064-676-3, CC BY-NC 4.0 | same file → `FIELD_GUIDE_SOURCE` |
| 19 crop groups, 203 crops | `src/data/cropRegistry.js` → `CROP_REGISTRY`, `CROP_FLAT` |
| 24 canonical + 177 derived = 201 crop identities | `src/data/canonicalCrops.js` → `CANONICAL_CROPS`, `DERIVED_CROPS` |
| 11 crops / 57 disease entries; causes fungal·bacterial·viral·insect | `src/data/cropDiseases.js` → `CROP_DISEASES` |
| 64 districts with coordinates | `src/intelligence/districtCoords.js` → `DISTRICT_COORDS` |
| GPS tiers high/medium/low/rejected; 25 m rejection threshold | `src/intelligence/gpsPrecision.js` → `getAccuracyTier`, `ACCURACY_REJECTION_THRESHOLD` |
| Risk bands 0–25 / 26–50 / 51–75 / 76–100 | `src/intelligence/riskEngine.js` → `RISK_THRESHOLDS.levelBands`, `getRiskLevel` |
| 14 risk categories; confidence clamped 50–82 | `src/intelligence/riskEngine.js` → `computeRiskDashboard`, `deriveConfidenceWithLimitations` |
| Safety gates (<25 info · 25–50 scouting · >50 alert) | `src/intelligence/riskRadar.js` header comment |
| `riskLevel: unknown`, `score: null`, `current|stale|unavailable` | `src/intelligence/riskRadar.js` → `computeRiskRadar`, `assessFreshness` |
| Bangla risk-level labels (কম / মাঝারি / বেশি / অনেক বেশি / অজানা) | `src/components/cases/RiskRadarWidget.jsx` → `RISK_COLORS` |
| "score = count of matching clues, never a probability" + the other `modelLimitations` | `src/intelligence/causeTriageEngine.js` → `triageCauses` |
| Clue-count → confidence band (≥3 high, ≥1 medium) | same file → `bandFor`, `BAND_BN` |
| Species prior (+6, floor 40, ceiling 92), group penalty | same file → `applyTriagePrior` |
| Merged weights onnx 0.5 / symptom_wizard 0.3 / copilot 0.2; `diagnosisStatus: 'candidate'` | `src/intelligence/diagnosisMerger.js` → `SOURCE_WEIGHTS`, `mergeDiagnoses` |
| Species ranking, weather-based disease forecast | `src/intelligence/diseaseEngine.js` → `getDiseasesByCrop`, `generateDiseaseForecast` |
| The three formerly-blind engines assembled into one run | `src/intelligence/diagnosisContext.js` → `buildDiagnosisContext` (crop identity + district + risk, with `CONTEXT_MODEL_LIMITATIONS`) |
| The GPS degradation box: a **rejected** reading still reports its nearest-centroid district (a fact) but is excluded from the priors, while a position with **no established origin** reports no district at all | `src/intelligence/diagnosisContext.js` → `resolveGeoContext` (`available` / `usable`), `src/utils/locationPosition.js` → `isTrustedPositionSource` |
| Where each stage runs in the UI | `src/components/diagnose/wizardLogic.js`, `src/components/cases/RiskRadarWidget.jsx`, `src/components/cases/FieldLocationPicker.jsx`, `src/components/IdentificationWorkspace.jsx` |
| Every colour on the page (light + dark) | `src/data/themes.js` → `lightThemeFull`, `darkThemeFull` |
| e-book URL | `src/data/ebookLinks.js` → `DIAGNOSTIC_FIELD_GUIDE.liveUrl` (also `FIELD_GUIDE_SOURCE.liveUrl`) |
| Live app URL | `src/data/ebookLinks.js` → `PLANT_DETECTIVE_LIVE.url` |
| Repo URL | `package.json` → `repository.url` |

### The GPS degradation box was corrected

The page used to claim that a **rejected** GPS reading makes the app report no district
("রিডিং প্রত্যাখ্যাত হলে অ্যাপ জেলা বানিয়ে বসায় না"). That was never the shipped behaviour — and the
engine's own test asserts the opposite ("the district is still reported next to the rejected
reading"). The real mechanism, now stated on the page, is:

- a **rejected** reading (accuracy worse than 25 m) still reports the district derived from the
  nearest centroid — that centroid is a fact — but the reading is **excluded from the diagnosis
  priors**, and the risk score is still computed;
- a position with **no trustworthy origin**, or no position at all, reports the district as
  unavailable and the risk section as unavailable.

The "unavailable" claim therefore moved to the no-position case, where it is true. The
honesty-contract card that repeated the same wrong sentence was corrected as well.

### One discrepancy worth knowing about

`src/data/cropRegistry.js` ends with the comment *"205 crops across 19 groups"*, and
`src/data/canonicalCrops.js` repeats *"the 205 selectable display strings"*. Importing the
real modules and counting gives **203** crops in **19** groups (`CROP_FLAT.length === 203`).
The page shows **203** and the source table calls out the stale comment, so the page never
contradicts itself.

## Design notes

- **Palette** is the app's own: `src/data/themes.js` `lightThemeFull`, with a
  `prefers-color-scheme: dark` variant from `darkThemeFull`. No invented colours.
- **Type** is Noto Sans Bengali (400/700) with Noto Serif Bengali (700) for display
  headlines — the same families the app loads from Google Fonts and the same ones the
  companion e-book ships. The `woff2` files are **embedded as base64 data URIs**, so the page
  needs no network at all. (Offline was a hard requirement, so no webfont CDN and no
  external stylesheet are used; `system-ui`/generic mono are the only fallbacks.)
- **Illustration** is hand-authored inline SVG (field, phone, GPS pin, weather, leaf lens).
  An AI-generated hero was attempted through the Matrix connector
  (`connector__matrix__generate_image`) and rejected with `err_code: 402` — the account has
  no purchased credits available for image generation — so the page carries a vector
  illustration instead of a raster one. Nothing is fetched from the network either way.
- **Bilingual**: user-facing labels are Bangla-first with the English technical term in
  parentheses, matching the style in `fieldGuideCauseGroups.js`. Code identifiers, file paths
  and CSS/JS stay English.
- The scroll-reveal is progressive enhancement: with JS disabled (or in print) every section
  is visible.

### Embedded fonts

The page inlines four Noto variable fonts (two families, two scripts each) as base64 woff2.
Each font was range-limited to the weights the page actually uses (sans 400-700, serif 700) and
subset to the codepoints the page can render, which keeps the file self-contained without
shipping a whole typeface. `recalc_bounds` was left off and the original glyph ids retained, so
the rendered layout matches the unsliced fonts: the page height is unchanged and one element out
of 809 differs, by 6 px.

## Verification performed

Rendered in headless Chromium (Playwright) with **every http(s) request aborted**:

| Check | Result |
| --- | --- |
| External network requests during render | **0** |
| Failed requests | **0** |
| Console errors / page errors | **0** / **0** |
| Embedded font faces loaded | 6 / 6 |
| Horizontal overflow at 1280 px and 390 px | none (`scrollWidth === clientWidth`) |
| Fact audit — 80 assertions against the source modules | **80 / 80 pass** |
| GPS degradation boxes present (rejected reading + no position) | **2 / 2** |
| The old "a rejected reading makes up no district" claim on the page | **gone** (0 occurrences) |
| Page size | ~383 KB, single file |

Screenshots were taken after scrolling the full page so that every scroll-reveal section was
triggered before capture, at 1280 px and 390 px. They are attached to the pull request
rather than committed — the branch transport used for this change is text-only and would
corrupt binary files.

Every number that appears in the rendered page text was listed and reconciled:
`0–25, 26–50, 51–75, 76–100, 0–100, 0.2, 0.3, 0.5, 1–5, 01–05, 2, 4, 6, 7, 11, 13, 14, 19,
24, 25, 34, 40–92, 50, 50–82, 57, 64, 75, 177, 201, 203, 205 (the stale-comment note),
978-1-78064-676-3 (ISBN)` — all accounted for.
