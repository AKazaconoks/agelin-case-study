<!-- before / expo-react-native-expert / expo-react-native-expert-4-gesturehandlerrootview-descendant / run 1 -->

**Duration**: 54.6s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the answer from the Expo/React Native expert:

---

## What is actually wrong

Simply importing `react-native-gesture-handler` at the top of `App.tsx` is **not enough**. That import installs gesture handler polyfills, but the library also requires that every component using gesture handlers is rendered inside a `<GestureHandlerRootView>` component in the React tree. Without that wrapper, the native gesture recognizer has no root context to attach to.

The import you already have is still necessary — it is just only half of the required setup.

---

## The correct fix

Wrap your entire app in `GestureHandlerRootView`. This must be the **outermost** wrapper, sitting above your navigation container and everything else.

**App.tsx**

```tsx
import 'react-native-gesture-handler'; // must remain the very first import
import React from 'react';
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
  root: {
    flex: 1, // critical: without flex: 1 the wrapper collapses to zero height
  },
});
```

---

## If you are using Expo Router (SDK 50+)

With Expo Router you don't have a traditional `App.tsx`. Wrap in your root layout instead.

**app/_layout.tsx**

```tsx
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

## Common pitfalls to avoid

1. **Missing `flex: 1` on the wrapper.** `GestureHandlerRootView` is a plain `View`. Without `flex: 1` it has zero height and your screen goes blank.

2. **The import is not the first line.** `import 'react-native-gesture-handler'` must appear before any other imports in your entry file.

3. **Multiple `GestureHandlerRootView` instances.** You only need one, at the very root. Do not add it inside individual screens or inside navigators.

4. **Using React Navigation's drawer navigator without the wrapper.** `@react-navigation/drawer` uses gesture handler internally and is one of the most common triggers of this exact error.

5. **Wrong install method.** Use `npx expo install react-native-gesture-handler` (not bare `npm install`) so Expo picks the version compatible with your SDK.

6. **Forgetting to rebuild after install.** Gesture handler includes native code. If you are on SDK 50+ with a development build, you must run `npx expo run:ios` / `npx expo run:android` after installing so the native layer is compiled in.

---

## Quick diagnostic checklist

| Check | Status |
|---|---|
| `import 'react-native-gesture-handler'` is the **first line** of your entry file | Yes / No |
| `<GestureHandlerRootView style={{ flex: 1 }}>` wraps the **entire** component tree | Yes / No |
| You installed with `npx expo install` (not bare `npm install`) | Yes / No |
| You rebuilt the dev client after install (if using a development build) | Yes / No |

All four must be **Yes** for gesture handler to work correctly.