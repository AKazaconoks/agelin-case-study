<!-- before / android-expert / so-32714787-onrequestpermissionsresult-not-called / run 1 -->

**Duration**: 37.0s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
## Root Cause

The bug is in `askForPermission()`:

```java
ActivityCompat.requestPermissions(getActivity(), permissions, PERMISSIONS_CODE);
```

Calling `ActivityCompat.requestPermissions` with `getActivity()` routes the permission request through the **Activity**, not the Fragment. The system delivers the result to the Activity's `onRequestPermissionsResult()` — your Fragment's override is never reached.

---

## The Fix

Use the Fragment's own `requestPermissions()` method instead:

```java
private void askForPermission() {
    String[] permissions = new String[]{Manifest.permission.SEND_SMS};
    requestPermissions(permissions, PERMISSIONS_CODE); // Fragment method, no Activity reference
}
```

That one-line change is all that's needed for your existing callback to start firing correctly.

---

## Modern Alternative (Recommended)

The `requestPermissions` / `onRequestPermissionsResult` pattern is deprecated. The cleaner, lifecycle-aware replacement is the **Activity Result API**:

```java
// Declare at field level — must be registered before onStart
private final ActivityResultLauncher<String> requestPermissionLauncher =
    registerForActivityResult(new ActivityResultContracts.RequestPermission(), isGranted -> {
        if (isGranted) {
            onPPSButtonPress(); // fires immediately after grant
        } else {
            // show rationale or disable feature
        }
    });

private void askForPermission() {
    if (ContextCompat.checkSelfPermission(requireContext(), Manifest.permission.SEND_SMS)
            == PackageManager.PERMISSION_GRANTED) {
        onPPSButtonPress();
    } else {
        requestPermissionLauncher.launch(Manifest.permission.SEND_SMS);
    }
}
```

Benefits:
- No request codes to manage
- No `onRequestPermissionsResult` override to maintain
- Properly handles configuration changes and Fragment lifecycle