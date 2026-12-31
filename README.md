# FitLife Crisis

A 76-day food and training companion that lives on your phone. Personal use.

## Open the app

**https://bezoon5.github.io/Fitness/**

On iPhone, open the link in Safari, tap Share, then **Add to Home Screen**. Open FitLife Crisis from the new icon before loading anything, because the icon keeps its own data, separate from Safari.

The link works once GitHub Pages is on: **Settings > Pages > Deploy from a branch > main > / (root)**. On a free GitHub account the repo has to be public for that.

## First run

1. Save `programme.redline.json` to the Files app.
2. In FitLife Crisis, tap **Load programme file** and choose it.
3. Set day 1, eating style, water and meal times.

The programme file holds the recipes, photos and workouts. **It is deliberately not in this repo** (and `.gitignore` blocks it), because that material belongs to its publisher and a Pages site is public. Keep your copy somewhere safe.

## What it does

- **Title screen**: today, this week and the plan so far at a glance, one-tap ticks for the next meal and water, plus a progress picture to share.
- **Today**: six meals with times, water, abs, the week's challenge, tonight's prep for tomorrow, and an optional energy, sleep and mood check-in.
- **Train**: a training week of dumbbell HIIT (20 minutes at most), challenges, runs paced from your 10km time, an 8-week plan for a faster 5km, sport, everyday walks and rest, kinds of movement you can avoid or ask for more of, with one target to aim for. Also guided timers with a warm-up, cool-down and voice cues, easier and harder versions, no-rope and knee-friendly swaps, your own swaps for moves you can’t do, and best times to beat.
- **Eat list**: add any meal or snack with its own time, on top of the plan or instead of it, and move planned ones.
- **Food**: plan a week in one go (busy days, meals, shopping, batch cooking), a one-tap planner, prep mode, step-by-step cook mode with timers, favourites, go-to meals, your own recipes, eating out, "use what I have", skipping and protein bars.
- **Shop**: one list from your plan, meals you pick and your own items, with repeats added together. Staples you always have stay off it, and the aisles follow your supermarket. Send it to WhatsApp, Notes or any app, or as a picture.
- **Progress**: streak, weekly reviews, trends, measurements and a before-and-after photo slider, with a built-in camera that lines up each pose, and a short film of your photos.
- **Life happens**: a Struggling button for cravings and flat days, your own reason for starting, pause for illness or holidays, or pick up where you left off after missed days.
- **After day 76**: a lasting five days on, weekends off routine.
- **Calories** (optional): recipes estimated from their ingredients, anything else estimated from what you type, tea and coffee with milk, alcohol with units, food labels read from a photo, protein, carbs and fat with a plain explanation, a fat-free yogurt swap, a fruit list with sizes, a daily guide from your height, age and weight, and Fitbit screenshots read on the phone.
- **Reminders**: a calendar file with alerts, so they fire when the app is closed.

Everything is stored on the phone and works offline. Use **Settings > Your data > Save a backup** now and then. It includes your photos, so keep the file somewhere private.

## Releasing an update

Change the version in `version.json`, `js/app.js` and `sw.js` together, then merge to `main`. The app shows an update banner.

Design rules (colour, spacing, type and behaviour) are in [DESIGN.md](DESIGN.md).

Run it locally with `python3 -m http.server`. Test the plan logic with `node tools/test.mjs path/to/programme.redline.json`.

Calorie figures are estimates. Fruit values come from USDA FoodData Central. Screenshot reading uses [Tesseract.js](https://github.com/naptha/tesseract.js) (Apache 2.0, in `ocr/`).
