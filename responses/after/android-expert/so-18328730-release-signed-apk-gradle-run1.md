<!-- after / android-expert / so-18328730-release-signed-apk-gradle / run 1 -->

**Duration**: 36.7s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the answer from the android-expert agent:

---

## Root Cause

You defined `signingConfigs` but never **wired it into your `buildTypes { release { ... } }` block**. Without that connection, Gradle ignores your signing config and keeps producing unsigned APKs.

---

## Fix

**Groovy DSL** (`app/build.gradle`):
```groovy
android {
    signingConfigs {
        release {
            storeFile file("release.keystore")
            storePassword "******"
            keyAlias "******"
            keyPassword "******"
        }
    }

    buildTypes {
        release {
            minifyEnabled true
            proguardFiles getDefaultProguardFile('proguard-android-optimize.txt'), 'proguard-rules.pro'
            signingConfig signingConfigs.release  // ← this line was missing
        }
    }
}
```

**Kotlin DSL** (`app/build.gradle.kts`):
```kotlin
android {
    signingConfigs {
        create("release") {
            storeFile = file("release.keystore")
            storePassword = "******"
            keyAlias = "******"
            keyPassword = "******"
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
            signingConfig = signingConfigs.getByName("release")  // ← this line was missing
        }
    }
}
```

---

## Use the Right Task

```bash
./gradlew assembleRelease
```

`gradle build` builds **all variants** (debug + release). Use `assembleRelease` specifically. The signed APK lands at:

```
app/build/outputs/apk/release/app-release.apk
```

---

## Verify Signing

```bash
# Android SDK
apksigner verify --verbose app/build/outputs/apk/release/app-release.apk

# Or JDK
jarsigner -verify -verbose -certs app/build/outputs/apk/release/app-release.apk
```

---

## Security Best Practice

Don't hardcode credentials in the build script. Externalize them to `gradle.properties`:

```properties
# gradle.properties  (add to .gitignore!)
RELEASE_STORE_FILE=release.keystore
RELEASE_STORE_PASSWORD=your_store_password
RELEASE_KEY_ALIAS=your_key_alias
RELEASE_KEY_PASSWORD=your_key_password
```

Then reference them in `build.gradle.kts`:

```kotlin
signingConfigs {
    create("release") {
        storeFile = file(project.property("RELEASE_STORE_FILE") as String)
        storePassword = project.property("RELEASE_STORE_PASSWORD") as String
        keyAlias = project.property("RELEASE_KEY_ALIAS") as String
        keyPassword = project.property("RELEASE_KEY_PASSWORD") as String
    }
}
```