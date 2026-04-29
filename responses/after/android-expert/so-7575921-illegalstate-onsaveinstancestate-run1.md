<!-- after / android-expert / so-7575921-illegalstate-onsaveinstancestate / run 1 -->

**Duration**: 68.3s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 68.33s > 60s

---
Here is the Android expert's answer:

---

## Why `IllegalStateException: Can not perform this action after onSaveInstanceState` Occurs

### Root Cause

Android calls `onSaveInstanceState()` to snapshot Activity state when:
- A configuration change occurs (rotation, keyboard)
- The app is backgrounded
- The system is low on memory

After that call, the `FragmentManager` enters a **"state loss" guard** — it refuses any new `commit()` calls because it can't guarantee the transaction will survive the upcoming recreation. Your crash happens because the framework's own `onBackPressed()` → `popBackStackImmediate()` path triggers while the Activity is already past `onSaveInstanceState`.

Even though **you** don't call `FragmentManager` directly, the framework does internally — your `TabHost` + `ActivityGroup` combination causes the Activity hierarchy to do it on your behalf.

### Runtime Failure Mode

- App crashes immediately on the back-press
- Fragment back-stack state is inconsistent
- User loses screen state

---

## Solutions

### 1. Use `commitAllowingStateLoss()` (quick fix, acceptable when state loss is harmless)

```kotlin
fragmentManager.beginTransaction()
    .replace(R.id.container, MyFragment())
    .commitAllowingStateLoss()  // won't throw, but may not survive recreation
```

### 2. Track saved state in a base Activity and guard commits

```kotlin
open class BaseActivity : AppCompatActivity() {

    var isStateSaved = false
        private set

    override fun onSaveInstanceState(outState: Bundle) {
        isStateSaved = true
        super.onSaveInstanceState(outState)
    }

    override fun onResumeFragments() {
        super.onResumeFragments()
        isStateSaved = false
    }

    fun safeCommit(block: () -> FragmentTransaction) {
        if (!isStateSaved) block().commit()
        else block().commitAllowingStateLoss()
    }
}
```

### 3. Use lifecycle-aware observers — the modern best practice

```kotlin
class ModernActivity : AppCompatActivity() {

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        viewModel.navigationEvent.observe(this) { event ->
            event.getContentIfNotHandled()?.let { navigateTo(it) }
        }
    }

    private fun navigateTo(dest: Class<out Fragment>) {
        // Lifecycle observer fires only when Activity is RESUMED — always safe
        lifecycle.addObserver(object : DefaultLifecycleObserver {
            override fun onResume(owner: LifecycleOwner) {
                supportFragmentManager.beginTransaction()
                    .replace(R.id.container, dest.newInstance())
                    .commit()
                lifecycle.removeObserver(this)
            }
        })
    }
}
```

### 4. Wrap async/network callbacks with an Event + ViewModel

```kotlin
// One-shot event wrapper prevents re-delivery on re-subscribe
class Event<out T>(private val content: T) {
    var hasBeenHandled = false; private set
    fun getContentIfNotHandled(): T? =
        if (hasBeenHandled) null else { hasBeenHandled = true; content }
}

class MainViewModel : ViewModel() {
    private val _nav = MutableLiveData<Event<String>>()
    val nav: LiveData<Event<String>> = _nav

    fun navigate(dest: String) { _nav.value = Event(dest) }
}
```

Observing `nav` in the Activity means the transaction only fires when the Activity is in a resumed, observable state — never after `onSaveInstanceState`.

---

## Your Specific Setup (TabHost + ActivityGroup)

`ActivityGroup` is deprecated and internally uses the old `FragmentManager`. The real fix is to **migrate away from `ActivityGroup`** to Fragments managed by a single `FragmentActivity`, or use the Jetpack **Navigation Component** which handles all of these lifecycle edge cases automatically.

---

## Key Rules

| Approach | When to use |
|---|---|
| `commitAllowingStateLoss()` | UI updates where losing state on rotation is fine |
| `isStateSaved` guard in BaseActivity | Legacy codebases with direct FM access |
| Lifecycle observer / `onResumeFragments` | Transactions triggered by external events |
| ViewModel + LiveData/StateFlow events | Network/async callbacks causing transactions |
| Navigation Component | New projects — handles everything |

---

## Gradle Dependencies

```kotlin
// app/build.gradle.kts
dependencies {
    implementation("androidx.fragment:fragment-ktx:1.6.2")
    implementation("androidx.lifecycle:lifecycle-viewmodel-ktx:2.7.0")
    implementation("androidx.lifecycle:lifecycle-runtime-ktx:2.7.0")
    // Optional but recommended:
    implementation("androidx.navigation:navigation-fragment-ktx:2.7.6")
    implementation("androidx.navigation:navigation-ui-ktx:2.7.6")
}
```

Verify with:
```bash
./gradlew :app:assembleDebug
```