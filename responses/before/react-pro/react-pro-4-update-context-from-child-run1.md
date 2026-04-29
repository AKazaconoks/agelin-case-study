<!-- before / react-pro / react-pro-4-update-context-from-child / run 1 -->

**Duration**: 52.3s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the answer from the `react-pro` agent:

---

## How to Update React Context from a Child Component (Modern Approach)

The legacy `childContextTypes` / `contextTypes` API you are using was deprecated in React 16.3 and has been **fully removed in React 19**. The modern approach uses `createContext`, `useContext`, and hooks — cleaner, type-safe, and far easier to reason about.

---

### Why Avoid the Legacy API?

- `childContextTypes` and `contextTypes` are **removed in React 19**.
- The legacy API has **no built-in mechanism** to trigger re-renders when context changes.
- It has **no TypeScript support** and requires `prop-types` boilerplate.

---

### Solution 1: Modern Approach with Hooks (Recommended)

The key insight: put **both the state value and the updater function** into the context object. Any child can then read the updater and call it directly.

**`LanguageContext.js`**

```jsx
import { createContext, useContext, useState } from 'react';

const LanguageContext = createContext({
  langConfig: 'en',
  setLangConfig: () => {},
});

export function LanguageProvider({ children }) {
  const [langConfig, setLangConfig] = useState('en');

  // Value contains both the current language AND the function to change it.
  return (
    <LanguageContext.Provider value={{ langConfig, setLangConfig }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error('useLanguage must be used within a LanguageProvider');
  return context;
}
```

**`LanguageSwitcher.jsx`**

```jsx
import { useLanguage } from './LanguageContext';

export function LanguageSwitcher() {
  const { langConfig, setLangConfig } = useLanguage();

  return (
    <div>
      <p>Current language: <strong>{langConfig}</strong></p>
      <button onClick={() => setLangConfig('en')}>English</button>
      <button onClick={() => setLangConfig('jp')}>Japanese</button>
    </div>
  );
}
```

**`App.jsx`**

```jsx
import { LanguageProvider } from './LanguageContext';
import { LanguageSwitcher } from './LanguageSwitcher';

export default function App() {
  return (
    <LanguageProvider>
      <main>
        <MyPage />
      </main>
    </LanguageProvider>
  );
}

function MyPage() {
  return (
    <section>
      <LanguageSwitcher /> {/* Works at any nesting depth */}
    </section>
  );
}
```

---

### Solution 2: Domain-Specific Updater (Better Encapsulation)

If you want to hide the raw setter and expose a meaningful API (e.g., for validation or side effects like loading translations):

```jsx
import { createContext, useContext, useState, useCallback } from 'react';

const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const [langConfig, setLangConfig] = useState('en');

  // useCallback keeps the reference stable across renders
  const changeLanguage = useCallback((newLang) => {
    const SUPPORTED = ['en', 'jp', 'fr', 'de'];
    if (!SUPPORTED.includes(newLang)) {
      console.warn(`Language "${newLang}" is not supported.`);
      return;
    }
    setLangConfig(newLang);
  }, []);

  return (
    <LanguageContext.Provider value={{ langConfig, changeLanguage }}>
      {children}
    </LanguageContext.Provider>
  );
}
```

```jsx
export function LanguageSwitcher() {
  const { langConfig, changeLanguage } = useLanguage();

  return (
    <button onClick={() => changeLanguage('jp')}>Switch to Japanese</button>
  );
}
```

---

### Solution 3: Class Component Consumer (If You Cannot Migrate Yet)

If you have class components that can't be converted yet, use `static contextType`:

```jsx
import { LanguageContext } from './LanguageContext';

class LanguageSwitcher extends React.Component {
  static contextType = LanguageContext;

  render() {
    const { langConfig, changeLanguage } = this.context;
    return (
      <button onClick={() => changeLanguage('jp')}>
        Switch to Japanese (currently: {langConfig})
      </button>
    );
  }
}
```

---

### Summary

| Concern | Old API | Modern API |
|---|---|---|
| Define context | `childContextTypes` (static) | `createContext()` |
| Provide value | `getChildContext()` | `<Context.Provider value={...}>` |
| Read in function component | Not supported | `useContext(ctx)` or custom hook |
| Read in class component | `contextTypes` (static) | `static contextType = ctx` |
| **Update from child** | **No built-in mechanism** | **Include setter in the `value` object** |
| React 19 compatible | No — removed | Yes |

**The pattern to remember:** include the updater function in the context `value` alongside the data. Child components destructure it and call it like any other function.