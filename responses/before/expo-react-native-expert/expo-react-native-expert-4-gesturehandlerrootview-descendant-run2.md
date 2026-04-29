<!-- before / expo-react-native-expert / expo-react-native-expert-4-gesturehandlerrootview-descendant / run 2 -->

**Duration**: 48.7s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the answer from the `expo-react-native-expert` agent:

---

## Why the bare `import` is not sufficient

The line `import 'react-native-gesture-handler'` is a **polyfill/side-effect import**. Its only job is to ensure the native gesture handler module is loaded before any other code runs. It does **not** set up the React context the library requires.

React Native Gesture Handler (RNGH) v2 introduced a mandatory `GestureHandlerRootView` component. Every gesture handler must be rendered **inside** this component in the tree. Without it, the library has no way to attach its gesture recognition infrastructure, and throws the error you're seeing.

---

## The fix: wrap your app in `GestureHandlerRootView`

```tsx
// App.tsx
import 'react-native-gesture-handler'; // must remain the FIRST import
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { NavigationContainer } from '@react-navigation/native';
import { RootNavigator } from './src/navigation/RootNavigator';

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

## If you use Expo Router (SDK 50+), put it in `/app/_layout.tsx`

```tsx
// app/_layout.tsx
import 'react-native-gesture-handler';
import { Stack } from 'expo-router';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StyleSheet } from 'react-native';

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={styles.root}>
      <Stack />
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({ root: { flex: 1 } });
```

---

## Common pitfalls

1. **Forgetting `style={{ flex: 1 }}`** — the most common follow-up bug. Omitting it collapses the view to zero height, leaving a blank screen (especially on Android).
2. **Placing the wrapper too deep** — it must wrap the *entire* app, not just a single screen. Modals, drawers, and tab bars rendered outside will still throw.
3. **Wrong install command** — use `npx expo install react-native-gesture-handler`, not plain `npm install`, so Expo's version resolver picks the SDK-compatible version.
4. **Provider order** — canonical order is `GestureHandlerRootView` → `SafeAreaProvider` → everything else.

---

## RNGH v1 vs v2 — why old tutorials mislead you

| | v1 (legacy) | v2 (current, Expo SDK 45+) |
|---|---|---|
| Root wrapper required | No | **Yes — mandatory** |
| Polyfill import still needed | Yes | Yes (keep it first) |

Any tutorial saying the bare import is all you need was written for v1. Expo SDK 45+ ships v2, which requires the root view wrapper.