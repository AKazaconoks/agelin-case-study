<!-- after / expo-react-native-expert / expo-react-native-expert-4-gesturehandlerrootview-descendant / run 2 -->

**Duration**: 63.1s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 63.08s > 60s

---
Here is the complete answer from the expo-react-native-expert agent:

---

## Why the bare `import` is not enough

```ts
import 'react-native-gesture-handler'; // side-effect import only
```

This line installs the native gesture recogniser polyfills on the JS side, but it does **not** create the native `GestureHandlerRootView` container that the Android and iOS native modules require as an ancestor in the view hierarchy. On Android, the native gesture system needs a concrete `android.view.ViewGroup` subclass (`RNGestureHandlerRootView`) wrapping your tree before it can intercept touch events. The import alone cannot satisfy this structural requirement.

---

## What `GestureHandlerRootView` is and why it is required

`GestureHandlerRootView` is a native view exported by `react-native-gesture-handler` that:

1. Bootstraps the native gesture handler registry for the subtree it wraps.
2. On Android, attaches the `RNGestureHandlerRootView` that RNGH native code looks for when walking up the view tree.
3. On iOS, sets up the `RNGestureHandlerRootViewController` context.

Every `NativeViewGestureHandler`, `PanGestureHandler`, `TapGestureHandler`, etc. walks up the native view tree at mount time to find this root. If it is absent, you get the error you posted.

---

## Fix 1 — Classic `App.tsx` (no Expo Router)

```tsx
// App.tsx
import 'react-native-gesture-handler';           // keep this — must be FIRST
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StyleSheet } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import RootNavigator from './navigation/RootNavigator';

export default function App() {
  return (
    <GestureHandlerRootView style={styles.root}>
      <NavigationContainer>
        <RootNavigator />
      </NavigationContainer>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
```

---

## Fix 2 — Expo Router (`app/_layout.tsx`)

With Expo Router there is no `App.tsx`. Wrap `<Stack />` / `<Tabs />` in the root layout:

```tsx
// app/_layout.tsx
import 'react-native-gesture-handler';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StyleSheet } from 'react-native';
import { Stack } from 'expo-router';

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={styles.root}>
      <Stack />
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
```

---

## Common pitfalls

**1. Missing `style={{ flex: 1 }}`** — `GestureHandlerRootView` is a plain `View`. Without `flex: 1`, it collapses to zero height and your app renders blank.

**2. Wrapping only a single screen instead of the whole navigator** — `GestureHandlerRootView` belongs at the app root, not inside individual screens. It must never unmount while the app is running.

**3. Two `GestureHandlerRootView` wrappers** — If you have one in your root and one inside a third-party library, the inner one creates a new registry context and can break gestures in the outer tree.

**4. The import is not the first line** — Metro generally follows import order; the polyfill side-effect must fire before any gesture-aware navigator initialises:

```ts
// Wrong
import { NavigationContainer } from '@react-navigation/native';
import 'react-native-gesture-handler';

// Correct
import 'react-native-gesture-handler';
import { NavigationContainer } from '@react-navigation/native';
```

**5. Expo Go vs development build** — Expo Go bundles a fixed version of RNGH. For any app that uses gestures non-trivially, prefer a development build (`npx expo run:ios` / `npx expo run:android`).

---

## Quick diagnostic checklist

| Check | Expected |
|---|---|
| `import 'react-native-gesture-handler'` is the **first** line in the entry file | Yes |
| `GestureHandlerRootView` wraps the **entire** navigator tree | Yes |
| `GestureHandlerRootView` has `style={{ flex: 1 }}` | Yes |
| Only **one** `GestureHandlerRootView` in the tree | Yes |
| Running a dev build (not Expo Go) for production RNGH features | Recommended |