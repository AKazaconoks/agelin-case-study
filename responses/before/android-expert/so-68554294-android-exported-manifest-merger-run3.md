<!-- before / android-expert / so-68554294-android-exported-manifest-merger / run 3 -->

**Duration**: 70.6s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 70.62s > 60s

---
Here is the android-expert agent's full answer:

---

## Root Cause: Why Setting `android:exported` Only on Your Own Components Doesn't Work

The issue occurs because **manifest merging happens across all dependencies, not just your own manifest**. When Gradle builds your app, it merges manifests from:

- Your main app manifest
- All library dependencies (AndroidX, Firebase, third-party libraries)
- Any additional source sets

Android 12 (API 31) requires that **any component with an `<intent-filter>` MUST have an explicit `android:exported` value** — and this applies to components contributed by *library manifests* too. Your own correct declarations don't suppress the errors from third-party libs that shipped before this requirement existed.

Common offending libraries include:
- **AndroidX Activity/Fragment** (versions < 1.4.0)
- **Firebase** (older versions)
- **Navigation Component** (< 2.4.0)
- **Image cropping libraries** (e.g. `android-image-cropper`)
- **Payment SDKs** like Razorpay

---

## Solutions, Ranked by Correctness

### Solution 1: Upgrade Android Gradle Plugin (Best Long-Term Fix)

AGP **7.0.0+** automatically injects `android:exported="false"` into any component that has an `<intent-filter>` but lacks the attribute during manifest merging. Your current AGP **4.2.2** does not do this.

```gradle
// project-level build.gradle
buildscript {
    dependencies {
        classpath 'com.android.tools.build:gradle:7.4.2'
    }
}

// gradle/wrapper/gradle-wrapper.properties
distributionUrl=https\://services.gradle.org/distributions/gradle-7.6-bin.zip
```

> **Caveat:** AGP 7.0+ requires Gradle 7.0+ and JDK 11. Plan for that upgrade cost.

---

### Solution 2: Update the Offending Dependencies

Many libraries released updated versions with `android:exported` already set:

```gradle
implementation 'androidx.activity:activity:1.4.0'       // or higher
implementation 'androidx.navigation:navigation-fragment:2.4.0'
implementation 'androidx.navigation:navigation-ui:2.4.0'
implementation platform('com.google.firebase:firebase-bom:29.0.0')
```

If transitive dependencies pull in old versions anyway, force them:

```gradle
configurations.all {
    resolutionStrategy.force 'androidx.activity:activity:1.4.0'
}
```

---

### Solution 3: Manual Override with `tools:node="merge"` (Quick Fix for AGP 4.2.2)

If you can't upgrade right now, declare the offending component in *your* manifest with the missing attribute and the merge directive:

```xml
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    xmlns:tools="http://schemas.android.com/tools"
    package="com.yourapp">

    <application ...>

        <!-- Cropper library -->
        <activity
            android:name="com.theartofdev.edmodo.cropper.CropImageActivity"
            android:exported="false"
            android:theme="@style/Base.Theme.AppCompat"
            tools:node="merge" />

        <!-- Firebase Cloud Messaging -->
        <service
            android:name="com.google.firebase.messaging.FirebaseMessagingService"
            android:exported="false"
            tools:node="merge">
            <intent-filter android:priority="-500">
                <action android:name="com.google.firebase.MESSAGING_EVENT" />
            </intent-filter>
        </service>

        <!-- FCM legacy receiver (must stay exported=true) -->
        <receiver
            android:name="com.google.firebase.iid.FirebaseInstanceIdReceiver"
            android:exported="true"
            android:permission="com.google.android.c2dm.permission.SEND"
            tools:node="merge">
            <intent-filter>
                <action android:name="com.google.android.c2dm.intent.RECEIVE" />
            </intent-filter>
        </receiver>

    </application>
</manifest>
```

Use `tools:replace="android:exported"` instead of `tools:node="merge"` if you want to fully replace the attribute without merging child elements.

---

## How to Identify the Offending Component

**1. Read the merger report** (generated automatically):
```
app/build/outputs/logs/manifest-merger-debug-report.txt
```

**2. Inspect the merged manifest directly:**
```bash
./gradlew :app:processDebugManifest
# Output: app/build/intermediates/merged_manifests/debug/AndroidManifest.xml
```
Search for `<intent-filter>` blocks that lack `android:exported` on their parent element.

**3. Check the full dependency tree** to find which library brings in the stale manifest:
```bash
./gradlew :app:dependencies --configuration debugRuntimeClasspath
```

---

## Key Gotchas

| Gotcha | Detail |
|---|---|
| AGP 4.2.2 doesn't auto-fix | You must either upgrade AGP or add manual overrides |
| `exported="true"` vs `false` | Don't blindly set everything to `false` — components that need to receive system broadcasts (FCM, etc.) must be `exported="true"` |
| Transitive deps | The offending lib may not be in your `build.gradle` directly — it's pulled in transitively |
| JDK/Gradle upgrade chain | AGP 7+ needs Gradle 7+ which needs JDK 11 — budget for that |

---

**Bottom line:** Your own manifest is fine. The build fails because third-party library manifests that ship with your dependencies declare components with `<intent-filter>` but no `android:exported`. The merger enforces the Android 12 rule across *all* merged manifests. Fix it by upgrading AGP to 7.0+ (cleanest), updating the specific libraries to versions that include the attribute, or manually overriding the offending components in your manifest with `tools:node="merge"`.