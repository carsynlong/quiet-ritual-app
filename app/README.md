# Quiet Ritual phone app

Built with React Native and Expo. Three tabs: **Today** (the pill pack and your cycle at a glance), **Cycle** (period and flow tracking, calendar, insights, reminders, a summary to share with a clinician) and **Me** (your sleeve, cycle settings, privacy).

## See it on your phone

1. Install Node.js (the LTS version) from nodejs.org on your computer.
2. Install the free Expo Go app on your phone.
3. Open a terminal in this `app` folder and run `npm install`, then `npx expo start`.
4. Scan the QR code: iPhone with the Camera app, Android from inside Expo Go.

Expo Go must support the Expo version in `package.json`. If it says the project is incompatible, update Expo Go first.

## Where things are

- `src/theme.js`: brand colors, fonts, shadows
- `src/ui/`: shared building blocks (cards, buttons, chips, headings)
- `src/screens/AppShell.js`: header and tab bar
- `src/screens/TodayScreen.js`: the Today tab. Shows one view per birth control method the user has chosen, then the cycle card.
- `src/screens/MeScreen.js`: the Me tab
- `src/cycle/`: period tracking. `cycle.mjs` has the rules; the other files are the dial, calendar, daily log and Cycle tab.
- `src/methods/`: one folder per method. `catalog.mjs` lists them all; `index.js` connects each to its Today view.
  - `pill/pack.mjs`: the 28-day pack rules, tied to real dates
  - `pill/PillToday.js`: the pill pack view
  - `pill/Pill.js`: one pill and its pop animation
- `src/lib/dates.mjs`: calendar-date helpers every method can share
- `src/reminders/`: daily reminders (rules in `schedule.mjs`, phone notifications in `notifications.js`, the settings card in `ReminderCard.js`)
- `tests/`: checks for the rules, run with `npm test`

## Adding another method (patch, ring, shot...)

1. Make a folder in `src/methods/`, for example `ring/`, with its rules file and a `RingToday.js` view.
2. Add one line for it in `TODAY_VIEWS` in `src/methods/index.js`.
3. For a reminder, call `useReminder` with its own group name (for example `'ring'`) and show a `ReminderCard`.

## Reminders

Reminders are booked on the phone for the next 28 days and refreshed every time the app opens. A day's reminder is skipped once that day's pill is marked as taken. The wording never mentions pills. They do not work in the web preview, only on a phone.

Pack progress, the cycle log and all settings are saved only on the phone. Cycle estimates never include fertile days or ovulation.
