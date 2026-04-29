<!-- before / expo-react-native-expert / expo-react-native-expert-1-hide-header-stack-navigator / run 1 -->

**Duration**: 36.1s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the answer from the Expo/React Native expert:

---

## The Problem

Your current syntax `header: { visible: false }` is incorrect even for the old API. The `header` key in v1/v2 accepted either a render function or `null` to hide it — not a config object with a `visible` property.

---

## React Navigation v1 / v2 (StackNavigator API)

### Hide the header on a single screen

Set `header: null` inside `navigationOptions` on the component:

```js
class OTPlogin extends React.Component {
  static navigationOptions = {
    header: null,
  };

  render() { ... }
}
```

Or define it inline in the route config:

```js
const MainNavigation = StackNavigator({
  otp: {
    screen: OTPlogin,
    navigationOptions: { header: null },
  },
  otpverify: {
    screen: OTPverification,
    navigationOptions: { header: null },
  },
  userVerified: {
    screen: TabNavigator({
      List: { screen: List },
      Settings: { screen: Settings },
    }),
  },
});
```

### Hide the header globally for all screens

Pass `navigationOptions` as the **second argument** to `StackNavigator`:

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
    navigationOptions: {
      header: null,  // applies to all screens
    },
  }
);
```

---

## React Navigation v5 / v6 / v7 (Modern API)

The API was redesigned in v5. `StackNavigator` became `createStackNavigator`, and `navigationOptions` became `options`/`screenOptions`.

### Hide header on a single screen

```jsx
<Stack.Screen
  name="otp"
  component={OTPlogin}
  options={{ headerShown: false }}
/>
```

### Hide header globally for all screens

```jsx
<Stack.Navigator screenOptions={{ headerShown: false }}>
  <Stack.Screen name="otp" component={OTPlogin} />
  <Stack.Screen name="otpverify" component={OTPverification} />
  <Stack.Screen name="userVerified" component={TabNavigatorScreen} />
</Stack.Navigator>
```

### From inside the component

```jsx
useLayoutEffect(() => {
  navigation.setOptions({ headerShown: false });
}, [navigation]);
```

Use `useLayoutEffect` (not `useEffect`) to avoid a flash of the header before it hides.

---

## Quick Reference

| Goal | Old API (v1/v2) | Modern API (v5+) |
|---|---|---|
| One screen | `navigationOptions: { header: null }` | `options={{ headerShown: false }}` |
| All screens | Second arg: `{ navigationOptions: { header: null } }` | `screenOptions={{ headerShown: false }}` |
| Inside component | `static navigationOptions = { header: null }` | `navigation.setOptions({ headerShown: false })` in `useLayoutEffect` |

**Key takeaway:** use `header: null` (not `header: { visible: false }`) for v1/v2, and `headerShown: false` for all modern React Navigation versions.