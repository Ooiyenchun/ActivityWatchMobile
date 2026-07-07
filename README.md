# ActivityWatch Mobile (unofficial)

A "vibe" offline-first Android companion app for [ActivityWatch](https://activitywatch.net/):
tracks your phone's app usage and syncs it to the ActivityWatch server on your PC — into its
own bucket, right next to your desktop activity on the AW timeline.

> ⚠️ **Disclaimer: proudly vibe-coded.** This app was built end-to-end with an AI coding agent
> in one session and has **no automated tests**. It was verified by hand against a live
> ActivityWatch v0.13.2 server and a Samsung phone (Android/One UI), and nothing more.
> Expect rough edges. Use at your own risk — though the worst it can realistically do is
> put weird events in its own `aw-watcher-android_*` bucket.

## How it works

- A local [Expo native module](modules/usage-stats) (Kotlin) reads Android's
  `UsageStatsManager` event stream — which the OS records system-wide whether or not this
  app is running, so aggressive battery management costs you nothing but freshness.
- Raw resume/pause/screen-off events are collapsed into closed `currentwindow` intervals
  ([capture.ts](src/services/capture.ts)) and appended to an offline queue in
  [MMKV](src/services/eventQueue.ts).
- On demand — or automatically when the app opens on your home Wi-Fi — the queue is pushed
  in batches to `POST /api/0/buckets/aw-watcher-android_<hostname>/events`
  ([sync.ts](src/services/sync.ts)). Events are only marked synced after the server confirms,
  so flaky networks can't lose data.
- State: Zustand (+ MMKV persistence). UI: Expo Router, three tabs (Today / Sync / Settings).

## Download

Grab the latest APK from [Releases](https://github.com/Ooiyenchun/ActivityWatchMobile/releases)
and sideload it (use v1.0.2 or newer — v1.0.1 cannot sync). Builds target `arm64-v8a`
(any Android phone from ~2017 onward).

## Requirements

- Android phone (iOS cannot expose other apps' usage — Apple doesn't allow it)
- ActivityWatch running on a PC, listening on your LAN
  (`host = "0.0.0.0"` in `aw-server.toml` + firewall rule for port 5600)
- Node 20+, JDK 17, Android SDK for building

## Build & run

```bash
npm install
npx expo prebuild --platform android
npx expo run:android        # dev client on a USB-connected phone
```

Standalone release APK (R8-minified, arm64-only, ~34 MB):

```bash
cd android
./gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a
# output: android/app/build/outputs/apk/release/app-release.apk
```

Note: releases allow cleartext HTTP on purpose — the ActivityWatch server is HTTP-only.

In the app: grant **Usage access** when prompted, set your PC's address
(e.g. `http://192.168.1.10:5600`) in **Settings**, hit **Sync**.

## License

[MPL-2.0](LICENSE) — same license as ActivityWatch itself. Free to use, share, and modify;
if you modify these files and distribute the result, those changes must stay MPL-licensed.
