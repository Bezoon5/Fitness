# Redline design rules

White-faced rev counter: one bold gauge, everything else quiet.

## Colour has a job
| Token | Means |
|---|---|
| `--heart` red | Do this now: the one main button, the needle, what's due |
| `--leaf` teal | Done, or switched on |
| `--ink` | Where you are: selected day, current text |
| `--blossom` amber | A note worth reading. Never text, never an outline |
| `--edge` | Outlines of things you can press or type in. At least 3:1 on every surface |
| `--line` | Dividers only |

One red button per screen. No shadows, gradients or blur.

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
