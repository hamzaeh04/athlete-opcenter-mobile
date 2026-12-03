# Workout edge cases

How the app and API behave when a workout doesn't go the normal way: it's left
unfinished, the app is killed, the phone is offline, the date changes, or
someone else uses the phone. Each row says what happens now and where it's
handled, so it can be tested.

"Has work" means at least one exercise was logged, ticked, skipped or swapped.
A session with no work is only a workout someone opened.

## Unfinished workouts

| # | Situation | What happens | Where |
|---|---|---|---|
| 1 | Workout left unfinished, app killed, opened the **next day** | Home shows an **Unfinished workout** card for yesterday: exercises done, sets logged, and **Resume**, **Save as is** and **Discard it** (with a confirmation). Works offline from the phone's copy. | API `GET /v1/workouts/today` → `unfinished`; `DashboardScreen` |
| 2 | Left unfinished for **2 or more days** | The API saves it as it stood when the app next loads today: summary, weights, PRs, and the streak if it met the minimum. Home says so once ("We saved your unfinished Monday workout"). | `SessionsService.housekeeping` |
| 3 | A workout was only **opened**, never trained | No session is created: **Start workout** or the first logged set starts it. Older empty sessions are deleted by the clean-up, and Home never shows **RESUME** for one. | `WorkoutScreen`, `housekeeping` |
| 4 | **Resume** yesterday's from the card | The workout opens on yesterday's date with a note saying so; finishing it shows that workout's name on Workout Complete. | `WorkoutScreen`, `WorkoutCompleteScreen` |
| 5 | **Save as is** | The session is completed as of its last activity; the card is replaced by "Monday's workout saved · N sets". | `DashboardScreen` |
| 6 | **Discard it**, online or offline | The session is deleted; the card goes at once and the discard syncs later if offline. A completed workout can't be discarded (`session_completed`). | `session.discard` mutation |
| 7 | Finishing hours later (next morning) | Duration runs to 10 min after the last logged activity, never more than 4 h, instead of "18 hours". | `trainingMinutes` (API and app) |

## Finishing

| # | Situation | What happens | Where |
|---|---|---|---|
| 8 | **Finish** with nothing logged | "Nothing logged yet": **Keep training** or **Discard workout**. No empty workout is recorded. | `WorkoutScreen.finish` |
| 9 | **Finish** before the minimum (warm-up + 2 main lifts + cool-down) | "Finish early?" shows progress and explains it won't count toward the streak; what was logged is saved either way. Replaces the old cool-down-only warning. | `WorkoutScreen.finish` |
| 10 | Opening a **completed** workout | View only: no inputs, ticks, skips, swaps or gym switch. The API refuses edits to it (`session_completed`), so stats and PRs stay as they were counted. | `ItemCard readOnly`, `SessionsService.apply` |
| 11 | Double-tap **Finish** | The button shows a spinner and ignores taps until saving ends. | `PrimaryButton loading` |

## Dates and time

| # | Situation | What happens | Where |
|---|---|---|---|
| 12 | Workout runs **past midnight** | It stays on the day it started. Home moves to the new day and shows the old one in the Unfinished card if it's still open. | `WorkoutScreen` (date fixed on open) |
| 13 | App left in the background overnight | "Today" updates when the app comes back to the foreground, and every minute while open; Home loads the new day. | `useToday` in `training.tsx` |
| 14 | Athlete travels to another time zone | The profile's time zone is updated at sign-in and app start; "today" follows it; an open workout keeps its date. | `session.tsx`, `useToday` |
| 15 | Weekend | Rest day with the optional bonus mobility session (which starts on its button, as before). | unchanged |

## Offline, killed app, sync

| # | Situation | What happens | Where |
|---|---|---|---|
| 16 | App killed mid-workout, same day | Sets, ticks and the session are saved on the phone as they happen; **RESUME** opens the first unfinished exercise. | unchanged (`training.tsx` local store) |
| 17 | Logging with no connection | Changes queue on the phone and sync every 30 s and on returning to the app; resent changes are recognised and ignored. | unchanged |
| 18 | Opening the app with no connection | Opens with the account and plan saved on the phone instead of an error page; refreshes quietly when the API answers. | `session.tsx` |
| 19 | Weak connection | Requests give up after 15 s and count as offline instead of hanging. | `api/client.ts` |
| 20 | Two phones on one account | One session per day; simultaneous writes are retried against the latest copy. | unchanged |

## Accounts on a shared phone

| # | Situation | What happens | Where |
|---|---|---|---|
| 21 | **Another athlete signs in** on the same phone | The queue, local sessions and offline plan are kept per account. Before this, the second athlete's account would have received the first one's unsynced sets. | `training.tsx` (storage keys per user) |
| 22 | **Log out** with unsynced changes | A warning says how many changes haven't synced; they stay on the phone and sync at that athlete's next sign-in. | `SettingsScreen` |
| 23 | Session expires while offline (forced sign-out) | Same as 22: unsent work is kept for that account. | `training.tsx` |
| 24 | Switching sport after starting today's workout | "You've started today's Softball workout. It stays as it is; Soccer applies from your next workout." **Cancel** or **Switch**. | `DashboardScreen` |

## Fixed since the first version of this list

| # | Situation | What happens now | Where |
|---|---|---|---|
| 25 | Weight or reps **typed but not ticked**, then the app is killed (or the exercise card is closed) | The typed values come back. They're kept on the phone for 2 days. | `InputDraft` in `training.tsx`, `ItemCard` |
| 26 | App killed **during a rest** | The rest timer comes back still counting (if it hasn't run out). | `restFor` / `saveRest` |
| 27 | Athlete **never opens the app** again | An hourly server job closes stale workouts by the same rules as rows 2–3, just after midnight in each athlete's time zone. Under PM2 only worker 0 runs it (`JOBS_ENABLED`, `NODE_APP_INSTANCE`). | `WorkoutCleanupJob` |
| 28 | **Wrong weight in a finished workout** (1350 instead of 135) | **Edit** on the finished workout, for 7 days. The summary, last/best weights and PRs are recalculated, and the streak is counted or uncounted if the minimum changed. After 7 days it's view only. | `EDIT_WINDOW_DAYS`, `afterCorrection`, `WorkoutScreen` |
| 29 | **Offline more than 14 days** | The API accepts queued changes up to **30 days** back. | `MAX_DAYS_BACK` |
| 30 | **Exercises changed by an admin while the phone was offline** | The phone sends the plan it showed when the workout started. The API keeps it if it's valid (right weekday, known exercises, unique items), so no logged set is rejected. | `acceptPlan` |

## Still open

- Only **yesterday's** unfinished workout gets the card; older ones are saved automatically without asking (by design).
- Corrections after the 7-day window need an admin.

## Testing

- API: `npm test` (`trainingMinutes`) and `npm run test:e2e`, under "workouts left unfinished" in `test/workouts.e2e-spec.ts`: yesterday's offered back, older ones saved or dropped, discard, completed workouts read-only, next-day timing.
- App: on a device, steps 1, 3, 8, 9, 10, 12, 21 and 22 above.
