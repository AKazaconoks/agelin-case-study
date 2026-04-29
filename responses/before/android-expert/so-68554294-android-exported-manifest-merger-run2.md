<!-- before / android-expert / so-68554294-android-exported-manifest-merger / run 2 -->

**Duration**: 79.0s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 79.04s > 60s

---
Here is the android-expert agent's full answer:

---

## Understanding Android 12 Manifest Merger Error: Why Setting `android:exported` on Your Components Isn't Enough

### Root Cause Analysis

Setting `android:exported` only on **your own** components doesn't fix the build because of three compounding factors:

**1. Third-Party Libraries Have Their Own Manifests**
Every dependency (Firebase, Razorpay, image-cropper, AndroidX, etc.) ships its own `AndroidManifest.xml`. AGP merges all of them into one final manifest at build time. If *any* library manifest contains a component with an `<intent-filter>` but no explicit `android:exported`, the merge fails when `targetSdkVersion 31` is set — regardless of what you've declared in your own manifest.

**2. Android 12's Strict Validation**
`targetSdkVersion 31` activates strict validation during merge: every `<activity>`, `<service>`, `<receiver>`, and `<provider>` that has an `<intent-filter>` *must* explicitly declare `android:exported`. The error message is accurate — it just doesn't tell you the offending component is in a dependency, not your code.

**3. AGP 4.2.2 Compatibility Gap**
AGP `4.2.2` predates Android 12's requirements. It does not automatically inject `android:exported` defaults into merged dependency manifests. AGP `7.0.0`+ does.

---

### Resolution Strategies

#### Strategy 1: Upgrade AGP (Recommended Long-term Fix)

AGP `7.0.0`+ automatically injects `android:exported="false"` for any merged component that has an intent filter but no explicit declaration. This handles all third-party libraries at once.

```gradle
// project-level build.gradle
buildscript {
    dependencies {
        classpath 'com.android.tools.build:gradle:7.4.2'
    }
}
```

**Trade-offs:** May require updating other dependencies and Gradle wrapper version, but is the only durable fix.

---

#### Strategy 2: Manifest Merger Override Rules (Immediate Workaround)

Use `tools:node="merge"` in your manifest to inject `android:exported` into specific third-party components:

```xml
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    xmlns:tools="http://schemas.android.com/tools">
<application>

    <!-- Override a problematic library component -->
    <activity
        android:name="com.theartofdev.edmodo.cropper.CropImageActivity"
        android:exported="false"
        tools:node="merge" />

    <service
        android:name="com.google.firebase.messaging.FirebaseMessagingService"
        android:exported="false"
        tools:node="merge" />

</application>
</manifest>
```

To find *which* components are failing, inspect the merged manifest at:
```
app/build/intermediates/merged_manifests/debug/AndroidManifest.xml
```

**Known offenders by library:**

| Library | Component | Correct `exported` value |
|---|---|---|
| Firebase Messaging | `FirebaseMessagingService` | `false` |
| Firebase Analytics | Various receivers | `false` |
| Razorpay | Payment activities | `false` |
| image-cropper (original) | `CropImageActivity` | `false` |
| Navigation (deep links) | Deep-link activities | `true` (handles external intents) |

---

#### Strategy 3: Update Offending Libraries

Many libraries released Android 12-compatible versions. Upgrading them is cleaner than manual overrides:

```gradle
dependencies {
    // Firebase — use BoM 31.0.0+
    implementation platform('com.google.firebase:firebase-bom:31.2.0')

    // Navigation — 2.4.0+ is Android 12 safe
    implementation 'androidx.navigation:navigation-fragment:2.5.3'
    implementation 'androidx.navigation:navigation-ui:2.5.3'

    // image-cropper — switch to maintained fork
    implementation 'com.github.CanHub:Android-Image-Cropper:4.3.0'
}
```

---

#### Strategy 4: Gradle Resolution Strategy (Force Versions)

If you can't change dependency declarations directly:

```gradle
configurations.all {
    resolutionStrategy {
        force 'com.google.firebase:firebase-messaging:23.0.0'
        force 'androidx.navigation:navigation-fragment:2.5.3'
    }
}
```

---

### Debugging Tip

To identify exactly which dependency is contributing the broken component, run:

```bash
./gradlew app:processDebugManifest --info 2>&1 | grep -i "exported"
```

Or open the merged manifest file at:
```
app/build/intermediates/merged_manifests/debug/AndroidManifest.xml
```

and search for components with `<intent-filter>` that lack `android:exported`.

---

### Security Note on Choosing Values

- `android:exported="false"` — component is private to your app (correct for internal activities/services/receivers)
- `android:exported="true"` — component is accessible to other apps (required for launcher activities, deep link targets, share targets, etc.)

Don't blindly set everything to `false` — check each component's purpose, especially for Navigation deep links and any payment SDK redirect activities.

---

### TL;DR

Your manifest is fine. The error comes from **library manifests you don't own**. Fix options in order of preference:
1. **Upgrade AGP to 7.0+** — fixes all libraries automatically
2. **Update offending libraries** to versions that declare `android:exported` themselves
3. **Use `tools:node="merge"`** overrides in your manifest for any remaining stragglers