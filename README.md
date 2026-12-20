# Gym Tracker

A phone app for strength training, cardio, food and supplements. It runs in the browser, installs on the home screen, works offline and keeps all data on the phone. No account, no server, no build step.

## Put it on your phone

1. On GitHub open **Settings > Pages**, choose **Deploy from a branch**, branch `main`, folder `/ (root)`, and save.
2. After a minute or two the app is at `https://<your-user>.github.io/gym-tracker/`. Open that address on the phone.
3. **iPhone (Safari):** Share > Add to Home Screen. **Android (Chrome):** menu > Install app.
4. Open it from the new icon before you enter any data. On iPhone the installed app and the Safari tab keep separate data.

## Run it on a laptop

Open `index.html` with a double click. The camera, offline mode and installing need a real web address, so for those start a small server in the folder and open http://localhost:8000:

```
python -m http.server 8000
```

## What is inside

| Part | What it does |
| --- | --- |
| Train | Week plan, templates, 989 exercises with muscles and instructions (944 with pictures, the trained muscle for the rest), live workout with one exercise per screen, rest timer, warm-ups, plates, supersets, RIR, next targets, swaps, and a picture of the finished workout to share |
| Progress | Volume and cardio by day, week, month and year; weight and reps over time for each exercise; calendar; muscle map; strength levels; weekly reports |
| Fuel | Food diary with about 4,800 foods, Romanian dishes, shop product search, barcode scan, your usual meals in one tap, recipes, water, supplement guide |
| Me | Level from strength and endurance records, body weight, tape, photos, goals, achievements, backup |

## Files

```
index.html               page shell
css/app.css              all styles, light and dark
js/core.js               helpers, dates, storage, backup
js/engine.js             volume, 1RM, records, progression, coach, level
js/nutrition.js          calories, macros, food search, Open Food Facts
js/charts.js             dial, charts, muscle map, plates
js/ui.js                 sheets, buttons, router
js/screen-*.js           one file per tab
js/demo.js               made-up data for demo mode
js/data/reference.js     volume zones, strength standards, VO2max norms, studies
js/data/supplements.js   supplement guide
js/data/programs.js      ready-made templates
js/data/exercises.js     exercise list (text in exercise-text.js)
js/data/foods.js         food list
sw.js                    offline support
```

**After you change any file, raise `VERSION` in `sw.js`** (for example `v1` to `v2`). Phones keep the old copy until that number changes. After that they update by themselves the next time the app is opened online. Settings shows the version a phone is on.

Good places to start editing: the volume zones are `WEEK_ZONES` and `SESSION_ZONES` in `reference.js`, the level bands are `STRENGTH_STEPS`, and the templates are in `programs.js`.

## Where the numbers come from

The app has a page called **The science** with the formulas, the studies and links, and it says which rules are its own conventions. It gives training and nutrition information, not medical advice.

Sources and licences are in [LICENSES.md](LICENSES.md).

Exercise data by RepDB ([repdb.co](https://repdb.co)) for part of the exercise drawings. All sources and licences are in `LICENSES.md`.
