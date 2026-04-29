<!-- after / expo-react-native-expert / expo-react-native-expert-1-hide-header-stack-navigator / run 1 -->

**Duration**: 30.5s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
## Hiding Headers in React Navigation (v1/v2 and v5/v6)

---

### 1. Per-Screen Header Hide (v1/v2 `StackNavigator`)

The `visible` property does not exist in the older API. You must set `header: null` (not an object with `visible: false`):

```js
// Inside your screen component
static navigationOptions = {
  header: null,
};
```

Or inline in the navigator definition:

```js
const MainNavigation = StackNavigator({
  otp: {
    screen: OTPlogin,
    navigationOptions: {
      header: null,
    },
  },
  otpverify: {
    screen: OTPverification,
    navigationOptions: {
      header: null,
    },
  },
  userVerified: {
    screen: TabNavigator({
      List: { screen: List },
      Settings: { screen: Settings },
    }),
  },
});
```

---

### 2. Hide Headers Globally for the Entire Navigator (v1/v2)

Pass `headerMode: 'none'` as the second argument to `StackNavigator`. This suppresses the header for every screen in that stack at once:

```js
const MainNavigation = StackNavigator(
  {
    otp: { screen: OTPlogin },
    otpverify: { screen: OTPverification },
    userVerified: {
      screen: TabNavigator({
        List: { screen: List },
        Settings: { screen: Settings },
      }),
    },
  },
  {
    headerMode: 'none', // hides header for ALL screens in this stack
  }
);
```

This is the cleanest approach when you want no headers anywhere in the stack.

---

### 3. Modern React Navigation v5/v6 Equivalent

**Hide header for a single screen:**

```jsx
<Stack.Screen
  name="OTPLogin"
  component={OTPLogin}
  options={{ headerShown: false }}
/>
```

**Hide headers globally for the entire stack:**

```jsx
<Stack.Navigator screenOptions={{ headerShown: false }}>
  <Stack.Screen name="OTPLogin" component={OTPLogin} />
  <Stack.Screen name="OTPVerify" component={OTPVerification} />
  <Stack.Screen name="UserVerified" component={UserVerifiedTabs} />
</Stack.Navigator>
```

---

### 4. Complete Working Example (v5/v6)

```jsx
import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function UserVerifiedTabs() {
  return (
    <Tab.Navigator screenOptions={{ headerShown: false }}>
      <Tab.Screen name="List" component={List} />
      <Tab.Screen name="Settings" component={Settings} />
    </Tab.Navigator>
  );
}

export default function App() {
  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="OTPLogin" component={OTPLogin} />
        <Stack.Screen name="OTPVerify" component={OTPVerification} />
        <Stack.Screen name="UserVerified" component={UserVerifiedTabs} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
```

---

### Quick Reference

| Goal | v1/v2 | v5/v6 |
|---|---|---|
| Hide one screen's header | `navigationOptions: { header: null }` | `options={{ headerShown: false }}` |
| Hide all headers in a stack | `headerMode: 'none'` (navigator config) | `screenOptions={{ headerShown: false }}` (on `Stack.Navigator`) |

**Key takeaway:** In v1/v2, `{ header: { visible: false } }` is the wrong syntax — use `header: null`. In v5/v6, the property is `headerShown: false`.