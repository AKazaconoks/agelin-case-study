<!-- before / expo-react-native-expert / expo-react-native-expert-1-hide-header-stack-navigator / run 3 -->

**Duration**: 53.6s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the complete answer from the expo-react-native-expert agent:

---

This is a common source of confusion because the API changed significantly between React Navigation versions. Here is a complete breakdown.

---

## React Navigation v1/v2 (Legacy `StackNavigator` API)

The `header: { visible: false }` syntax is incorrect even for v1/v2. The API expects either a function or `null`, not a visibility object.

**Hide the header per-screen (inside the component):**

```js
class OTPlogin extends React.Component {
  static navigationOptions = {
    header: null,  // null removes the header entirely
  };

  render() { ... }
}
```

**Or define it inline in the route config:**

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

**Hide the header globally for ALL screens in the stack:**

Pass `headerMode: 'none'` as the second argument to `StackNavigator`:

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
    headerMode: 'none',  // removes the header for every screen in this stack
  }
);
```

This is the cleanest approach when you want no header anywhere in the stack.

---

## React Navigation v5/v6 (Modern `Stack.Navigator` API)

**Hide per-screen with the `headerShown` option:**

```jsx
const Stack = createStackNavigator();

function MainNavigation() {
  return (
    <Stack.Navigator>
      <Stack.Screen
        name="otp"
        component={OTPlogin}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="otpverify"
        component={OTPverification}
        options={{ headerShown: false }}
      />
      <Stack.Screen name="userVerified" component={TabScreens} />
    </Stack.Navigator>
  );
}
```

**Hide globally for ALL screens using `screenOptions`:**

```jsx
function MainNavigation() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="otp" component={OTPlogin} />
      <Stack.Screen name="otpverify" component={OTPverification} />
      <Stack.Screen name="userVerified" component={TabScreens} />
    </Stack.Navigator>
  );
}
```

**Set it from inside the screen component itself:**

```jsx
import { useLayoutEffect } from 'react';
import { useNavigation } from '@react-navigation/native';

function OTPlogin() {
  const navigation = useNavigation();

  useLayoutEffect(() => {
    navigation.setOptions({ headerShown: false });
  }, [navigation]);

  return ( ... );
}
```

Using `useLayoutEffect` (rather than `useEffect`) prevents a visible flash of the header before it is hidden.

---

## Common Pitfalls and Errors

**1. Using `header: { visible: false }` in v1/v2**

This is the exact mistake in the question. The `visible` property is not a valid API. Use `header: null` to remove it, or `headerMode: 'none'` on the navigator config.

**2. Using `header: null` in v5/v6**

The v1/v2 pattern does nothing in v5+. You must use `headerShown: false` instead.

**3. Nested navigators showing an unexpected header**

When nesting a `TabNavigator` inside a `StackNavigator`, you may see two headers. Use `headerMode: 'none'` (v1/v2) or `headerShown: false` on the stack screen containing the tab navigator to eliminate the outer header.

**4. `static navigationOptions` in functional components (v1/v2)**

`static navigationOptions` only works on class components. For functional components, assign it as a property on the function:

```js
function OTPlogin({ navigation }) { ... }

OTPlogin.navigationOptions = {
  header: null,
};
```

---

## Quick Reference

| Goal | v1/v2 | v5/v6 |
|---|---|---|
| Hide on one screen | `navigationOptions: { header: null }` | `options={{ headerShown: false }}` |
| Hide on all screens | `headerMode: 'none'` on navigator config | `screenOptions={{ headerShown: false }}` on `Stack.Navigator` |
| Hide from inside component | `static navigationOptions = { header: null }` | `navigation.setOptions({ headerShown: false })` in `useLayoutEffect` |