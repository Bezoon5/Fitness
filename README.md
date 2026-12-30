# Redline

A 76-day food and training companion that lives on your phone. Personal use.

## Open the app

**https://bezoon5.github.io/Fitness/**

On iPhone, open the link in Safari, tap Share, then **Add to Home Screen**. Open Redline from the new icon before loading anything, because the icon keeps its own data, separate from Safari.

The link works once GitHub Pages is on: **Settings > Pages > Deploy from a branch > main > / (root)**. On a free GitHub account the repo has to be public for that.

## First run

1. Save `programme.redline.json` to the Files app.
2. In Redline, tap **Load programme file** and choose it.
3. Set day 1, eating style, water and meal times.

The programme file holds the recipes, photos and workouts. **It is deliberately not in this repo** (and `.gitignore` blocks it), because that material belongs to its publisher and a Pages site is public. Keep your copy somewhere safe.

## What it does

- **Title screen**: today, this week and the plan so far at a glance, plus a progress picture to share.
- **Today**: six meals with times, water, abs, the week's challenge, tonight's prep for tomorrow, and an optional energy, sleep and mood check-in.
- **Train**: guided timers with a warm-up, cool-down and voice cues, easier and harder versions, no-rope and knee-friendly swaps, and best times to beat.
- **Food**: a one-tap planner, prep mode, step-by-step cook mode with timers, favourites, go-to meals, your own recipes, eating out, "use what I have", skipping and protein bars.
- **Shop**: one list from your plan, meals you pick and your own items, with repeats added together. Send it to WhatsApp, Notes or any app, or as a picture.
- **Progress**: streak, weekly reviews, trends, measurements and a before-and-after photo slider, with a built-in camera that lines up each pose.
- **Life happens**: pause for illness or holidays, or pick up where you left off after missed days.
- **After day 76**: a lasting five days on, weekends off routine.
- **Reminders**: a calendar file with alerts, so they fire when the app is closed.

Everything is stored on the phone and works offline. Use **Settings > Save a backup** now and then.

## Releasing an update

Change the version in `version.json`, `js/app.js` and `sw.js` together, then merge to `main`. The app shows an update banner.

Design rules (colour, spacing, type and behaviour) are in [DESIGN.md](DESIGN.md).

Run it locally with `python3 -m http.server`. Test the plan logic with `node tools/test.mjs path/to/programme.redline.json`.
