<!-- before / expo-react-native-expert / expo-react-native-expert-3-clean-cache-expo / run 3 -->

**Duration**: 58.9s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the expert answer from the Expo/React Native specialist:

---

## Understanding What Causes the Slowdown

The "Starting packager..." hang is almost always one of four things:

- The Metro bundler's transform cache has grown large or contains corrupted entries
- Watchman's file-watching state is out of sync with the filesystem
- The Haste module map (which Metro uses for module resolution) is stale
- The `node_modules` tree has become inconsistent after repeated partial installs

---

## Step 1 — The Built-in Reset Flag (Start Here)

**Older Expo / CRNA (your setup):**
```bash
npm start -- --reset-cache
```

**Modern Expo CLI (SDK 45+):**
```bash
npx expo start --clear
```

If this alone does not fix the hang, continue through the steps below.

---

## Step 2 — Clear Watchman State

Watchman is a file-watching service used by Metro. Its internal state can fall out of sync with the real filesystem.

```bash
watchman watch-del-all
watchman shutdown-server
```

---

## Step 3 — Clear Metro's Transform Cache

Metro stores compiled JavaScript transforms in a temporary directory that grows unbounded.

**macOS / Linux:**
```bash
rm -rf /tmp/metro-*
rm -rf /tmp/haste-map-*
rm -rf /tmp/react-native-packager-cache-*
```

**macOS (additional Expo-specific cache):**
```bash
rm -rf ~/Library/Caches/Expo
```

**Windows (bash / Git Bash):**
```bash
rm -rf $TEMP/metro-*
rm -rf $TEMP/haste-map-*
```

---

## Step 4 — Clear the npm Cache

```bash
npm cache clean --force
```

---

## Step 5 — Full Clean Reinstall of node_modules

If the above steps don't help, this is the most reliable fix:

```bash
rm -rf node_modules
rm -rf /tmp/metro-* /tmp/haste-map-* /tmp/react-native-packager-cache-*
npm install
npm start -- --reset-cache
```

---

## Convenience Script

Add a `clean` script to your `package.json`:

```json
{
  "scripts": {
    "start": "react-native-scripts start",
    "clean": "watchman watch-del-all ; rm -rf /tmp/metro-* /tmp/haste-map-* /tmp/react-native-packager-cache-* node_modules && npm install"
  }
}
```

Run with:
```bash
npm run clean && npm start -- --reset-cache
```

---

## Prevention Tips

1. **Install Watchman on macOS** — dramatically faster than the Node.js fallback watcher:
   ```bash
   brew install watchman
   ```

2. **Add a `.watchmanconfig`** to limit what Watchman tracks:
   ```json
   {
     "ignore_dirs": [".git", "node_modules/.cache", ".expo", "android", "ios"]
   }
   ```

3. **Run `npm dedupe` periodically** to keep the dependency tree shallow.

4. **Consider upgrading to modern Expo SDK** — SDK 27 / CRNA is years past end of life. Modern Expo CLI (SDK 49+) with Metro 0.80+ has far better cache invalidation and eliminates most of these issues at the root level.

---

## Quick Reference Checklist

Run in order until resolved:

1. `npm start -- --reset-cache`
2. `watchman watch-del-all && watchman shutdown-server`
3. `rm -rf /tmp/metro-* /tmp/haste-map-*`
4. `npm cache clean --force`
5. `rm -rf node_modules && npm install`
6. Restart with `--reset-cache`

Steps 1–3 together resolve the majority of cases. The full reinstall in step 5 is a guaranteed reset when nothing else works.