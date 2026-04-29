<!-- after / expo-react-native-expert / expo-react-native-expert-4-gesturehandlerrootview-descendant / run 1 -->

**Duration**: 45.7s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the answer from the `expo-react-native-expert` agent:

---

## Answer

The `import 'react-native-gesture-handler'` line is a **polyfill import**, not a provider. It tells the JS runtime to load the native module bindings early, but it does **not** set up the context that `GestureHandlerRootView` provides. Every gesture handler component walks up the React tree looking for that context at render time — if they don't find it, you get the error regardless of whether the polyfill import is present.

---

### 1. Why the polyfill import alone is not sufficient

The library has two separate concerns:

- **Native module hydration** — `import 'react-native-gesture-handler'` handles this.
- **React context** — `<GestureHandlerRootView>` handles this. It creates the JS-side context that every gesture handler subscribes to for event routing and state management.

You need **both**. The import without the wrapper is like importing a navigation library but never rendering `<NavigationContainer>`.

---

### 2. Before / After — `App.tsx`

```tsx
// BEFORE — broken
import 'react-native-gesture-handler';   // polyfill only, no context
import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import RootStack from './navigation/RootStack';

export default function App() {
  return (
    <NavigationContainer>
      <RootStack />
    </NavigationContainer>
  );
}
```

```tsx
// AFTER — correct
import 'react-native-gesture-handler';   // must stay first
import React from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { NavigationContainer } from '@react-navigation/native';
import RootStack from './navigation/RootStack';

export default function App() {
  return (
    // style={{ flex: 1 }} is required — omitting it collapses the view to 0 height
    <GestureHandlerRootView style={{ flex: 1 }}>
      <NavigationContainer>
        <RootStack />
      </NavigationContainer>
    </GestureHandlerRootView>
  );
}
```

---

### 3. Expo Router (`app/_layout.tsx`)

With Expo Router there is no `App.tsx`. The wrapper goes in the root layout:

```tsx
// app/_layout.tsx
import 'react-native-gesture-handler';   // polyfill at the top
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Stack } from 'expo-router';

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <Stack />
    </GestureHandlerRootView>
  );
}
```

---

### 4. Key gotchas

| Gotcha | Details |
|--------|---------|
| **`style={{ flex: 1 }}` is mandatory** | `GestureHandlerRootView` renders a plain `View`. Without `flex: 1` it collapses to zero height and your entire app goes blank. |
| **One wrapper at the very root** | Nesting multiple `GestureHandlerRootView` components can cause subtle event-routing bugs. One at the outermost level covers everything below. |
| **Polyfill import must be first** | Place `import 'react-native-gesture-handler'` on line 1, before React and everything else, to avoid race conditions on Android. |
| **Bare workflow** | If the error persists after adding the wrapper, run `npx expo prebuild --clean` + `npx pod-install` (iOS) or a fresh Gradle sync (Android) to ensure native linking is complete. |
| **React Navigation Drawer** | `@react-navigation/drawer` internally uses gesture handler. Adding a Drawer navigator will trigger this error if the root wrapper is missing. Same fix applies. |