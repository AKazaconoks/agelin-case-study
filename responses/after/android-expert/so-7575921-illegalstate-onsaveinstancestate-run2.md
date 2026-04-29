<!-- after / android-expert / so-7575921-illegalstate-onsaveinstancestate / run 2 -->

**Duration**: 45.9s
**Strict pass**: false
**Timed out**: false
**Failure reason**: assertion failed

---
## Why This `IllegalStateException` Occurs After `onSaveInstanceState`

**Root cause:** `TabHost` + `ActivityGroup` internally uses fragment transactions under the hood — even though you never write fragment code yourself. When Android's lifecycle reaches `onSaveInstanceState()`, the `FragmentManager` locks itself (it can no longer modify the back stack, because state has already been snapshotted). If the user presses Back at exactly the wrong moment — after `onSaveInstanceState()` but before `onDestroy()` — `onBackPressed()` triggers `popBackStackImmediate()` on a locked `FragmentManager`, and you get this crash.

**Lifecycle sequence that triggers it:**

1. System pauses your activity → calls `onSaveInstanceState()`
2. `FragmentManager` freezes: no more transactions allowed
3. User presses Back → `onBackPressed()` → `popBackStackImmediate()`
4. `FragmentManager.checkStateLoss()` throws `IllegalStateException`

---

## Safe Patterns for Fragment Transactions

### 1. Deferred Transaction Approach (Recommended for critical navigation)

Queue the transaction and drain only after `onResume()`, when the FragmentManager is guaranteed to be unlocked:

```kotlin
class SafeActivity : AppCompatActivity() {
    private var pendingTransaction: (() -> Unit)? = null

    private fun safeCommit(transaction: () -> Unit) {
        if (lifecycle.currentState.isAtLeast(Lifecycle.State.RESUMED)) {
            transaction()
        } else {
            pendingTransaction = transaction
        }
    }

    override fun onResume() {
        super.onResume()
        pendingTransaction?.invoke()
        pendingTransaction = null
    }

    override fun onBackPressed() {
        if (supportFragmentManager.backStackEntryCount > 0) {
            safeCommit { supportFragmentManager.popBackStack() }
        } else {
            super.onBackPressed()
        }
    }
}
```

**Never** call `popBackStackImmediate()` directly — it is inherently unsafe across the lifecycle boundary.

### 2. `commitAllowingStateLoss()` (For non-critical UI updates)

```kotlin
supportFragmentManager.beginTransaction()
    .replace(R.id.container, MyFragment())
    .commitAllowingStateLoss()  // won't crash, but may not execute after a kill/restore
```

---

## Which to Use When

| Scenario | Approach | Caveat |
|---|---|---|
| User-driven navigation (back, tab switch) | Deferred (`safeCommit`) | Tiny delay if activity is paused |
| Background event (push notification, timer) | `commitAllowingStateLoss()` | Transaction may be silently dropped on process death |
| Progress/toast-like overlays | `commitAllowingStateLoss()` | Safe to lose |
| Important state changes the user must see | Deferred | Guarantees execution |

---

## Long-Term Fix

`TabHost` + `ActivityGroup` are both deprecated and are the real source of the internal fragment management you can't control. Migrating to **ViewPager2 + TabLayout + Fragments** eliminates the problem entirely, because you own the fragment lifecycle and can apply the safe patterns above explicitly.