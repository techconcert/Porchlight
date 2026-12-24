# The iPhone and Android app

The web game inside a Capacitor shell (#234). One codebase: `ios/` and `android/` hold the native projects, `src/native/` the only app code.

## Build and run

Needs **Node.js 24 or newer** for these commands (the web build still works on Node 22). Run `npm ci` first.

| | Needs | One command |
| --- | --- | --- |
| iPhone or simulator | a Mac, Xcode 27 or newer | `npm run ios` |
| Android phone or emulator | Android Studio 2026.1.4 or newer (with its SDK, platform 37), or the [command line setup](#android-without-android-studio) | `npm run android` |

Each builds the game (`vite build --mode native` into `dist-native/`), copies it into the native project (`cap sync`) and asks which device to run on. `npm run build:native` stops before running; `npx cap open ios` / `android` opens the IDE.
A real iPhone needs a signing team chosen in Xcode (target App, Signing & Capabilities). An Android phone needs USB debugging on.

## Android without Android Studio

Used on 2026-12-24 (Apple silicon Mac, 8 GB RAM, Node 26.13.1). Android Studio and `npm run android` were not used.

| Part | Version | Size on disk |
| --- | --- | --- |
| Java: Temurin JDK (Capacitor 9 compiles for Java 21) | 21.0.13.1+2 | 335 MB |
| SDK `platforms/android-37.0` | | 152 MB |
| SDK `build-tools/36.0.0` | | 188 MB |
| SDK `platform-tools` | 37.0.1 | 37 MB |
| SDK `emulator` | 37.1.11 | 1.1 GB |
| SDK `system-images/android-37.1/google_apis_playstore_ps16k/arm64-v8a` | | 8.2 GB |
| `~/.gradle`, filled by the first build (Gradle 9.8.2, Android Gradle Plugin 9.4.1) | | 1.2 GB |

The SDK (in `~/Library/Android/sdk`, licences accepted) and the emulator device (`Pixel_8a`) were already on that Mac, so the commands that install them are not recorded here. Building needs the first three SDK rows; the emulator and system image are only for running.

Java, without an administrator password or a change to the shell profile:

```sh
curl -sSL -o jdk.tar.gz 'https://github.com/adoptium/temurin21-binaries/releases/download/jdk-21.0.13.1%2B2/OpenJDK21U-jdk_aarch64_mac_hotspot_21.0.13.1_2.tar.gz'
shasum -a 256 jdk.tar.gz   # 48067f2b7c958ed104a9d8a5749be7d25220b0a356b4d2d1bcfaab3e16ad0b14
mkdir -p ~/Library/Java/JavaVirtualMachines && tar -xzf jdk.tar.gz -C ~/Library/Java/JavaVirtualMachines
```

Build (the first one downloads Gradle and the libraries; it took 2 min 19 s, and the debug APK is 10.7 MB):

```sh
npm ci && npm run build:native
cd android
JAVA_HOME="$HOME/Library/Java/JavaVirtualMachines/jdk-21.0.13.1+2/Contents/Home" ANDROID_HOME="$HOME/Library/Android/sdk" ./gradlew assembleDebug --no-daemon
cd ..
```

Run on the emulator (the first command stays in the foreground, so use a second terminal for the rest):

```sh
~/Library/Android/sdk/emulator/emulator -avd Pixel_8a -gpu host -no-snapshot -no-boot-anim
~/Library/Android/sdk/platform-tools/adb install android/app/build/outputs/apk/debug/app-debug.apk
~/Library/Android/sdk/platform-tools/adb shell am start -n com.porchlight.town/.MainActivity
~/Library/Android/sdk/platform-tools/adb emu kill          # when done
~/Library/Android/sdk/platform-tools/adb kill-server
```

The emulator raised the device's RAM from 2 GB to 4 GB by itself and warns that it wants a 16 GB Mac. It ran on 8 GB.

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

## Checked on an Android emulator (2026-12-24)

Debug build, Pixel 8a emulator, Android 17, WebView 149.0.7827.5, the Mac's GPU, airplane mode on. No crash and no "not responding" in the log.

- Icon, launch picture, open from the app drawer.
- World map in portrait and both landscape directions: all labels and the title clear of the camera hole. A town in landscape.
- Porchlight Bay and Kelp Hollow render, glass included.
- Tap builds, press and hold removes.
- Back closes the menu; with nothing open it minimises the app, which stays running.
- The town is still there after a force stop and after a restart of the phone.
- The share sheet opens with the island code (nothing was sent).
- After going home: CPU of the app and its WebView fell from about 60% and 12% of a core to 0%, and its one active audio track was gone. Both came back on return.

The emulator is not a phone: it says nothing about speed, heat or battery.

Faults seen, not fixed:

- The share panel says "link" and has a "Copy link" button, but the app copies the bare code (`src/ui/share.ts`, text in `src/theme/bay/keeps.ts`).
- At night a town without lamps or string lights still draws their empty halos (`src/render/props.ts`, `halo.visible`). The log fills with "Render count or primcount is 0"; nothing looks wrong. The web game runs the same code.

## Not tested yet

- The iPhone app runs in the simulator (Xcode 27.3 shows it in its Device Hub window); see [qa/r15-results.md](qa/r15-results.md).
- On a real phone, nothing yet: launch and icon, airplane mode, rotation, notch spacing, saves after a phone restart, a call or lock, the silent switch, Android back, the share sheet, photo sharing, haptics.
- On the Android emulator, not checked: a call or lock, photo sharing, haptics, sound by ear, `npm run android` and Android Studio.
- Not included: signing for release, store listings, opening `#i=` web links in the app.
