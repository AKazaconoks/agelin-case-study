<!-- after / react-pro / react-pro-4-update-context-from-child / run 2 -->

**Duration**: 46.5s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the react-pro agent's answer:

---

## How to update React Context from a child component

> **Note:** The legacy `childContextTypes`/`contextTypes` API was removed in React 19 (deprecated since 16.3). The solution below uses the current `React.createContext` API.

---

### The core insight

Context is read-only from a consumer's perspective. To let a child update it, **put a state setter into the context value** alongside the data. The state lives in the provider; the child just calls the setter.

---

### Solution 1 — Modern API with hooks (recommended)

**`LanguageContext.js`**
```jsx
import { createContext, useContext } from 'react';

export const LanguageContext = createContext({
  lang: 'en',
  setLang: () => {},  // placeholder; real one comes from the Provider
});

export function useLanguage() {
  return useContext(LanguageContext);
}
```

**`LanguageProvider.jsx`**
```jsx
import { useState } from 'react';
import { LanguageContext } from './LanguageContext';

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState('en');

  return (
    <LanguageContext.Provider value={{ lang, setLang }}>
      {children}
    </LanguageContext.Provider>
  );
}
```

**`LanguageSwitcher.jsx`**
```jsx
import { useLanguage } from './LanguageContext';

export function LanguageSwitcher() {
  const { lang, setLang } = useLanguage();

  return (
    <button onClick={() => setLang('jp')}>
      Current: {lang} — switch to JP
    </button>
  );
}
```

**Usage tree (unchanged shape):**
```jsx
<LanguageProvider>
  <App>
    <MyPage>
      <LanguageSwitcher />
    </MyPage>
  </App>
</LanguageProvider>
```

**Why it works:** `useState` lives in the provider. Both the current value and the setter are passed down via context. When `LanguageSwitcher` calls `setLang('jp')`, React re-renders the provider with the new state, and every consumer automatically gets the updated language — no prop drilling.

---

### Solution 2 — Class components (if you can't migrate yet)

The provider side can remain a class; just wire state and a setter method into the context value:

**`LanguageProvider` as a class:**
```jsx
import { Component } from 'react';
import { LanguageContext } from './LanguageContext';

class LanguageProvider extends Component {
  state = { lang: 'en' };
  setLang = (lang) => this.setState({ lang });

  render() {
    return (
      <LanguageContext.Provider value={{ lang: this.state.lang, setLang: this.setLang }}>
        {this.props.children}
      </LanguageContext.Provider>
    );
  }
}
```

**`LanguageSwitcher` as a class (using `static contextType`):**
```jsx
import { Component } from 'react';
import { LanguageContext } from './LanguageContext';

class LanguageSwitcher extends Component {
  static contextType = LanguageContext;

  render() {
    const { lang, setLang } = this.context;
    return (
      <button onClick={() => setLang('jp')}>
        Current: {lang} — switch to JP
      </button>
    );
  }
}
```

If a class already uses `static contextType` for a different context, use the render-prop form instead:
```jsx
<LanguageContext.Consumer>
  {({ lang, setLang }) => (
    <button onClick={() => setLang('jp')}>Switch to JP</button>
  )}
</LanguageContext.Consumer>
```

---

### Quick checklist

- State lives in the **provider**, not in the context definition file.
- Expose the **setter** through the context value — consumers call it directly.
- Consider splitting into separate `ValueContext` + `DispatchContext` if different subtrees need different slices, to avoid unnecessary re-renders.
- `useMemo` on the value object is only worth adding if the provider's parent re-renders frequently for unrelated reasons — profile before adding it.