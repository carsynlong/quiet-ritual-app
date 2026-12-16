# Quiet Ritual phone app

Built with React Native and Expo. So far it has one screen: Today.

## See it on your phone

1. Install Node.js (the LTS version) from nodejs.org on your computer.
2. Install the free Expo Go app on your phone.
3. Open a terminal in this `app` folder and run `npm install`, then `npx expo start`.
4. Scan the QR code: iPhone with the Camera app, Android from inside Expo Go.

Expo Go must support the Expo version in `package.json`. If it says the project is incompatible, update Expo Go first.

## Where things are

- `src/theme.js`: brand colors and fonts
- `src/pack.mjs`: the 28-day pack rules
- `src/components/Pill.js`: one pill and its pop animation
- `src/screens/TodayScreen.js`: the Today screen
- `tests/`: checks for the pack rules, run with `npm test`

Pack progress is saved only on the phone.
