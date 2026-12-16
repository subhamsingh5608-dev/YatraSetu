# YatraSetu mobile (Expo, Android first)

Same data layer, honesty rules and look as the web prototype. `../shared/` (data, API client, Hindi strings) is used by both apps.

Screens: Home, Search, Depots, Depot detail (tap-to-call), Route (stops + live badge), Noida to Aligarh departures, Profile (language, text size, data in use). Not yet ported from the web app: Saved, Explore, stop detail, route map, report sheet, onboarding, high-contrast mode.

## Run it
```bash
cd mobile && npm install
npx expo start            # scan the QR code with Expo Go on your phone, or press "a" for an Android emulator
```
API address: the Android emulator reaches your computer at `http://10.0.2.2:3000` (the default). For a phone on the same Wi-Fi, set your computer's address: `EXPO_PUBLIC_API_URL=http://192.168.x.x:3000 npx expo start`. Use `EXPO_PUBLIC_API_URL=off` for bundled sample data only. If the server is unreachable the app shows the last saved copy, then the sample.

Checks: `npm run typecheck`. `npm run export:web` builds a web preview of the same code (used to eyeball layouts without a device).

## Not tested yet
It has been type-checked and rendered through the web build with real data, but not run on an Android device or emulator (none is available in the build workspace). Expect small native-only fixes (fonts, safe areas, shadows) on first run. Photos are placeholders.
