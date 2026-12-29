# CABI Plantwise 2.0 — Field-ready release plan

## Release intent
Improve the existing CABI Plantwise / Plant Detective experience without replacing its diagnosis engine, six-pillar home, CABI learning resources, case manager, or AgriChem connection.

## Implemented in this release branch
- Extend the existing persisted Bangla font-size control from 85–150% to 85–200%.
- Add a persistent outdoor high-contrast palette for use in bright field conditions.
- Keep light and dark themes available; selecting either standard theme exits outdoor mode.
- Improve the font-size preview copy and add scalable root typography support.
- Strengthen keyboard focus visibility in outdoor mode.
- Keep all additions local-first and compatible with the existing free-tier architecture.

## Next implementation waves
### Wave 2 — workflow reliability
- Add resumable local drafts to the diagnosis wizard.
- Make synchronization states and recovery actions consistent across dashboard and case views.
- Implement conflict review only after documenting the current local/server merge policy; never silently overwrite case evidence.
- Add explicit retry and offline continuation for authentication failures.

### Wave 3 — field learning
- Recommend CABI learning resources from the crop, symptoms, and confirmed case outcome.
- Add before/after photo comparison and a clear observation timeline.
- Clarify AgriChem treatment information in a safe order: cultural and biological IPM first, then regulated chemical details, PHI, PPE, and resistance rotation.

### Wave 4 — release hardening
- Verify Android small-screen and tablet layouts.
- Verify Bangla and English copy, light/dark/outdoor themes, keyboard access, and 200% text size.
- Test offline diagnosis, saved cases, reconnect and sync recovery.
- Run lint, formatting, intelligence tests, offline tests, registry validation, and production build.
- Check the deployed Vercel app and social preview after merge.

## Release guardrails
- No paid services, paid APIs, or paid asset generation.
- No new navigation layer unless a real usability test demonstrates a need.
- Preserve the current data model and diagnosis behavior unless regression tests prove a safe improvement.
- Do not merge or deploy this branch until CI and the release checks are green.
