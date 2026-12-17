# Quiet Ritual: project context for Claude Code

## What this is
Quiet Ritual is a luxury, discreet birth control sleeve. It hides the pill pack so it looks like an elegant card wallet. It has a hidden slot for an AirTag-style tracker card and comes with a companion app. This folder contains the app mockup, a single-file HTML prototype in `index.html`.

## Repo layout
- `index.html`: the public brand page (live at https://carsynlong.github.io/quiet-ritual-app/ from `main`). An oxblood hero with a CSS-drawn sleeve, then the sleeve, the app (with the clickable phone mockup), every method, privacy, and footer sections. Page styles use a `qr-` prefix so they never clash with the phone mockup's own styles. Keep it at the root so GitHub Pages can publish it.
- `sleeve.html`: "Design your sleeve", a step-by-step product configurator with a 3D view you can drag, open and spin 360°. Steps: pack fit (Classic, Slim, Extended, round Compact), leather (fluted, smooth, quilted, croc-embossed, pebbled, cross-grain, woven), colour (8 colourways), hardware metal, monogram (foil, deboss or none, up to 3 initials), lining, tracker (add the slim tracker card to the hidden back slot, or sleeve only; the view turns to the back and the card slides in), then a review. Each surface is one flat panel with details painted on, and the flap folds up and back, so nothing shows through from any angle. The design is saved in the link (URL hash), so it can be shared. Linked from the brand page's menu, hero and sleeve section. Drawn entirely in CSS, no images.
- `docs/`: the concept brief and the sleeve spec sheet (Word files), plus `pill-pack-formats.md`: research on pill pack regimens, shapes and sizes, and the four sleeve fits (sizes approximate until real packs are measured).
- `app/`: the real phone app, React Native with Expo. Colors, fonts, shadows and radii live in `app/src/theme.js`; shared premium building blocks (Card, Button, Chip, Eyebrow, Heading, Section, Stat, Ornament) in `app/src/ui/`. Drawing uses `react-native-svg` and `expo-linear-gradient`.
  - `app/src/screens/AppShell.js`: the frame. Oxblood header with the QR monogram and wordmark, then three tabs: Today, Cycle, Me. The daily log sheet opens over any tab.
  - `app/src/screens/TodayScreen.js`: one Today view per method the user chose (saved under `quiet-ritual/methods`, default pill), then the cycle at a glance.
  - `app/src/screens/MeScreen.js`: your sleeve, cycle starting point (typical cycle and period length), privacy (private categories switch, delete cycle data).
  - `app/src/cycle/`: period and cycle tracking. `cycle.mjs` holds the rules (tested); `CycleContext.js` keeps the log on the phone and books the cycle reminders; `CycleScreen`, `CycleDial`, `CycleCalendar`, `LogSheet`, `CycleToday` are the views.
  - `app/src/methods/`: one folder per method. `catalog.mjs` lists every method; `index.js` maps each to its Today view. Methods without a view show a "coming soon" card. Add a method by adding a folder and one line in `index.js`.
  - `app/src/lib/dates.mjs`: shared calendar-date helpers ('YYYY-MM-DD', phone's local time zone).
  - `app/src/reminders/`: reusable daily-reminder rules, phone notifications, hook and settings card. Each method uses its own reminder group.
  - Pure rules live in `.mjs` files with tests in `app/tests/` (`npm test`).

Tagline: "Disguised to everyone but you." Hero line: "Nobody sees it. You never lose it."

## Brand rules
- The look should be luxurious, calm, discreet, and elevated. Avoid anything girly, cutesy, or clinical. Think luxury beauty packaging.
- Palette: Oxblood `#5E1F35`, Champagne gold `#C9A86A`, Rose nude `#DCB7B0`, Ivory `#F4ECDD`, Ink `#1E1B1C`.
- Pills: active pills are pink `#E3A9BC`, reminder pills are white `#FBF7F0`, and taken days show as empty wells `#E8DCC9`.
- Fonts: Cormorant Garamond for the brand name and headlines, Jost for UI text.
- The monogram is "QR" in capitals, in gold.

## App screens
- **Today**: mirrors the real 28-day blister pack (21 active pink, 7 reminder white). Taken days are empty wells, today's pill glows, and tapping it "pops" the pill and moves to the next day.
- **Missed a pill?**: calm, step-by-step guidance. Always label it as general info, not medical advice.
- **Find**: locates the pack through the tracker card.
- **Learn**: short, clinician-reviewed educational clips. These are curated, not user uploads.
- **Me**: the user's sleeve, discreet notifications, Face ID lock, disguised app icon, and data kept on the device.

## App scope: beyond the pill
The sleeve is the hero product, sold to pill users. The app is open to anyone managing birth control or their period. Its positioning: the quiet, private home for your reproductive health. Keep that focus. Don't drift into a general "women's everything" app.

### Every birth control method gets its own Today view
- Pill: the signature blister-pack view.
- Patch: weekly change day and the patch-free week.
- Ring: 3 weeks in, 1 week out, with an insert/remove countdown.
- Shot: countdown to the next shot (about every 12–13 weeks) and a reminder to book it.
- IUD and implant: replacement date (years out) and optional string-check reminders.
- Condoms and non-hormonal methods: supply tracking and expiry dates.
- During onboarding, the user picks their method(s). Allow more than one.

### Period products
- Tampon change timer. FDA guidance is every 4–8 hours, so this is a safety feature.
- Menstrual cup and disc cleaning reminders.
- Supply tracking and restock nudges that are aware of upcoming periods.

### Wearables
- Integrate through Apple Health (HealthKit) on iOS and Health Connect on Android first. One integration covers Apple Watch, Oura, Fitbit, Samsung, Garmin, and others.
- A direct Oura API integration can come later for richer data. It's cloud-based, so disclose that clearly when the user turns it on.
- Use wearable data (temperature, sleep, heart rate) for insights only. NEVER make contraceptive or fertile-window predictions. That's regulated medical-device territory.

## Product principles
- Privacy first: keep data on the device, use no third-party trackers, and never sell data.
- Core features stay free. No paywall on the basics.
- The tone is warm and reassuring and never alarming.

## Roadmap
- Phase 1: sleeve plus the core app (pill Today pack view and reminders), with onboarding that asks for the user's method.
- Phase 2: views for the other methods (patch, ring, shot, IUD, implant), period tracking, the tampon timer and product restock, missed-pill guide, refill and travel-aware reminders, discreet mode, and tracker/Find.
- Phase 3: Apple Health and Health Connect integration for wearables, the Learn tab, optional cycle and side-effect logging, and a premium tier. Direct Oura integration comes after that.

## Phone app status
- Built: the pill Today view, matching the mockup, tied to real calendar dates. The pack saves its start date and which days were taken, so it knows today's pack day and moves on at midnight.
- Missed days: an earlier active pill that was never marked keeps its pill with a soft dashed oxblood ring, plus a calm note pointing to the pill leaflet or a pharmacist (no dosing advice). Untapped reminder-week days are never flagged.
- Any past or today's pill can be tapped to mark or unmark it. "Undo last change" reverts the last change.
- "Change" sets when pill 1 was taken (27 days back to 7 ahead); days before today count as taken.
- After day 28, "Start next pack" starts today, or asks to confirm the start date if the next pack was due earlier.
- Daily pill reminder (off by default): user picks a time in 15-minute steps. Booked on the phone for the next 28 days, refreshed on every app open, skipped for days already marked taken, continues into the next pack. Wording is discreet: "Your daily ritual / A gentle reminder for today." Not available in the web preview.
- Packs saved by the first app version (a tap count) are converted automatically.
- Everything is saved on the phone only.
- Known limits: reminders stop if the app isn't opened for 28 days; Android may deliver them a few minutes late; reminders haven't been tested on a real phone yet.
- Pill pack look: glossy domed tablets under clear blisters on a champagne foil card, weekday labels from the pack's start day, perforations between weeks, torn foil once taken, today's pill with a gold halo.
- Cycle tracking (Cycle tab, plus a card on Today):
  - Daily log for any day up to today: flow (spotting, light, medium, heavy), products used, body symptoms, mood, energy, sleep, discharge, a private note. Sex drive and intimacy appear only after the user turns them on in Me.
  - "Period started" one tap. Periods are runs of bleeding days (one quiet day doesn't split a run; spotting alone isn't a period).
  - Cycle dial (current cycle as a ring, today as a gold bead, next period as a dashed arc), month calendar (flow tones, estimated days dashed, spotting and logged-day dots), insights (average cycle and period, range, recent cycles bars), patterns (what is logged before and during most periods), a calm general note if cycles often fall outside 21–35 days or vary a lot.
  - Estimates use the last six usable cycles (15–60 days), or the typical lengths set in Me until there's history. No fertile-window or ovulation predictions, ever.
  - Reminders: a discreet heads-up two days before the estimate, and an optional daily check-in (skipped on logged days). Both off by default; wording never mentions periods.
  - "Share summary": a plain-text report for a clinician, shared only when the user chooses.
  - Pill users see a note that a reminder-week bleed is a withdrawal bleed.
  - Saved under `quiet-ritual/cycle-log` and `quiet-ritual/cycle-settings`, on the phone only. "Delete cycle data" in Me removes both and keeps the pill pack.
- Not built yet: onboarding (method picker), the other method views, and the Find and Learn tabs.

## Next steps
1. GitHub Pages is on and publishes `main` (live link https://carsynlong.github.io/quiet-ritual-app/; configurator at `/sleeve.html`). Changes appear on the live site once they are merged into `main`.
2. Test reminders on a real phone, then build onboarding (method picker writing `quiet-ritual/methods`).
3. Have a clinician review the missed-pill guidance before it ships in the app.
4. Keep improving the mockup with more screens.
5. Measure real pill packs (several brands of each type) to confirm the four sleeve fits before any production quote. The plan is in `docs/pill-pack-formats.md`.
