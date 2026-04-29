<!-- after / android-expert / so-68554294-android-exported-manifest-merger / run 2 -->

**Duration**: 62.3s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 62.29s > 60s

---
## Root Cause

Your own manifest is fine — the error comes from **third-party library manifests** (Firebase, Razorpay, image-cropper, etc.) that were published before Android 12's requirement. The manifest merger combines every transitive dependency's `AndroidManifest.xml` into one, and any component with an `<intent-filter>` but no `android:exported` attribute causes the failure — regardless of which manifest it originated from.

**AGP 4.2.2 does not auto-inject `android:exported`** for library manifests. You're patching only what you can see; the libraries' own manifests are still non-compliant.

---

## Solution 1: Upgrade AGP (Recommended)

**AGP 7.0+ automatically injects `android:exported="false"` for library components missing the attribute.**

`build.gradle` (project level):
```groovy
buildscript {
    dependencies {
        classpath 'com.android.tools.build:gradle:7.4.2'
    }
}
```

`gradle/wrapper/gradle-wrapper.properties`:
```properties
distributionUrl=https\://services.gradle.org/distributions/gradle-7.6-bin.zip
```

**Watch for:** AGP defaults missing values to `false`. If any library component needs to be reachable via external/implicit intent (uncommon), it will silently break at runtime.

---

## Solution 2: Manifest Overrides (If AGP upgrade is blocked)

Find every offending component by inspecting the merged manifest:

```bash
./gradlew :app:processDebugManifest
# Then open: app/build/intermediates/merged_manifests/debug/AndroidManifest.xml
# Search for components that have <intent-filter> but no android:exported
```

Then patch them in your own `AndroidManifest.xml` using `tools:node="merge"`:

```xml
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    xmlns:tools="http://schemas.android.com/tools">

    <!-- Example: patch a Firebase component -->
    <service
        android:name="com.google.firebase.messaging.FirebaseMessagingService"
        android:exported="false"
        tools:node="merge" />

    <!-- Repeat for each offending library component -->

</manifest>
```

**Watch for:** This is fragile — every library update may introduce new un-annotated components, requiring you to patch again manually. Also, never set `exported="false"` on components that external apps legitimately need to invoke (custom URL handlers, share targets, etc.).

---

## Solution 3: Temporary targetSdkVersion Downgrade (Not Recommended)

```groovy
android {
    compileSdkVersion 31
    targetSdkVersion 30  // bypasses the check, but...
}
```

This unblocks local builds but **blocks Play Store publishing** (Google has required `targetSdk >= 31` for all updates since August 2023). Use only as a last-resort stopgap.

---

## Summary

| Solution | Effort | Sustainable? |
|---|---|---|
| Upgrade to AGP 7.4+ | Medium (one-time migration) | Yes — handles future libraries too |
| Manifest `tools:node` overrides | Low (but recurring) | No — manual upkeep after each lib update |
| Downgrade `targetSdkVersion` | Trivial | No — blocks Play Store |

**The correct long-term fix is upgrading to AGP 7.x+.** It was released specifically to handle this Android 12 requirement across all dependency manifests automatically.