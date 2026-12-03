# MuscleWiki and Spoonacular: where the keys go

Both keys live **only on the server**. The app never sees them: it asks our API, and our API asks MuscleWiki or Spoonacular. Never put a key in the app, in `app.json`, in a chat or in git.

## Where to paste them

| Where | File | When |
|---|---|---|
| Your Mac (development) | `backend/.env` (copy `backend/.env.example` to `backend/.env`; git ignores it) | now |
| The server (staging / production) | `/etc/athleteopcenter/<env>.env` on the VPS (see `deploy/README.md`) | at deploy |

```bash
# backend/.env
MUSCLEWIKI_API_KEY=paste-the-key-here
SPOONACULAR_API_KEY=paste-the-key-here
SPOONACULAR_DAILY_POINTS=50     # your plan's daily points (free plan: 50; check your Spoonacular console)
SPOONACULAR_CACHE_HOURS=24      # how long a result is reused (check your plan's caching terms)
```

Restart the API after changing `.env`. Then check both keys against the real services (one tiny request each; the keys are never printed):

```bash
cd backend
npm run keys:check
```

## MuscleWiki: exercise form videos

| | |
|---|---|
| Used in | The ▶ button on any exercise (form video and cues). The API answers `GET /athlete-op/v1/exercises/:id/video`. |
| Without a key | The form screen shows text cues only. Nothing breaks. |
| Code | `backend/src/musclewiki/` (client, 30-day metadata cache, short-lived video tokens) |
| One-time setup after adding the key | `npm run content:musclewiki` suggests a video for every exercise (about 220 calls) and writes `content/musclewiki-map.json`. Review it, then `npm run content:import`. The admin Exercise CMS can change any match later. |
| Cost | The plan's monthly quota. Each search or lookup counts. Videos are never stored by us. |

## Spoonacular: meal guide and food search

| | |
|---|---|
| Meal Guide | Nutrition tab → Meal Guide. `GET /athlete-op/v1/nutrition/guide`: calorie and macro targets (Mifflin-St Jeor, the goal and the day: strength, speed or rest), with breakfast, lunch and dinner as Spoonacular recipes and the pre- and post-workout meals built in. Each recipe has a photo and a "View recipe" link (Spoonacular asks apps to link back). |
| Add food | Nutrition → Add food → search. `GET /athlete-op/v1/nutrition/foods?query=` and `GET /athlete-op/v1/nutrition/foods/:id` give a food's calories and macros; the athlete sets the grams. |
| Without a key | The Meal Guide shows built-in meals scaled to the athlete's targets, and food search shows only the presets. Nothing breaks. |
| Code | `backend/src/nutrition/` (client, budget and cache, targets, endpoints) |
| Cost control | Every call is counted against `SPOONACULAR_DAILY_POINTS` and cached. Athletes with the same targets share one recipe search, and a day's plan is made once per athlete. When the day's points are spent, the app falls back to the built-in meals until midnight UTC. About 3 recipe searches (about 6 points) serve every athlete with the same targets. |

### Please check on your Spoonacular account
- **Your daily points.** Sources disagree (50 or 150 on the free plan). Set `SPOONACULAR_DAILY_POINTS` to what your console shows. `npm run keys:check` prints the points used and left.
- **Caching terms.** We cache results for `SPOONACULAR_CACHE_HOURS` (24 by default) to stay inside the quota. Confirm that your plan allows this, and shorten it if not.
- **Attribution.** Your plan may require a visible link to Spoonacular. The recipe links are in; add a "Powered by spoonacular" line where the terms ask for one.
- **Safety for 14–18 year olds.** The recipe search matches calories and protein only. It does not know allergies. Add allergy and diet settings before launch.

## What I could not verify
The Spoonacular request and response shapes were built from its public documentation and tested against a stand-in service. The first real call with your key is the proof: run `npm run keys:check`, then open the Meal Guide on a phone and tell me if anything looks wrong.
