# FitLife Crisis design rules

A midlife crisis without the sports car. Race livery: powder blue, one orange stripe, and the day as a race number in a white roundel. The livery is for the title screen, shared pictures and the icon. Everything else stays quiet.

The logo is Racing Sans One, drawn as outlines, always white on the stripe or `--ink` in the top bar. Jokes go on the title screen, milestones and finished workouts, never in instructions, and never about age, weight or a missed day.

## Colour has a job
| Token | Means |
|---|---|
| `--heart` orange | Do this now: the one main button, the needle, what's due |
| `--leaf` blue | Done, or switched on |
| `--ink` | Where you are: selected day, current text |
| `--blossom` amber | A note worth reading. Never text, never an outline |
| `--edge` | Outlines of things you can press or type in. At least 3:1 on every surface |
| `--line` | Dividers only |

One orange button per screen. No shadows, gradients or blur.

## Scale
- Spacing: multiples of 4 (4, 8, 12, 16, 20, 24, 32). 2 is allowed inside a label pair.
- Radius grows with size: `--r1` 12 controls and thumbnails, `--r2` 16 photos, `--r3` 24 feature panels, `--rp` pills.
- Type: 13, 15, 17, 20, 24, 28, 34, 44 (`--t1` to `--t8`). Workout and cooking numbers go bigger on purpose.
- Italic condensed is for page titles and gauge numbers only.
- Touch targets: 44 or more, 60 for workout controls and shopping rows.

## Behaviour
- Today opens on one next action, chosen by the clock.
- Do it, then offer Undo. Only ask first when something can't be undone: ending a workout, restoring a backup, starting a new 76.
- Messages appear at the top, clear of the buttons.
- Settings live in Settings. Other screens link to them.
- Optional things fold away.
- Count what's done ("4 of 9"). Never scold.
