# Ionic Auth Connect URL Scheme Repro

This repository is a minimal reproduction of an issue with **Ionic Auth Connect** where iOS and Android return different exceptions when the app receives a custom URL while an Auth Connect login flow is already open.

## What this reproduces

When `AuthConnect.login()` is active and the login window is still open, a second app URL is opened by the system (for example, a custom scheme URL triggered when the user taps a push notification). In this repo, that second URL uses the separate `iondemolauncher://...` scheme, while Auth Connect itself is configured to use `io.ionic.acdemo://auth-action-complete` for its callback. Under that same condition:

- Android fails with: `User canceled`
- iOS fails with: `Callback has no params`

This shows a platform discrepancy in how Auth Connect handles an incoming deep link or app URL while an existing login flow is still in progress.

## Project info

- Angular: `20.3.25`
- Ionic Angular: `8.8.12`
- Capacitor: `8.4.1`
- `@ionic-enterprise/auth`: `^8.0.0`
- `@capacitor/push-notifications`: `^8.1.1`

This repo is intentionally small and exists only to reproduce the issue.

## How to reproduce

Follow the explicit steps below for each platform to reproduce the issue reliably.

Preliminary (both platforms):

- Install dependencies:

```bash
npm install
```
- Start the app and trigger `AuthConnect.login()` so the external login window or webview is open.

Android (explicit steps)

1. Ensure the custom scheme intent filter is present in `android/app/src/main/AndroidManifest.xml` on the `MainActivity` (this repo already adds `iondemolauncher`):

   - Path: `android/app/src/main/AndroidManifest.xml`

   Relevant Android auth callback variable in `android/variables.gradle`:

```gradle
ext {
    AUTH_URL_SCHEME = 'io.ionic.acdemo'
}
```

   That value is used by the Auth Connect / Capacitor native setup for the auth callback scheme, while the separate repro deep link in this repo is the `iondemolauncher://...` intent filter on `MainActivity`.

2. Sync native changes and open Android Studio (or build from CLI):

```bash
npx cap sync android
npx cap open android
# or build via CLI
cd android && ./gradlew assembleDebug
```

3. Install the debug APK onto a device/emulator (from repo root):

```bash
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
```

4. Start the app and trigger `AuthConnect.login()` so the external login is active.

5. While the login flow is open, trigger the second custom URL scheme from the host machine. This is the exact Android command used for this repro:

```bash
adb shell am start -W -a android.intent.action.VIEW -d "iondemolauncher://redirect" io.ionic.issue.ac.scheme.exception
```

The `redirect` host here is arbitrary. The manifest only matches the `iondemolauncher` scheme, so any `iondemolauncher://...` URL will resolve to the app, but using `iondemolauncher://redirect` more closely reflects the deep-link shape used in testing.

6. Observe the error returned by Auth Connect in the app logs (Logcat) or UI.

Notes for Android:

- `MainActivity` uses `android:launchMode="singleTask"` in this project so the intent will be delivered to the running activity instance. Check `android/app/src/main/AndroidManifest.xml` if you need a different delivery behavior.

iOS (explicit steps)

1. Ensure the custom URL schemes are registered in `Info.plist` under `CFBundleURLTypes` (this repo already lists both `iondemolauncher` for the second app URL and `io.ionic.acdemo` for the Auth Connect callback):

   - Path: `ios/App/App/Info.plist`

    Relevant snippet:

```xml
<key>CFBundleURLTypes</key>
<array>
   <dict>
      <key>CFBundleURLSchemes</key>
      <array>
         <string>io.ionic.acdemo</string>
         <string>iondemolauncher</string>
      </array>
   </dict>
</array>
```

2. Sync native changes and open Xcode:

```bash
npx cap sync ios
npx cap open ios
```

3. Build and run the app on the simulator or a device from Xcode.

4. Start the app and trigger `AuthConnect.login()` so the external login is active.

5. On the simulator, open the second custom URL while the login flow is active:

```bash
xcrun simctl openurl booted "iondemolauncher://redirect"
```

6. On a physical device you can open the scheme from Safari (enter `iondemolauncher://redirect` in the address bar) or tap a link in Notes/Email.

7. Observe the error returned by Auth Connect in the Xcode console or app UI.

Notes for iOS:

- `ios/App/App/Info.plist` contains the `CFBundleURLTypes` array with both `iondemolauncher` and `io.ionic.acdemo` in this repo. If you change either scheme, re-sync with Capacitor using `npx cap sync ios`.

Helpful debugging tips (both platforms)

- Use runtime listeners in your web code (Capacitor) to see incoming URLs:

```js
import { App } from '@capacitor/app';

App.addListener('appUrlOpen', (data) => {
  console.log('appUrlOpen', data); // helpful to inspect incoming url and params
});
```

- Check native logs: `adb logcat` for Android and Xcode console for iOS.

- Rebuild native projects after changing native files: `npx cap sync android|ios`.

## Actual behavior

- Android: `User canceled`
- iOS: `Callback has no params`

## Expected behavior

Both platforms should handle the external URL consistently and either continue the existing Auth Connect login flow or fail with a matching error indicating the flow was interrupted.

## Error classification note

The [AuthConnectErrors](https://ionic.io/docs/auth-connect/enums/AuthConnectErrors) API could benefit from a more complete set of enumerated conditions, similar to [IdentityVault](https://ionic.io/docs/identity-vault/enums/VaultErrorCodes), to make these platform-specific failure cases easier to distinguish and handle.

## Notes

The issue appears when the system delivers a second custom URL while an Auth Connect login flow is already open. This repository is meant to help identify whether the platform handling differs in the enterprise auth callbacks for Android vs iOS.
