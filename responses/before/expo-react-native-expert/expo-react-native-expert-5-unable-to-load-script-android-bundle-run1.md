<!-- before / expo-react-native-expert / expo-react-native-expert-5-unable-to-load-script-android-bundle / run 1 -->

**Duration**: 52.1s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the full answer from the `expo-react-native-expert` agent:

---

# Unable to load script from assets index.android.bundle on Windows

## Why This Error Occurs

When React Native runs in development mode, the app normally fetches the JavaScript bundle over the network from the Metro bundler. However, some devices fall back to looking for a **pre-bundled file** in the APK's assets folder. The error appears because:

1. The `android/app/src/main/assets/` directory **does not exist** in a freshly scaffolded project.
2. The `index.android.bundle` file has **never been generated**.
3. On Android 4.2.2, `adb reverse` is unavailable (requires Android 5.0+), so the device can't reach Metro over the network.

---

## Fix 1: Create Assets Folder and Bundle Manually (Best for Android 4.x)

**Step 1 — Create the missing assets directory:**
```bash
mkdir android/app/src/main/assets
```

**Step 2 — Generate the bundle:**
```bash
npx react-native bundle --platform android --dev false --entry-file index.js --bundle-output android/app/src/main/assets/index.android.bundle --assets-dest android/app/src/main/res
```

> If your project has `index.android.js` instead of `index.js`, use that as `--entry-file`.

**Step 3 — Run the app:**
```bash
npx react-native run-android
```

---

## Fix 2: ADB Reverse Port Forwarding (Android 5.0+ only)

```bash
adb reverse tcp:8081 tcp:8081
```

> **Note:** This requires Android 5.0 (API 21) or higher. Since your device is Android 4.2.2, **this will not work** — use Fix 1 instead.

---

## Fix 3: Connect Over Wi-Fi (Fallback for Android 4.x)

1. Find your machine's local IP: run `ipconfig` on Windows.
2. Start Metro: `npx react-native start --host 0.0.0.0`
3. Shake the device → **Dev Settings** → **Debug server host & port** → enter `YOUR_IP:8081`.

This is less reliable than Fix 1 on Android 4.x.

---

## Windows-Specific Notes

- **Paths with spaces** — Move your project to a path like `C:\dev\MyApp` (no spaces).
- **Use Git Bash or backslashes in CMD** for the `mkdir` command.
- **Long paths** — Enable long path support if bundling fails due to deep `node_modules` nesting.
- **Antivirus** — Windows Defender can interfere with file writes during bundling; exclude your project folder if the bundle command hangs.

---

**Bottom line for your setup:** Use **Fix 1**. Create the assets folder, run the `bundle` command, then `react-native run-android`. You won't have live reloading, but the app will run reliably on Android 4.2.2.