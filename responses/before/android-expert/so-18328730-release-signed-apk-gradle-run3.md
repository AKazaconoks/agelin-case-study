<!-- before / android-expert / so-18328730-release-signed-apk-gradle / run 3 -->

**Duration**: 49.5s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the full answer from the android-expert agent:

---

## The Problem

You've defined the `signingConfigs` block but haven't **applied it to the release build type**. Without explicitly linking `signingConfig signingConfigs.release` inside the `release` build type, Gradle produces an unsigned APK.

---

## Fix: Groovy DSL (`build.gradle`)

```groovy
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
            signingConfig signingConfigs.release  // <-- This is what you were missing!
        }
    }
}
```

## Fix: Kotlin DSL (`build.gradle.kts`)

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
            signingConfig = signingConfigs.getByName("release")  // <-- This is what you were missing!
        }
    }
}
```

---

## Secure Credential Storage (Don't Hardcode Passwords!)

Add signing details to `local.properties` (which should be in `.gitignore`):

```properties
RELEASE_STORE_FILE=../release.keystore
RELEASE_STORE_PASSWORD=your_store_password
RELEASE_KEY_ALIAS=your_key_alias
RELEASE_KEY_PASSWORD=your_key_password
```

Then load them in **Groovy DSL**:

```groovy
def keystorePropertiesFile = rootProject.file("local.properties")
def keystoreProperties = new Properties()
keystoreProperties.load(new FileInputStream(keystorePropertiesFile))

android {
    signingConfigs {
        release {
            storeFile file(keystoreProperties['RELEASE_STORE_FILE'])
            storePassword keystoreProperties['RELEASE_STORE_PASSWORD']
            keyAlias keystoreProperties['RELEASE_KEY_ALIAS']
            keyPassword keystoreProperties['RELEASE_KEY_PASSWORD']
        }
    }
    buildTypes {
        release {
            signingConfig signingConfigs.release
        }
    }
}
```

Or in **Kotlin DSL**:

```kotlin
val keystorePropertiesFile = rootProject.file("local.properties")
val keystoreProperties = Properties()
keystoreProperties.load(FileInputStream(keystorePropertiesFile))

android {
    signingConfigs {
        create("release") {
            storeFile = file(keystoreProperties["RELEASE_STORE_FILE"] as String)
            storePassword = keystoreProperties["RELEASE_STORE_PASSWORD"] as String
            keyAlias = keystoreProperties["RELEASE_KEY_ALIAS"] as String
            keyPassword = keystoreProperties["RELEASE_KEY_PASSWORD"] as String
        }
    }
    buildTypes {
        release {
            signingConfig = signingConfigs.getByName("release")
        }
    }
}
```

---

## Build Commands

```bash
# Build signed release APK
./gradlew assembleRelease

# Build Android App Bundle (for Play Store)
./gradlew bundleRelease

# Clean build
./gradlew clean assembleRelease
```

Your signed APK will appear at: `app/build/outputs/apk/release/app-release.apk`

---

## `.gitignore` Additions

```
local.properties
*.keystore
*.jks
```

---

**Summary:** The single missing line is `signingConfig signingConfigs.release` (Groovy) or `signingConfig = signingConfigs.getByName("release")` (Kotlin) inside your `buildTypes { release { ... } }` block. That's what tells Gradle to actually sign the APK.