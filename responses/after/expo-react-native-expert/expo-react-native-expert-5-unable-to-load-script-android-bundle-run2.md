<!-- after / expo-react-native-expert / expo-react-native-expert-5-unable-to-load-script-android-bundle / run 2 -->

**Duration**: 51.5s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the expert answer to that question:

---

## Why This Error Occurs

The error `unable to load script from assets index.android.bundle` means the Android app launched but couldn't find JavaScript to execute. There are two code paths the app tries:

1. **Release-mode**: looks for a pre-bundled file at `android/app/src/main/assets/index.android.bundle`
2. **Debug-mode**: fetches the bundle over HTTP from Metro (port 8081)

If neither works, you get this error.

---

## Fix 1 — Manually generate the bundle (most reliable)

The `assets/` folder is not created by `react-native init`, so create it and bundle manually:

```bash
mkdir -p android/app/src/main/assets

react-native bundle \
  --platform android \
  --dev false \
  --entry-file index.js \
  --bundle-output android/app/src/main/assets/index.android.bundle \
  --assets-dest android/app/src/main/res
```

Then run `react-native run-android`. This bypasses Metro entirely.

---

## Fix 2 — Run Metro and `run-android` in separate terminals simultaneously

**Terminal 1:**
```bash
react-native start
```
Wait for `Metro Bundler ready`, then:

**Terminal 2:**
```bash
react-native run-android
```

---

## Fix 3 — USB device (Android 5.0+): use `adb reverse`

```bash
adb reverse tcp:8081 tcp:8081
```

> **Note**: Your device runs **Android 4.2.2**, which does NOT support `adb reverse`. Use Fix 4 instead.

---

## Fix 4 — Android 4.x over Wi-Fi: set LAN IP manually (your situation)

1. Find your machine's IP: run `ipconfig` on Windows (e.g. `192.168.1.105`)
2. Ensure PC and device are on the **same Wi-Fi network**
3. Shake the device to open the developer menu → **Dev Settings** → **Debug server host & port**
4. Enter: `192.168.1.105:8081`
5. Go back → **Reload**
6. Allow port 8081 through Windows Firewall (Inbound Rule → TCP → 8081)

---

## Fix 5 — Port conflict

If port 8081 is in use:

```bash
# Windows — find and kill the process
netstat -ano | findstr :8081
taskkill /PID <PID> /F

# Or start Metro on a different port
react-native start --port 8082
adb reverse tcp:8082 tcp:8082
```

---

## Fix 6 — Clear caches

```bash
react-native start --reset-cache
cd android && ./gradlew clean && cd ..
react-native run-android
```

---

## Decision Tree

| Situation | Fix |
|---|---|
| First time running | Fix 1 (generate bundle manually) |
| Metro not started first | Fix 2 |
| USB, Android 5.0+ | Fix 3 (`adb reverse`) |
| Android 4.x / Wi-Fi (your case) | Fix 4 (LAN IP in dev settings) |
| Port conflict | Fix 5 |
| Cache issues | Fix 6 |

---

**Important note on Android 4.2.2**: React Native dropped official support for Android 4.x in RN 0.60+. If you're on a modern RN version, consider testing on an Android 5.0+ emulator via Android Studio's AVD Manager — it supports `adb reverse` and eliminates all the Wi-Fi configuration complexity.