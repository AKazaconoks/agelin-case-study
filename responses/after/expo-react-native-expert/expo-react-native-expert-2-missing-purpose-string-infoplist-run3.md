<!-- after / expo-react-native-expert / expo-react-native-expert-2-missing-purpose-string-infoplist / run 3 -->

**Duration**: 72.2s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 72.25s > 60s

---
Here is a thorough answer to the StackOverflow question:

---

## Fix: Missing NSLocationAlwaysUsageDescription (and other Privacy Keys) in an Expo App

Apple requires every `NSUsageDescription` key that your code — or any third-party SDK your app links against — references to have a non-empty, user-facing purpose string in `Info.plist`. The binary is scanned statically; if the key is missing the submission is flagged even if you never call the API at runtime.

---

### 1. Managed Workflow — `app.json` / `app.config.js` (`ios.infoPlist`)

You never touch `Info.plist` directly in managed workflow. Expo merges the `ios.infoPlist` object into the generated `Info.plist` at build time.

**`app.json`**
```json
{
  "expo": {
    "name": "MyApp",
    "slug": "my-app",
    "ios": {
      "bundleIdentifier": "com.example.myapp",
      "infoPlist": {
        "NSLocationAlwaysUsageDescription": "This app uses your location to show nearby results even when running in the background.",
        "NSLocationAlwaysAndWhenInUseUsageDescription": "This app uses your location to show nearby results even when running in the background.",
        "NSLocationWhenInUseUsageDescription": "This app uses your location to show results near you.",
        "NSCameraUsageDescription": "This app uses the camera to let you scan QR codes and upload photos.",
        "NSMicrophoneUsageDescription": "This app uses the microphone to record audio messages.",
        "NSPhotoLibraryUsageDescription": "This app accesses your photo library so you can choose a profile picture.",
        "NSPhotoLibraryAddUsageDescription": "This app saves photos to your library.",
        "NSContactsUsageDescription": "This app accesses your contacts to help you find friends.",
        "NSCalendarsUsageDescription": "This app accesses your calendar to schedule reminders.",
        "NSFaceIDUsageDescription": "This app uses Face ID for fast, secure authentication.",
        "NSBluetoothAlwaysUsageDescription": "This app uses Bluetooth to connect to nearby devices.",
        "NSUserTrackingUsageDescription": "This identifier is used to deliver personalised ads and measure their effectiveness."
      }
    }
  }
}
```

If you prefer `app.config.js` (useful for pulling strings from environment variables):

**`app.config.js`**
```js
export default {
  expo: {
    name: "MyApp",
    slug: "my-app",
    ios: {
      bundleIdentifier: "com.example.myapp",
      infoPlist: {
        NSLocationAlwaysUsageDescription:
          "This app uses your location to show nearby results even when running in the background.",
        NSLocationAlwaysAndWhenInUseUsageDescription:
          "This app uses your location to show nearby results even when running in the background.",
        NSLocationWhenInUseUsageDescription:
          "This app uses your location to show results near you.",
        // ... add only the keys your app or its SDKs reference
      },
    },
  },
};
```

**Only add the keys your app (or its dependencies) actually references.** Apple will reject strings that claim to use a capability the app does not use at all, but you must include every key that is referenced — even by a third-party SDK.

---

### 2. Bare Workflow — Edit `ios/YourApp/Info.plist` Directly

Open `ios/<YourAppName>/Info.plist` and add the relevant `<key>`/`<string>` pairs inside the root `<dict>`:

```xml
<key>NSLocationAlwaysUsageDescription</key>
<string>This app uses your location to show nearby results even when running in the background.</string>

<key>NSLocationAlwaysAndWhenInUseUsageDescription</key>
<string>This app uses your location to show nearby results even when running in the background.</string>

<key>NSLocationWhenInUseUsageDescription</key>
<string>This app uses your location to show results near you.</string>

<key>NSCameraUsageDescription</key>
<string>This app uses the camera to let you scan QR codes and upload photos.</string>
```

You can also edit this visually in Xcode: open `ios/<YourApp>.xcworkspace`, select your target, go to **Info** tab, and add keys under **Custom iOS Target Properties**.

---

### 3. Reference Table — Common `NSUsageDescription` Keys

| Key | Triggered by |
|-----|-------------|
| `NSLocationWhenInUseUsageDescription` | Location while app is open |
| `NSLocationAlwaysAndWhenInUseUsageDescription` | Location always (required alongside the key below on iOS 11+) |
| `NSLocationAlwaysUsageDescription` | Location always (iOS 10 and earlier; still scanned on modern OS) |
| `NSCameraUsageDescription` | `AVCaptureSession`, `expo-camera`, `expo-barcode-scanner` |
| `NSMicrophoneUsageDescription` | Audio recording, video capture, `expo-av` |
| `NSPhotoLibraryUsageDescription` | Reading from the photo library, `expo-image-picker` |
| `NSPhotoLibraryAddUsageDescription` | Writing/saving to the photo library |
| `NSContactsUsageDescription` | `expo-contacts`, address book APIs |
| `NSCalendarsUsageDescription` | `expo-calendar` |
| `NSFaceIDUsageDescription` | `expo-local-authentication` (Face ID path) |
| `NSBluetoothAlwaysUsageDescription` | `expo-bluetooth`, any BLE SDK |
| `NSMotionUsageDescription` | Accelerometer / CMMotionManager |
| `NSUserTrackingUsageDescription` | ATT prompt (`expo-tracking-transparency`) |

> **Tip:** Use `grep -r "NSLocation\|NSCamera\|NSMicrophone\|NSPhoto\|NSContacts" node_modules/` to find which third-party packages pull in which keys. You must declare every key that appears in any linked binary.

---

### 4. Rebuild and Resubmit with EAS Build

After updating `app.json` / `app.config.js`:

```bash
# Build a new production .ipa
npx eas build --platform ios --profile production

# Submit to App Store Connect
npx eas submit --platform ios --profile production

# Or do both in one step
npx eas build --platform ios --profile production --auto-submit
```

---

### 5. Third-Party SDKs — The Hidden Source of Missing Keys

This is the most common reason developers are surprised by the error: **you may never call a location API yourself**, but a library you installed does.

Common culprits:
- **Analytics SDKs** (Firebase Analytics, Amplitude, Segment) — can reference location APIs for geo-targeting.
- **Advertising SDKs** (Google AdMob, Meta Audience Network) — reference location, IDFA, and Bluetooth APIs.
- **Map libraries** (`react-native-maps`) — links CoreLocation even if you only show a static map.
- **Crash reporters** (Sentry, Bugsnag) — occasionally reference device sensor APIs.

**What to do:** Add the purpose string for every flagged key, even if your own code never calls that API. Apple scans the linked binary — the string just needs to be present and accurately describe why the app benefits from the data. This is the fastest path to approval. If you genuinely want to remove the reference, you'd need to configure or replace the offending SDK.

---

**Summary for managed-workflow Expo:**
1. Add missing keys under `expo.ios.infoPlist` in `app.json`.
2. Run `npx eas build --platform ios --profile production`.
3. Run `npx eas submit --platform ios --profile production`.
4. Resubmit through App Store Connect.