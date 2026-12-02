# Marvel Tracker: what changed

## Round 2
- **Daredevil (and other Netflix/ABC shows) showed the wrong data.** Season titles like "Daredevil - Season 1" have no year, so the matcher took TMDB's first result, which is now *Daredevil: Born Again*. Matching now compares names (TMDB calls it "Marvel's Daredevil") and refuses any show that started after the season came out. The poster cache was reset (`marvelTrackerTmdb2`) so wrong posters don't linger. Developer > Testing has a **TMDB match tester** that shows which result gets picked for any title.
- **Glows removed:** poster glow on show/phase/franchise pages, hover glows on cards, theme swatch glow, and the glow blobs on the stats card.
- **New themes and settings.**
  - Themes: Marvel, Asgard, Infinity, Stark, Quantum, Hulk, Cosmic, Gauntlet and Symbiote.
  - Surfaces are neutral by default and the theme colour is only used for accents. There is also a **Tinted** option (the old colour-washed look, softer) and **OLED black**.
  - New settings: Density (compact), Animations (reduced), Confetti on/off, Start on (Journeys/Movies/Shows/MCU), Countdown banner (with filter/always/never), Show non-canon by default, Reset all settings, and an About card.
  - Section headers on every tab use the theme colour.
- **Developer mode rebuilt.**
  - Click **"Marvel Tracker"** (the name at the top of the sidebar, or in the phone top bar) 5 times. A separate **Developer** group appears at the bottom of the sidebar and stays until you turn it off.
  - Six sections:
    - **Data:** scenarios, one phase at a time, random per-phase progress, shows mid-season, spread watch dates, rewatches, sample notes, queue, ratings, achievement/counter resets.
    - **Time travel:** pretend it's any date, e.g. Doomsday eve or release day. This tab only; a blue banner shows it's on.
    - **Testing:** effects, simulate TMDB offline, flush cache, TMDB match tester, test notification, re-run reminders, performance timings.
    - **Storage:** every saved key with its size, live JSON editor, full download, in-page database audit, erase progress, factory reset.
    - **Diagnostics:** app state, device info, database by group, upcoming titles, error log.
    - **Sandbox.**
  - "made by yyoaavv" is gone from the page.
- **Layout.**
  - Browse order is Journeys, Movies, Shows, MCU.
  - The side column only has Watch next (Up next stays at the top).
  - Hall of fame and Recently watched moved to **Data > Overview**. Recently watched now includes episodes and rewatches.
  - Coming soon moved to **Data > Coming soon**.
- **New journeys:** **X-Men**: the Fox films, Deadpool, Logan, Legion, The Gifted, Deadpool & Wolverine, and the animated series when Non-canon is on. **Road to Doomsday**: the prep list, ending with Avengers: Doomsday.
- `js/devboot.js` is new and must load first (it does in `index.html`). Add it to `sw.js` along with the other `js/` files.

## Before you deploy
- `script.js` is gone. The code now lives in `js/` as 23 plain script files that `index.html` loads in order. There is still no build step.
- **Update `sw.js`.** If your service worker caches files by name, swap `script.js` for every file in `js/` (the list is at the bottom of `index.html`) and bump its cache version. Otherwise people who installed the app may keep the old version, or lose offline mode.
- Existing saves keep working. Old saves are cleaned and upgraded automatically when they load.

## Bug fixes
- **Notes could run code.** A note containing HTML was inserted into the page as HTML. Combined with Send Progress links, a crafted link could run code. Notes are now escaped, and every save (from storage, a backup file, a link or the dev editor) is type-checked when it loads.
- **Import and links no longer break your save.** A file or link with the wrong shape is refused before anything changes. The previous save is kept, and Settings shows **Undo last import**.
- **A damaged save no longer gives a blank page.** It is kept aside under `marvelTrackerV6_broken` and the app starts fresh, with a message.
- **Typing a note no longer refreshes the whole app on every key.** Notes save after you pause typing, and when you leave the box.
- **Search** now reacts to paste, autocorrect and the ✕ clear button, and is faster (lookups use a map instead of scanning every title).
- **Posters are cached for 30 days** instead of being searched again on every visit (`marvelTrackerTmdb`).
- **The countdown** counts down to Doomsday, then switches to Secret Wars by itself, and stops ticking when nothing is left.
- **"Upcoming" now follows the release date.** VisionQuest and Endgame Encore were still marked upcoming; titles now unlock on their release day. Dates were checked in December 2026: Doomsday 18 Dec 2026, YFNSM S2 13 Jan 2027, Beyond the Spider-Verse 18 Jun 2027, Secret Wars 17 Dec 2027, Daredevil: Born Again S3 March 2027.
- The Encore info pop-up showed 4 Sep 2026; the actual date was 25 Sep.

## Smaller fixes
- Confetti loads without `document.write`.
- Row icons (info, notes, date, queue, show page, episodes) and close buttons are real buttons, so they work with the keyboard and screen readers. They look the same as before.
- The star rating works from the keyboard: arrow keys, number keys 1–9 (0 = 10), Delete clears.
- Pop-ups move focus inside when they open, keep Tab inside, close with Esc, and return focus to where you were.
- `alert()` messages are now toasts.

## Code
- One `viewMode` value replaces five separate mode flags.
- The function overrides (`openData = function…` wrapping the original) are gone; page handling is part of each function.
- Release dates live on each title (`rel`, keyed by id) instead of a separate table keyed by title.
- CSS: unused classes, exact duplicate rules and declarations that were always overridden are removed. Pages were pixel-compared before and after.
- The unreachable "All seasons" pop-up and the leftover background-style setting are removed.

## New features
- **Countdown watch plan** (sidebar → *Doomsday plan*). Choose time per day, which days you watch and the order. The plan lays out your unwatched prep titles day by day, splits shows into episodes, and tells you whether you'll be ready in time (or how much a day you'd need). You can tick titles off from the plan, send it to Watch next, or download it as a calendar file.
- **Coming soon** panel with release dates and days left.
  - **Bell**: you get a reminder when you open the tracker on or after release day. There is no server, so it can't push while the app is closed.
  - **Calendar button**: a `.ics` file with a reminder the day before. This one works even when the tracker is closed.
- **Episode dates.** Every episode records the day you ticked it, however it was ticked. The heatmap and streaks count episodes and rewatches.
- **Rewatches.** Log them from a title's date button, for today or another day. Rows show a "3×" badge. Data has a Rewatches total, and there are new achievements.
- **Stats card** (Data → *Stats card*). A shareable image of your whole journey in your theme colours.
- Six new achievements.
