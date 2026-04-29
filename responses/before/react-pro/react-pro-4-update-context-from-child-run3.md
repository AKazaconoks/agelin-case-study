<!-- before / react-pro / react-pro-4-update-context-from-child / run 3 -->

**Duration**: 56.1s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here's the complete answer from the `react-pro` agent:

---

## How to Update React Context from a Child Component

The core mental model: **context can only be updated by its provider's state**. A child never writes to context directly — it calls a state setter that lives in the provider, which re-renders and pushes the new value down to all consumers.

---

### Part 1: Legacy Class-Based Fix

Store the value in the provider's `state` and pass a callback through context alongside the value.

```jsx
class LanguageProvider extends Component {
  static childContextTypes = {
    langConfig: PropTypes.string,
    setLanguage: PropTypes.func,  // <-- expose the updater
  };

  state = { language: 'en' };

  setLanguage = (lang) => {
    this.setState({ language: lang });
  };

  getChildContext() {
    return {
      langConfig: this.state.language,   // reads from state, not hardcoded
      setLanguage: this.setLanguage,     // callback children can call
    };
  }

  render() {
    return this.props.children;
  }
}

class LanguageSwitcher extends Component {
  static contextTypes = {
    langConfig: PropTypes.string,
    setLanguage: PropTypes.func,
  };

  updateLanguage = () => {
    this.context.setLanguage('jp');      // triggers the provider's setState
  };

  render() {
    return (
      <div>
        <p>Current language: {this.context.langConfig}</p>
        <button onClick={this.updateLanguage}>Switch to Japanese</button>
      </div>
    );
  }
}
```

> **Warning:** `childContextTypes`/`contextTypes` is fully removed in React 19. Migrate away from this API.

---

### Part 2: Modern Recommended Solution (`createContext` + `useContext`)

#### 1. Create the context

```jsx
// context/LanguageContext.js
import { createContext, useContext } from 'react';

export const LanguageContext = createContext({
  language: 'en',
  setLanguage: () => {},
});

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}
```

#### 2. Create the provider

```jsx
// context/LanguageProvider.jsx
import { useState, useMemo } from 'react';
import { LanguageContext } from './LanguageContext';

export function LanguageProvider({ defaultLanguage = 'en', children }) {
  const [language, setLanguage] = useState(defaultLanguage);

  // Memoize to prevent unnecessary re-renders of consumers
  const value = useMemo(() => ({ language, setLanguage }), [language]);

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}
```

#### 3. Consume and update from any child

```jsx
// components/LanguageSwitcher.jsx
import { useLanguage } from '../context/LanguageContext';

export function LanguageSwitcher() {
  const { language, setLanguage } = useLanguage();

  return (
    <div>
      <p>Active language: <strong>{language}</strong></p>
      <button onClick={() => setLanguage('jp')}>Switch to Japanese</button>
    </div>
  );
}
```

#### 4. Wire up the app

```jsx
<LanguageProvider defaultLanguage="en">
  <MyPage />
  <LanguageSwitcher />
</LanguageProvider>
```

---

### Why the Modern Approach is Preferred

| Concern | Legacy `childContextTypes` | Modern `createContext` + `useContext` |
|---|---|---|
| **React support** | Removed in React 19 | Stable since React 16.3 |
| **Propagation** | Blocked by `shouldComponentUpdate` | Bypasses all intermediaries |
| **TypeScript** | No static typing | Full generic type inference |
| **Boilerplate** | High (`contextTypes` on every consumer) | Low (one `useContext` call) |
| **Performance** | No stable memoization path | `useMemo` on the value object |
| **Testability** | Requires full class instantiation | Renders like any functional component |