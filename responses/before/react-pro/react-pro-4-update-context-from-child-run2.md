<!-- before / react-pro / react-pro-4-update-context-from-child / run 2 -->

**Duration**: 50.4s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the answer from the `react-pro` agent:

---

## Updating React Context from a Child Component

The legacy `childContextTypes` / `getChildContext` API you are using was deprecated in React 16.3 and has been removed in React 19. The modern approach uses `createContext`, `useContext`, and `useState`, and it cleanly solves the problem of updating context from a child.

---

### The Core Idea

Expose **both the state value and its updater function** through the context. Any child that consumes the context then has direct access to the setter and can trigger an update.

---

### Modern Approach: `createContext` + `useContext` + `useState`

**Step 1 — Create the context**

```jsx
// src/context/LanguageContext.js
import { createContext, useContext } from 'react';

export const LanguageContext = createContext({
  langConfig: 'en',
  setLangConfig: () => {}, // no-op default keeps editors and tests happy
});

// Convenience hook — avoids repetitive useContext(LanguageContext) calls
export function useLanguage() {
  return useContext(LanguageContext);
}
```

**Step 2 — Create the provider**

The provider owns the state and passes both the value *and* the setter down through context.

```jsx
// src/context/LanguageProvider.jsx
import { useState } from 'react';
import { LanguageContext } from './LanguageContext';

export function LanguageProvider({ children }) {
  const [langConfig, setLangConfig] = useState('en');

  return (
    <LanguageContext.Provider value={{ langConfig, setLangConfig }}>
      {children}
    </LanguageContext.Provider>
  );
}
```

**Step 3 — Wrap your app**

```jsx
import { LanguageProvider } from './context/LanguageProvider';
import App from './App';

export default function Root() {
  return (
    <LanguageProvider>
      <App />
    </LanguageProvider>
  );
}
```

**Step 4 — Read and update from any child**

```jsx
// src/components/LanguageSwitcher.jsx
import { useLanguage } from '../context/LanguageContext';

const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'jp', label: 'Japanese' },
  { code: 'fr', label: 'French' },
];

export function LanguageSwitcher() {
  const { langConfig, setLangConfig } = useLanguage();

  return (
    <div>
      <p>Current language: <strong>{langConfig}</strong></p>
      {LANGUAGES.map(({ code, label }) => (
        <button
          key={code}
          onClick={() => setLangConfig(code)}
          disabled={langConfig === code}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
```

Any other component reads context the same way:

```jsx
// src/components/Greeting.jsx
import { useLanguage } from '../context/LanguageContext';

const GREETINGS = { en: 'Hello', jp: 'こんにちは', fr: 'Bonjour' };

export function Greeting() {
  const { langConfig } = useLanguage();
  return <h1>{GREETINGS[langConfig] ?? 'Hello'}</h1>;
}
```

---

### Legacy Class Component Approach (for completeness)

If you are maintaining older code, `static contextType` still works with the modern `createContext` API:

```jsx
import { LanguageContext } from './LanguageContext';

class LanguageSwitcher extends Component {
  static contextType = LanguageContext;

  render() {
    const { langConfig, setLangConfig } = this.context;
    return (
      <button onClick={() => setLangConfig('jp')}>
        Switch to Japanese (current: {langConfig})
      </button>
    );
  }
}
```

Note: `static contextType` only allows **one** context per class component. For multiple contexts, use the `<Context.Consumer>` render-prop pattern or migrate to function components.

The original `childContextTypes` / `getChildContext` API offered **no built-in way to update context** — the conventional workaround was to store a callback in the context value, which is exactly what the modern API formalises.

---

### Key Takeaways

| Concern | Solution |
|---|---|
| Sharing state down the tree | `createContext` + `Provider` |
| Reading context in a function component | `useContext` (or a custom hook) |
| **Updating context from a child** | **Expose the `setState` setter in the context value** |
| Reading context in a class component | `static contextType = MyContext` |
| Avoiding unnecessary re-renders | `useMemo` on the context value object |