<!-- before / expo-react-native-expert / expo-react-native-expert-1-hide-header-stack-navigator / run 2 -->

**Duration**: 56.5s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here's the answer from the `expo-react-native-expert` agent:

---

## Hiding the Header in Stack Navigator — React Navigation

This is a very common issue that trips up developers because **the API changed significantly between React Navigation versions**.

---

## 1. The Correct API for Hiding the Header

### React Navigation v4 (Legacy)

The `{ visible: false }` syntax you are using is incorrect and is what causes your error. Use `header: null` instead:

```js
// WRONG - causes errors in v4
static navigationOptions = {
  header: { visible: false }
}

// CORRECT - v4 way to hide the header
static navigationOptions = {
  header: null
}
```

### React Navigation v5 / v6 / v7 (Modern API)

The option is now called `headerShown` and accepts a boolean:

```jsx
<Stack.Screen
  name="OTPLogin"
  component={OTPLogin}
  options={{ headerShown: false }}
/>
```

---

## 2. Per-Screen vs Global (All Screens)

### v4 — Per Screen

```js
// Class component
class OTPLogin extends React.Component {
  static navigationOptions = {
    header: null,
  };
}

// Functional component
OTPLogin.navigationOptions = { header: null };
```

### v4 — Global (All Screens at Once)

Pass `headerMode: 'none'` to the `StackNavigator` config — **this is the cleanest approach**:

```js
const MainNavigation = StackNavigator(
  {
    otp: { screen: OTPLogin },
    otpverify: { screen: OTPVerification },
    userVerified: { screen: TabsNavigator },
  },
  {
    headerMode: 'none', // hides headers for ALL screens in this stack
  }
);
```

### v5/v6 — Per Screen

```jsx
<Stack.Screen
  name="OTPLogin"
  component={OTPLogin}
  options={{ headerShown: false }}
/>
```

### v5/v6 — Global

Use `screenOptions` on `<Stack.Navigator>`:

```jsx
<Stack.Navigator screenOptions={{ headerShown: false }}>
  <Stack.Screen name="OTPLogin" component={OTPLogin} />
  <Stack.Screen name="OTPVerify" component={OTPVerification} />
  <Stack.Screen name="UserVerified" component={TabsNavigator} />
</Stack.Navigator>
```

Or set it dynamically inside a component:

```jsx
useLayoutEffect(() => {
  navigation.setOptions({ headerShown: false });
}, [navigation]);
```

---

## 3. How the Nested Tab Navigator Affects Header Behavior

This is the most important nuance. When a `TabNavigator` is nested inside a `StackNavigator`, **each navigator renders its own header independently**. You can easily end up with **two headers stacked on top of each other**.

The correct pattern:

```jsx
function MainNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="OTPLogin" component={OTPLogin} />
      <Stack.Screen name="OTPVerify" component={OTPVerification} />
      {/*
        headerShown: false prevents the stack from drawing a header
        above the tab bar. The tab navigator manages its own UI below.
      */}
      <Stack.Screen name="UserVerified" component={TabsNavigator} />
    </Stack.Navigator>
  );
}
```

---

## 4. Common Pitfalls

**Pitfall 1: Using `header: { visible: false }` in v4**
This is what causes your error. The correct v4 syntax is `header: null`.

**Pitfall 2: Mixing v4 and v5 APIs**
If you upgraded but still have `static navigationOptions = { header: null }`, it silently does nothing in v5+. Use `options={{ headerShown: false }}` on `<Stack.Screen>` instead.

**Pitfall 3: Forgetting to hide the header on the tab-navigator wrapper screen**
Even if inner tab screens hide their headers, the *stack screen wrapping the entire tab navigator* still renders its own header. You must set `headerShown: false` on that wrapper screen too.

**Pitfall 4: Not wrapping in `NavigationContainer`**
All navigators must be wrapped in a single `<NavigationContainer>` at the root of your app.

---

## Quick Reference

| Goal | v4 | v5/v6 |
|---|---|---|
| Hide header on one screen | `static navigationOptions = { header: null }` | `<Stack.Screen options={{ headerShown: false }} />` |
| Hide header on all screens | `StackNavigator(routes, { headerMode: 'none' })` | `<Stack.Navigator screenOptions={{ headerShown: false }}>` |
| Hide header dynamically | `navigation.setParams({ header: null })` | `navigation.setOptions({ headerShown: false })` |

For any new project using Expo SDK 50+ or React Native 0.73+, always use the v6/v7 component-based API. The `StackNavigator()` function-call API from v4 is fully deprecated.