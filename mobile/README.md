# YatraSetu mobile (Expo, Android first)

Same data layer, honesty rules and look as the web prototype. `../shared/` (data, API client, Hindi strings) is used by both apps.

Screens (ported one-to-one from the approved web design, contact sheet 4): onboarding, Home (category icons, depots carousel, pinned commute, popular stops), Search, Explore (routes / buses / stops + filter), Bus, Route (stops, live badge, return direction, map), Stop, Depots (search + zone filters), Depot detail (gallery, address, helplines, report sheet), Noida to Aligarh departures, Saved, Profile (language, text size), About. Not yet ported: high-contrast and reduce-motion switches.

## Run it
```bash
cd mobile && npm install
npx expo start            # scan the QR code with Expo Go on your phone, or press "a" for an Android emulator
```
API address: the Android emulator reaches your computer at `http://10.0.2.2:3000` (the default). For a phone on the same Wi-Fi, set your computer's address: `EXPO_PUBLIC_API_URL=http://192.168.x.x:3000 npx expo start`. Use `EXPO_PUBLIC_API_URL=off` for bundled sample data only. If the server is unreachable the app shows the last saved copy, then the sample.

Checks: `npm run typecheck`. `npm run export:web` builds a web preview of the same code (used to eyeball layouts without a device).

## Not tested yet
It has been type-checked and rendered through the web build with real data, but not run on an Android device or emulator (none is available in the build workspace). Expect small native-only fixes (fonts, safe areas, shadows) on first run. Photos are placeholders.
