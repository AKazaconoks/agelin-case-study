<!-- before / android-expert / so-32714787-onrequestpermissionsresult-not-called / run 3 -->

**Duration**: 66.6s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 66.63s > 60s

---
## Root Cause

The bug is in `askForPermission()`:

```java
ActivityCompat.requestPermissions(getActivity(), permissions, PERMISSIONS_CODE);
//                                 ^^^^^^^^^^^^ — this is the problem
```

Passing `getActivity()` routes the permission request through the **Activity**, so the callback is delivered to `Activity.onRequestPermissionsResult()`, not the Fragment's override. The Fragment's method is never invoked.

## Fix

Call `requestPermissions()` directly on the Fragment (no `ActivityCompat`, no `getActivity()`):

```java
private void askForPermission() {
    requestPermissions(new String[]{Manifest.permission.SEND_SMS}, PERMISSIONS_CODE);
    //  ^^^^ Fragment's own method — callback comes back to the Fragment
}
```

That single change makes `onRequestPermissionsResult()` fire correctly in the Fragment.

---

## Secondary Issues in the Existing Code

**1. Infinite loop in the `else` branch**

```java
} else {
    requestPermissions(new String[]{Manifest.permission.SEND_SMS}, PERMISSIONS_CODE);
}
```

If the user taps "Deny" and checks "Don't ask again", the system silently denies all future requests. This branch will call `requestPermissions` → immediately get a denial callback → call `requestPermissions` again, forever.

**2. No pre-check before requesting**

The button press should first check whether the permission is already granted before showing any dialog.

---

## Complete Corrected Implementation

```java
private void onButtonPress() {
    if (ContextCompat.checkSelfPermission(getContext(), Manifest.permission.SEND_SMS)
            == PackageManager.PERMISSION_GRANTED) {
        onPPSButtonPress(); // already have it, go straight to action
    } else {
        requestPermissions(new String[]{Manifest.permission.SEND_SMS}, PERMISSIONS_CODE);
    }
}

@Override
public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
    super.onRequestPermissionsResult(requestCode, permissions, grantResults);

    if (requestCode == PERMISSIONS_CODE && grantResults.length > 0) {
        if (grantResults[0] == PackageManager.PERMISSION_GRANTED) {
            onPPSButtonPress();
        } else {
            // Check if "Don't ask again" was selected
            if (!shouldShowRequestPermissionRationale(Manifest.permission.SEND_SMS)) {
                // Direct user to app Settings to manually grant
                Toast.makeText(getContext(),
                    "Enable SMS permission in Settings.", Toast.LENGTH_LONG).show();
            } else {
                Toast.makeText(getContext(),
                    "SMS permission is required.", Toast.LENGTH_SHORT).show();
            }
        }
    }
}
```

**Summary of changes:**
| | Before | After |
|---|---|---|
| Permission request | `ActivityCompat.requestPermissions(getActivity(), ...)` | `requestPermissions(...)` on the Fragment |
| Pre-check | None | `checkSelfPermission` before requesting |
| Denial handling | Re-requests in a loop | Shows message, handles "Don't ask again" |