<!-- before / android-expert / so-7575921-illegalstate-onsaveinstancestate / run 3 -->

**Duration**: 78.6s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 78.57s > 60s

---
## Root Cause & Fix: `IllegalStateException` After `onSaveInstanceState`

---

### 1. Why This Exception Occurs

When Android calls `onSaveInstanceState()`, it freezes the Activity's state — including the fragment back stack — to a Bundle. At that point, **no further fragment transactions are allowed**, because they would create an inconsistency between the saved snapshot and actual runtime state.

The lifecycle flow:

```
RESUMED → onPause() → onSaveInstanceState() → onStop() → onDestroy()
                               ↑
                  Fragment transactions blocked from here on
```

---

### 2. Why It Happens Without Direct FragmentManager Usage

Since **API 11 (Honeycomb)**, every `Activity` has an internal `FragmentManager`. When the user presses Back, `Activity.onBackPressed()` calls `FragmentManager.popBackStackImmediate()` internally:

```kotlin
// Simplified Activity.onBackPressed() internals
fun onBackPressed() {
    if (!mFragments.getFragmentManager().popBackStackImmediate()) {
        finishAfterTransition()
    }
}
```

If the user presses Back while your Activity is paused and state has been saved (e.g., a dialog or overlay appeared and then the user quickly pressed Back), this internal `popBackStackImmediate()` fires on a saved-state Activity — hence the crash. None of your code appears in the stack trace because it's all inside Android's own code.

Your TabHost + ActivityGroup setup is particularly susceptible because it dispatches key events through multiple layers before reaching the Activity's `onBackPressed()`.

---

### 3. Safe Patterns for Fragment Transactions

#### Use `commitAllowingStateLoss()` for non-critical UI updates

```kotlin
// Throws IllegalStateException after onSaveInstanceState
fragmentManager.beginTransaction().replace(R.id.container, MyFragment()).commit()

// Safe — tolerates minor state loss
fragmentManager.beginTransaction().replace(R.id.container, MyFragment()).commitAllowingStateLoss()
```

Use `commit()` only when state loss is truly unacceptable. For UI-only updates, prefer `commitAllowingStateLoss()`.

#### Defer transactions to `onPostResume()` / `onResumeFragments()`

```kotlin
class MyActivity : AppCompatActivity() {
    private var pendingTransaction: (() -> Unit)? = null

    // Don't commit in onResume() — state restoration may not be complete
    override fun onPostResume() {  // or onResumeFragments() for FragmentActivity
        super.onPostResume()
        pendingTransaction?.invoke()
        pendingTransaction = null
    }
}
```

#### Guard with `isStateSaved()` (API 26+)

```kotlin
if (!supportFragmentManager.isStateSaved) {
    supportFragmentManager.beginTransaction()
        .replace(R.id.container, MyFragment())
        .commit()
}
```

For pre-API 26 compatibility, track state manually:

```kotlin
private var stateSaved = false

override fun onSaveInstanceState(outState: Bundle) {
    super.onSaveInstanceState(outState)
    stateSaved = true
}

override fun onPostResume() {
    super.onPostResume()
    stateSaved = false
}
```

---

### 4. The Specific Fix: Guard `onBackPressed`

Override `onBackPressed()` to check state before allowing `popBackStackImmediate()` to run:

```kotlin
override fun onBackPressed() {
    if (!supportFragmentManager.isStateSaved) {
        super.onBackPressed()
    } else {
        finish()  // Activity state is saved — just finish directly
    }
}
```

**Java:**
```java
@Override
public void onBackPressed() {
    if (!getSupportFragmentManager().isStateSaved()) {
        super.onBackPressed();
    } else {
        finish();
    }
}
```

For pre-API 26 with the manual flag approach:
```kotlin
override fun onBackPressed() {
    if (!stateSaved && !isDestroyed && !isFinishing) {
        super.onBackPressed()
    } else {
        finish()
    }
}
```

---

### 5. Migrate Away From TabHost + ActivityGroup

**TabHost and ActivityGroup have been deprecated since API 13.** They are the underlying reason this crash is hard to diagnose — events funnel through multiple layers before reaching `onBackPressed()`.

**Modern replacement — Jetpack Navigation Component:**

```kotlin
class MainActivity : AppCompatActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)

        val navController = findNavController(R.id.nav_host_fragment)
        findViewById<BottomNavigationView>(R.id.bottom_navigation)
            .setupWithNavController(navController)  // Back stack handled automatically
    }
}
```

```xml
<LinearLayout ...>
    <fragment
        android:id="@+id/nav_host_fragment"
        android:name="androidx.navigation.fragment.NavHostFragment"
        android:layout_width="match_parent"
        android:layout_height="0dp"
        android:layout_weight="1"
        app:navGraph="@navigation/nav_graph" />

    <com.google.android.material.bottomnavigation.BottomNavigationView
        android:id="@+id/bottom_navigation"
        android:layout_width="match_parent"
        android:layout_height="wrap_content"
        app:menu="@menu/bottom_nav_menu" />
</LinearLayout>
```

Navigation Component handles the back stack lifecycle correctly and is immune to this class of crash.

---

### API Timeline

| API | Change |
|-----|--------|
| 11 (Honeycomb) | `FragmentManager` added to all `Activity`s |
| 13 (Honeycomb MR2) | `ActivityGroup` / `TabHost` deprecated |
| 26 (Oreo) | `FragmentManager.isStateSaved()` added |
| 28 (Pie) | Navigation Component stable |

---

**TL;DR**: Android blocks fragment transactions after `onSaveInstanceState()` to protect state consistency. `Activity.onBackPressed()` internally calls `popBackStackImmediate()`, which hits this block. The immediate fix is to override `onBackPressed()` with an `isStateSaved()` guard. Long-term, migrate off `TabHost` + `ActivityGroup` to the Jetpack Navigation Component.