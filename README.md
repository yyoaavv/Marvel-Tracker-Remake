# Marvel Tracker (Remake)

[![Live Demo](https://img.shields.io/badge/Live-Website-e62429?style=for-the-badge)](https://yyoaavv.github.io/Marvel-Tracker-Remake/)

A privacy-first web dashboard for Marvel fans. Track your way through the MCU, Fox's X-Men, Sony's Spider-Man universe and legacy TV shows with no account. Everything is saved in your browser.

This is the rebuilt version of [Marvel-Tracker](https://github.com/yyoaavv/Marvel-Tracker): the code is split into plain script files in `js/`, with a new sidebar layout, themes, settings and tools. See [CHANGES.md](CHANGES.md) for the full list of what changed.

## Live website

**Try the live tracker here:** [https://yyoaavv.github.io/Marvel-Tracker-Remake/](https://yyoaavv.github.io/Marvel-Tracker-Remake/)

## Features

- **Browse four ways:** Journeys, Movies, Shows and MCU (release phases). Shows and phases have their own pages.
- **Journeys:** curated watch orders, including X-Men (Fox films, Deadpool, Logan, Legion, The Gifted) and Road to Doomsday.
- **TMDB data:** posters, synopses, trailers and where-to-watch for every title. Posters are cached for 30 days.
- **Progress tracking:** per-title and per-episode ticks, half-star ratings (keyboard friendly), notes, watch dates and a Watch next queue.
- **Rewatches:** log them from a title's date button. Rows show a "3x" badge.
- **Doomsday countdown and plan:** a countdown to *Avengers: Doomsday* (then *Secret Wars*), plus a watch plan that lays out your unwatched prep titles day by day.
- **Coming soon:** release dates and days left, with an in-app reminder bell and a calendar (.ics) download.
- **Data page:** overview, hall of fame, recently watched, heatmap, streaks, journal and CSV export.
- **Achievements, Wrapped and Stats card:** a story-style recap and a shareable image of your journey.
- **Spin the wheel:** can't decide? Spin for a random pick using your filters.
- **Themes and settings:** Marvel, Asgard, Infinity, Stark, Quantum, Hulk, Cosmic, Gauntlet and Symbiote. Neutral, Tinted or OLED black surfaces, light/dark/system mode, density, reduced motion, confetti, start page and countdown banner options.
- **Backup and sync:** export or import a backup file (with Undo last import), or move to another device with a Send Progress link. Every import is validated before anything changes.
- **Installable:** add it to your home screen or desktop as an app.
- **Developer mode:** click "Marvel Tracker" at the top of the sidebar 5 times to unlock data tools, time travel, testing, storage, diagnostics and a sandbox.

## Project structure

```
Marvel-Tracker-Remake/
├── index.html               # Page markup, loads js/ files in order
├── style.css                # All styling (themes, layout, pages)
├── js/                      # 24 plain scripts sharing one global scope
│   ├── devboot.js           # must load first
│   ├── icons.js, data.js, store.js, dialogs.js, tmdb.js, tracker.js
│   ├── countdown.js, queue.js, phases.js, shows.js, movies.js, journeys.js
│   ├── cards.js, sync.js, wheel.js, settings.js, devtools.js, wrapped.js
│   └── dashboard.js, achievements.js, features.js, nav.js, main.js
├── sw.js                    # Minimal service worker (install support only, no caching)
├── manifest.webmanifest     # Home-screen install support
├── favicon.png, apple-touch-icon.png, icon-192.png, icon-512.png
├── CHANGES.md
└── README.md
```

## Built with

- HTML, CSS and vanilla JavaScript. No frameworks and no build step.
- [The Movie Database (TMDB)](https://www.themoviedb.org/) API for metadata, posters and trailers. Streaming data is provided by JustWatch via TMDB.
- [canvas-confetti](https://github.com/catdad/canvas-confetti) for celebrations (optional, loaded from a CDN).

## Run it locally

1. Clone this repository.
2. Serve the folder over HTTP, for example `python3 -m http.server`, and open `http://localhost:8000`. Opening `index.html` directly also works, but the service worker only registers over http(s).
3. To use your own TMDB key, set `TMDB_API_KEY` at the top of `js/tmdb.js`. Free keys are available in your [TMDB settings](https://www.themoviedb.org/settings/api).

**Adding titles:** give every item a unique 3-digit `id` (100-999) in `js/data.js`. Progress is saved by ID, so renaming a title never loses anyone's data. The developer database audit (Developer > Storage) checks for missing or duplicate IDs.

> Your progress lives in the browser's `localStorage`, which is tied to the address you open the site from. Export a backup before moving to a new address or device, then import it there.

---
*made by yyoaavv*
