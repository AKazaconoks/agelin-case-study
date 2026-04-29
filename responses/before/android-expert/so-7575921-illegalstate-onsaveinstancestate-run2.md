<!-- before / android-expert / so-7575921-illegalstate-onsaveinstancestate / run 2 -->

**Duration**: 63.1s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 63.12s > 60s

---
## Why This `IllegalStateException` Happens and How to Fix It

This is a classic Android lifecycle issue. Here's the full breakdown:

---

### 1. Root Cause: FragmentManager State Lock

When `onSaveInstanceState()` is called, Android saves the activity + fragment state. **After this point, the `FragmentManager` locks** — any attempt to commit a fragment transaction (including `popBackStackImmediate()`) throws:

```
IllegalStateException: Can not perform this action after onSaveInstanceState
```

The lock exists because changes made after state saving won't be included in the saved state, leading to inconsistent UI when the activity is recreated.

**Lifecycle timeline where the lock kicks in:**
```
Running → onPause() → onSaveInstanceState() → onStop() → onDestroy()
                              ↑
                    FragmentManager locks here
```

---

### 2. Why It Happens Without Your Own FragmentManager Code

Even though you're not calling `FragmentManager` directly, the **default `Activity.onBackPressed()` implementation calls `FragmentManager.popBackStackImmediate()`** internally. Your `TabHost` + `ActivityGroup` setup triggers this path when the back button is pressed:

```
Back button press
  → Activity.onKeyUp()
  → Activity.onBackPressed()
  → FragmentManagerImpl.popBackStackImmediate()  ← internal call
  → FragmentManagerImpl.checkStateLoss()
  → throws IllegalStateException  ← if onSaveInstanceState() already ran
```

Common triggers: rapid back-button presses, screen rotation mid-navigation, switching apps and returning quickly.

---

### 3. Safe Ways to Fix It

**Option A — Check state before committing (most correct):**
```kotlin
override fun onBackPressed() {
    if (!supportFragmentManager.isStateSaved) {
        super.onBackPressed()
    }
}
```

**Option B — Use `commitAllowingStateLoss()`** (accepts potential state loss):
```kotlin
fragmentManager.beginTransaction()
    .replace(R.id.container, fragment)
    .commitAllowingStateLoss()  // won't crash, but state may not survive recreation
```

**Option C — Defer transactions until the lifecycle is safe:**
```kotlin
class BaseActivity : AppCompatActivity() {
    private var isStateSaved = false
    private val pendingActions = mutableListOf<() -> Unit>()

    override fun onSaveInstanceState(outState: Bundle) {
        isStateSaved = true
        super.onSaveInstanceState(outState)
    }

    override fun onResumeFragments() {
        super.onResumeFragments()
        isStateSaved = false
        pendingActions.forEach { it() }
        pendingActions.clear()
    }

    protected fun safeTransaction(action: () -> Unit) {
        if (!isStateSaved && !supportFragmentManager.isStateSaved) action()
        else pendingActions.add(action)
    }
}
```

---

### 4. Modern Best Practices

- **Replace `TabHost` + `ActivityGroup`** (both deprecated) with `ViewPager2` + `TabLayout` from Material Design — they handle lifecycle correctly out of the box.
- **Use the AndroidX `OnBackPressedDispatcher`** instead of overriding `onBackPressed()`:
  ```kotlin
  onBackPressedDispatcher.addCallback(this) {
      if (!supportFragmentManager.isStateSaved) {
          supportFragmentManager.popBackStack()
      }
  }
  ```
- **Always use AndroidX `fragment-ktx`** (`androidx.fragment:fragment-ktx:1.6+`) — it includes lifecycle-aware guards.

---

### Key Takeaway

The crash happens because Android's built-in back-press calls `popBackStackImmediate()` **after `onSaveInstanceState()` has already run**. The fix is to guard all fragment transactions with a `isStateSaved` check, and for a long-term fix, migrate away from the deprecated `TabHost`/`ActivityGroup` architecture to modern lifecycle-aware components.