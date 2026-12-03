# Simulator tests (Maestro)

UI flows that drive the app in the iOS Simulator with Expo Go. They need the Mac's
API running (`backend`, with `EMAIL_CODE_FIXED=123456`) and a dev server:

```bash
npx expo start --go --port 8082          # the flows open exp://172.16.27.29:8082
```

Change the address in `open-app.yaml` if your Mac's IP differs. Install Maestro once:
`brew tap mobile-dev-inc/tap && brew install mobile-dev-inc/tap/maestro`.

| Flow | What it checks |
|---|---|
| `login.yaml` | Log in as `-e EMAIL=…` (password `training2026`) |
| `logout.yaml` | Log out from Home → Settings |
| `workout-test-week-fail.yaml` | A lift below the athlete's best shows "One more go" and the server records it as failed (steps to prepare an account are at the top of the file) |

Each run should use a **fresh account** (`npm run dev:account -- qa.simN@example.com baseball male 17` in `backend/`):
a finished workout can't be redone.

## Known limits
- Maestro taps the middle of partly visible rows, which can land on the footer bar: scroll a row fully into view before tapping it.
- Tapping rows while they animate open is unreliable, so the warm-up is completed through the API (`npm run dev:warmup -- <email>`).
- iOS only. The Android keyboard and back button need an Android emulator or a phone.

App unit tests: `npm test` (Node's built-in runner, `src/**/*.test.ts`).
