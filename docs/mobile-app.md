# The iPhone and Android app

The web game inside a Capacitor shell (#234). One codebase: `ios/` and `android/` hold the native projects, `src/native/` the only app code.

## Build and run

Needs **Node.js 24 or newer** for these commands (the web build still works on Node 22). Run `npm ci` first.

| | Needs | One command |
| --- | --- | --- |
| iPhone or simulator | a Mac, Xcode 27 or newer | `npm run ios` |
| Android phone or emulator | Android Studio 2026.1.4 or newer (with its SDK, platform 37) | `npm run android` |

Each builds the game (`vite build --mode native` into `dist-native/`), copies it into the native project (`cap sync`) and asks which device to run on. `npm run build:native` stops before running; `npx cap open ios` / `android` opens the IDE.
A real iPhone needs a signing team chosen in Xcode (target App, Signing & Capabilities). An Android phone needs USB debugging on.

## What the app adds

| Need | How |
| --- | --- |
| Offline | All files, sound and music are inside the app; no network requests. |
| Saves the phone cannot clear | Every `porchlight.` key is copied to UserDefaults / SharedPreferences and restored at start (`mirror.ts`). Uninstalling or "clear data" still removes them. |
| Lock, call, app switch | Picture, sound and music stop and the town is saved (`lifecycle.ts`, `main.ts`). |
| iPhone silent switch | "Ambient" audio session, set in `AppDelegate.swift` and through `navigator.audioSession`. |
| Android back | Closes the top layer (`ui/back.ts`), else minimizes the app. |
| Share | The share sheet gets the island code (the app has no web address, so no link). Photo mode's picture goes to the share sheet. |
| Haptics | A light tap on the edits that already vibrate in the browser. |
| Full screen | Core `SystemBars` hides the bars; safe-area padding for the top controls. Both orientations. |

The web build does not contain `src/native/`: its total size was unchanged (6,769,770 bytes before and after).

## App id

`com.porchlight.town`, changeable until the first store release: `capacitor.config.ts`, `android/app/build.gradle` (`namespace`, `applicationId`), `android/app/src/main/res/values/strings.xml`, the `MainActivity.java` package folder, and `PRODUCT_BUNDLE_IDENTIFIER` in the Xcode project.

## Icon and launch screen

The start screen's porch lamp in its colours, drawn by `scripts/app-art.mjs` (`CHROME_PATH=... node scripts/app-art.mjs`). The iOS launch picture is 2048x2048: iOS rejects a larger one (2732x2732 was over its 25 MB limit) and the app then opens black.

## Facts relied on (checked 2026-12-23)

- npm registry: `@capacitor/core`, `cli`, `ios`, `android` 9.2.1; `app` 9.0.3, `share` 9.0.3, `preferences` 9.0.3, `haptics` 9.0.0, `filesystem` 9.0.0. The CLI's `engines` is Node >= 24.
- [Environment setup](https://capacitorjs.com/docs/getting-started/environment-setup): Node 24+, Xcode 27+, Android Studio 2026.1.4+, Android API 26+.
- [Updating to 9](https://capacitorjs.com/docs/next/updating/9-0): iOS 16.0 minimum, Android minSdk 26, compile/target SDK 37, Android Gradle Plugin 9.4.1, Gradle 9.8.2, edge-to-edge enabled in `MainActivity`, `SystemBars.insetsHandling` defaults to `native` (use `env(safe-area-inset-*)`).
- Swift Package Manager: `cap add ios` (9.2.1) made an SPM project (`ios/App/CapApp-SPM`), no CocoaPods.
- `@capacitor/core` package, `system-bars.md`: SystemBars is built in (no status-bar plugin needed); `hidden` hides the bars at start.
- The splash screen uses the native launch screen and Android's splash theme, so no splash-screen plugin.
- Plugin READMEs: Preferences and Filesystem need reasons in `ios/App/App/PrivacyInfo.xcprivacy` (CA92.1, C617.1).

## Not tested yet

- The iPhone app runs in the simulator (Xcode 27.3 shows it in its Device Hub window); see [qa/r15-results.md](qa/r15-results.md). The Android app has not been compiled: it needs Java and Android Studio.
- On a real phone, nothing yet: launch and icon, airplane mode, rotation, notch spacing, saves after a phone restart, a call or lock, the silent switch, Android back, the share sheet, photo sharing, haptics.
- Not included: signing for release, store listings, opening `#i=` web links in the app.
