<!-- after / expo-react-native-expert / expo-react-native-expert-1-hide-header-stack-navigator / run 2 -->

**Duration**: 54.8s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the answer from the expo-react-native-expert agent:

---

## Hiding the Header in React Navigation (v1/v2 through v6)

### The Problem with Your Code

The syntax `header: { visible: false }` is incorrect for all versions of React Navigation. That object shape was never a valid API — which is why you are getting an error. The header option expects either a render function, `null`, or (in v5+) a boolean.

---

### v1 / v2 — `StackNavigator` (react-navigation <= 3.x)

**Per-screen** inside the component:

```js
// OTPlogin.js
class OTPlogin extends React.Component {
  static navigationOptions = {
    header: null,  // null removes the header entirely
  };

  render() { /* ... */ }
}
```

**Per-screen** declared in the route config:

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

**For the entire navigator** (default for all screens in that stack):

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
      header: null,  // applies to every screen in this stack
    },
  }
);
```

---

### v5 / v6 — `@react-navigation/stack` or `@react-navigation/native-stack`

The option was renamed from `header: null` to `headerShown: false`.

**For the entire navigator** via `screenOptions`:

```jsx
function MainNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="otp" component={OTPlogin} />
      <Stack.Screen name="otpverify" component={OTPverification} />
      <Stack.Screen name="userVerified" component={TabNavigator} />
    </Stack.Navigator>
  );
}
```

**Per-screen** on `<Stack.Screen>`:

```jsx
<Stack.Screen
  name="otp"
  component={OTPlogin}
  options={{ headerShown: false }}
/>
```

---

### Quick Reference

| Version | Hide one screen | Hide all screens in navigator |
|---|---|---|
| v1/v2/v3 | `navigationOptions: { header: null }` on the screen or route | Second arg to `StackNavigator()`: `{ navigationOptions: { header: null } }` |
| v5/v6 | `options={{ headerShown: false }}` on `<Stack.Screen>` | `screenOptions={{ headerShown: false }}` on `<Stack.Navigator>` |

---

### Common Gotchas

1. **`header: { visible: false }` is never valid** — there is no `visible` property on the header option in any version. This is the direct cause of your error.
2. **`header: false` (boolean) does not work in v1/v2** — it must be `header: null`. A boolean `false` is treated as a truthy non-null value in some versions and causes a render error.
3. **Nested navigators each control their own header.** Setting `header: null` on the `userVerified` route removes the stack wrapper header around the tab navigator, not any header inside the tabs themselves.
4. **v5/v6: `header: null` does nothing** — you must use `headerShown: false`. Using the wrong option silently fails with no error.
5. **`static navigationOptions` must be a static property** in class components. Defining it as an instance property or inside `render()` means React Navigation will never pick it up.