# Anonymous-first CABI identity

CABI diagnosis remains usable without creating a profile. Profile creation is optional and does not require Google sign-in, an email address, a password, OTP, or a recurring login.

## Identity model

- `cabi_users` stores a permanent public CABI ID and optional profile details.
- `cabi_user_devices` stores a SHA-256 hash of each device's 256-bit bearer key. The raw key exists only on the linked device.
- A high-entropy recovery code is generated once at profile creation. Only its SHA-256 hash is stored in Turso.
- Linking a new device requires both the public CABI ID and recovery code. Each successful link issues a new independent device key.
- Device keys do not expire automatically. A device remains linked until its local app data is cleared or its database key is revoked.
- Profile changes are written to Turso and are available when any linked device reloads the profile.

## API

- `POST /api/profile` with `action: "create"`: creates a profile and first device key.
- `POST /api/profile` with `action: "link"`: links another device using CABI ID and recovery code.
- `GET /api/profile`: reads the profile for the current device key.
- `PATCH /api/profile`: updates the profile for the current device key.

All database access is server-side. Turso credentials are never exposed to the browser. API responses are marked `Cache-Control: no-store`.

## Privacy and limitations

- Email and phone are optional user-entered fields; CABI does not read device accounts or contacts.
- No precise GPS or device advertising ID is collected for identity.
- The recovery code is shown once. Users should store it privately; anyone with both the CABI ID and recovery code can link another device.
- Device keys are bearer credentials stored in browser local storage. Clearing site/app data removes the local key; the recovery code is then required to reconnect.
- This change synchronizes the profile identity only. Existing case records remain governed by the app's existing local-first case workflow and metadata sync; it does not yet migrate or synchronize a user's full case history across devices.
- If Turso is unavailable, profile creation and cross-device linking report that synchronization is unavailable. Diagnosis itself remains usable.
