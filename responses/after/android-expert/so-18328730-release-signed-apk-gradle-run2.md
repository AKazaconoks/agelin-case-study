<!-- after / android-expert / so-18328730-release-signed-apk-gradle / run 2 -->

**Duration**: 49.1s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the android-expert's answer:

---

## The Missing Piece

Your `signingConfigs` block is correctly defined, but it's **not wired to the `release` build type**. The Android Gradle Plugin doesn't auto-apply signing configs — you must explicitly connect them in `buildTypes`.

---

## Complete Fix

**Kotlin DSL (`build.gradle.kts`):**
```kotlin
android {
    signingConfigs {
        create("release") {
            storeFile = file("release.keystore")
            storePassword = "your_store_password"
            keyAlias = "your_key_alias"
            keyPassword = "your_key_password"
        }
    }

    buildTypes {
        release {
            signingConfig = signingConfigs.getByName("release")   // <-- THIS was missing
            isMinifyEnabled = true
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
    }
}
```

**Groovy DSL (`build.gradle`):**
```groovy
android {
    signingConfigs {
        release {
            storeFile file('release.keystore')
            storePassword 'your_store_password'
            keyAlias 'your_key_alias'
            keyPassword 'your_key_password'
        }
    }

    buildTypes {
        release {
            signingConfig signingConfigs.release   // <-- THIS was missing
            minifyEnabled true
            proguardFiles getDefaultProguardFile('proguard-android-optimize.txt'), 'proguard-rules.pro'
        }
    }
}
```

---

## Build Command

```bash
./gradlew clean assembleRelease
```

Output: `app/build/outputs/apk/release/app-release.apk` (signed, not `unsigned`)

---

## Common Failure Modes

| Symptom | Cause | Fix |
|---|---|---|
| Still get `-unsigned.apk` | `signingConfig` not wired in `buildTypes` | Add the line shown above |
| `FileNotFoundException` | Wrong keystore path | Use `file("../release.keystore")` for project root |
| `Keystore was tampered with` | Wrong password | Double-check credentials |
| Build fails on AGP 8.0+ | Missing signing scheme | Add `v1SigningEnabled = true; v2SigningEnabled = true` |
| Wrong key used | Alias is case-sensitive | Match exactly as created with `keytool` |

---

## Keep Credentials Out of Source Control

**Using `local.properties` (recommended for local dev):**

`local.properties`:
```properties
storeFile=../release.keystore
storePassword=hunter2
keyAlias=my-key
keyPassword=hunter2
```

`build.gradle.kts`:
```kotlin
import java.util.Properties

val localProps = Properties().apply {
    rootProject.file("local.properties").takeIf { it.exists() }?.inputStream()?.use { load(it) }
}

android {
    signingConfigs {
        create("release") {
            storeFile     = file(localProps["storeFile"] as String)
            storePassword = localProps["storePassword"] as String
            keyAlias      = localProps["keyAlias"]      as String
            keyPassword   = localProps["keyPassword"]   as String
        }
    }
    // ... buildTypes wired as above
}
```

**Using environment variables (for CI/CD):**
```kotlin
signingConfigs {
    create("release") {
        storeFile     = file(System.getenv("KEYSTORE_FILE"))
        storePassword = System.getenv("KEYSTORE_PASSWORD")
        keyAlias      = System.getenv("KEY_ALIAS")
        keyPassword   = System.getenv("KEY_PASSWORD")
    }
}
```

---

## Verify the Signature

```bash
jarsigner -verify -verbose app/build/outputs/apk/release/app-release.apk
```

A signed APK will say `jar verified` rather than showing `unsigned`.