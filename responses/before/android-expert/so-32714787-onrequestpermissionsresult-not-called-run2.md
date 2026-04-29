<!-- before / android-expert / so-32714787-onrequestpermissionsresult-not-called / run 2 -->

**Duration**: 40.3s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
## Root Cause

The bug is in `askForPermission()`. You're calling:

```java
ActivityCompat.requestPermissions(getActivity(), permissions, PERMISSIONS_CODE);
```

This routes the permission request through the **Activity**, so the system delivers the result to the **Activity's** `onRequestPermissionsResult()` — not your Fragment's override. Your Fragment's callback is simply never reached.

---

## Quick Fix (Legacy API)

Replace the `ActivityCompat.requestPermissions(getActivity(), ...)` call with the Fragment's own method:

```java
// Before (broken — routes to Activity):
ActivityCompat.requestPermissions(getActivity(), permissions, PERMISSIONS_CODE);

// After (correct — routes to Fragment):
requestPermissions(permissions, PERMISSIONS_CODE);
```

This ties the request to the Fragment, so the system properly dispatches the result to your Fragment's `onRequestPermissionsResult()`.

---

## Recommended Fix: `ActivityResultLauncher` (Modern AndroidX API)

`onRequestPermissionsResult()` is **deprecated**. The correct modern approach uses `ActivityResultLauncher`, which is type-safe, lifecycle-aware, and eliminates the callback routing problem entirely:

**1. Register the launcher as a field (must be done before `onStart`):**

```kotlin
private val requestSmsPermission = registerForActivityResult(
    ActivityResultContracts.RequestPermission()
) { isGranted ->
    if (isGranted) {
        onPPSButtonPress()
    } else {
        // Explain why the permission is needed or disable the feature
    }
}
```

**2. Request permission on button press:**

```kotlin
private fun askForPermission() {
    when {
        ContextCompat.checkSelfPermission(requireContext(), Manifest.permission.SEND_SMS)
            == PackageManager.PERMISSION_GRANTED -> {
            onPPSButtonPress() // Already granted
        }
        shouldShowRequestPermissionRationale(Manifest.permission.SEND_SMS) -> {
            // Show rationale UI, then launch
            requestSmsPermission.launch(Manifest.permission.SEND_SMS)
        }
        else -> {
            requestSmsPermission.launch(Manifest.permission.SEND_SMS)
        }
    }
}
```

---

## Why `ActivityResultLauncher` is better

| | Legacy (`onRequestPermissionsResult`) | Modern (`ActivityResultLauncher`) |
|---|---|---|
| Routing | Must call on the right component | Automatically scoped to the Fragment |
| Type safety | None (raw int request codes) | Compile-time checked |
| Lifecycle | Manual cleanup risk | Auto-cleaned up with Fragment |
| Status | Deprecated | Actively supported |

The root bug — calling `ActivityCompat.requestPermissions(getActivity(), ...)` from a Fragment — is a very common mistake. The modern API makes it impossible to make this mistake because the launcher is registered directly on the Fragment.