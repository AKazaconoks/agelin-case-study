<!-- after / expo-react-native-expert / expo-react-native-expert-1-hide-header-stack-navigator / run 3 -->

**Duration**: 50.7s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
## Hiding the Stack Navigator Header in React Navigation

---

### The Core Issue

In React Navigation v1/v2, `header: { visible: false }` is incorrect syntax. The correct property is `header: null` to remove it entirely, or `headerShown` in later versions.

---

### 1. React Navigation v1/v2 (Legacy `StackNavigator` API)

**Hide the header for a single screen** by setting `navigationOptions` directly on the component:

```js
// OTPlogin.js
export default class OTPlogin extends Component {
  static navigationOptions = {
    header: null,   // null removes the header entirely; do NOT use { visible: false }
  };

  render() { ... }
}
```

**Hide the header for every screen at once** by setting `headerMode` on the navigator itself:

```js
const MainNavigation = StackNavigator(
  {
    otp:        { screen: OTPlogin },
    otpverify:  { screen: OTPverification },
    userVerified: {
      screen: TabNavigator({
        List:     { screen: List },
        Settings: { screen: Settings },
      }),
    },
  },
  {
    headerMode: 'none',   // removes the header for every screen in this stack
  }
);
```

`headerMode: 'none'` is the cleanest solution when you want no header anywhere in the stack.

---

### 2. Nested TabNavigator Inside StackNavigator (v1/v2)

When `userVerified` renders a `TabNavigator`, the tab screens inherit the stack's header. You have two options:

**Option A — Kill the header at the stack level (recommended):**

```js
const MainNavigation = StackNavigator({
  otp:          { screen: OTPlogin },
  otpverify:    { screen: OTPverification },
  userVerified: {
    screen: TabNavigator({ ... }),
    navigationOptions: {
      header: null,    // hides the stack header only on the userVerified route
    },
  },
});
```

**Option B — Set `navigationOptions` on the `TabNavigator` itself:**

```js
const Tabs = TabNavigator({ List: { screen: List }, Settings: { screen: Settings } });
Tabs.navigationOptions = { header: null };

const MainNavigation = StackNavigator({
  otp:          { screen: OTPlogin },
  otpverify:    { screen: OTPverification },
  userVerified: { screen: Tabs },
});
```

---

### 3. React Navigation v5/v6 (Modern API)

**Hide the header for every screen** via `screenOptions` on the navigator:

```tsx
function RootStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="OTPLogin"     component={OTPLogin} />
      <Stack.Screen name="OTPVerify"    component={OTPVerification} />
      <Stack.Screen name="UserVerified" component={MyTabs} />
    </Stack.Navigator>
  );
}
```

**Hide the header for a single screen:**

```tsx
<Stack.Screen
  name="OTPLogin"
  component={OTPLogin}
  options={{ headerShown: false }}
/>
```

**Full nested Tab-inside-Stack modern example:**

```tsx
const Stack = createNativeStackNavigator();
const Tab   = createBottomTabNavigator();

function MyTabs() {
  return (
    <Tab.Navigator>
      <Tab.Screen name="List"     component={ListScreen} />
      <Tab.Screen name="Settings" component={SettingsScreen} />
    </Tab.Navigator>
  );
}

function RootStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="OTPLogin"     component={OTPLoginScreen} />
      <Stack.Screen name="OTPVerify"    component={OTPVerifyScreen} />
      <Stack.Screen name="UserVerified" component={MyTabs} />
    </Stack.Navigator>
  );
}
```

---

### 4. Hiding Dynamically Inside a Screen (v5/v6)

```tsx
export default function OTPLoginScreen() {
  const navigation = useNavigation();

  useLayoutEffect(() => {
    navigation.setOptions({ headerShown: false });
  }, [navigation]);

  return <View>...</View>;
}
```

`useLayoutEffect` prevents a single-frame header flash before the option takes effect.

---

### Quick Reference

| Version | Hide one screen | Hide all screens |
|---|---|---|
| v1/v2 | `static navigationOptions = { header: null }` | `headerMode: 'none'` on the navigator |
| v5/v6 | `options={{ headerShown: false }}` on `<Stack.Screen>` | `screenOptions={{ headerShown: false }}` on `<Stack.Navigator>` |

The most common mistake in v1/v2 is writing `header: { visible: false }` — that object form is invalid for hiding the header. Use `header: null` per-screen or `headerMode: 'none'` navigator-wide.