<!-- after / android-expert / so-18328730-release-signed-apk-gradle / run 3 -->

**Duration**: 38.2s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the answer from the android-expert agent:

---

## Root Cause

You defined a `signingConfigs` block for `release`, but **never assigned it to the `release` build type**. Without that link, the release build type has no signing config and Gradle outputs an unsigned APK.

---

## Fix

### Groovy DSL (`app/build.gradle`)
```gradle
android {
    signingConfigs {
        release {
            storeFile file('release.keystore')
            storePassword '******'
            keyAlias '******'
            keyPassword '******'
        }
    }

    buildTypes {
        release {
            minifyEnabled true
            proguardFiles getDefaultProguardFile('proguard-android-optimize.txt'), 'proguard-rules.pro'
            signingConfig signingConfigs.release  // <-- This line was missing
        }
    }
}
```

### Kotlin DSL (`app/build.gradle.kts`)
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
            signingConfig = signingConfigs.getByName("release")  // <-- This line was missing
        }
    }
}
```

---

## Build command

```bash
./gradlew :app:assembleRelease
```

Look for `app-release.apk` (**no** "unsigned" suffix) in `app/build/outputs/apk/release/`.

---

## Security Best Practices

Never commit keystore credentials to version control. Use `local.properties` (gitignored) or environment variables instead.

### Via `local.properties` (recommended)

`local.properties`:
```properties
RELEASE_STORE_FILE=../release.keystore
RELEASE_STORE_PASSWORD=your_store_password
RELEASE_KEY_ALIAS=your_key_alias
RELEASE_KEY_PASSWORD=your_key_password
```

`app/build.gradle.kts`:
```kotlin
val localProperties = Properties().apply {
    rootProject.file("local.properties").takeIf { it.exists() }?.inputStream()?.use { load(it) }
}

android {
    signingConfigs {
        create("release") {
            storeFile = file(localProperties["RELEASE_STORE_FILE"] as String? ?: "release.keystore")
            storePassword = localProperties["RELEASE_STORE_PASSWORD"] as String?
            keyAlias = localProperties["RELEASE_KEY_ALIAS"] as String?
            keyPassword = localProperties["RELEASE_KEY_PASSWORD"] as String?
        }
    }
    buildTypes {
        release {
            signingConfig = signingConfigs.getByName("release")
        }
    }
}
```

### Via environment variables (CI/CD friendly)
```kotlin
signingConfigs {
    create("release") {
        storeFile = file(System.getenv("RELEASE_STORE_FILE") ?: "release.keystore")
        storePassword = System.getenv("RELEASE_STORE_PASSWORD")
        keyAlias = System.getenv("RELEASE_KEY_ALIAS")
        keyPassword = System.getenv("RELEASE_KEY_PASSWORD")
    }
}
```

---

**Additional notes:**
- Add your keystore file to `.gitignore`, or store it outside the project root.
- Back up your keystore securely — losing it means you cannot update a published app on the Play Store.
- For Play Store uploads, prefer the Android App Bundle: `./gradlew :app:bundleRelease`