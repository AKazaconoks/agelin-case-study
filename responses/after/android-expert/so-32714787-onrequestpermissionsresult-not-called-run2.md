<!-- after / android-expert / so-32714787-onrequestpermissionsresult-not-called / run 2 -->

**Duration**: 39.2s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
## Root Cause

The Fragment's `onRequestPermissionsResult()` is never called because `askForPermission()` calls **`ActivityCompat.requestPermissions(getActivity(), ...)`**. This routes the permission result callback to the **hosting Activity**, not the Fragment. The dialog works fine, but the result is delivered to `Activity.onRequestPermissionsResult()` and the Fragment never hears about it.

---

## Legacy Fix — use `Fragment.requestPermissions()`

Replace `ActivityCompat.requestPermissions(getActivity(), ...)` with the Fragment's own method:

```java
private void askForPermission() {
    // Call Fragment's method directly — NOT ActivityCompat with getActivity()
    requestPermissions(new String[]{Manifest.permission.SEND_SMS}, PERMISSIONS_CODE);
}
```

This ensures Android routes the result back to the **Fragment's** `onRequestPermissionsResult()`.

Also fix the `else` branch — your original code re-requests the permission immediately on denial, creating an infinite loop. Use `shouldShowRequestPermissionRationale()` to distinguish a soft denial from "Don't ask again":

```java
@Override
public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
    super.onRequestPermissionsResult(requestCode, permissions, grantResults);

    if (requestCode == PERMISSIONS_CODE) {
        if (grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED) {
            onPPSButtonPress();
        } else {
            if (shouldShowRequestPermissionRationale(Manifest.permission.SEND_SMS)) {
                // User tapped Deny — show explanation and let them retry
                showPermissionRationale();
            } else {
                // User tapped "Don't ask again" — send them to Settings
                showSettingsRedirect();
            }
        }
    }
}

private void showSettingsRedirect() {
    Intent intent = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS);
    intent.setData(Uri.fromParts("package", requireContext().getPackageName(), null));
    startActivity(intent);
}
```

---

## Modern Fix — Activity Result API (recommended)

`onRequestPermissionsResult` was deprecated in API 33. For new code, use `registerForActivityResult` in `onCreate`:

```java
public class YourFragment extends Fragment {

    private ActivityResultLauncher<String[]> permissionLauncher;

    @Override
    public void onCreate(@Nullable Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        permissionLauncher = registerForActivityResult(
            new ActivityResultContracts.RequestMultiplePermissions(),
            result -> {
                Boolean granted = result.get(Manifest.permission.SEND_SMS);
                if (Boolean.TRUE.equals(granted)) {
                    onPPSButtonPress();
                } else if (shouldShowRequestPermissionRationale(Manifest.permission.SEND_SMS)) {
                    showPermissionRationale();
                } else {
                    showSettingsRedirect();
                }
            }
        );
    }

    private void askForPermission() {
        permissionLauncher.launch(new String[]{Manifest.permission.SEND_SMS});
    }
}
```

---

## Summary of all issues

| Issue | Cause | Fix |
|---|---|---|
| Callback never fires | `ActivityCompat.requestPermissions(getActivity(), ...)` sends result to Activity | Use `Fragment.requestPermissions()` or `registerForActivityResult` |
| Infinite re-request loop | `else` branch unconditionally re-requests | Check `shouldShowRequestPermissionRationale()` first |
| Deprecated API (API 33+) | `onRequestPermissionsResult` deprecated | Migrate to `ActivityResultContracts.RequestMultiplePermissions` |