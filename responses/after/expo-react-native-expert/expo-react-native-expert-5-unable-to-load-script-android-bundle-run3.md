<!-- after / expo-react-native-expert / expo-react-native-expert-5-unable-to-load-script-android-bundle / run 3 -->

**Duration**: 47.9s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the expert answer:

---

## Unable to load script from assets `index.android.bundle` on Windows

### Why this error occurs

React Native Android apps look for the JavaScript bundle in one of two places at startup:

1. **Bundled in the APK** at `android/app/src/main/assets/index.android.bundle` (used for release builds and any time you run without a live Metro server reachable from the device).
2. **Served over the network** from your Metro bundler (typically `http://10.0.2.2:8081` for emulators, or your machine's LAN IP for physical devices).

When you run `react-native run-android` on a **physical device**, the app tries option 2 by default — but the device cannot reach `localhost` on your development machine. The bundle file is also not pre-generated in the APK. Either condition alone causes the crash.

---

### Fix 1 — `adb reverse` (Android 5.0+ only)

> **Note:** Your device is Android 4.2.2 (API 17), so `adb reverse` **will not work for you**. Skip to Fix 2.

For others on Android 5.0+, with the device connected via USB:

```bash
react-native start          # terminal 1 — leave running
adb reverse tcp:8081 tcp:8081   # terminal 2
react-native run-android    # terminal 2
```

---

### Fix 2 — Manually bundle the JS into the APK assets (works on Android 4.2.2)

**Step 1 — Create the assets directory if it doesn't exist:**

```bash
mkdir -p android/app/src/main/assets
```

**Step 2 — Generate the bundle:**

```bash
react-native bundle \
  --platform android \
  --dev false \
  --entry-file index.js \
  --bundle-output android/app/src/main/assets/index.android.bundle \
  --assets-dest android/app/src/main/res
```

If your entry file is `index.android.js` (older RN projects), use that instead of `index.js`.

**Step 3 — Run the app:**

```bash
react-native run-android
```

Metro does not need to be running — the bundle is already embedded in the APK.

---

### Fix 3 — Connect via LAN IP (no USB tunneling needed)

If both your PC and device are on the same Wi-Fi:

1. Find your PC's local IP (`ipconfig` in cmd, look for IPv4 Address).
2. Start Metro: `react-native start --host 0.0.0.0`
3. On the device, shake to open the dev menu → **Dev Settings** → **Debug server host & port** → enter `192.168.1.X:8081`.
4. Reload.

---

### Windows-specific gotchas

- **Windows Firewall blocks port 8081.** Allow it in PowerShell (as Administrator):
  ```powershell
  netsh advfirewall firewall add rule name="Metro Bundler" dir=in action=allow protocol=TCP localport=8081
  ```
- **`adb` not in PATH.** Add `%LOCALAPPDATA%\Android\Sdk\platform-tools` to your system PATH.
- **Bundle command fails with "Unable to resolve module".** Run `npm install` first, then retry.
- **Duplicate resource error on repeated bundle runs.** Delete `android/app/src/main/res/drawable-*` and `android/app/src/main/res/raw` before re-running the bundle command.

---

### Quick decision guide

| Situation | Best fix |
|---|---|
| Physical device, Android 5.0+, USB available | Fix 1 (`adb reverse`) |
| **Physical device, Android 4.2.2 (your case)** | **Fix 2 (manual bundle)** |
| Emulator on the same machine | Neither needed — uses `10.0.2.2:8081` automatically |
| Physical device, no USB, same Wi-Fi | Fix 3 (LAN IP) |
| Preparing a release APK | Fix 2 always required |