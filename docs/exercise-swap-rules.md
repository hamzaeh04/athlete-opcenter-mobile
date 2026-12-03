# Exercise swap rules

How a swap works, where the rules come from, and which exercises can replace which. Generated from `backend/src/library/muscles.ts`; the client-facing sheet is `backend/content/review/swap-families.csv`.

## The rule

1. **The client's rule (Library v3, "Exercise Swap Pool" and "Exercise Selection Logic").** A swap offers exercises from the **same movement pattern**, for the athlete's **sport and gender**, at a **difficulty allowed for their age** (14–15: beginner and intermediate only). Pattern is the foreign key.
2. **Our narrowing.** The pool puts some exercises under one pattern that a strength coach wouldn't swap for each other. We split those into **swap families**. A family is always inside one of the client's patterns, so a swap never offers something the client's pool would not. Exercises the pool does not list (Library v2 and the other v3 tabs) are grouped by their workbook category and coaching convention, and are **drafted for the client to approve**.
3. **One family each.** An exercise is in one family. No family means it isn't swapped (sport skill drills, breathing, neck work).
4. **3RM test swaps** (Periodization Update, section 3): exactly one alternative, from a curated list, in the lift's own family and a loadable compound lift. The first on the list that fits the athlete's sport, gender, age and gym is offered. Both the original and the tested exercise are stored, and the swapped one gets its own 3RM.
5. **Accessories rotate inside the family.** Each phase, an accessory slot open to every athlete is re-picked from its family (once per phase, stable within it). ★ lifts, sport-specific rows and female ACL rows never rotate.

## Where we deviate from the client's pool (for approval)

| Pool pattern | Pool puts together | We split into | Why |
|---|---|---|---|
| Horizontal Press | Bench, DB Bench, Floor Press, Push-ups, **Incline Press**, **Cable Fly** | Flat press / Incline press / Chest fly | A fly is not a press; incline trains the upper chest |
| Vertical Press | Push Press, Landmine, DB Press, Arnold, **Lateral Raise** | Overhead press / Lateral raise | A raise is an isolation, not a press |
| Quad Dominant — Unilateral | Reverse Lunge, Split Squat, Walking Lunge, Step-Up, **Lateral Lunge** | Lunge / Lateral lunge | Lateral lunge is a frontal-plane adductor movement |
| Hip Hinge — Bilateral | Deadlifts, RDL, **Kettlebell Swing** | Hinge / Explosive hinge | A swing is ballistic, not a strength hinge |
| Hamstring Isolation + ACL Prevention | Leg curls, **Nordic** | Leg curl / Nordic (ACL) | Nordics are ACL work and are never swapped away for a machine curl |
| ACL Prevention | Nordic, decel drill, landings, lateral bound, box drop, lateral walk, clamshell, Copenhagen | Landing / Glute med / Adductor plank / Nordic | Landing drills, hip stability and groin work are different jobs |
| Rotational Power | Woodchops, Landmine Rotation, **Med-ball throws and slams** | Loaded rotation / Med-ball throws | Loaded rotation and throwing are different qualities |
| Forearm / Grip | Wrist curls, pinch hold, towel hang, **Farmer's Carry** | Wrist curl / Grip hold / Carry | Wrist work, grip holds and carries differ |

## Swap families (56; 207 of 218 exercises)

| Family | Target muscle | Basis | Exercises |
|---|---|---|---|
| Squat | Quads | Quad Dominant — Bilateral | Barbell Back Squat, Front Squat, Goblet Squat, Safety Bar Squat, Leg Press, Box Squat, BW Squat |
| Lunge and split squat | Quads | Quad Dominant — Unilateral | Barbell Reverse Lunge, Bulgarian Split Squat, Walking Lunge, Step-Up (High Box), Single-Leg Squat to Bench |
| Lateral lunge | Adductors | Quad Dominant — Unilateral (split: frontal plane) | Lateral Lunge, Curtsy Lunges |
| Quad isolation | Quads | Drafted: v2 Squat/Quad | Leg Extensions |
| Quad isometric | Quads | Drafted: v2 Squat/Quad | Spanish Squat (band) |
| Hip hinge (bilateral) | Hamstrings & glutes | Hip Hinge — Bilateral | Trap Bar Deadlift, Conventional Deadlift, Sumo Deadlift, Barbell Romanian Deadlift, RDL, Good Morning |
| Explosive hinge | Hamstrings & glutes | Hip Hinge — Bilateral (split: power) | Kettlebell Swing |
| Single-leg hinge | Hamstrings & glutes | Hip Hinge — Unilateral | Single-Leg RDL, Single-Leg Hip Thrust |
| Hip thrust and bridge | Glutes | Glute / Hip Dominant | Barbell Hip Thrust, Glute Bridge (Barbell), Banded Hip Thrust, Cable Pull-Through, Frog Pump |
| Leg curl | Hamstrings | Hamstring Isolation | Lying Leg Curl, Seated Leg Curl, Swiss Ball Leg Curl, Slider Leg Curl |
| Nordic curl (ACL) | Hamstrings | ACL Prevention (split: hamstring) | Nordic Hamstring Curl |
| Adductor isolation | Adductors | Drafted: v3 Friday | Hip Adductor Machine / Banded Adduction |
| Flat press and push-up | Chest | Horizontal Press | Barbell Bench Press, Dumbbell Bench Press, Floor Press (DB or BB), DB Squeeze Press, Push-Up Progression (Incline → Floor), Push-Ups, Banded Push-Ups, Tempo Push-Ups (3-1-1) |
| Incline press | Upper chest | Horizontal Press (split: upper chest) | Incline Dumbbell Press, Decline Push-Ups |
| Chest fly | Chest | Horizontal Press (split: isolation) | Cable Chest Fly, Cable Flyes |
| Overhead press | Shoulders | Vertical Press | Barbell Push Press, Landmine Press, Dumbbell Shoulder Press, Arnold Press, Single-Arm DB Press, Half-Kneeling DB Press |
| Lateral raise | Side delts | Vertical Press (split: isolation) | Cable / DB Lateral Raise |
| Triceps | Triceps | Tricep Isolation | Tricep Pushdown, Tricep Pushdown (Rope), Overhead Tricep Extension, Skull Crushers (EZ Bar), Tricep Dips (Bench), Tricep Dips / Close-Grip Bench |
| Row | Upper back | Horizontal Pull | Barbell Bent-Over Row, Single-Arm Dumbbell Row, Seated Cable Row, Chest-Supported Row, T-Bar Row, Inverted Row (TRX / Bar), TRX / Ring Rows, Renegade Rows |
| Pull-up and pulldown | Lats | Vertical Pull | Pull-Ups, Pull-Ups / Lat Pulldown, Lat Pulldown (Wide Grip), Lat Pulldown (Neutral Grip), Band-Assisted Pull-Up |
| Lat isolation | Lats | Drafted: v2 Pull | Straight-Arm Pulldowns, DB Pullover |
| Rear delt | Rear delts | Drafted: v2 Pull | Face Pulls, Rear Delt Fly (Cable or DB), Prone I-Y-T Raises |
| Shoulder prehab | Rear delts | Drafted: v2 Pull / Sport-Specific | Band Pull-Apart / Shoulder Dislocate, Band External Rotation, Band Shoulder Deceleration, Prone Snow Angels, Scap Pull-Ups |
| Biceps curl | Biceps | Bicep Isolation | Dumbbell Bicep Curl, Hammer Curl, EZ Bar Curl, Cable Curl, DB Zottman Curls |
| Wrist curl | Forearms & grip | Forearm / Grip (split: wrist) | Wrist Curl, Reverse Wrist Curl, Wrist Curl / Reverse Wrist Curl, Wrist Roller |
| Grip hold | Forearms & grip | Forearm / Grip (split: hold) | Plate Pinch Hold, Towel Hang |
| Carry | Forearms & grip | Forearm / Grip (split: carry) | Farmer's Carry, Suitcase Carry |
| Core stability (anti-extension) | Core | Drafted: v2 Core | Plank (Front), Dead Bug, Ab Rollout, Stir-the-Pot (stability ball), Bird Dog, Bear Crawl |
| Anti-rotation | Core | Drafted: v2 Core / Sport-Specific | Pallof Press, Anti-Rotation Lunge Walk |
| Side core | Core | Drafted: v2 Core | Side Plank |
| Core flexion | Core | Drafted: v2 Core | V-Ups, Bicycle Crunch, Hanging Leg Raise |
| Loaded rotation | Core | Rotational Power (split: loaded) | Cable Woodchop (Low-to-High), Cable Woodchop (High-to-Low), Landmine Rotation, Standing Cable/Band Rotation, Med Ball Seated Twist |
| Med ball throws | Full body | Rotational Power (split: throws) | Med Ball Rotational Throw (Wall), Rotational Med Ball Slam, Med Ball Slam (Overhead), Med Ball Chest Pass |
| Landing and deceleration (ACL) | Quads | ACL Prevention (split: landing) | Single-Leg Deceleration Drill, Drop Landing to Stick, Box Drop to Vertical Jump, Single-Leg Lateral Bound + Stick, SL Landing Stick |
| Glute med activation (ACL) | Glutes | ACL Prevention (split: hip stability) | Banded Lateral Walk, Clamshell (Banded), Fire Hydrant (Banded), Glute Activation (band walks) |
| Adductor plank | Adductors | ACL Prevention (split: groin) | Copenhagen Plank |
| Glute bridge activation | Glutes | Drafted: v3 warm-up / v2 Core | Banded Glute Bridge, Banded Glute Bridge, Glute Bridge March |
| Vertical jump | Quads | Drafted: v2 Power/Plyo | Box Jumps, Jump Squat (BW), Tuck Jumps, Depth Jumps, Drop Squat to Jump |
| Horizontal jump and hop | Quads | Drafted: v2 Power/Plyo | Broad Jump (Standing), Hurdle Hops, Single-Leg Hops |
| Lateral bound | Glutes | Drafted: v2 Power/Plyo | Lateral Bounds, Skater Jumps, Lateral Cone Hops (5 cones) |
| Straight-line sprint | Full body | Drafted: v3 speed block / v2 Agility | 10-Yard Sprint, 10-Yard Sprint (3-Point Start), 30-Yard Sprint, Sprint Intervals, High Knees Sprint |
| Transition sprint | Full body | Drafted: v3 speed block | Lateral Shuffle to Sprint, Backpedal to Sprint, Defensive Slide + Sprint, Lateral Step-Over Sprint |
| Change of direction | Full body | Drafted: v2 Agility | 5-10-5 Pro Agility Shuttle, Pro Agility Shuttle, Shuttle Run (5-10-5), T-Drill, W-Drill, Star Drill (5-point), Cone Weave Sprint |
| Lateral shuffle | Full body | Drafted: v3 speed block | Lateral Shuffle, Lateral Shuffle, Lateral Shuffles, Power Lateral Shuffle (10 yd) |
| Ladder footwork | Full body | Drafted: v3 speed block | Ladder Icky Shuffle, Ladder High Knees, Ladder Quick Feet, GK Footwork Ladder |
| Warm-up: raise heart rate | Full body | Drafted: v3 warm-up | Jog + High Knees, High Knees, Butt Kicks, Light Jog / Walk |
| Warm-up: running drills | Full body | Drafted: v3 warm-up | A-Skip, B-Skip, C-Skip, Karaoke / Carioca |
| Warm-up: hips and ankles | Full body | Drafted: v3 warm-up | Leg Swings (Front/Lateral), Leg Swings (side-to-side), Hip Circles, Walking Knee Hugs, Walking Quad Pull, Ankle Circles |
| Warm-up: full-body movement | Full body | Drafted: v3 warm-up | Walking Lunge + Rotation, Inchworm to Push-Up, Inchworms, World's Greatest Stretch, Scorpion Stretch (prone) |
| Warm-up: shoulders and wrists | Shoulders | Drafted: v3 warm-up | Arm Circles + Band Pull-Apart, Arm Circles, Wrist Circles |
| Foam rolling | Full body | Drafted: v2 Stretch | Foam Rolling — Full Body, Foam Roll — Quads, Foam Roll — IT Band, Foam Roll — Upper Back |
| Stretch: quads and hip flexors | Quads | Drafted: v2 Stretch | Quad Stretch (standing), Hip Flexor / Couch Stretch |
| Stretch: hamstrings | Hamstrings | Drafted: v2 Stretch | Hamstring Stretch (standing), Seated Hamstring Stretch, Standing Toe Touch w/ Reach |
| Stretch: glutes and hips | Glutes | Drafted: v2 Stretch | Pigeon Pose / Figure-4 Stretch, Pigeon Stretch |
| Stretch: chest, shoulders and lats | Shoulders | Drafted: v2 Stretch | Chest Stretch (doorway), Shoulder Cross-Body Stretch, Sleeper Stretch, Lat Stretch (doorway) |
| Spine mobility | Core | Drafted: v2 Stretch | Thoracic Spine Rotation, Cat-Cow, Child's Pose, Child's Pose to Cobra Flow |

## Not grouped (11): never swapped

90/90 Hip Switch, Neck Harness / Isometric Neck, GK Diving Drill, Reaction Ball Drill, Pitcher Towel Drill, Catcher Pop-Up Drill, Soccer First Touch Wall, Swing Speed Overspeed, Seated Groin Stretch, Standing Calf Stretch, Deep Breathing (4-7-8)

## Families with one exercise: nothing to swap to yet

Leg Extensions (Quad isolation); Spanish Squat (band) (Quad isometric); Kettlebell Swing (Explosive hinge); Nordic Hamstring Curl (Nordic curl (ACL)); Hip Adductor Machine / Banded Adduction (Adductor isolation); Cable / DB Lateral Raise (Lateral raise); Side Plank (Side core); Copenhagen Plank (Adductor plank)

These need another exercise added in the admin CMS (or the client's pick) before they can swap.

## Difficulty not graded in the workbook

The workbook leaves difficulty blank on many v2 exercises. We treat blank as beginner, except high-impact or heavy spinal-loading work, which is kept from ages 14–15 (`DRAFTED_DIFFICULTY`): Depth Jumps, Drop Squat to Jump, Tuck Jumps, Hurdle Hops, Good Morning.
