<!-- after / android-expert / so-68554294-android-exported-manifest-merger / run 1 -->

**Duration**: 81.5s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 81.48s > 60s

---
Here is the full explanation from the android-expert agent:

---

## Why Setting `android:exported` Only on Your Components Doesn't Fix the Build

When Gradle builds your app, the **manifest merger** combines your `AndroidManifest.xml` with the manifests of every AAR dependency (AndroidX, Firebase, Razorpay, image-cropper, Navigation, etc.). Your components are fine — the offenders are the **library components** that have `<intent-filter>` elements but no `android:exported` attribute. Android 12+ requires that attribute on every such component, and AGP 4.2.2 does **not** auto-inject it into library manifests during the merge. That fix shipped in AGP 7.1.2.

---

## How to Resolve It

### Option A — Upgrade AGP to 7.1.2+ (Recommended)

AGP 7.1.2+ automatically injects `android:exported="false"` into any merged library component that is missing the attribute.

**`build.gradle` (project-level):**
```groovy
buildscript {
    dependencies {
        classpath 'com.android.tools.build:gradle:7.4.2'
    }
}
```

**`gradle/wrapper/gradle-wrapper.properties`** — AGP 7.x requires Gradle 7.5+:
```properties
distributionUrl=https\://services.gradle.org/distributions/gradle-7.6.4-bin.zip
```

**If you use `libs.versions.toml`:**
```toml
[versions]
agp = "7.4.2"

[plugins]
android-application = { id = "com.android.application", version.ref = "agp" }
```

**Watch out for these failure modes after upgrading:**
- `AGP 7.4.2 requires Gradle 7.5 or higher` → bump the wrapper URL above
- `This version of AGP requires Kotlin Gradle plugin 1.7.0+` → set `ext.kotlin_version = '1.8.22'` in your project `build.gradle`

---

### Option B — Manual Manifest Overrides (If AGP Upgrade Is Not Possible)

**Step 1: Find the offending components**

```bash
./gradlew processDebugManifest
```

Then inspect:
```
app/build/intermediates/merged_manifest/debug/AndroidManifest.xml
```

Search for components that have an `<intent-filter>` but no `android:exported`. Common offenders:
- `com.theartofdev.edmodo.cropper.CropImageActivity` (image-cropper)
- `com.razorpay.CheckoutActivity` (Razorpay)
- Various Firebase receivers/services
- AndroidX Navigation fragments/activities

**Step 2: Override each one in your own manifest**

```xml
<!-- app/src/main/AndroidManifest.xml -->
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    xmlns:tools="http://schemas.android.com/tools">
    <application>

        <!-- Your own components ... -->

        <!-- Override library components missing android:exported -->
        <activity
            android:name="com.theartofdev.edmodo.cropper.CropImageActivity"
            android:exported="false"
            tools:node="merge" />

        <activity
            android:name="com.razorpay.CheckoutActivity"
            android:exported="true"
            tools:node="merge" />

        <receiver
            android:name="com.google.firebase.messaging.FirebaseMessagingReceiver"
            android:exported="false"
            tools:node="merge" />

    </application>
</manifest>
```

If `tools:node="merge"` doesn't take for a specific component, use `tools:replace` instead:
```xml
<activity
    android:name="com.theartofdev.edmodo.cropper.CropImageActivity"
    android:exported="false"
    tools:replace="android:exported" />
```

---

### Option C — Why `tools:remove` Is NOT the Fix

```xml
<!-- WRONG -->
<activity android:name="..." tools:remove="android:exported" />
```

This strips the attribute entirely from the merged manifest, which **still violates Android 12+ requirements** and will cause Play Store validation failures or runtime crashes. Do not use it.

---

## Verifying the Fix

```bash
./gradlew clean assembleDebug
```

To double-check every component is covered, count `android:exported` occurrences in the merged manifest and cross-reference against components with `<intent-filter>` — every one must have the attribute:

```bash
grep -c "android:exported" app/build/intermediates/merged_manifest/debug/AndroidManifest.xml
```

The AGP upgrade is the cleanest path: it handles hundreds of libraries transparently without you needing to enumerate every component manually.