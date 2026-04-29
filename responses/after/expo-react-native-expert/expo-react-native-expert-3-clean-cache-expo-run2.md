<!-- after / expo-react-native-expert / expo-react-native-expert-3-clean-cache-expo / run 2 -->

**Duration**: 61.2s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 61.17s > 60s

---
Here is the expert answer from the Expo/React Native agent:

---

## Fixing slow / stuck "Starting packager..." in Expo / CRNA

The stall is almost always a combination of stale Metro cache, Watchman state corruption, and accumulated `node_modules` cruft. Work through these steps in order — most projects recover at step 2 or 3.

---

### 1. Kill every Node and Watchman process first

```bash
# macOS / Linux
killall node
killall watchman
```

---

### 2. `--reset-cache` done correctly

The `--` is **required** when calling through an npm script so the flag is forwarded to the binary, not consumed by npm. Without it, the flag is silently ignored — this is the most common reason that step appears to do nothing.

```bash
# CRNA / Expo 27
npm start -- --reset-cache

# Modern Expo (SDK 46+)
npx expo start --clear
```

---

### 3. Reset Watchman state (highest-value single step)

Watchman tracks every file change since the last run. If its state grows large or corrupt, Metro re-hashes the entire project on every start.

```bash
watchman watch-del-all
watchman shutdown-server
```

If Watchman is **not** installed, install it — without it Metro falls back to a pure-Node file watcher that is orders of magnitude slower on large `node_modules` trees.

```bash
brew install watchman        # macOS
sudo apt-get install watchman  # Ubuntu/Debian
```

---

### 4. Delete Metro's on-disk transform cache

`--reset-cache` in older Metro does **not** touch the on-disk cache written to `/tmp`:

```bash
rm -rf /tmp/metro-*
rm -rf /tmp/react-native-packager-cache-*
rm -rf /tmp/haste-map-react-native-packager-*
rm -rf "$TMPDIR/metro-*"
rm -rf "$TMPDIR/react-native-packager-cache-*"
```

---

### 5. Clear the Expo CLI cache

```bash
rm -rf ~/.expo
```

---

### 6. Nuke and reinstall node_modules

```bash
rm -rf node_modules
npm cache clean --force
npm install
```

---

### 7. (Linux / WSL) Raise the inotify watch limit

The default limit of 8,192 is far too low for a deep `node_modules` tree — Metro silently stalls:

```bash
sudo sysctl fs.inotify.max_user_watches=524288
sudo sysctl -p
# Make permanent:
echo fs.inotify.max_user_watches=524288 | sudo tee -a /etc/sysctl.conf
```

---

### 8. (Windows) Exclude project from antivirus / indexers

Windows Defender scanning every file Metro touches can push startup from seconds to minutes. Add the project root (or at least `node_modules/`) to the Defender exclusion list.

---

### 9. Scope Watchman with `.watchmanconfig`

```json
{
  "ignore_dirs": ["__tests__", "android", "ios", ".git"]
}
```

---

### Nuclear option — full reset sequence

```bash
killall node; killall watchman
watchman watch-del-all
rm -rf /tmp/metro-* /tmp/react-native-packager-cache-* /tmp/haste-map-*
rm -rf "$TMPDIR/metro-*" "$TMPDIR/react-native-packager-cache-*"
rm -rf ~/.expo
rm -rf node_modules
npm cache clean --force
npm install
npm start -- --reset-cache
```

---

**Why `--reset-cache` alone didn't help:** In the Metro version shipped with Expo 27, that flag only clears the in-memory Haste module registry. The on-disk transform cache in `/tmp` survives. The actual stall at "Starting packager..." is driven by Watchman's file-crawl phase, so `watchman watch-del-all && watchman shutdown-server` is the single highest-value command to run first.