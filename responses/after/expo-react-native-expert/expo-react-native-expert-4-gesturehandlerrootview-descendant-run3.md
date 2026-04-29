<!-- after / expo-react-native-expert / expo-react-native-expert-4-gesturehandlerrootview-descendant / run 3 -->

**Duration**: 74.2s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 74.24s > 60s

---
Here is the full answer from the Expo + React Native expert:

---

## Root Cause

The error has two distinct layers:

- **Native layer** — the `import 'react-native-gesture-handler'` side-effect registers the native module and gesture recognizer registry (required on Android to prevent white-screen crashes).
- **JS context layer** — `GestureHandlerRootView` is a React context provider that tracks active gesture sessions and hit-test boundaries. Every gesture component reads from this context at render time.

The import satisfies the native layer only. The error means the JS context layer is absent — the import cannot substitute for `GestureHandlerRootView`.

---

## Fix 1 — Bare `App.tsx`

```tsx
// App.tsx
import 'react-native-gesture-handler'; // MUST be first, before any navigation imports
import React from 'react';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { NavigationContainer } from '@react-navigation/native';

export default function App() {
  return (
    <GestureHandlerRootView style={styles.root}>
      <NavigationContainer>
        {/* rest of your app */}
      </NavigationContainer>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 }, // required — GestureHandlerRootView is a View
});
```

---

## Fix 2 — Expo Router (`app/_layout.tsx`)

```tsx
// app/_layout.tsx
import 'react-native-gesture-handler'; // first line
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Stack } from 'expo-router';
import { StyleSheet } from 'react-native';

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={styles.root}>
      <Stack /> {/* Expo Router handles NavigationContainer internally */}
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({ root: { flex: 1 } });
```

---

## Common Pitfalls

| Mistake | Result |
|---|---|
| Placing root inside a screen component, not the root layout | Handlers on other screens throw the error |
| Nesting multiple `GestureHandlerRootView` | Isolated gesture contexts — cross-gesture exclusivity breaks |
| Forgetting `style={{ flex: 1 }}` | Blank screen (root collapses to zero height) |
| `GestureHandlerRootView` inside `NavigationContainer` | Native stack gesture recognizers fail on Android |

---

## RNGH v1 vs v2

The `GestureHandlerRootView` requirement and first-import rule are **identical in both versions**. The main API difference is:

- **v1**: handler components (`<PanGestureHandler>`, `<TapGestureHandler>`)
- **v2**: composable gestures via `GestureDetector` + `Gesture.Pan()`, `Gesture.Tap()`, etc.

If you migrated from v1 to v2 and this error appeared, check that you didn't accidentally drop `GestureHandlerRootView` during the refactor.

---

## Quick Diagnostic Checklist

1. `import 'react-native-gesture-handler'` is the **very first line** of your entry file
2. `<GestureHandlerRootView style={{ flex: 1 }}>` wraps **the entire tree** (outside `NavigationContainer`)
3. There is **exactly one** `GestureHandlerRootView` in the tree
4. Run `npx expo start --clear` after structural changes
5. For dev builds, run `npx expo prebuild --clean` if native config changed recently