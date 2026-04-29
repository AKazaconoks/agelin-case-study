<!-- before / expo-react-native-expert / expo-react-native-expert-2-missing-purpose-string-infoplist / run 1 -->

**Duration**: 58.0s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the answer from the `expo-react-native-expert` agent:

---

## Why This Happens

Apple requires every app that references a sensitive API (location, camera, microphone, contacts, etc.) to include a human-readable purpose string in Info.plist. If **any library in your dependency tree** touches a location API — even if your own code does not call it directly — Apple's static analyser will flag it.

---

## 1. Managed Workflow — Fix in `app.json` or `app.config.js`

This is the correct and only supported way to set Info.plist keys in a managed Expo project. You should **never** manually edit the generated `ios/` folder in managed workflow.

### Using `app.json`

```json
{
  "expo": {
    "name": "MyApp",
    "slug": "my-app",
    "ios": {
      "bundleIdentifier": "com.yourcompany.myapp",
      "infoPlist": {
        "NSLocationAlwaysUsageDescription": "This app uses your location in the background to show you relevant nearby content.",
        "NSLocationAlwaysAndWhenInUseUsageDescription": "This app uses your location in the background to show you relevant nearby content.",
        "NSLocationWhenInUseUsageDescription": "This app uses your location to show you relevant nearby content."
      }
    }
  }
}
```

### Using `app.config.js` (recommended for dynamic config)

```js
export default {
  expo: {
    name: "MyApp",
    slug: "my-app",
    ios: {
      bundleIdentifier: "com.yourcompany.myapp",
      infoPlist: {
        NSLocationAlwaysUsageDescription:
          "This app uses your location in the background to show you relevant nearby content.",
        NSLocationAlwaysAndWhenInUseUsageDescription:
          "This app uses your location in the background to show you relevant nearby content.",
        NSLocationWhenInUseUsageDescription:
          "This app uses your location to show you relevant nearby content.",
      },
    },
  },
};
```

**Important:** You need all three location keys when requesting always-on background location. Apple requires `NSLocationAlwaysAndWhenInUseUsageDescription` starting with iOS 11 — the old `NSLocationAlwaysUsageDescription` alone is no longer sufficient.

---

## 2. The `expo-location` Plugin (Preferred Over Raw `infoPlist`)

If you are using `expo-location`, the plugin accepts typed permission string options directly:

```bash
npx expo install expo-location
```

```json
{
  "expo": {
    "plugins": [
      [
        "expo-location",
        {
          "locationAlwaysAndWhenInUsePermission": "This app uses your location in the background to show you relevant nearby content.",
          "locationWhenInUsePermission": "This app uses your location to show you relevant nearby content.",
          "locationAlwaysPermission": "This app uses your location in the background to show you relevant nearby content.",
          "isIosBackgroundLocationEnabled": true
        }
      ]
    ]
  }
}
```

Set `isIosBackgroundLocationEnabled: true` only if you actually need background location. Apple may reject your app if you request background location without a legitimate use case.

---

## 3. Other Common `NS*UsageDescription` Keys

Add whichever of these apply to your app under `ios.infoPlist`:

```json
{
  "expo": {
    "ios": {
      "infoPlist": {
        "NSCameraUsageDescription": "This app uses the camera to let you take and upload photos.",
        "NSMicrophoneUsageDescription": "This app uses the microphone to record audio messages.",
        "NSPhotoLibraryUsageDescription": "This app accesses your photo library so you can choose and upload images.",
        "NSPhotoLibraryAddUsageDescription": "This app saves photos to your library.",
        "NSContactsUsageDescription": "This app accesses your contacts to help you find friends.",
        "NSFaceIDUsageDescription": "This app uses Face ID for secure, fast authentication.",
        "NSUserTrackingUsageDescription": "This identifier will be used to deliver personalised ads to you."
      }
    }
  }
}
```

The descriptions must be **meaningful and specific**. Apple reviewers read them and will reject vague strings like "Required for app functionality."

---

## 4. Bare Workflow — Direct Info.plist Editing

If you have an `ios/` directory in your repo, open `ios/<YourAppName>/Info.plist` and add key-value pairs inside the root `<dict>`:

```xml
<key>NSLocationAlwaysUsageDescription</key>
<string>This app uses your location in the background to show you relevant nearby content.</string>

<key>NSLocationAlwaysAndWhenInUseUsageDescription</key>
<string>This app uses your location in the background to show you relevant nearby content.</string>

<key>NSLocationWhenInUseUsageDescription</key>
<string>This app uses your location to show you relevant nearby content.</string>
```

---

## 5. Rebuilding and Resubmitting

With EAS Build (recommended):

```bash
npm install -g eas-cli
eas build --platform ios --profile production
eas submit --platform ios --latest
```

---

## Quick Diagnosis

Not sure which key triggered the error? Run this after a local prebuild:

```bash
npx expo prebuild --platform ios --clean
grep -A1 "UsageDescription" ios/<YourAppName>/Info.plist
```

---

## Summary

| Scenario | Where to add the keys |
|---|---|
| Managed workflow (no `ios/` folder) | `app.json` or `app.config.js` under `expo.ios.infoPlist` |
| Using `expo-location` | Plugin options in `expo.plugins` array |
| Bare workflow (`ios/` folder exists) | Directly in `ios/<Name>/Info.plist` |
| After any config change | Rebuild with `eas build --platform ios --profile production` and resubmit |

**Root rule:** In managed Expo, `app.json`/`app.config.js` is your Info.plist. Anything you would write directly in the plist file in a native project belongs in the `ios.infoPlist` object in your Expo config instead.