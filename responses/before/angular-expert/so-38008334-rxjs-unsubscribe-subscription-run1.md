<!-- before / angular-expert / so-38008334-rxjs-unsubscribe-subscription / run 1 -->

**Duration**: 70.7s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 70.70s > 60s

---
## Which subscriptions actually need `unsubscribe()`?

The core distinction is **finite vs. infinite** observables.

---

### Finite (self-completing) — no manual cleanup needed

| Source | Why |
|---|---|
| `HttpClient` requests | Emit once, then `complete()` |
| `of()`, `from([...])` | Exhaust synchronously |
| `timer()` (no repeat) | Fires once and completes |

This is why the HTTP guide skips `unsubscribe()` — it's safe.

---

### Infinite (long-lived) — MUST unsubscribe

| Source | Why it leaks |
|---|---|
| `route.params` / `queryParams` | Never completes; the Router holds the observer |
| `router.events` | Application-lifetime stream |
| `FormControl.valueChanges` / `statusChanges` | Lives as long as the control |
| `interval()` / repeated `timer()` | Keeps firing forever |
| `fromEvent(window, ...)` | Browser event listener never removed |
| NgRx / service `BehaviorSubject` | Tied to service lifetime, not component |
| WebSocket streams | Network connection stays open |

---

## Modern patterns (ranked by preference)

### 1. `async` pipe — zero boilerplate (best when possible)

```ts
// component.ts
heroes$ = this.heroService.getHeroes(); // Observable<Hero[]>
params$ = this.route.params;
```

```html
<!-- Angular handles subscribe + unsubscribe -->
<div *ngFor="let hero of heroes$ | async">{{ hero.name }}</div>
```

The `async` pipe unsubscribes automatically when the component is destroyed. No `ngOnDestroy` needed.

---

### 2. `takeUntilDestroyed()` — Angular 16+ (best for imperative code)

```ts
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DestroyRef, inject } from '@angular/core';

@Component({ ... })
export class HeroDetailComponent implements OnInit {
  private destroyRef = inject(DestroyRef);

  ngOnInit() {
    this.route.params
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(params => { ... });
  }
}
```

Can also be called in the constructor without passing `destroyRef` (it auto-injects it):

```ts
constructor() {
  this.form.valueChanges
    .pipe(takeUntilDestroyed())   // works here without argument
    .subscribe(...);
}
```

---

### 3. `Subject` + `takeUntil` — pre-Angular 16 classic

```ts
private destroy$ = new Subject<void>();

ngOnInit() {
  this.route.params
    .pipe(takeUntil(this.destroy$))
    .subscribe(params => { ... });
}

ngOnDestroy() {
  this.destroy$.next();
  this.destroy$.complete();
}
```

One subject handles all subscriptions in the component. Still widely used and perfectly correct.

---

### 4. `Subscription` aggregation — simple fallback

```ts
private subs = new Subscription();

ngOnInit() {
  this.subs.add(this.route.params.subscribe(...));
  this.subs.add(this.form.valueChanges.subscribe(...));
}

ngOnDestroy() {
  this.subs.unsubscribe(); // cleans up everything at once
}
```

---

## Decision guide

```
Is the observable infinite / long-lived?
  ├─ No  (HTTP, of, from, one-shot timer)  → skip cleanup
  └─ Yes
      ├─ Angular 16+?  → takeUntilDestroyed()
      ├─ Binding goes in a template?       → async pipe
      └─ Older Angular / complex case      → Subject + takeUntil
```

**TL;DR:** HTTP calls are safe to leave unmanaged. Router params, form observables, and any infinite stream must be cleaned up. In modern Angular, `takeUntilDestroyed()` is the idiomatic choice; the `async` pipe eliminates the problem entirely when you can bind observables directly in the template.