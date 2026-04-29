<!-- after / expo-react-native-expert / expo-react-native-expert-2-missing-purpose-string-infoplist / run 2 -->

**Duration**: 57.9s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the answer from the Expo/React Native expert:

---

## The Fix: Add Purpose Strings via `app.json`

Since you're using the **Expo managed workflow**, you don't have direct access to `Info.plist` — Expo generates it at build time. The correct way to inject Info.plist keys is through `app.json` (or `app.config.js`).

### Fix 1: Add keys via `infoPlist` in `app.json`

```json
{
  "expo": {
    "ios": {
      "infoPlist": {
        "NSLocationAlwaysUsageDescription": "This app uses your location to [your specific reason].",
        "NSLocationWhenInUseUsageDescription": "This app uses your location to [your specific reason].",
        "NSLocationAlwaysAndWhenInUseUsageDescription": "This app uses your location to [your specific reason]."
      }
    }
  }
}
```

After saving, trigger a **new native build** (e.g., `eas build -p ios`). An OTA update alone will not update `Info.plist`.

---

### Fix 2: If you use `expo-location` (SDK 41+)

If you have `expo-location` installed, use its config plugin directly:

```json
{
  "expo": {
    "plugins": [
      [
        "expo-location",
        {
          "locationAlwaysAndWhenInUsePermission": "Your location is used to [your specific reason].",
          "locationAlwaysPermission": "Your location is used to [your specific reason].",
          "locationWhenInUsePermission": "Your location is used to [your specific reason]."
        }
      ]
    ]
  }
}
```

This is preferred over raw `infoPlist` keys when you're intentionally using location.

---

### Fix 3: Bare workflow (if you've ejected)

If you have an `ios/` directory, edit `ios/YourAppName/Info.plist` directly and add:

```xml
<key>NSLocationAlwaysUsageDescription</key>
<string>This app uses your location to [your specific reason].</string>

<key>NSLocationWhenInUseUsageDescription</key>
<string>This app uses your location to [your specific reason].</string>

<key>NSLocationAlwaysAndWhenInUseUsageDescription</key>
<string>This app uses your location to [your specific reason].</string>
```

---

## Why this happens even if YOU don't use location

Many third-party libraries (e.g., `react-native-maps`, certain analytics or push notification SDKs) link against Apple's Core Location framework internally. Apple scans the entire binary — including third-party code — and requires a purpose string even if your own code never calls a location API.

To find the culprit:

```bash
grep -r "NSLocationAlways" node_modules --include="*.h" --include="*.m"
```

---

## Writing a good purpose string

Apple rejects vague strings like `"Location access needed."` Write it as a plain-English explanation to a non-technical user — this string appears in the iOS permission dialog:

- **Bad:** `"Used for location."`
- **Good:** `"Your precise location is used to show nearby restaurants and calculate directions."`

Adding the keys does **not** silently grant location access — the user still sees the system permission dialog before any data is accessed.