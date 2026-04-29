<!-- after / react-pro / react-pro-4-update-context-from-child / run 3 -->

**Duration**: 52.0s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here's the complete answer from the react-pro agent:

---

## The Key Insight

Expose a `setLang` updater function *inside* the context value. When a child calls it, it triggers `useState` in the provider, and React propagates the new value down to all consumers automatically.

---

## 1. Modern Solution (React.createContext + Hooks)

**`LanguageContext.tsx`**
```tsx
import { createContext, useContext, useState, useCallback, ReactNode } from 'react';

type Lang = 'en' | 'jp' | 'fr';

interface LanguageContextValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>('en');

  // useCallback keeps the reference stable, preventing unnecessary re-renders
  const setLang = useCallback((next: Lang) => setLangState(next), []);

  return (
    <LanguageContext.Provider value={{ lang, setLang }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used inside a <LanguageProvider>');
  return ctx;
}
```

**`LanguageSwitcher.tsx`**
```tsx
import { useLanguage } from '../context/LanguageContext';

export function LanguageSwitcher() {
  const { lang, setLang } = useLanguage();

  return (
    <div>
      {(['en', 'jp', 'fr'] as const).map((l) => (
        <button key={l} onClick={() => setLang(l)} aria-pressed={lang === l}>
          {l.toUpperCase()}
        </button>
      ))}
    </div>
  );
}
```

**`MyPage.tsx`** — consuming the value:
```tsx
import { useLanguage } from '../context/LanguageContext';

export function MyPage() {
  const { lang } = useLanguage();
  return <p>Current language: {lang}</p>;
}
```

**`App.tsx`**
```tsx
<LanguageProvider>
  <MyPage />
  <LanguageSwitcher />
</LanguageProvider>
```

---

## 2. Why the legacy API couldn't do this

The old `childContextTypes` / `getChildContext()` API had two problems:

1. **No write path from consumers.** `getChildContext()` computed a value — there was no mechanism for a consumer to push updates back up without prop-drilling a callback.
2. **Updates were unreliable.** Even if you called `setState` on the provider via a ref, `PureComponent` or `shouldComponentUpdate` returning `false` in the middle of the tree could silently block the new context value from reaching deep consumers. This was a known bug.

The new API fixes both: `<Context.Provider value={...}>` ties propagation to React's scheduler. When `value` changes, React re-renders every `useContext` consumer *bypassing* memoisation entirely.

---

## 3. Performance tip — split contexts

If some children only need `setLang` (never read `lang`), split into two contexts so dispatch-only consumers never re-render on language changes:

```tsx
const LanguageStateContext   = createContext<Lang | null>(null);
const LanguageDispatchContext = createContext<((l: Lang) => void) | null>(null);
```