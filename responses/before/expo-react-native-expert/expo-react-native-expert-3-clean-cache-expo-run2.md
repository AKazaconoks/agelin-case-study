<!-- before / expo-react-native-expert / expo-react-native-expert-3-clean-cache-expo / run 2 -->

**Duration**: 60.5s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 60.52s > 60s

---
Here is the expert answer from the Expo/React Native agent:

---

## Why `--reset-cache` Alone Is Not Enough

The Metro bundler maintains several independent caches across different tools and OS-level directories. `--reset-cache` only invalidates Metro's own transform cache. It does **not** touch:

- Watchman's file-crawl cache (the most common culprit for "stuck on Starting packager...")
- npm/Yarn's package cache
- The OS temp directory where Metro writes its Haste module map
- Native build caches (Gradle/Xcode)

When Metro starts, it crawls the entire file tree using Watchman. If Watchman's state is corrupted or stale — which happens gradually as `node_modules` grows — the crawl can hang indefinitely. This is almost certainly the root cause of your 30-minute stall.

---

## Step 1 — Kill stale processes

```bash
npx kill-port 8081
# or on Unix/macOS:
lsof -ti :8081 | xargs kill -9
```

---

## Step 2 — Reset Expo / Metro cache

**Your CRNA / react-native-scripts setup:**
```bash
npm start -- --reset-cache
```

**Modern Expo CLI (SDK 41+):**
```bash
npx expo start --clear
```

---

## Step 3 — Clear Watchman (most important for your symptom)

```bash
watchman watch-del-all
watchman shutdown-server
```

If Watchman isn't installed, Metro falls back to a slower Node.js watcher that can also stall on large `node_modules` trees.

---

## Step 4 — Clear the OS temp directory (Metro's Haste Map)

**macOS / Linux:**
```bash
rm -rf /tmp/metro-*
rm -rf /tmp/haste-map-*
rm -rf /tmp/react-native-packager-cache-*
rm -rf $TMPDIR/metro-*
rm -rf $TMPDIR/haste-map-*
```

**Windows** (in PowerShell or Explorer → `%TEMP%`):
```bash
del /s /q "%TEMP%\metro-*"
del /s /q "%TEMP%\haste-map-*"
del /s /q "%TEMP%\react-native-packager-cache-*"
```

---

## Step 5 — Clear npm / Yarn cache

```bash
npm cache clean --force
# or for Yarn:
yarn cache clean
```

---

## Step 6 — Full "nuclear" reset

If the above steps don't resolve it:

```bash
watchman watch-del-all
rm -rf /tmp/metro-* /tmp/haste-map-* $TMPDIR/metro-*
rm -rf node_modules
npm cache clean --force
npm install
npm start -- --reset-cache
```

One-liner version:
```bash
watchman watch-del-all ; rm -rf /tmp/metro-* /tmp/haste-map-* $TMPDIR/metro-* ; rm -rf node_modules ; npm cache clean --force ; npm install ; npm start -- --reset-cache
```

---

## Step 7 — Platform build caches (if ejected)

**Android:**
```bash
cd android && ./gradlew clean && cd ..
```

**iOS:**
```bash
cd ios && pod cache clean --all && pod deintegrate && pod install && cd ..
rm -rf ~/Library/Developer/Xcode/DerivedData
```

---

## Step 8 — Bypass Watchman entirely (temporary workaround)

Add to your start script or `metro.config.js`:

```js
module.exports = {
  resolver: {
    useWatchman: false,
  },
};
```

---

## Summary cheat sheet

| Problem Layer | Command |
|---|---|
| Metro transform cache | `npm start -- --reset-cache` |
| Watchman file-crawl cache | `watchman watch-del-all && watchman shutdown-server` |
| Metro Haste map (OS temp) | `rm -rf /tmp/metro-* /tmp/haste-map-*` |
| npm cache | `npm cache clean --force` |
| node_modules (nuclear) | `rm -rf node_modules && npm install` |
| Android Gradle | `cd android && ./gradlew clean` |
| iOS Derived Data | `rm -rf ~/Library/Developer/Xcode/DerivedData` |
| iOS CocoaPods | `pod cache clean --all && pod deintegrate && pod install` |

---

**Quick fix for your specific symptom:** Start with **Step 3 (clear Watchman)** and **Step 4 (clear OS temp Metro files)** before doing a full nuclear reset — those two steps resolve the "stuck on Starting packager..." hang in the vast majority of cases.

Also worth noting: Expo SDK 27 (`react-native-scripts` 1.14.0) is many years past end-of-life and has compatibility issues with modern operating systems that can themselves cause mysterious hangs. Upgrading to a current SDK is strongly recommended for long-term stability.