<!-- after / android-expert / so-68554294-android-exported-manifest-merger / run 3 -->

**Duration**: 75.7s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 75.67s > 60s

---
Here is the android-expert agent's full answer:

---

## Why Your `android:exported` Fix Didn't Work — and How to Actually Resolve It

### 1. The Root Cause: Library Manifests, Not Yours

The Android Manifest Merger combines **your** `AndroidManifest.xml` with the manifests of every dependency in your build. When you set `android:exported` on your own components, you're not touching the components declared inside third-party library manifests. AGP 4.2.2 does **not** automatically inject `android:exported` during the merge — so any library component that has an `<intent-filter>` but no `android:exported` propagates through into the merged manifest unfixed, causing the build to fail.

For example, your manifest is clean, but a library ships this:

```xml
<!-- android-image-cropper's manifest (pre-2.8.1) -->
<activity
    android:name="com.theartofdev.edmodo.cropper.CropImageActivity"
    android:theme="@style/Base.Theme.AppCompat">
    <intent-filter>
        <action android:name="com.theartofdev.edmodo.cropper.CROP_IMAGE" />
    </intent-filter>
    <!-- ❌ No android:exported — build fails on API 31 -->
</activity>
```

Common offenders include: `android-image-cropper` < 2.8.1, Razorpay < 1.6.4, Firebase UI < 8.0.0, older Navigation component releases.

---

### 2. How to Find Exactly Which Libraries Are Guilty

Run:

```bash
./gradlew :app:processDebugManifest
```

Then open:

```
app/build/intermediates/merged_manifests/debug/AndroidManifest.xml
```

Search for `<intent-filter>` blocks — any surrounding component missing `android:exported` is a culprit. Android Studio also has a **Merged Manifest** tab (open `AndroidManifest.xml` → click the **Merged Manifest** tab at the bottom), where each element shows which library contributed it.

---

### 3. Resolution Strategies (Best → Worst)

#### Strategy 1 — Upgrade AGP (Best, permanent fix)

**AGP 7.0.0** was the version that added automatic backfill: it injects `android:exported="false"` on any merged component that has an `<intent-filter>` but no explicit value. AGP 4.2.2 predates this logic entirely.

```groovy
// build.gradle (project-level)
buildscript {
    dependencies {
        classpath 'com.android.tools.build:gradle:7.4.2'
    }
}
```

```properties
# gradle/wrapper/gradle-wrapper.properties
distributionUrl=https\://services.gradle.org/distributions/gradle-7.5-all.zip
```

This alone resolves the error for every library simultaneously, with no per-library work.

---

#### Strategy 2 — Upgrade Offending Libraries

If AGP upgrade isn't immediately feasible, update the specific libraries that have already patched their manifests:

```groovy
implementation 'com.theartofdev.edmodo:android-image-cropper:2.8.1'
implementation 'com.firebaseui:firebase-ui-auth:8.0.1'
implementation 'androidx.navigation:navigation-fragment-ktx:2.4.2'
implementation 'com.razorpay:checkout:1.6.4'
```

---

#### Strategy 3 — Manifest Override with `tools:node="merge"` (Workaround)

For each library component the merger flags, add a stub entry in **your** manifest that sets the missing attribute and tells the merger to merge it in:

```xml
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    xmlns:tools="http://schemas.android.com/tools">

    <application>

        <!-- Activity fix -->
        <activity
            android:name="com.theartofdev.edmodo.cropper.CropImageActivity"
            android:exported="false"
            tools:node="merge" />

        <!-- Service fix -->
        <service
            android:name="com.some.library.SomeService"
            android:exported="false"
            tools:node="merge" />

        <!-- Receiver fix -->
        <receiver
            android:name="com.some.library.SomeReceiver"
            android:exported="false"
            tools:node="merge" />

        <!-- Provider fix -->
        <provider
            android:name="com.some.library.SomeProvider"
            android:exported="false"
            tools:node="merge" />

    </application>
</manifest>
```

Only specify `android:name` + `android:exported` — all other attributes come from the library's own manifest node. This is safe but tedious: you must repeat it for every flagged component across every library.

---

### 4. Summary Table

| Approach | Effort | Durability |
|---|---|---|
| Upgrade AGP to 7.0+ | Low (one line) | Permanent — covers all current and future libraries |
| Upgrade offending libraries | Medium | Good, but must repeat per library |
| `tools:node="merge"` overrides | High | Fragile — breaks if library renames a component |
| Lower `targetSdk` to 30 | Trivial | Blocks Android 12 features; Play Store may reject |

**Recommended path:** Upgrade AGP to 7.4.2+ (with Gradle 7.5+). It's the only fix that addresses the problem at the source and doesn't require you to enumerate every third-party component manually.