<!-- after / android-expert / so-32714787-onrequestpermissionsresult-not-called / run 3 -->

**Duration**: 32.4s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
## Root Cause

The bug is on this line:

```java
ActivityCompat.requestPermissions(getActivity(), permissions, PERMISSIONS_CODE);
//                                 ^^^^^^^^^^^^
```

Passing `getActivity()` routes the result to the **Activity's** `onRequestPermissionsResult()`, not the Fragment's. Even though the call is made from Fragment code, the system delivers the callback to whatever context was passed as the first argument.

---

## Fix

Use the Fragment's own `requestPermissions()` method — no `getActivity()`:

```java
private void askForPermission() {
    String[] permissions = new String[]{Manifest.permission.SEND_SMS};
    requestPermissions(permissions, PERMISSIONS_CODE); // Fragment method, no getActivity()
}
```

---

## Secondary Issues in the Original Callback

The `else` branch (denial path) immediately calls `requestPermissions` again — this creates an **infinite loop** if the user keeps denying. The correct approach distinguishes two denial states:

```java
@Override
public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
    super.onRequestPermissionsResult(requestCode, permissions, grantResults);

    if (requestCode == PERMISSIONS_CODE) {
        if (grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED) {
            onPPSButtonPress();
        } else if (shouldShowRequestPermissionRationale(Manifest.permission.SEND_SMS)) {
            // Temporarily denied — show a rationale dialog, then re-request on "OK"
            showPermissionRationale();
        } else {
            // Permanently denied ("Don't ask again") — send user to app Settings
            showPermissionPermanentlyDenied();
        }
    }
}
```

| State | `shouldShowRequestPermissionRationale` | Action |
|---|---|---|
| First denial | `true` | Explain why, offer to re-request |
| "Don't ask again" | `false` | Direct user to app Settings |