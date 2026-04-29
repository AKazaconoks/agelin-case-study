<!-- before / expo-react-native-expert / expo-react-native-expert-3-clean-cache-expo / run 1 -->

**Duration**: 82.3s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 82.29s > 60s

---
Here is the complete answer from the Expo/React Native expert:

---

This is a well-known pain point with the create-react-native-app / Expo SDK 27 era tooling. The "Starting packager..." hang is almost always one of a handful of root causes, and the `--reset-cache` flag only clears the Metro transform cache, not the several other caches that accumulate and cause this behaviour.

---

## 1. Kill everything and clear all caches in one shot

```bash
# 1. Kill any orphaned Metro/Node processes holding ports open
lsof -ti:8081 | xargs kill -9 2>/dev/null || true

# 2. Clear Watchman's file-watch state
watchman watch-del-all

# 3. Delete the Metro bundler cache directory
rm -rf /tmp/metro-bundler-cache-*
rm -rf /tmp/haste-map-react-native-packager-*

# 4. Delete the React Native packager cache (older name used in RN 0.55 era)
rm -rf /tmp/react-native-packager-cache-*

# 5. Delete node_modules and reinstall cleanly
rm -rf node_modules
npm cache clean --force
npm install

# 6. Start with cache reset
npm start -- --reset-cache
```

If you are on macOS with Homebrew Watchman, also run:
```bash
brew services restart watchman
```

---

## 2. Why `--reset-cache` alone is not enough

The packager stack in this era has **four independent cache locations**:

| Cache | Location | What clears it |
|---|---|---|
| Metro transform cache | `/tmp/metro-bundler-cache-*` | `--reset-cache` flag |
| Haste module map | `/tmp/haste-map-react-native-packager-*` | `--reset-cache` flag |
| Watchman file crawl state | Watchman's internal db | `watchman watch-del-all` |
| npm module resolution cache | `~/.npm/_cacache` | `npm cache clean --force` |

The `--reset-cache` flag only hits the first two rows. **Watchman's stale watch state is frequently the actual culprit** for an indefinite hang because Metro sits waiting for Watchman to finish reporting file events that never arrive.

---

## 3. Check whether Watchman is the problem

```bash
watchman watch-list
```

If you see dozens of stale project paths, or the command hangs itself, fix it completely:

```bash
watchman watch-del-all
watchman shutdown-server
# Then restart your terminal and run npm start
```

---

## 4. Check for port conflicts

Metro defaults to port 8081. If a previous packager session is holding that port, Metro will silently wait:

```bash
lsof -i :8081
```

If something is there, kill it or start on a different port:

```bash
npm start -- --port 8082
```

---

## 5. node_modules corruption and duplicate packages

```bash
npm ls react
npm ls react-native

# If you see multiple versions:
npm dedupe

# Or full clean reinstall:
rm -rf node_modules package-lock.json
npm install
```

---

## 6. Increase the OS file-watcher limit (most overlooked fix)

Watchman needs a file descriptor for every file in your project **and** all of `node_modules`. On default system settings this can exceed limits, causing Watchman to silently stall. This explains why it degrades over time as `node_modules` grows.

**macOS:**
```bash
sudo sysctl -w kern.maxfiles=65536
sudo sysctl -w kern.maxfilesperproc=65536
ulimit -n 65536
```

**Linux:**
```bash
echo fs.inotify.max_user_watches=524288 | sudo tee -a /etc/sysctl.conf
sudo sysctl -p
```

---

## 7. Add a `.watchmanconfig` to exclude heavy directories

Create `.watchmanconfig` at your project root:

```json
{
  "ignore_dirs": [
    ".git",
    "node_modules/.cache",
    "__tests__",
    "coverage",
    ".expo"
  ]
}
```

---

## 8. Clear the `.expo` directory

CRNA's local `.expo` directory can become stale:

```bash
rm -rf .expo
npm start
```

---

## 9. Full nuclear reset (one command)

```bash
watchman watch-del-all ; \
rm -rf /tmp/metro-bundler-cache-* /tmp/haste-map-react-native-packager-* /tmp/react-native-packager-cache-* ; \
rm -rf .expo node_modules ; \
npm cache clean --force ; \
npm install ; \
npm start -- --reset-cache
```

---

## 10. Known causes specific to this era

- **react-navigation 2.x** ships with a large dependency tree; Haste maps every file, so startup scales with file count
- **react-native-scripts** wraps `exp start` — if the parent crashes silently, the packager child orphans and occupies port 8081 on the next run
- **Antivirus software** (Windows Defender) scanning `node_modules` in real time is one of the most common causes on Windows — add your project directory and `%TEMP%` to exclusions
- **Long paths on Windows** — paths exceeding 260 characters cause silent failures; enable long path support via `git config --system core.longpaths true`

---

## Recommended permanent workflow

Add a clean-start script to `package.json`:

```json
{
  "scripts": {
    "start": "react-native-scripts start",
    "start:clean": "watchman watch-del-all && rm -rf /tmp/metro-* /tmp/haste-map-* && npm start -- --reset-cache"
  }
}
```

Use `npm run start:clean` whenever the packager behaves strangely. Plain `npm start` will be fast once the caches are in a healthy state.