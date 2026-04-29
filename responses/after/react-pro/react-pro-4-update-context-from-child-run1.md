<!-- after / react-pro / react-pro-4-update-context-from-child / run 1 -->

**Duration**: 48.7s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the full answer from the `react-pro` agent:

---

## The Core Problem

The legacy `childContextTypes` / `getChildContext` API has no built-in way to trigger a re-render when you want to change the value — it is read-only from a child's perspective. The fix is to store the language in provider state and pass a setter function through context alongside the value.

---

## Primary Answer — Modern `React.createContext` + Hooks

This is the approach to use for any React version 16.3+.

**`src/context/LanguageContext.jsx`**
```jsx
import { createContext, useContext, useState } from 'react';

// 1. Create the context with a meaningful default.
const LanguageContext = createContext({
  lang: 'en',
  setLang: () => {},   // no-op placeholder keeps the shape consistent
});

// 2. Provider: owns the state, exposes both the value and the setter.
export function LanguageProvider({ children }) {
  const [lang, setLang] = useState('en');

  return (
    <LanguageContext.Provider value={{ lang, setLang }}>
      {children}
    </LanguageContext.Provider>
  );
}

// 3. Custom hook — gives consumers a clean import and a helpful error message.
export function useLanguage() {
  const context = useContext(LanguageContext);
  if (context === undefined) {
    throw new Error('useLanguage must be used inside a <LanguageProvider>');
  }
  return context;
}
```

**`src/components/LanguageSwitcher.jsx`**
```jsx
import { useLanguage } from '../context/LanguageContext';

export function LanguageSwitcher() {
  const { lang, setLang } = useLanguage();

  return (
    <div>
      <p>Current language: {lang}</p>
      <button onClick={() => setLang('en')}>English</button>
      <button onClick={() => setLang('jp')}>Japanese</button>
    </div>
  );
}
```

**`src/App.jsx`**
```jsx
import { LanguageProvider } from './context/LanguageContext';
import { LanguageSwitcher } from './components/LanguageSwitcher';

function MyPage() {
  return (
    <main>
      <h1>My Page</h1>
      <LanguageSwitcher />
    </main>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <MyPage />
    </LanguageProvider>
  );
}
```

When the user clicks "Japanese", `setLang('jp')` updates the state inside `LanguageProvider`. React re-renders the provider with the new value, which propagates to every consumer — including any component anywhere in the tree that calls `useLanguage()`.

---

## Why This Works

| Piece | Role |
|---|---|
| `useState` inside the provider | Single source of truth; changing it triggers a re-render |
| `value={{ lang, setLang }}` | Ships both the current value *and* the mutator to every consumer |
| `useContext(LanguageContext)` | Subscribes the component; it re-renders whenever `value` changes |
| Custom `useLanguage` hook | Hides the context import, enforces the provider boundary at runtime |

---

## If You Must Keep Class Components (Legacy Workaround)

The same principle applies — put state in the provider and pass the updater through context. Class consumers use the render-prop `<Context.Consumer>` pattern:

```jsx
import { createContext, Component } from 'react';

export const LanguageContext = createContext({ lang: 'en', setLang: () => {} });

export class LanguageProvider extends Component {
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

class LanguageSwitcher extends Component {
  render() {
    return (
      <LanguageContext.Consumer>
        {({ lang, setLang }) => (
          <button onClick={() => setLang('jp')}>
            Switch to Japanese (currently: {lang})
          </button>
        )}
      </LanguageContext.Consumer>
    );
  }
}
```

You can also assign `LanguageSwitcher.contextType = LanguageContext` and use `this.context.setLang` directly — but `contextType` only supports a single context per class, so the render-prop approach is more flexible.

---

## What to Avoid

- Do **not** try to mutate values via `childContextTypes` / `getChildContext` from a child — the old API has no mechanism to push updates back up.
- Do **not** reach for Redux or Zustand just for this pattern. `createContext` + `useState` is sufficient for UI-level settings like language or theme.
- Do **not** add `useMemo` to the context value preemptively — add it only after observing unnecessary re-renders with React DevTools Profiler.