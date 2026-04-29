<!-- after / expo-react-native-expert / expo-react-native-expert-2-missing-purpose-string-infoplist / run 1 -->

**Duration**: 49.1s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
## Answer

Apple requires every app that references location APIs — even transitively through a third-party SDK — to declare purpose strings in `Info.plist`. Here is how to fix it in every Expo workflow.

---

## 1. Managed Workflow — `app.json` / `app.config.js`

Expo merges the `ios.infoPlist` block directly into the generated `Info.plist` at build time. You never touch the file manually.

**`app.json`**

```json
{
  "expo": {
    "name": "MyApp",
    "ios": {
      "bundleIdentifier": "com.yourcompany.yourapp",
      "infoPlist": {
        "NSLocationWhenInUseUsageDescription": "This app uses your location to show nearby results.",
        "NSLocationAlwaysAndWhenInUseUsageDescription": "This app uses your location in the background to send you relevant alerts.",
        "NSLocationAlwaysUsageDescription": "This app uses your location in the background to send you relevant alerts."
      }
    }
  }
}
```

Or in `app.config.js` if you need dynamic values:

```js
export default {
  expo: {
    name: "MyApp",
    ios: {
      bundleIdentifier: "com.yourcompany.yourapp",
      infoPlist: {
        NSLocationWhenInUseUsageDescription:
          "This app uses your location to show nearby results.",
        NSLocationAlwaysAndWhenInUseUsageDescription:
          "This app uses your location in the background to send you relevant alerts.",
        NSLocationAlwaysUsageDescription:
          "This app uses your location in the background to send you relevant alerts.",
      },
    },
  },
};
```

If you are using `expo-location` specifically, you can also pass the strings through the plugin (preferred for SDK 47+):

```json
{
  "expo": {
    "plugins": [
      [
        "expo-location",
        {
          "locationWhenInUsePermission": "This app uses your location to show nearby results.",
          "locationAlwaysAndWhenInUsePermission": "This app uses your location in the background to send you relevant alerts.",
          "locationAlwaysPermission": "This app uses your location in the background to send you relevant alerts.",
          "isIosBackgroundLocationEnabled": true
        }
      ]
    ]
  }
}
```

Both produce the same `Info.plist` output. The plugin approach is preferred because it also adds the required `UIBackgroundModes` entry automatically when background location is enabled.

---

## 2. Bare Workflow — Editing `Info.plist` Directly

In the bare workflow the file lives at `ios/<YourAppName>/Info.plist`. Add the keys inside the root `<dict>`:

```xml
<key>NSLocationAlwaysUsageDescription</key>
<string>This app uses your location in the background to send you relevant alerts.</string>

<key>NSLocationWhenInUseUsageDescription</key>
<string>This app uses your location to show nearby results.</string>

<key>NSLocationAlwaysAndWhenInUseUsageDescription</key>
<string>This app uses your location in the background to send you relevant alerts.</string>
```

You can also edit it visually in Xcode: select `Info.plist` in the file navigator, click `+` on any row, type the key name, and fill in the string value.

---

## 3. Which Keys to Use and When

| Key | iOS version | When required |
|---|---|---|
| `NSLocationWhenInUseUsageDescription` | iOS 8+ | Any foreground location request — **minimum needed for most apps** |
| `NSLocationAlwaysAndWhenInUseUsageDescription` | iOS 11+ | Any `requestBackgroundPermissionsAsync()` call — shown in the "Allow Always" prompt |
| `NSLocationAlwaysUsageDescription` | iOS 8–10 (legacy) | Background location on older iOS — include for completeness |

**Important:** Apple's binary scanner looks for API *symbols*, not runtime calls. If any SDK in your dependency tree imports `CoreLocation` with `requestAlwaysAuthorization`, the scanner will flag the missing key even if your own code never calls it. Adding all three keys costs nothing and silences all variants of this warning.

---

## 4. EAS Build

EAS Build runs `expo prebuild` under the hood, so everything in `ios.infoPlist` or config plugins is automatically written into `Info.plist` before the binary is compiled — no manual file editing needed for managed workflow.

```bash
# 1. Add the keys to app.json / app.config.js as shown above.

# 2. Trigger a new production build.
eas build --platform ios --profile production

# 3. Submit the new binary.
eas submit --platform ios --profile production
```

Verify the keys are present before pushing by running prebuild locally:

```bash
npx expo prebuild --platform ios --clean
```

Then open `ios/<YourApp>/Info.plist` and confirm the three keys are there.

---

## Important Note

Do not resubmit without the fix hoping the review team ignores the warning. Since Apple's 2019 policy, missing purpose strings are a **hard rejection trigger** for new submissions (not just a warning). Fix the strings, build a new binary with an incremented version number, and resubmit.