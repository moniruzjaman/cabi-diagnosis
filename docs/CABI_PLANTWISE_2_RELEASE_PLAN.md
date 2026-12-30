# CABI Plantwise 2.0 — Field-ready release plan

## Release intent
Improve the existing CABI Plantwise / Plant Detective experience without replacing its diagnosis engine, six-pillar home, CABI learning resources, case manager, or AgriChem connection.

## Delivered in the merged accessibility wave (PR #113)
- Persistent Bangla font-size control up to 200%.
- Persistent outdoor high-contrast palette, with light/dark themes retained.
- Improved Bangla preview copy and keyboard focus visibility.
- Free-first, local-first implementation.

## Delivered in this workflow-completion wave
- Diagnosis wizard selections auto-save locally and restore after reload or accidental navigation.
- Draft storage is versioned and expires after 30 days.
- Drafts contain only crop and symptom selections; no photos, file names, GPS, weather or generated diagnosis are persisted.
- A restored-draft notice lets the user continue or discard the draft.
- Unit tests cover sanitization, expiry, restore, clearing and empty-draft behavior.
- Removed the simulated sync-conflict prompt. A failed metadata upload is not proof of a server-side data conflict, and presenting it as one could mislead users.
- Added a clear chemical-use safety note when IPM advice contains a chemical option: chemical control is a last resort, and registration, label, PHI, PPE and MoA must be checked.

## Existing capabilities retained (not duplicated)
- Offline-first diagnosis and evidence review.
- Local case manager, observation/treatment/evaluation timeline, and user-consented case thumbnails.
- Metadata-only sync queue with retry and manual recovery.
- Case JSON export/import for farmer-to-officer transfer; images and precise GPS are stripped.
- CABI guide sections for diagnostic protocol, ETL, nutrient disorders, IPM and resistance.
- Diagnosis results link to the contextual CABI field-verification workbench, showing the selected crop and triage category.
- Case details compare the first and latest consented observation photos side by side when at least two photos exist; the existing timeline remains available.
- AgriChem portal and product safety tools.

## Explicit limitation — server conflict review
The current sync contract is metadata-only POST/upsert and does not provide a complete server-side case snapshot/version history for a three-way merge. Therefore a genuine server conflict-review workflow is not claimed as delivered. The app keeps the local case authoritative and exposes sync status/retry. A future conflict resolver must first introduce a versioned GET/ETag or revision contract and tests that prove observations, treatments and evidence are never silently overwritten.

## Remaining release hardening
- Test Android small-screen and tablet layouts, including 200% text scaling and outdoor mode.
- Verify offline diagnosis, draft restore, saved cases, reconnect and sync recovery on real devices.
- Run lint, formatting, offline model tests, intelligence tests, registry validation and production build.
- Check the deployed Vercel app and social preview after merge.
- Verify the photo comparison on Android and confirm that observation thumbnails remain consented and device-local.

## Release guardrails
- No paid services, paid APIs, or paid asset generation.
- No new navigation layer unless usability testing demonstrates a need.
- Preserve the current data model and diagnosis behavior unless regression tests prove a safe improvement.
- Do not merge or deploy to production until CI and release checks are green.
