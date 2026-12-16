# Quiet Ritual: project context for Claude Code

## What this is
Quiet Ritual is a luxury, discreet birth control sleeve. It hides the pill pack so it looks like an elegant card wallet. It has a hidden slot for an AirTag-style tracker card and comes with a companion app. This folder contains the app mockup, a single-file HTML prototype in `index.html`.

## Repo layout
- `index.html`: the clickable mockup. Keep it at the root so GitHub Pages can publish it.
- `docs/`: the concept brief and the sleeve spec sheet (Word files).
- `app/`: the real phone app, React Native with Expo. Colors and fonts live in `app/src/theme.js`.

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
- Built: the pill Today screen, matching the mockup. Tapping the glowing pill or the button pops it and moves to the next day.
- Added beyond the mockup: "Undo" for accidental taps, and "Start a new pack" after day 28.
- Pack progress is saved on the phone only.
- Known gap: the app counts taps, not calendar dates, so it can't tell when a day was missed. Solve this before anyone relies on it.
- Not built yet: reminders, onboarding, and the other tabs.

## Next steps
1. Publish the mockup with GitHub Pages.
2. Tie the Today screen to real dates, then add daily reminders and onboarding.
3. Have a clinician review the missed-pill guidance before it ships in the app.
4. Keep improving the mockup with more screens.
