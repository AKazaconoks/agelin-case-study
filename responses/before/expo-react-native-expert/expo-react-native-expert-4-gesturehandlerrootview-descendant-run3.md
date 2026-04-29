<!-- before / expo-react-native-expert / expo-react-native-expert-4-gesturehandlerrootview-descendant / run 3 -->

**Duration**: 54.6s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the full answer from the expo-react-native-expert agent:

---

## Root Cause

The `import 'react-native-gesture-handler'` polyfill only wires up JavaScript classes — it does **not** create the native touch context that gesture recognizers need. That context is created exclusively by rendering `GestureHandlerRootView`. Without it, the library has no native anchor point and throws the error.

---

## The Fix: Wrap Your Entire App

### Plain App.tsx

```tsx
import 'react-native-gesture-handler'; // MUST be first import
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { MyApp } from './src/MyApp';

export default function App() {
  return (
    <GestureHandlerRootView style={styles.root}>
      <MyApp />
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 }, // critical — omitting this collapses the view to zero height
});
```

### With React Navigation

`NavigationContainer` goes **inside** `GestureHandlerRootView`:

```tsx
import 'react-native-gesture-handler'; // first
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { NavigationContainer } from '@react-navigation/native';

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <NavigationContainer>
        {/* your navigators */}
      </NavigationContainer>
    </GestureHandlerRootView>
  );
}
```

### With Expo Router (SDK 50+)

Place it in `app/_layout.tsx`, not in individual screens:

```tsx
import 'react-native-gesture-handler'; // first
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Slot } from 'expo-router';

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <Slot />
    </GestureHandlerRootView>
  );
}
```

---

## Common Pitfalls

| Mistake | Fix |
|---|---|
| Missing `style={{ flex: 1 }}` | Always add it — without it the root collapses to zero dimensions |
| Polyfill import not first | It must be the absolute first line of your entry file |
| Wrapping only the affected screen | Wrap the entire app — it must be an ancestor of all navigation |
| Using deprecated `gestureHandlerRootHOC` | Removed in RNGH v2+, use `GestureHandlerRootView` instead |
| Nesting multiple root views | One root at the app level is all you need |

**Quick diagnostic checklist** if the error persists after the fix:
1. Is the polyfill the very first import?
2. Does `GestureHandlerRootView` have `style={{ flex: 1 }}`?
3. Does it wrap the entire navigation tree, not just one screen?
4. Did you run `npx expo start --clear` after the change?
5. (Bare workflow only) Did you run `pod install` and rebuild the native app?