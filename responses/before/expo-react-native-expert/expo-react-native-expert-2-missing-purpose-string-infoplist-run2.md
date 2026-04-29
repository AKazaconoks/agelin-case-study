<!-- before / expo-react-native-expert / expo-react-native-expert-2-missing-purpose-string-infoplist / run 2 -->

**Duration**: 81.7s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 81.72s > 60s

---
Here is the complete answer from the `expo-react-native-expert` agent:

---

## Root Cause

Apple requires that every API accessing sensitive user data (location, camera, microphone, contacts, etc.) must have a corresponding "purpose string" in your app's `Info.plist`. Even if your own code does not directly call the API, if any SDK or library you depend on references it, Apple still requires the key.

In Expo's **managed workflow** you never edit `Info.plist` directly. Instead, you declare these strings in `app.json` or `app.config.js` and Expo generates the native file during the build.

---

## 1. Fix in the Managed Workflow

### Option A — `app.json`

```json
{
  "expo": {
    "ios": {
      "infoPlist": {
        "NSLocationAlwaysAndWhenInUseUsageDescription": "We use your location to show nearby places.",
        "NSLocationAlwaysUsageDescription": "We use your location in the background to send relevant alerts.",
        "NSLocationWhenInUseUsageDescription": "We use your location to show your position on the map."
      }
    }
  }
}
```

### Option B — `app.config.js` (recommended for dynamic values)

```js
export default {
  expo: {
    ios: {
      infoPlist: {
        NSLocationAlwaysAndWhenInUseUsageDescription:
          "We use your location to show nearby places.",
        NSLocationAlwaysUsageDescription:
          "We use your location in the background to send relevant alerts.",
        NSLocationWhenInUseUsageDescription:
          "We use your location to show your position on the map.",
      },
    },
  },
};
```

The `ios.infoPlist` key is the official documented way to inject arbitrary `Info.plist` keys in the managed workflow — **no ejecting required**.

---

## 2. Common Purpose Strings Reference

| API / Expo package | Required key(s) |
|---|---|
| `expo-location` (foreground) | `NSLocationWhenInUseUsageDescription` |
| `expo-location` (background) | Both `NSLocationAlwaysUsageDescription` AND `NSLocationAlwaysAndWhenInUseUsageDescription` |
| `expo-camera` | `NSCameraUsageDescription`, `NSMicrophoneUsageDescription` |
| `expo-image-picker` | `NSCameraUsageDescription`, `NSPhotoLibraryUsageDescription` |
| `expo-media-library` | `NSPhotoLibraryUsageDescription`, `NSPhotoLibraryAddUsageDescription` |
| `expo-local-authentication` | `NSFaceIDUsageDescription` |
| `expo-contacts` | `NSContactsUsageDescription` |
| `expo-av` (audio recording) | `NSMicrophoneUsageDescription` |

---

## 3. SDK 49+ — Per-Package Plugin Options (preferred)

Most first-party Expo packages ship config plugins that auto-inject the keys. Use their plugin options to set meaningful strings:

```json
{
  "expo": {
    "plugins": [
      [
        "expo-location",
        {
          "locationAlwaysAndWhenInUsePermission": "We use your location to track your route.",
          "locationAlwaysPermission": "We use your location to send alerts in the background.",
          "locationWhenInUsePermission": "We use your location to show your position on the map.",
          "isIosBackgroundLocationEnabled": true
        }
      ],
      [
        "expo-camera",
        {
          "cameraPermission": "We use the camera to let you take photos.",
          "microphonePermission": "We use the microphone to record video."
        }
      ],
      [
        "expo-image-picker",
        {
          "photosPermission": "We need access to your photos to set a profile picture.",
          "cameraPermission": "We need camera access to take a profile photo."
        }
      ]
    ]
  }
}
```

This is the preferred approach in SDK 49+ because it handles both iOS `Info.plist` and Android `AndroidManifest.xml` at the same time.

---

## 4. Bare Workflow (Ejected)

Edit `/ios/<YourAppName>/Info.plist` directly:

```xml
<key>NSLocationAlwaysUsageDescription</key>
<string>We use your location in the background to send relevant alerts.</string>

<key>NSLocationAlwaysAndWhenInUseUsageDescription</key>
<string>We use your location to track your route.</string>

<key>NSLocationWhenInUseUsageDescription</key>
<string>We use your location to show your position on the map.</string>
```

Or use the `withInfoPlist` config plugin from `@expo/config-plugins` so the keys re-apply on every `expo prebuild` run.

---

## Quick Action Checklist

1. Identify which sensitive APIs your app or its third-party SDKs reference.
2. Add corresponding keys to `app.json` under `expo.ios.infoPlist`, or use per-package plugin options (SDK 49+).
3. Write **specific, user-facing** strings — Apple rejects vague strings like "for better experience".
4. Trigger a new build: `eas build --platform ios`
5. Re-submit: `eas submit --platform ios`