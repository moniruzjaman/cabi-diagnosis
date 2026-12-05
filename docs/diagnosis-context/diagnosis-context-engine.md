# Diagnosis Context Engine

`src/intelligence/diagnosisContext.js` assembles the three inputs the structured
diagnosis flow was blind to — the **crop database**, **live geolocation** and the
**weather risk engine** — into a single, honest diagnosis-context object.

It is a pure ESM module: no React, no network, no filesystem, no side effects.
The caller supplies the already-fetched weather; the module only reads it.

It composes, and does not duplicate, the existing layers:

| Layer | Source of truth | Used for |
| --- | --- | --- |
| Canonical crop identity | `src/data/canonicalCrops.js` | crop id, season, variant, labels |
| Display registry | `src/data/cropRegistry.js` | registry group, Bangla display label |
| Crop disease database | `src/data/cropDiseases.js` | disease-record count for the crop |
| Species engine | `src/intelligence/diseaseEngine.js` | disease pool, districts, seasonality |
| District coordinates | `src/intelligence/districtCoords.js` | nearest district from GPS |
| GPS precision | `src/intelligence/gpsPrecision.js` | accuracy tier + rejection |
| Risk radar | `src/intelligence/riskRadar.js` | weather-driven crop risk |
| Bangla calendar | `src/data/cropCalendar.js` | current Bangla month for seasonality |

The cause-group triage layer (`src/intelligence/causeTriageEngine.js`) is **not**
duplicated here: this module produces *context* (where, when, how risky), the triage
layer produces the *cause kind*, and the species engine produces the *candidate
list*. The three compose side by side.

## Exported API

### `buildDiagnosisContext(input)` → `DiagnosisContext`

The one-call entry point. `input` may carry:

| Field | Type | Meaning |
| --- | --- | --- |
| `crop` | `string | Object | null` | crop identity: canonical id (`"rice"`), registry display string (`"ধান (বোরো) / Rice - Boro"`), alias, or an object with `id`/`cropId`/`name`/`bn`/`label` |
| `position` | `Object` | live position: `{lat, lng, accuracy}` (the app's field-location shape) or `{latitude, longitude, accuracyMeters}`; `source` may be attached |
| `latitude` / `longitude` / `accuracyMeters` | `number` | flat alternative to `position` |
| `positionSource` | `string` | where the position came from (default `"device_gps"`) |
| `weather` | `WeatherData | null` | the **full** `fetchWeather()` payload (`current`, `hourly`, `daily`, `agriculturalIndices`, `location`, `fetchedAt`). The simplified App.jsx weather state must **not** be passed — it has no `agriculturalIndices`/`fetchedAt` |
| `stage` | `string` | growth-stage id; defaults to `"vegetative"` |
| `activeCrops` | `ActiveCrop[]` | caller-built crops; when omitted a minimal crop is derived from the resolved crop |
| `now` | `Date | number` | clock override (deterministic tests) |

Returns `{ crop, geo, risk, priors, currentMonth, modelLimitations }`.

#### `crop` — `CropContext`

| Field | Meaning |
| --- | --- |
| `input` | the raw crop input as given |
| `ok` | true when a canonical crop was resolved |
| `canonicalId` | canonical crop id (e.g. `"rice"`), else null |
| `labelBn` | Bangla crop label (keeps the variety: `"ধান (বোরো)"`) |
| `labelEn` | English crop label |
| `season` | `"boro" | "aman" | "aus"` when known, else null |
| `variant` | variety slug when known, else null |
| `registryGroup` | the registry group key the crop is listed under (e.g. `"ধান / Rice"`) |
| `registryGroupBn` | the Bangla half of that group (e.g. `"ধান"`) |
| `registry` | true when the crop is registry-backed |
| `dbDiseaseCount` | number of records in the crop disease database (`cropDiseases.js`) |
| `engineDiseaseCount` | number of records in the species engine (`diseaseEngine.js`) |
| `canonicalError` | `null` on success, else `"empty" | "unknown" | "ambiguous"` — the reason from `resolveCanonicalCrop()` |
| `canonicalErrorCandidates` | candidate ids when the input was ambiguous |

#### `geo` — `GeoContext`

| Field | Meaning |
| --- | --- |
| `available` | a valid coordinate pair was supplied |
| `latitude` / `longitude` | the position, or null when it was invalid |
| `district` | Bangla district name from `nearestDistrict()`, or null — never guessed, never defaulted to Dhaka |
| `accuracyMeters` | the reported GPS accuracy |
| `accuracyTier` | `"high" | "medium" | "low" | "rejected"` (raw tier from `getAccuracyTier()`) |
| `accuracyTierBn` | Bangla label of that tier |
| `precisionTier` | `"high" | "medium" | "low"` — the band shown to the farmer; a rejected reading is reported at the low-precision band |
| `precisionTierBn` | Bangla label of that band (a rejected reading shows `"কম নির্ভুলতা"`) |
| `usable` | safe to use as a diagnosis prior (valid coords **and** accuracy within 25 m) |
| `rejected` | the reading was rejected for accuracy (`> 25 m`) |
| `source` | where the position came from |
| `labelBn` | one-line Bangla summary, e.g. `"নাটোর (মাঝারি নির্ভুলতা)"` |

#### `risk` — `RiskContext`

| Field | Meaning |
| --- | --- |
| `available` | a crop-specific risk score exists |
| `riskLevel` | `"low" | "medium" | "high" | "unknown"` |
| `overallRiskScore` | heuristic score (never a calibrated probability); **null** whenever no score exists |
| `topDiseaseId` | the highest-scoring disease in the radar (only when its risk > 0), else null |
| `topDiseaseNameBn` | its Bangla name |
| `topPestNameBn` | the highest-scoring pest (only when its risk > 0) |
| `dataFreshness` | `"current" | "stale" | "unavailable"` |
| `scoutingAction` | the scouting-first action from the radar, or null (never a spray instruction) |
| `stage` | the growth stage the radar ran with |
| `stageDefaulted` | true when `"vegetative"` was substituted |
| `modelLimitations` | the radar's limitations plus the context's own (Bangla) |

#### `priors` — `ContextPriors`

| Field | Meaning |
| --- | --- |
| `districtDiseaseIds` | crop-pool diseases that list the live district (empty when the district is unknown or the reading was rejected) |
| `seasonalDiseaseIds` | crop-pool diseases whose `seasonality` covers the current Bangla month |
| `cropPool` | the crop's species-engine diseases as `{id, name, nameBn, causalType, districts, seasonality}` |

Plus `currentMonth` on the context root — the current Bangla month (`"পৌষ"` is index 0).

### `applyContextPriors(disease, context, options)` → `ContextPriorResult`

Applies the three priors to one candidate, in order and each small:

1. **district** — `disease.districts` contains the live district → `+5`
2. **season** — `disease.seasonality` contains the current Bangla month → `+3`
3. **risk** — the radar's top disease id equals `disease.id` → `+4`

Rules (deliberately conservative, mirroring `applyTriagePrior()`):

- a match gets a small boost;
- a **non-matching candidate is never penalised**;
- a candidate whose taxonomy is unknown (no `districts`, no `seasonality`, no id) is
  **never penalised and never boosted** — the alignment is reported as `null`;
- the result is **never below** the un-priorised confidence.

`options`: `baseConfidence` (default `0`), `ceiling` (default `100`), and the
per-prior `districtBoost` / `seasonBoost` / `riskBoost` (defaults from
`CONTEXT_PRIOR_BOOSTS`).

Returns `{ confidence, aligned, districtAligned, seasonalAligned, riskAligned }`.

### Other exports

| Export | Purpose |
| --- | --- |
| `resolveCropContext(cropInput)` | the crop block on its own |
| `resolveGeoContext(position)` | the geo block on its own |
| `resolveRiskContext(input)` | the risk block on its own |
| `buildContextPriors({crop, geo, month})` | the prior pools on their own |
| `currentBengaliMonth(now?)` | the current Bangla month (`BENGALI_MONTHS[date.getMonth()]`) |
| `cropIdentityOf(value)` | pulls a crop identity out of a string or an object |
| `DEFAULT_GROWTH_STAGE` | `"vegetative"` |
| `CONTEXT_PRIOR_BOOSTS` | `{district: 5, season: 3, risk: 4}` |
| `CONTEXT_PRIOR_CEILING` | `100` |
| `CONTEXT_MODEL_LIMITATIONS` | the English disclosure list attached to every context |

## Honesty contract

- **No fabricated risk.** Without weather, `risk.available` is `false` and
  `risk.overallRiskScore` is `null`; the radar's own "unknown" result is passed
  through unchanged. No number appears anywhere in the context.
- **No fabricated district.** A district comes from `nearestDistrict()` only; out-of-range
  or missing coordinates leave it `null`.
- **No silent low-precision trust.** A reading worse than `ACCURACY_REJECTION_THRESHOLD`
  (25 m) yields `usable: false`, `rejected: true` and the low-precision tier label; such a
  district is never used as a prior.
- **No invented crop identity.** `resolveCanonicalCrop()` decides, and its reason
  (`"empty" | "unknown" | "ambiguous"`) is surfaced on the result.
- **modelLimitations everywhere.** The context root carries the English disclosure list
  (the voice used by `causeTriageEngine.js` and `diagnosisMerger.js`); the risk block
  carries the radar's own Bangla limitations (the voice shown by `RiskRadarWidget.jsx`).

## Changed files

| File | Change |
| --- | --- |
| `src/intelligence/diagnosisContext.js` | **new** — the diagnosis-context engine (pure module) |
| `src/intelligence/__tests__/diagnosisContext.test.mjs` | **new** — 104 assertions covering crop resolution, geo precision, risk honesty, the prior pools and `applyContextPriors` |
| `docs/diagnosis-context/diagnosis-context-engine.md` | **new** — this document |

No other file was touched. `src/buildMeta.js` and `api/_lib/buildInfo.js` are
auto-generated and were restored byte-for-byte after the build.

## Verification

```
cd /workspace/cabi-diagnosis && npm test
```

```
  PASS offline/test-ensemble.mjs              —     —  exit=0
  PASS auditDb.test.mjs                     26p    0f  exit=0
  PASS canonicalCrops.test.mjs            1078p    0f  exit=0
  PASS caseSyncApi.test.mjs                 29p    0f  exit=0
  PASS causeTriageEngine.test.mjs           88p    0f  exit=0
  PASS designTokens.test.mjs                74p    0f  exit=0
  PASS diagnosisContext.test.mjs           104p    0f  exit=0
  PASS diagnosisMerger.test.mjs             29p    0f  exit=0
  PASS diagnosisMergerEvidence.test.mjs     40p    0f  exit=0
  PASS diseaseEngine.test.mjs               16p    0f  exit=0
  PASS districtCoords.test.mjs              24p    0f  exit=0
  PASS fieldGeofence.test.mjs                 —     —  exit=0
  PASS gpsPrecision.test.mjs                23p    0f  exit=0
  PASS inboundContext.test.mjs             123p    0f  exit=0
  PASS integrationFlow.test.mjs             25p    0f  exit=0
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
  PASS syncQueue.test.mjs                   55p    0f  exit=0
  PASS validationApi.test.mjs               25p    0f  exit=0
  PASS visionRouting.test.mjs              370p    0f  exit=0
  PASS wizardCaseRoundTrip.test.mjs         22p    0f  exit=0
  PASS wizardNavigation.test.mjs            54p    0f  exit=0
─────────────────────────────────────────────────────────────
  TOTAL: 2558 passed, 0 failed across 31 suites

✓ All suites passed
```

```
cd /workspace/cabi-diagnosis && npx eslint src/ api/ --ext .js,.jsx --no-warn-ignored
```

```
(no output — exit code 0)
```

```
cd /workspace/cabi-diagnosis && npx prettier --check "src/**/*.{js,jsx,css}" "api/**/*.js"
```

```
Checking formatting...
All matched files use Prettier code style!
```

```
cd /workspace/cabi-diagnosis && npm run build
```

```
✓ built in 25.76s
[strip-crossorigin] dist/index.html is clean (no crossorigin on script/stylesheet)
[build-stamp] dist/index.html stamped: v5.0.0 @ 7450c81
[build-stamp] dist/manifest.json stamped: v5.0.0
```

## Assumptions

1. **The caller supplies the weather.** The module never fetches. The weather must be the
   full `fetchWeather()` payload — the simplified App.jsx state
   (`{temp, feelsLike, humidity, rain24h, windSpeed, uvIndex}`) has no
   `agriculturalIndices`/`fetchedAt` and would make the radar throw inside
   `operationWindows.js`.
2. **A risk score needs a crop.** `risk.available` is only true when a crop was
   resolved *and* the radar produced a number; a weather-only score is not a crop risk,
   so it is not reported — `overallRiskScore` stays `null` and `riskLevel` stays
   `"unknown"` (the reason is disclosed in `risk.modelLimitations`).
3. **The default stage is recorded, not hidden.** When no growth stage is supplied the
   radar runs with `"vegetative"` (the same default `RiskRadarWidget.jsx` uses) and
   `risk.stageDefaulted` is true.
4. **The month mapping follows `cropCalendar.js`.** `BENGALI_MONTHS[0] === "পৌষ"`
   maps to Gregorian month 1, so the current Bangla month is
   `BENGALI_MONTHS[new Date().getMonth()]` — the same convention the species engine's
   `seasonality` values use. `input.now` overrides the clock for deterministic tests.
5. **A rejected GPS reading still reports its district.** The district is a fact about
   the nearest centroid, so it is shown next to the rejection; but `geo.usable` is
   false, so it never feeds a prior.
6. **The Bangla month is a Gregorian-month approximation.** The app maps months
   1:1 (`পৌষ` = January) rather than following the lunar calendar, so the seasonal
   prior can be up to half a month off the true Bangla date. This limitation is
   inherited from `cropCalendar.js` and is disclosed in the context limitations.
7. **Outside Bangladesh, a district is still assigned.** `nearestDistrict()` returns the
   nearest Bangladeshi centroid for any valid coordinate; the context discloses this
   rather than adding a second geo-fence.
