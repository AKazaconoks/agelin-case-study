<!-- before / expo-react-native-expert / expo-react-native-expert-5-unable-to-load-script-android-bundle / run 2 -->

**Duration**: 45.7s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the answer from the `expo-react-native-expert` agent:

---

## Why This Error Occurs

React Native apps load JavaScript from one of two sources at runtime:

1. **A running Metro bundler** (development) — the app fetches the bundle over the network
2. **A pre-bundled `index.android.bundle` file** (release or when Metro is unreachable) — the app reads from the local `assets/` folder

When the app cannot reach the Metro dev server AND there is no pre-built bundle in `assets/`, you get this error.

---

## Fix 1: Manually Bundle the Assets (Most Common Fix)

The `assets/` directory often does not exist yet. Create it and generate the bundle:

**Step 1 — Create the assets directory:**
```bat
mkdir android\app\src\main\assets
```

**Step 2 — Generate the JavaScript bundle:**
```bat
npx react-native bundle ^
  --platform android ^
  --dev false ^
  --entry-file index.js ^
  --bundle-output android\app\src\main\assets\index.android.bundle ^
  --assets-dest android\app\src\main\res
```
> If your entry file is `index.android.js` (older RN projects), use that instead.

**Step 3 — Run the app:**
```bash
npx react-native run-android
```

---

## Fix 2: ADB Reverse for Physical Devices

For development mode on a **physical device**, the device needs to reach Metro on your PC via USB. Run:

```bash
adb reverse tcp:8081 tcp:8081
```

Then in separate terminals:
```bash
# Terminal 1
npx react-native start

# Terminal 2
npx react-native run-android
```

Verify your device is recognized first:
```bash
adb devices
# Should show your device as "device", not "unauthorized" or "offline"
```

---

## Fix 3: Clear Gradle Cache and Rebuild

```bat
cd android
gradlew.bat clean
cd ..
npx react-native run-android
```

---

## Fix 4: Check Your Android Version

You mentioned **Android 4.2.2 (API 17)** — React Native dropped support for Android below API 21 (Android 5.0) a long time ago. If your device is genuinely running Android 4.2.2, the app will not run regardless of bundling fixes. You need a device or emulator running **Android 5.0+**.

Check `android/build.gradle`:
```groovy
defaultConfig {
    minSdkVersion 21  // Requires at least Android 5.0
}
```

---

## Recommended Order of Attempts

1. Run `adb devices` to confirm the device/emulator is connected
2. Run `adb reverse tcp:8081 tcp:8081` (physical device)
3. Start Metro with `npx react-native start`
4. If you still get the error, generate the bundle manually (Fix 1)
5. If still failing, run `gradlew.bat clean` and retry
6. Verify your device is running Android 5.0+

**Fix 1 (manual bundle) is the most reliable universal solution** — it embeds the JS directly into the APK's assets, so it works whether or not Metro is running.