<!-- before / android-expert / so-68554294-android-exported-manifest-merger / run 1 -->

**Duration**: 61.8s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 61.77s > 60s

---
Here is the expert answer from the Android agent:

---

## Root Cause

Your own components aren't the problem. The Manifest Merger combines your `AndroidManifest.xml` with the manifests from **every library in your dependency tree**. Third-party libraries (AndroidX, Firebase, Razorpay, image-cropper, etc.) were written before Android 12's requirements and contain `<activity>`, `<service>`, `<receiver>`, and `<provider>` components that have `<intent-filter>` but no `android:exported` attribute. When `targetSdkVersion 31+` is set, Android enforces this on *all merged components*, not just yours.

Setting `android:exported` on your own entries is simply irrelevant to those library components.

---

## Fix Strategy

### Option A — Upgrade AGP and Dependencies (Recommended)

**1. Upgrade Android Gradle Plugin** — `4.2.2` is too old to handle this cleanly:

```gradle
// project-level build.gradle
classpath 'com.android.tools.build:gradle:7.4.2'

// gradle/wrapper/gradle-wrapper.properties
distributionUrl=https\://services.gradle.org/distributions/gradle-7.6-bin.zip
```

**2. Update to these minimum safe versions:**

```gradle
// AndroidX
implementation 'androidx.core:core:1.7.0'              // fixed in 1.7.0
implementation 'androidx.appcompat:appcompat:1.4.0'    // fixed in 1.4.0
implementation 'androidx.activity:activity:1.4.0'      // fixed in 1.4.0
implementation 'androidx.fragment:fragment:1.4.0'      // fixed in 1.4.0
implementation 'androidx.navigation:navigation-fragment:2.4.0'
implementation 'androidx.work:work-runtime:2.7.0'

// Firebase — use the BOM
implementation platform('com.google.firebase:firebase-bom:29.0.0')

// Razorpay
implementation 'com.razorpay:checkout:1.6.20'   // minimum; 1.6.26 recommended

// image-cropper — switch to the maintained fork
implementation 'com.github.CanHub:Android-Image-Cropper:4.3.0'
// drop com.theartofdev.edmodo:android-image-cropper entirely
```

---

### Option B — Manifest Override Workaround (when a library can't be updated)

Declare the offending component in your own `AndroidManifest.xml` with `tools:node="merge"` to inject the missing attribute:

```xml
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    xmlns:tools="http://schemas.android.com/tools"
    package="com.yourpackage.app">

    <activity
        android:name="com.theartofdev.edmodo.cropper.CropImageActivity"
        android:exported="false"
        tools:node="merge" />

    <activity
        android:name="com.razorpay.CheckoutActivity"
        android:exported="false"
        tools:node="merge" />

    <!-- Repeat for every offending library component -->

    <application> ... </application>
</manifest>
```

> Use `android:exported="true"` if the component genuinely needs to be reachable from outside your app (e.g. a deep-link or launcher activity); use `false` otherwise.

---

## Identifying the Offending Components

**1. Examine the merged manifest after a failed build:**
```
app/build/intermediates/merged_manifests/debug/AndroidManifest.xml
```
Look for any `<activity>`, `<service>`, `<receiver>`, or `<provider>` that contains an `<intent-filter>` child but lacks `android:exported`.

**2. Verbose build output:**
```bash
./gradlew assembleDebug --info 2>&1 | grep -i "exported"
```

**3. Android Studio Merged Manifest Viewer:**
Open `app/manifests/AndroidManifest.xml` → click the **Merged Manifest** tab at the bottom → red markers identify conflicting entries and their source library.

---

## Summary

| Problem | Resolution |
|---|---|
| AGP `4.2.2` doesn't auto-add `android:exported` | Upgrade to AGP `7.x+` |
| Old AndroidX (<1.7.0) lacks the attribute | Update to AndroidX 1.7.0+ / Nav 2.4.0+ / Work 2.7.0+ |
| Old Firebase libraries | Use Firebase BOM 29.0.0+ |
| `com.theartofdev.edmodo` image-cropper (abandoned) | Switch to `CanHub:Android-Image-Cropper:4.3.0` |
| Unmaintained library with no fix | Add `tools:node="merge"` override in your manifest |

**Upgrade first; use manifest overrides only for libraries you truly cannot update.**