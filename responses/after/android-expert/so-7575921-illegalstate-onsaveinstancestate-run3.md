<!-- after / android-expert / so-7575921-illegalstate-onsaveinstancestate / run 3 -->

**Duration**: 74.8s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 74.78s > 60s

---
## Root Cause Analysis

The `IllegalStateException: Can not perform this action after onSaveInstanceState` is one of the most common Android crashes. Here's what's happening and how to fix it.

---

### Why This Exception Occurs

Android's `FragmentManager` tracks a **"state saved"** flag after `onSaveInstanceState()` is called. Once that flag is set, any transaction that would modify the back stack is **blocked** — because those changes would be lost across process death/recreation and Android refuses to silently drop them.

The lifecycle sequence that triggers the crash:

1. User presses Back (or app goes to background)
2. System calls `onSaveInstanceState()` — state is now "frozen"
3. `onBackPressed()` fires and tries `popBackStackImmediate()`
4. `FragmentManager.checkStateLoss()` throws because state is already saved

---

### Why It Happens Without Direct FragmentManager Use

`ActivityGroup` (deprecated since API 13) manages child Activities internally using fragments — hidden from you. Your `TabHost` triggers navigation in that `ActivityGroup`, which in turn calls `popBackStackImmediate()` on a `FragmentManager` you never touched directly. That's why none of your own classes appear in the trace.

```java
// What ActivityGroup does under the hood (simplified):
public void onBackPressed() {
    // This fragment manager is internal — you never see it
    mFragmentManager.popBackStackImmediate(); // CRASH after onSaveInstanceState
}
```

---

### How to Safely Commit Fragment Transactions

**Option 1 — `commitAllowingStateLoss()`** (quickest fix, with trade-offs):

```kotlin
fragmentManager.beginTransaction()
    .replace(R.id.container, newFragment)
    .commitAllowingStateLoss() // Won't crash, but this specific transaction may not survive
```

Use this only when losing the transaction is acceptable (e.g., a UI update the user can retrigger).

**Option 2 — Check `isStateSaved()` before committing** (API 19+):

```kotlin
fun safeCommit(transaction: FragmentTransaction) {
    if (!isStateSaved) {
        transaction.commit()
    } else {
        // Defer until the activity is resumed again
        handler.post { safeCommit(transaction) }
    }
}
```

**Option 3 — Defer transactions to `onResumeFragments()`**:

```kotlin
class MyActivity : AppCompatActivity() {
    private val pending = mutableListOf<() -> Unit>()

    override fun onResumeFragments() {
        super.onResumeFragments()
        pending.forEach { it() }
        pending.clear()
    }

    private fun safeCommit(action: () -> Unit) {
        if (lifecycle.currentState.isAtLeast(Lifecycle.State.RESUMED) && !isStateSaved) {
            action()
        } else {
            pending.add(action)
        }
    }
}
```

---

### Lifecycle-Safe Back Press Handling

**Modern approach (API 33+):**

```kotlin
onBackPressedDispatcher.addCallback(this) {
    if (!isStateSaved && supportFragmentManager.backStackEntryCount > 0) {
        supportFragmentManager.popBackStack()
    } else {
        finish()
    }
}
```

**Legacy override:**

```kotlin
override fun onBackPressed() {
    if (!isStateSaved && supportFragmentManager.backStackEntryCount > 0) {
        supportFragmentManager.popBackStack()
    } else {
        super.onBackPressed()
    }
}
```

---

### TabHost + ActivityGroup: The Real Fix

`ActivityGroup` is deprecated and is the architectural root cause here. The correct migration is to **Fragment-based tabs with `ViewPager2`**:

```kotlin
class MainTabActivity : AppCompatActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)

        val viewPager = findViewById<ViewPager2>(R.id.viewPager)
        val tabLayout  = findViewById<TabLayout>(R.id.tabs)

        viewPager.adapter = object : FragmentStateAdapter(this) {
            override fun getItemCount() = 3
            override fun createFragment(position: Int) = when (position) {
                0 -> Tab1Fragment()
                1 -> Tab2Fragment()
                else -> Tab3Fragment()
            }
        }
        TabLayoutMediator(tabLayout, viewPager) { tab, i ->
            tab.text = "Tab ${i + 1}"
        }.attach()
    }
}
```

---

### Immediate Workaround (If You Can't Refactor Yet)

If migration isn't feasible right now, at minimum catch the exception gracefully so the app doesn't crash:

```java
@Override
public void onBackPressed() {
    try {
        super.onBackPressed();
    } catch (IllegalStateException e) {
        if (e.getMessage() != null &&
            e.getMessage().contains("onSaveInstanceState")) {
            finish(); // Gracefully exit rather than crash
        } else {
            throw e;
        }
    }
}
```

---

### Summary

| Cause | Fix |
|---|---|
| `popBackStackImmediate()` called after state save | Check `isStateSaved()` before any fragment operation |
| `ActivityGroup` uses hidden `FragmentManager` | Migrate to `Fragment` + `ViewPager2` + `TabLayout` |
| `commit()` after state save | Use `commitAllowingStateLoss()` or defer to `onResumeFragments()` |
| Back press race with lifecycle | Use `OnBackPressedDispatcher` callback with lifecycle awareness |

The long-term fix is migrating off `ActivityGroup` entirely. The `TabHost` + `ActivityGroup` combination creates an inherently fragile fragment management scenario — modern `Fragment`-based navigation eliminates the problem at the source.