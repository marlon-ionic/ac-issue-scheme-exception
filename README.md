# Ionic Auth Connect URL Scheme Repro

This repository is a minimal reproduction of an issue with **Ionic Auth Connect** where iOS and Android return different exceptions when the app receives a custom URL while an Auth Connect login flow is already open.

## What this reproduces

When `AuthConnect.login()` is active and the login window is still open, a second app URL is opened by the system (for example, a custom scheme URL triggered when the user taps a push notification). Under that same condition:

- Android fails with: `User canceled`
- iOS fails with: `Callback has no params`

This shows a platform discrepancy in how Auth Connect handles an incoming deep link or app URL while an existing login flow is still in progress.

## Project info

- Angular: `20.3.25`
- Ionic Angular: `8.0.0`
- Capacitor: `8.4.1`
- `@ionic-enterprise/auth`: `^8.0.0`
- `@capacitor/push-notifications`: `^8.1.1`
- `@ionic-enterprise/identity-vault`: `^6.0.6`

This repo is intentionally small and exists only to reproduce the issue.

## How to reproduce

1. Install dependencies:

```bash
npm install
```

1. Build the app and run it on a device or simulator/emulator.

2. Trigger `AuthConnect.login()` so the external login window or webview is open.

3. While the login window is still active, cause the app to open a custom app URL.
   - This can happen when a push notification is tapped while the app is waiting on login.
   - It can also happen when another deep link is opened before the original auth callback completes.

4. Observe the error returned by Auth Connect.

## Actual behavior

- Android: `User canceled`
- iOS: `Callback has no params`

## Expected behavior

Both platforms should handle the external URL consistently and either continue the existing Auth Connect login flow or fail with a matching error indicating the flow was interrupted.

## Error classification note

The [AuthConnectErrors](https://ionic.io/docs/auth-connect/enums/AuthConnectErrors) API could benefit from a more complete set of enumerated conditions, similar to [IdentityVault](https://ionic.io/docs/identity-vault/enums/VaultErrorCodes), to make these platform-specific failure cases easier to distinguish and handle.

## Notes

The issue appears when the system delivers a second custom URL while an Auth Connect login flow is already open. This repository is meant to help identify whether the platform handling differs in the enterprise auth callbacks for Android vs iOS.
