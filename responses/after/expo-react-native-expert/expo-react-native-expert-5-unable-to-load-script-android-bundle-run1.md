<!-- after / expo-react-native-expert / expo-react-native-expert-5-unable-to-load-script-android-bundle / run 1 -->

**Duration**: 40.6s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the expert answer from the `expo-react-native-expert` agent:

---

This is one of the most common React Native setup errors. It means your app cannot find the JavaScript bundle. There are several distinct root causes — work through them in order.

---

## Root Cause 1: Missing `assets` directory in the Android project

React Native does not create this directory automatically on Windows. You must create it and bundle the JS manually.

**Step 1: Create the directory**

```bash
mkdir android/app/src/main/assets
```

**Step 2: Bundle the JavaScript into that directory**

```bash
npx react-native bundle \
  --platform android \
  --dev false \
  --entry-file index.js \
  --bundle-output android/app/src/main/assets/index.android.bundle \
  --assets-dest android/app/src/main/res
```

On Windows CMD (no backslash continuation):

```cmd
npx react-native bundle --platform android --dev false --entry-file index.js --bundle-output android/app/src/main/assets/index.android.bundle --assets-dest android/app/src/main/res
```

Then rebuild and run:

```bash
npx react-native run-android
```

---

## Root Cause 2: Running on a physical device without `adb reverse`

When Metro runs on your machine and your phone is connected via USB, the phone cannot reach `localhost:8081` on your PC. You must forward the port.

**Step 1: Confirm your device is connected**

```bash
adb devices
```

You should see your device listed as `device` (not `unauthorized` or `offline`).

**Step 2: Reverse the Metro port**

```bash
adb reverse tcp:8081 tcp:8081
```

**Step 3: Start Metro, then run the app**

```bash
npx react-native start
# in a second terminal:
npx react-native run-android
```

> Note: `adb reverse` requires Android 5.0 (API 21) or higher. Your device is on Android 4.2.2 (API 17), which means `adb reverse` will **NOT** work — see Root Cause 4 below.

---

## Root Cause 3: Metro is not running (or is running on the wrong port)

Always keep Metro running in a dedicated terminal window. Check that it is reachable:

```bash
curl http://localhost:8081/status
# should return: packager-status:running
```

If nothing responds, restart Metro:

```bash
npx react-native start --reset-cache
```

---

## Root Cause 4: Physical device on Android < 5.0 (your exact situation)

Android 4.2.2 does **not** support `adb reverse`. You have two options:

**Option A: Use the same Wi-Fi network**

1. Find your PC's local IP: run `ipconfig` in CMD, look for `IPv4 Address` (e.g. `192.168.1.5`)
2. Start Metro: `npx react-native start`
3. Shake the device to open the React Native dev menu
4. Tap **Dev Settings** > **Debug server host & port for device**
5. Enter `192.168.1.5:8081`
6. Reload the app

**Option B: Pre-bundle offline (most reliable for old Android)**

Follow Root Cause 1 above to bundle the JS into the APK. The app uses the bundled file instead of fetching from Metro — no network needed.

---

## Root Cause 5: Port 8081 already in use

```cmd
netstat -ano | findstr :8081
taskkill /PID <PID> /F
```

Then restart Metro with `--reset-cache`.

---

## Root Cause 6: Stale Gradle / build cache

```bash
cd android
gradlew.bat clean
cd ..
npx react-native run-android
```

---

## Summary checklist

| Scenario | Fix |
|---|---|
| First run, never bundled | Create `assets/` dir and run `react-native bundle` |
| Physical device, Android 5+ | `adb reverse tcp:8081 tcp:8081` |
| **Physical device, Android < 5 (your case)** | Set Dev Settings IP, or pre-bundle offline |
| Metro not running | `npx react-native start --reset-cache` in a separate terminal |
| Port conflict | Kill process on 8081, restart Metro |
| Stale build | `gradlew clean` then `run-android` |

For Android 4.2.2 specifically, the **pre-bundling approach** (Root Cause 1) is the most reliable path since `adb reverse` is unavailable.