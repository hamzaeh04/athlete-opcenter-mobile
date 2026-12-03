# Milestone 1 & 2 test cases (Android)

Run these on an Android phone with Expo Go before the M1/M2 build. Mark each
case **Pass** or **Fail**, and for a Fail write what you saw (a screenshot
helps).

## Setup

| | |
|---|---|
| App | Expo Go → `exp://192.168.64.151:8081` (phone on the same Wi-Fi as the Mac) |
| Admin panel | On the Mac: `http://localhost:5173`, login `admin@athleteopcenter.com` / `admin-password-123` |
| Email code | **Test mode: the code is always `123456`** (no emails are sent until SMTP is set up) |
| Ready-made athlete | `maya@example.com` / `training2026` (softball + soccer, 16, female) |
| New athletes | Any new email, e.g. `qa1@example.com`, password `training2026` |

**Which workout you get depends on the day** (athlete's time zone):

| Day | Workout |
|---|---|
| Mon | Lower A + Back & Biceps |
| Tue | Upper Push |
| Wed | Mobility & Core (no weights) |
| Thu | Upper Pull |
| Fri | Lower B + Chest & Triceps |
| Sat, Sun | Rest day (optional Bonus Mobility) |

Cases marked **[lift day]** need Mon, Tue, Thu or Fri.

**Not testable in Expo Go yet** (needs the client's accounts; listed so they aren't reported as bugs):
- Google / Apple sign-in: needs a development build and OAuth client IDs.
- Real emails: code and reset emails need SMTP.
- Exercise videos: need the MuscleWiki key; until then the form screen shows text cues.

---

## Milestone 1: Foundation & Onboarding

### A. App start

| ID | Steps | Expected |
|---|---|---|
| A1 | Open the app for the first time | The splash, then the **Login** screen. No crash, no blank screen. |
| A2 | Turn on airplane mode before ever logging in, open the app | "Can't reach AthleteOpCenter" with **Try again**. Wi-Fi on → Try again → Login. |

### B. Sign up

| ID | Steps | Expected |
|---|---|---|
| B1 | Login → **Sign up**. Type an invalid email (`abc`) → Create account | "Enter a valid email address." under Email. |
| B2 | Password `short` | The rules turn green only when met (8+ characters, a letter and a number); the button stays disabled until they are. |
| B3 | Password and Confirm don't match → Create account | "The passwords do not match." |
| B4 | Sign up with `maya@example.com` | "An account with this email already exists. Log in instead." |
| B5 | Sign up with a **new** email + `training2026` | A spinner on the button, then the **Check your email** screen. |

### C. Email code (OTP)

| ID | Steps | Expected |
|---|---|---|
| C1 | On the code screen | It shows your email, 6 boxes, the keyboard open, and the orange note "Test mode … Enter 123456". |
| C2 | Type `111111` | The boxes shake, the phone vibrates, "That code isn't right. 4 tries left.", the boxes clear. |
| C3 | Tap **Resend code** right away | Disabled, counting down ("Resend code in 0:5x"). |
| C4 | Wait until it's enabled → Resend code | "New code sent." and the countdown restarts. |
| C5 | Type `123456` | Green boxes, "Email confirmed", then **Terms**. |
| C6 | On a new account's code screen, kill the app and reopen it | It opens on the code screen again (not Login, not Terms). 123456 still works. |
| C7 | On the code screen tap **Wrong email? Sign up again** | Signed out and on Create account. |
| C8 | Enter wrong codes 5 times | "Too many wrong codes. Ask for a new one." The button becomes **Send a new code**; after sending, 123456 works. |
| C9 | Log in as Maya (never verified) | The code screen once → 123456 → Home. Log out and in again: no code screen. |

### D. Onboarding

| ID | Steps | Expected |
|---|---|---|
| D1 | **Terms**: try Continue without ticking | Disabled until both boxes are ticked. |
| D2 | **Sport**: Baseball, Softball, Soccer are selectable; others show "Coming soon" and can't be picked | As described. Pick two sports. |
| D3 | **Position**: one position per chosen sport | Continue is enabled only when each sport has a position. |
| D4 | **Profile**: date of birth that makes you **13** | It's refused (ages 14–18 only). |
| D5 | **Profile**: date of birth that makes you **19** | It's refused. |
| D6 | **Profile**: valid age (e.g. 16), gender, height, weight, name | Continue → Goal. |
| D7 | **Goal**: 5 options (Gain muscle, Get lean, Get stronger, Improve speed, More flexibility) | One can be picked. |
| D8 | **Season**: Pre-season without a start date | It asks for the season start. In-season asks for start and end; the end must be after the start. |
| D9 | **Season**: Off-season → **Build my program** | The animated build screen, then **Home**. |
| D10 | Back button on each onboarding step | Goes back a step, keeping answers. |
| D11 | Kill the app in the middle of onboarding (e.g. on Goal) and reopen | It resumes on the same step. |
| D12 | After onboarding, kill and reopen the app | Opens straight on **Home** (stays logged in). |

### E. Login, logout, password

| ID | Steps | Expected |
|---|---|---|
| E1 | Login with a wrong password | "Invalid email or password". |
| E2 | Login with an email that doesn't exist | The same message (doesn't reveal which emails exist). |
| E3 | Login with ` Maya@Example.com ` (capitals, spaces) | Works. |
| E4 | **Show password** checkbox / eye icon | Shows and hides the password. |
| E5 | Forgot password → enter an email → Send | "Check your email" card and a resend countdown. (The reset email itself needs SMTP, so it can't be opened yet.) |
| E6 | Settings → **Log out** | Back on Login; reopening the app stays on Login. |

### F. Profile & settings

| ID | Steps | Expected |
|---|---|---|
| F1 | Home → avatar → **Edit profile**: change name, save | The spinner, then the new name in the Home greeting. |
| F2 | Edit profile: change goal or sports | Saved; Home shows the new program. |
| F3 | Settings → Units: switch to metric and back | Height and weight are shown in the chosen units. |
| F4 | Settings → Terms / Privacy links | Open the browser. |

### G. Admin panel (on the Mac)

| ID | Steps | Expected |
|---|---|---|
| G1 | Open `http://localhost:5173`, log in with a wrong password | Refused. |
| G2 | Log in as the admin | The dashboard with navigation. |
| G3 | Try logging in to the **app** with the admin account | "This account is for the admin panel." |

---

## Milestone 2: Workout, exercises & logging

### H. Home (Dashboard)

| ID | Steps | Expected |
|---|---|---|
| H1 | Open Home | Greeting with your first name, today's date, today's workout card (title, exercise count, minutes, sections), phase and gym type. |
| H2 | Pull Home down | A gold refresh spinner, the card reloads. |
| H3 | Athlete with 2 sports: tap the other sport chip | The chip switches at once, a placeholder, then that sport's workout. |
| H4 | Softball/baseball active | "Arm care day" row on the card → opens Arm Care. Soccer: no arm care row. |
| H5 | Saturday/Sunday | "Rest day" with a **BONUS** button. |
| H6 | Tabs at the bottom | A small vibration, a fade between tabs; the Workout tab opens today's workout. |

### I. Starting a workout

| ID | Steps | Expected |
|---|---|---|
| I1 | Tap **START**, then go back without doing anything | Home still says **START** (opening a workout doesn't start it). |
| I2 | Open the workout → **Start workout** | A timer starts in the top right; the button becomes **Finish workout**; Home now says **RESUME**. |
| I3 | Gym switch: Full Gym → Home Gym → Bodyweight | Exercises change to that environment's versions; the choice is remembered for next time. |
| I4 | The phase card | "Foundation · Week 1 of 3" (read-only). |
| I5 | Sections | Warm-up, the main section(s), Cool-down, with "done/total" counts. Tapping a header opens and closes it smoothly. |

### J. Logging sets **[lift day]**

| ID | Steps | Expected |
|---|---|---|
| J1 | Open the lift section before finishing the warm-up | 🔒 "Complete your warm-up to unlock today's lifts." |
| J2 | Tick every warm-up item | Each one vibrates and the next opens by itself; then the lift section unlocks. |
| J3 | Open a weighted lift | Column headers SET · WEIGHT (LB) · REPS · DONE; the next set has a gold outline. |
| J4 | First time on this exercise: tap ✓ with an empty weight | The box turns red: "Enter the weight you lifted, then tap ✓." Nothing is saved. |
| J5 | Type `95` in set 1 → ✓ | Set 1 becomes a gold row with bold 95 × reps; the keyboard closes; the **rest timer** starts; sets 2 and 3 now show 95. |
| J6 | Change set 2 to `100` → ✓ | Logged as 100; set 3 now shows 100. |
| J7 | Tap set 1's gold ✓ | The set is undone (editable again). |
| J8 | Rest timer: tap **+15**, **−15**, then let it reach 0 | The time changes; at 0 the phone vibrates and the timer disappears. **Skip** ends it early. |
| J9 | ★ lifts (e.g. the main squat or deadlift) | After each set: "How was set N?" → Too easy / Just right / Too hard. "Too hard" on set 1 shows a safety note. |
| J10 | Log every set of an exercise | It ticks itself and the next exercise opens. |
| J11 | Single-arm/leg lift | LEFT LB and RIGHT LB boxes; the right copies the left. |
| J12 | Timed/distance items (planks, sprints) | No boxes, just the target ("30 sec") and ✓. |
| J13 | **Skip exercise** → pick a reason | Shows "Skipped · reason" with **Undo**. "Injury / pain" also shows the "not medical advice" note. Warm-up items can't be skipped. |

### K. Swap & form video

| ID | Steps | Expected |
|---|---|---|
| K1 | ⇄ on a lift | A sheet slides up: up to 5 same-movement alternatives with "last: X lb" or "no history". |
| K2 | Pick one → **Swap exercise** | The exercise name changes; it starts with empty sets. |
| K3 | Open swap again → **Back to (original)** | The original returns. |
| K4 | Drag the swap sheet's top strip down | The sheet closes. |
| K5 | ▶ on any exercise | The form card pops in with the exercise name and numbered form cues ("Video not available — text cues only" until the MuscleWiki key is set). |
| K6 | Swap offline | "Swaps need a connection." |

### L. Finishing

| ID | Steps | Expected |
|---|---|---|
| L1 | Start, log nothing, tap **Finish workout** | "Nothing logged yet" → **Discard workout** goes back to Home with **START**. |
| L2 | Log some sets but skip the cool-down → Finish | "Finish early?" with progress, explaining it won't count toward the streak → **Finish anyway** works. |
| L3 | Complete everything → Finish | A spinner, then **Workout complete**: minutes, sets, volume (lb), the workout name. |
| L4 | Next workout of the same lift with a heavier weight | Workout complete shows **New PR detected** with "+X lb". |
| L5 | Workout complete → **Done** | Home, with the button now **REVIEW**. |
| L6 | **REVIEW** | "Completed · view only"; nothing editable; no gym switch. |
| L7 | REVIEW → **Edit** → change a weight → **Done editing** | Saved; the totals update after syncing. (Edit is available for 7 days.) |

### M. Arm care (softball/baseball)

| ID | Steps | Expected |
|---|---|---|
| M1 | Home → Arm care row (or Workout → Pre-activity arm care → Open) | Pre / Post / Rest tabs with the protocol exercises. |

### N. Offline & app kill

| ID | Steps | Expected |
|---|---|---|
| N1 | In a workout, turn on airplane mode | An orange "Offline — your sets are saved on this phone and will sync." banner. |
| N2 | Log 2 sets offline, Wi-Fi back on, wait ~5 s | The banner goes away; pull Home to refresh: progress is kept. |
| N3 | Type a weight **without** ticking, kill the app, reopen, open the workout | The typed weight is still there. |
| N4 | Kill the app during a rest, reopen within the rest time | The rest timer is still running. |
| N5 | Fully close the app while offline, reopen offline | Home opens (offline notice), not an error page. |
| N6 | Kill the app mid-workout, reopen | Home says **RESUME**; it opens at the first unfinished exercise. |

### O. Unfinished workouts & dates

| ID | Steps | Expected |
|---|---|---|
| O1 | Start a workout, log a set, leave it unfinished; open the app the **next day** | An **Unfinished workout** card at the top of Home: Resume / Save as is / Discard it. |
| O2 | **Resume** | Opens yesterday's workout with a note naming its day. |
| O3 | **Save as is** | "Monday's workout saved · N sets." |
| O4 | **Discard it** | A confirmation, then the card is gone. |
| O5 | Switch sport after starting today's workout | "You've started today's Softball workout…" → Cancel / Switch. |
| O6 | Log out with unsynced sets (log offline, then log out) | "Some workouts haven't synced" warning. |

### P. Admin: Exercise library CMS (on the Mac)

| ID | Steps | Expected |
|---|---|---|
| P1 | Admin → Exercises | A searchable list (200+ exercises) with sport, ★ and where each is used. |
| P2 | Search "squat", filter by sport | The list narrows. |
| P3 | Open an exercise in today's workout → change a form cue → Save | Saved; the change history shows it. |
| P4 | In the app: pull Home down (wait ~1 minute) → ▶ that exercise | The new cue shows. |
| P5 | Create a new exercise with a missing name | A validation error; nothing saved. |

---

## Training cycle, hidden 3RM test, swaps, missed day

Rules (confirmed Dec 2026): first cycle 12 weeks, Foundation 3 (3RM test in week 3), Strength 4, Power 4, Deload 1;
then 9-week cycles, Strength 4 (3RM test in week 4), Power 4, Deload 1. The test is hidden: the athlete trains as usual.

To test without waiting weeks, move an athlete to any week (on the Mac, in `backend/`), then pull Home down on the phone:

```bash
npm run dev:week -- you@example.com foundation 3      # the first 3RM test week
npm run dev:week -- you@example.com strength 1        # after the test: suggested weights
npm run dev:week -- you@example.com deload 1          # deload week
npm run dev:week -- you@example.com reset             # back to a new athlete
```

### R. Cycle and weeks

| ID | Steps | Expected |
|---|---|---|
| R1 | New athlete, joined on a Tue–Sun → open a workout | Today's weekday workout. Phase card: "Foundation · Week 1 of 3 — Your program starts Monday, …". |
| R2 | Foundation week 1 or 2, a lift day | Main lifts 3 × 12-15 (week 1) or 3 × 10-12 (weeks 2–3); weights empty or last time's (you enter your own). |
| R3 | Two athletes (or `dev:week` strength 1 and power 1) | Accessories differ from the sheet's but train the same muscle; the ★ lifts never change. Same picks all through a phase. |
| R4 | `dev:week … deload 1`, Tuesday | Bench 2 × 8-10, tempo 3/1/1; no tricep or chest isolation. |

### S. Hidden 3RM test (`dev:week … foundation 3`)

| ID | Steps | Expected |
|---|---|---|
| S1 | Open a lift day | ★ lifts show "4 × 3" (5 for ages 14–15) with "Add weight each set…", no mention of a test. If you've lifted it before, "Suggested: X lb" = your best. |
| S2 | Log the last set at or above your best → Finish | Normal Workout Complete (no extra card). |
| S3 | Log a ★ lift below your best (e.g. best 135, do 125) → Finish | "One more go: … 125 lb today, your best is 135 lb. It's added to your next workout." |
| S4 | Open the next lift day | That lift is at the end of the lift block, "4 × 3", suggested = your best. |
| S5 | Fail the same lift twice more | It's accepted; it no longer comes back. |
| S6 | ⇄ on a ★ lift this week | Exactly one option (e.g. Bench → Dumbbell Bench Press). Not in a test week: up to 5, then **Show more**. |
| S7 | Type a weight more than 20% above your best (1350 instead of 135) → ✓ | "1350 lb, is that right?" → Fix it / Yes, log it. |
| S8 | `dev:week … strength 1` after passing a test | ★ lifts show "Suggested: X lb" (about 72% of the tested weight, within the age cap). |

### T. Missed lift day

| ID | Steps | Expected |
|---|---|---|
| T1 | Skip a Mon/Tue/Thu/Fri entirely; open the app the next day | Pop-up "You missed Monday's lift" with up to 5 exercises (★ and compound first; ACL work always) with checkboxes. |
| T2 | Tick 2 → **Add 2 to today** | Today's lift block ends with those 2. The pop-up doesn't come back. |
| T3 | Next missed day → **Cancel** | Closes; doesn't come back. |
| T4 | Start a lift day, log a set, don't finish; next day | Pop-up says "You didn't finish …" and also offers **Resume**. |
| T5 | Miss a Friday, open on Saturday → add exercises | A "Make-up workout" with only those exercises. |
| T6 | Miss a Wednesday | No pop-up (mobility day). |

## Feel & polish (whole app)

| ID | Check |
|---|---|
| Q1 | Buttons show a spinner while working and can't be double-tapped. |
| Q2 | Keyboard never covers the field being typed in; dragging the page closes it. |
| Q3 | Taps on chips, tabs, ticks and buttons give a light vibration. |
| Q4 | No layout jumps when sections open or sets are logged. |
| Q5 | Android back button: goes back one screen; on Home it exits the app; on Workout complete it doesn't return to the finished workout. |
| Q6 | Small screen and large font size (Android Settings → Display → Font size: largest): text isn't cut off on Login, Home, Workout. |
