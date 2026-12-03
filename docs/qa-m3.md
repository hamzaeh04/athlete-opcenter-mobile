# Milestone 3 test cases: Calendar, Skills & Progress

Run these on a phone with Expo Go (or the iOS Simulator). Mark each case
**Pass** or **Fail**, and for a Fail write what you saw (a screenshot helps).

## Setup

| | |
|---|---|
| App | Expo Go → `exp://192.168.64.151:8081` (phone on the same Wi-Fi as the Mac) |
| Email code | Test mode: always `123456` |
| Accounts | Any onboarded athlete. For Progress, use one that has finished at least one workout with weights logged (or finish one first). For a clean start, sign up a new account. |

**What's not in Milestone 3** (don't report as bugs):
- Event reminders are saved, but no notification is sent yet (push is Milestone 4).
- A Game on the calendar doesn't change workouts yet (season / game-day engine is Milestone 5).
- Percentile rankings stay locked (benchmarking is Milestone 5).
- Skills plans are drafted content waiting for the client's approval.

---

## A. Calendar

| ID | Steps | Expected |
|---|---|---|
| CAL1 | Open the **Calendar** tab on a new account | This month's grid, today selected, "Nothing scheduled. Tap + to add …". No sample games. |
| CAL2 | Tap **+** → type Game, title `Game vs Hawks`, pick a date this month, Start 6:00 PM, End 8:30 PM, reminder 1 hour before, notes → **Save event** | The sheet closes; the date shows a red dot; tapping the date lists "Game vs Hawks · 6:00 PM – 8:30 PM · reminder 1 hr". |
| CAL3 | Add a Practice, a Tournament and a Skill Work event on the same day | Up to 3 coloured dots (red, blue, orange, green) on that day; the list is sorted by start time. |
| CAL4 | Tap an event → change the title and time → Save | The list shows the new title and time. |
| CAL5 | Tap an event → **Delete event** | A "Delete this event?" confirmation. Cancel keeps it; Delete removes it and its dot. |
| CAL6 | New event with End **before** Start → Save | "The end time must be after the start time." The sheet stays open. |
| CAL7 | New event with no title → Save | Saved with the type's name as the title (e.g. "Practice"). |
| CAL8 | Title starting with `$` (e.g. `$5 entry tournament`) → Save | Saved and shown exactly as typed. |
| CAL9 | Add an event, close the app completely, reopen | The event is still there. |
| CAL10 | Log in to the same account on another phone (or log out and back in) | The same events show (saved to the account, not only the phone). |
| CAL11 | Months: tap **‹** and **›** | Previous / next month; events show on the right days. |
| CAL12 | Pull down on the Calendar | Refreshes; nothing duplicates. |
| CAL13 | Log out → log in as a **different** athlete → Calendar | None of the first athlete's events show. |

## B. Calendar offline

| ID | Steps | Expected |
|---|---|---|
| OFF1 | Turn on **airplane mode** → add an event | It shows at once, with "1 change waiting for a connection — saved on this phone." |
| OFF2 | Still offline: edit it, then add a second one | Both show; the waiting count goes up. |
| OFF3 | Still offline: close and reopen the app | Events and the waiting note are still there. |
| OFF4 | Turn airplane mode off → pull down on Calendar | The waiting note goes; the events stay (now saved to the account). |
| OFF5 | Offline: delete an event → back online → pull down | It stays deleted. |

## C. Skills practice plans

| ID | Steps | Expected |
|---|---|---|
| SK1 | Calendar → **Skills practice plans** | "Practice plans · For <Sport> · <Position>". Section "For your position" lists 2–3 plans, then "Other <Sport> plans". |
| SK2 | Check the plans match the sport | Softball athletes see Windmill / Spin plans; Soccer sees GK / Defender / Midfielder / Forward plans; Baseball sees Pitcher Velocity Builder etc. |
| SK3 | Each plan card | Name, one-line focus, "N drills · N days / week · N weeks · N min"; throwing plans show **Arm care linked**. |
| SK4 | Open a plan | Focus line, practice days preselected (suggested days), start date today, time 4:00 PM, drills list. |
| SK5 | Toggle days; tap **Edit** on a drill and change its name and dose; **Add drill**; remove a drill (bin icon while editing) | The changes show. Removing the last drill isn't possible. |
| SK6 | Untick every day → **Add to calendar** | "Pick at least one practice day." |
| SK7 | Pick days → **Add to calendar** | Goes to the Calendar; the plan's sessions show on those weekdays (green), titled "<Plan> · Day 1, Day 2 …", at the chosen time. |
| SK8 | Tap a plan session in the Calendar | Opens the event (editable), with the drills in Notes and **From your Skills plan · view plan**. |
| SK9 | Back to Skills | **Active plan** card: name, "Week 1 of N", days and time, progress bar. **Edit** opens it with your choices. |
| SK10 | Move one plan session to another time (edit the event) → Save | The new time shows. |
| SK11 | Open a **different** plan → Add to calendar | "Switch to <plan>?" confirmation. After Switch: the new plan's sessions show; the old plan's upcoming sessions are gone, **except the one you moved** in SK10. |
| SK12 | Open the active plan → **Update plan** with another time | Its upcoming sessions move to the new time. |
| SK13 | Open the active plan → **Stop this plan** → confirm | Upcoming sessions removed; the Active plan card disappears; sessions you edited stay. |
| SK14 | Throwing plan → **Arm care added on throwing days · View** | Opens Arm Care. |
| SK15 | Airplane mode → Add a plan to the calendar | An error message (needs a connection); nothing half-added. Online again → works. |
| SK16 | Edit Profile → **Change sport** to another sport → Skills | Plans for the new sport and position. |

## D. Progress

| ID | Steps | Expected |
|---|---|---|
| PR1 | New account (no workouts) → **Progress** tab, PR Board | Rankings card "Rankings unlock once 50 athletes in your group (Female · 16–17 · Softball) …", "0 of 50 athletes". "No records yet" card. No sample lifts. |
| PR2 | Finish a workout with weights logged (e.g. 95 × 8, 100 × 6 on one lift) → Progress | PR Board lists that exercise: **100 lb**, "Best set <date> · 6 reps". ★ lifts come first; other exercises under **Other bests**. |
| PR3 | Next workout, log a heavier set on the same lift → Progress | The new weight, "prev 100 lb", an up arrow. |
| PR4 | A ★ lift with a tested 3RM (after a 3RM test week) | Shows **3RM** with "3RM tested <date>" and "× bodyweight". |
| PR5 | Home-gym workout logged | Its records say "Home Gym" (kept apart from gym lifts). |
| PR6 | Every PR card | Tier bar greyed out with "Ranking locked". |
| PR7 | **Stats** tab → Week / Month / All time | Consistency % = training days completed ÷ training days so far; "N of M training days completed"; Workouts and Volume (lb) match your finished workouts. |
| PR8 | Stats on a brand-new account | "—" and "Finish a workout to start your consistency score.", 0 workouts, 0 volume, 0 weeks streak. |
| PR9 | Stats → **Current streak** | Weeks in a row with a completed workout (0 on a new account). |
| PR10 | **History** tab | Workouts per week (8 bars, this week highlighted); Monthly PR trend with chips for your top lifts; Recent sessions with date, title, minutes and PR count. |
| PR11 | History → **See all** (more than 3 sessions) | Up to 20 sessions; **Show less** collapses. |
| PR12 | Finish a workout, then open Progress | The new workout is already counted (it refreshes each time the tab opens). |
| PR13 | Pull down on Progress | Refreshes. |

## E. Sport metrics

| ID | Steps | Expected |
|---|---|---|
| MET1 | Progress → **Sport Metrics** (Baseball/Softball) | Bat speed, Exit velocity, Pitch speed, Throwing velocity, 60-yard dash, Pop time. |
| MET2 | Same on a **Soccer** account | 30-yard sprint, Vertical jump, Broad jump. |
| MET3 | **Log metric** → pick Exit velocity → 72 → Save | The row shows "72 mph · <date>". |
| MET4 | Log metric with an empty value, `0`, or a future date | An error; nothing saved. |
| MET5 | Log Exit velocity again a week later at 76 | A sparkline and trend arrow; the **Training insight** says "Exit velocity is up +4 mph since <date>, over N workouts." |
| MET6 | Tap a metric row → the sheet lists **Your … entries** → Delete one | Confirmation; the entry is removed and the row updates. |
| MET7 | Close and reopen the app; log in on another phone | Metrics are still there. |
| MET8 | Airplane mode → log a metric → back online → reopen | It's saved to the account. |

## F. Home

| ID | Steps | Expected |
|---|---|---|
| HOME1 | Home → **Calendar** card with no events | "Nothing scheduled. Add games and practices in Calendar." |
| HOME2 | Add an event today and a Game later this month | The card shows today's event (title · time) and the next game (title · day time). |
| HOME3 | Home → **PR Board** card | Your top 3 records (★ lifts first), or "Log weights in your workouts …" when none. **All** opens Progress. |
| HOME4 | Finish a workout, come back to Home | The PR card shows any new record. |

---

## Simulator run (iPhone 17 Pro, iOS 26, Expo Go), 4 Dec 2026

Run with Maestro (`.maestro/m3-*.yaml`) on fresh `qa.sim.m3*` accounts, plus checks of what the server saved.

| Result | Cases |
|---|---|
| **Pass on the simulator (52)** | CAL1–CAL5, CAL7–CAL13 · OFF1–OFF5 · SK1–SK9, SK11, SK13–SK16 · PR1–PR13 · MET1–MET8 · HOME1–HOME4 |
| **Pass in the API's automated tests (3)** | CAL6 (an event ending before it starts is refused; the app also blocks it), SK10 + SK12 (sessions the athlete changed are kept; upcoming ones are redone) |

Fixed during the run:
1. **Stats** counted training days only from the day the account was set up, so workouts logged for earlier days pushed consistency over the real figure. It now counts from the earlier of the two (3 workouts in a 5-day week shows 60 %, not 100 %).
2. **PR Board** showed a tested 3RM with the bodyweight ratio of the best set (115 lb with 0.79×); the ratio now uses the number shown (0.82×).
3. **Event notes** showed a Skills session's drills on one cut-off line; Notes now grows to several lines.
4. **Editing a drill** left only a sliver of it above the keyboard and the button, and Return did nothing; the button now hides while typing, and Return goes from name to dose to done.
5. **Stats on a new account** said "Your first training day hasn't come yet." on a training day; it now says "Finish a workout to start your consistency score."
