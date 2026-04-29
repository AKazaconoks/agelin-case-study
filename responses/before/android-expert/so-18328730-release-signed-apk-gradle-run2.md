<!-- before / android-expert / so-18328730-release-signed-apk-gradle / run 2 -->

**Duration**: 42.6s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the Android expert's answer:

---

## The Missing Piece

You've defined the signing configuration but haven't **applied it to the release build type**. That's why you're still getting an unsigned APK.

---

## Complete Configuration

### Groovy DSL (`build.gradle`)

```gradle
android {
    signingConfigs {
        release {
            storeFile file("release.keystore")
            storePassword "your_store_password"
            keyAlias "your_key_alias"
            keyPassword "your_key_password"
        }
    }

    buildTypes {
        release {
            minifyEnabled true
            proguardFiles getDefaultProguardFile('proguard-android-optimize.txt'), 'proguard-rules.pro'
            signingConfig signingConfigs.release  // <-- THIS is the missing line
        }
    }
}
```

### Kotlin DSL (`build.gradle.kts`)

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
            isMinifyEnabled = true
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
            signingConfig = signingConfigs.getByName("release")  // <-- THIS is the missing line
        }
    }
}
```

---

## Don't Hardcode Credentials (Recommended)

Add a `local.properties` file (gitignored) in your project root:

```properties
RELEASE_STORE_FILE=../release.keystore
RELEASE_STORE_PASSWORD=your_store_password
RELEASE_KEY_ALIAS=your_key_alias
RELEASE_KEY_PASSWORD=your_key_password
```

Then read it in your Kotlin DSL build file:

```kotlin
import java.util.Properties
import java.io.FileInputStream

val localProperties = Properties()
val localPropertiesFile = rootProject.file("local.properties")
if (localPropertiesFile.exists()) {
    localProperties.load(FileInputStream(localPropertiesFile))
}

android {
    signingConfigs {
        create("release") {
            storeFile = file(localProperties["RELEASE_STORE_FILE"] as String)
            storePassword = localProperties["RELEASE_STORE_PASSWORD"] as String
            keyAlias = localProperties["RELEASE_KEY_ALIAS"] as String
            keyPassword = localProperties["RELEASE_KEY_PASSWORD"] as String
        }
    }
    // ...
}
```

Or use **environment variables** (useful for CI/CD):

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

## Build Commands

```bash
# Build signed release APK
./gradlew assembleRelease

# Clean then build
./gradlew clean assembleRelease
```

The signed APK will be at:
```
app/build/outputs/apk/release/app-release.apk
```

---

**Summary:** The root cause is that `signingConfigs.release` defines the config, but you must explicitly wire it to the `release` build type via `signingConfig = signingConfigs.getByName("release")` (Kotlin DSL) or `signingConfig signingConfigs.release` (Groovy DSL).