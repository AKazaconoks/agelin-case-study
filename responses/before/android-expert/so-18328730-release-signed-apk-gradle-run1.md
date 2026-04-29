<!-- before / android-expert / so-18328730-release-signed-apk-gradle / run 1 -->

**Duration**: 45.6s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the answer from the Android expert:

---

# Solution: Properly Configuring Signed Release APK with Gradle

The issue is that while you've defined the signing configuration, you haven't told the release build type to actually **use** it. Here's what's missing and how to fix it:

## 1. What's Missing: The `buildTypes` Block

You need to reference your signing configuration in the `buildTypes` block. Without this connection, the Android Gradle Plugin doesn't know to apply your signing config to the release build.

## 2. Complete Configuration Syntax

### Groovy DSL (`build.gradle`)

```gradle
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
            signingConfig signingConfigs.release  // This is the crucial line you're missing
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
            storePassword = "******"
            keyAlias = "******"
            keyPassword = "******"
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
            signingConfig = signingConfigs.getByName("release")  // This is the crucial line
        }
    }
}
```

## 3. Gradle Command for Signed Release APK

Once properly configured, run:

```bash
./gradlew assembleRelease
```

This generates a signed APK at:
```
app/build/outputs/apk/release/app-release.apk
```

## 4. Best Practices: Keep Credentials Out of Source Control

**Never commit signing credentials to source control.** Use one of these approaches:

### Option A: `keystore.properties` File

Create `keystore.properties` in your project root and **add it to `.gitignore`**:

```properties
storePassword=your_store_password
keyPassword=your_key_password
keyAlias=your_key_alias
storeFile=path/to/your/keystore.jks
```

Reference it in `build.gradle` (Groovy):

```gradle
def keystorePropertiesFile = rootProject.file("keystore.properties")
def keystoreProperties = new Properties()
keystoreProperties.load(new FileInputStream(keystorePropertiesFile))

android {
    signingConfigs {
        release {
            keyAlias     keystoreProperties['keyAlias']
            keyPassword  keystoreProperties['keyPassword']
            storeFile    file(keystoreProperties['storeFile'])
            storePassword keystoreProperties['storePassword']
        }
    }
    buildTypes {
        release {
            signingConfig signingConfigs.release
        }
    }
}
```

Or in `build.gradle.kts` (Kotlin):

```kotlin
val keystoreProperties = Properties()
keystoreProperties.load(FileInputStream(rootProject.file("keystore.properties")))

android {
    signingConfigs {
        create("release") {
            keyAlias      = keystoreProperties["keyAlias"] as String
            keyPassword   = keystoreProperties["keyPassword"] as String
            storeFile     = file(keystoreProperties["storeFile"] as String)
            storePassword = keystoreProperties["storePassword"] as String
        }
    }
    buildTypes {
        release {
            signingConfig = signingConfigs.getByName("release")
        }
    }
}
```

### Option B: Environment Variables

```gradle
android {
    signingConfigs {
        release {
            storeFile     file(System.getenv("KEYSTORE_FILE") ?: "release.keystore")
            storePassword System.getenv("KEYSTORE_PASSWORD")
            keyAlias      System.getenv("KEY_ALIAS")
            keyPassword   System.getenv("KEY_PASSWORD")
        }
    }
    buildTypes {
        release {
            signingConfig signingConfigs.release
        }
    }
}
```

### `.gitignore` Entries

```
keystore.properties
*.keystore
*.jks
```

---

**Summary:** The root cause is that `signingConfigs` only *declares* a signing configuration — you must explicitly assign it to a `buildType` via `signingConfig signingConfigs.release` (Groovy) or `signingConfig = signingConfigs.getByName("release")` (Kotlin DSL) for it to take effect.