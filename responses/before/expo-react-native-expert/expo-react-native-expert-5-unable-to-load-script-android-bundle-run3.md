<!-- before / expo-react-native-expert / expo-react-native-expert-5-unable-to-load-script-android-bundle / run 3 -->

**Duration**: 64.8s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 64.83s > 60s

---
Here is the answer from the `expo-react-native-expert` agent:

---

## What causes this error

When React Native runs on Android, it loads JavaScript in one of two ways:

1. **Development mode:** Fetches the bundle over the network from your Metro dev server (`localhost:8081`).
2. **Offline/release mode:** Reads a pre-bundled file from `android/app/src/main/assets/index.android.bundle`.

The error means the app can't reach Metro (option 1) **and** that pre-bundled file doesn't exist (option 2). The root cause is almost always a missing assets folder, a missing bundle file, or Metro not being reachable from the device.

---

## Fix 1 — Pre-bundle the JavaScript (most reliable fix)

**Step 1:** Create the assets directory:
```cmd
mkdir android\app\src\main\assets
```

**Step 2:** Generate the bundle:
```cmd
npx react-native bundle --platform android --dev false --entry-file index.js --bundle-output android\app\src\main\assets\index.android.bundle --assets-dest android\app\src\main\res
```

**Step 3:** Run the app:
```bash
npx react-native run-android
```

This bypasses the need for a live Metro connection entirely and is the best starting point for Windows users.

---

## Fix 2 — ADB reverse (for USB-connected physical devices)

The device's `localhost` points to itself, not your PC. ADB reverse tunnels port 8081 through the USB cable:

```bash
adb reverse tcp:8081 tcp:8081
```

Then start Metro in one terminal and `npx react-native run-android` in another.

---

## Fix 3 — Configure dev server IP manually (Wi-Fi)

If ADB reverse isn't working, find your PC's IP (`ipconfig`), shake the device to open the dev menu, tap **Configure Bundler**, and enter `YOUR_PC_IP:8081`.

---

## Fix 4 — Windows Firewall blocking port 8081

Run in an elevated Command Prompt:
```cmd
netsh advfirewall firewall add rule name="React Native Metro" dir=in action=allow protocol=TCP localport=8081
```

---

## Important: Android 4.2.2 compatibility

React Native 0.60+ dropped support for Android API 17 (Android 4.2.2). Check your `minSdkVersion`:
```bash
grep -i minSdkVersion android/app/build.gradle
```
If it's 21 or higher, your device is **not supported** and you'll need a newer device or emulator (Android 5.0+).

---

**Recommended order:** Try `adb reverse` → pre-bundle (Fix 1) → check firewall → verify Android version compatibility.