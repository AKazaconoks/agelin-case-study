<!-- after / android-expert / so-32714787-onrequestpermissionsresult-not-called / run 1 -->

**Duration**: 26.5s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the android-expert's answer:

---

## Root Cause

`ActivityCompat.requestPermissions(getActivity(), permissions, PERMISSIONS_CODE)` explicitly passes the **Activity** as the context. Android routes the `onRequestPermissionsResult` callback back to whichever component made the request — and since you handed it the Activity, the Activity's callback fires, not the Fragment's.

## One-Line Fix

Replace:
```java
ActivityCompat.requestPermissions(getActivity(), permissions, PERMISSIONS_CODE);
```
With:
```java
requestPermissions(permissions, PERMISSIONS_CODE);
```

Calling `requestPermissions()` directly on the Fragment (no `getActivity()`, no `ActivityCompat`) tells Android to deliver the result to the Fragment's own `onRequestPermissionsResult`.

## Corrected Code

```java
private void askForPermission() {
    String[] permissions = new String[]{Manifest.permission.SEND_SMS};
    requestPermissions(permissions, PERMISSIONS_CODE); // Fragment method, not ActivityCompat
}

@Override
public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
    super.onRequestPermissionsResult(requestCode, permissions, grantResults);

    if (requestCode == PERMISSIONS_CODE) {
        for (int i = 0; i < permissions.length; i++) {
            if (permissions[i].equals(Manifest.permission.SEND_SMS)) {
                if (grantResults[i] == PackageManager.PERMISSION_GRANTED) {
                    onPPSButtonPress();
                } else {
                    requestPermissions(new String[]{Manifest.permission.SEND_SMS}, PERMISSIONS_CODE);
                }
            }
        }
    }
}
```

## Watch Out For: Missing `super` in the Activity

Even with the fix above, if your **host Activity** overrides `onRequestPermissionsResult` and **omits** the `super.onRequestPermissionsResult(...)` call, the system will never dispatch down to the Fragment. The Fragment depends on that super call to receive its result. Always ensure:

```java
// In your Activity:
@Override
public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
    super.onRequestPermissionsResult(requestCode, permissions, grantResults); // Required!
    // ... your own activity-level handling
}
```