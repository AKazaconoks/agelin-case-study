<!-- after / angular-expert / so-38008334-rxjs-unsubscribe-subscription / run 1 -->

**Duration**: 56.8s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the angular-expert's answer:

---

# When to Unsubscribe from Angular Observables

The confusion stems from the difference between **finite** and **infinite** observables. Here's the definitive rule:

## The Rule

**Unsubscribe from infinite observables. Don't worry about finite ones.**

- **Finite observables** complete on their own and automatically clean up subscriptions
- **Infinite observables** never complete and will leak memory if not unsubscribed

---

## Observable Types by Category

### Finite (Auto-Complete) ✅
```ts
// HTTP requests - complete after single response
this.http.get('/api/heroes').subscribe(...)

// Promises converted to observables
from(this.service.getHero()).subscribe(...)

// Single-value observables
of(42).subscribe(...)
```

### Infinite (Manual Cleanup Required) ❌
```ts
// Route parameters - live for component lifetime
this.route.params.subscribe(...)

// Event streams - continue indefinitely
fromEvent(element, 'click').subscribe(...)

// Intervals and timers
interval(1000).subscribe(...)

// Subject instances you create
this.mySubject.subscribe(...)

// Store selectors (NgRx, signals)
this.store.select('feature').subscribe(...)
```

---

## Idiomatic Cleanup Patterns

### 1. `async` Pipe (Recommended)

The cleanest approach — let Angular handle teardown automatically:

```ts
@Component({
  template: `
    <div *ngFor="let hero of heroes$ | async">{{ hero.name }}</div>
    <div>Current route ID: {{ routeId$ | async }}</div>
  `
})
export class HeroComponent {
  heroes$ = this.http.get<Hero[]>('/api/heroes');
  routeId$ = this.route.params.pipe(map(p => p['id']));

  constructor(private http: HttpClient, private route: ActivatedRoute) {}
}
```

### 2. `takeUntilDestroyed()` (Angular 16+)

Modern functional approach — no `ngOnDestroy` boilerplate:

```ts
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

@Component({...})
export class HeroComponent implements OnInit {
  private destroyRef = inject(DestroyRef);

  ngOnInit() {
    this.route.params.pipe(
      takeUntilDestroyed(this.destroyRef)
    ).subscribe(params => {
      this.loadHero(+params['id']);
    });

    interval(1000).pipe(
      takeUntilDestroyed()   // destroyRef auto-inferred in constructor
    ).subscribe(tick => this.updateTime(tick));
  }
}
```

### 3. Subject + `takeUntil()` (Classic Pattern)

For older Angular versions:

```ts
@Component({...})
export class HeroComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();

  ngOnInit() {
    this.route.params.pipe(
      takeUntil(this.destroy$)
    ).subscribe(params => this.loadHero(+params['id']));

    this.store.select('heroes').pipe(
      takeUntil(this.destroy$)
    ).subscribe(heroes => this.heroes = heroes);
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
```

### 4. Manual `Subscription` Bag (Last Resort)

Only when the above patterns don't fit:

```ts
@Component({...})
export class HeroComponent implements OnInit, OnDestroy {
  private subscriptions = new Subscription();

  ngOnInit() {
    this.subscriptions.add(
      this.route.params.subscribe(params => this.loadHero(+params['id']))
    );
  }

  ngOnDestroy() {
    this.subscriptions.unsubscribe();
  }
}
```

---

## Modern Angular: Signals Avoid Subscriptions Entirely

Angular 17+ `toSignal()` automatically manages teardown:

```ts
@Component({
  template: `
    <div>Heroes: {{ heroes().length }}</div>
    <div>Current ID: {{ routeId() }}</div>
  `
})
export class HeroComponent {
  private heroService = inject(HeroService);
  private route = inject(ActivatedRoute);

  heroes = toSignal(this.heroService.getHeroes$(), { initialValue: [] });
  routeId = toSignal(this.route.params.pipe(map(p => p['id'])));
}
```

---

## Common Gotchas

**Nested subscriptions** — flatten with `switchMap` instead:
```ts
// ❌ Hard to clean up, can create multiple inner subscriptions
this.route.params.subscribe(params => {
  this.heroService.getHero(params['id']).subscribe(hero => this.hero = hero);
});

// ✅ A single subscription, one cleanup point
this.route.params.pipe(
  switchMap(params => this.heroService.getHero(params['id'])),
  takeUntilDestroyed()
).subscribe(hero => this.hero = hero);
```

**Form value changes** — infinite, needs cleanup:
```ts
this.form.valueChanges.pipe(
  takeUntilDestroyed()
).subscribe(value => this.validateForm(value));
```

---

## Summary

| Observable source | Leaks? | Solution |
|---|---|---|
| `HttpClient` | No — completes after response | Nothing needed |
| `ActivatedRoute.params` | Yes | `takeUntilDestroyed()` / `async` pipe |
| `interval()` / `timer()` | Yes | `takeUntilDestroyed()` |
| `Store.select()` | Yes | `takeUntilDestroyed()` / `async` pipe |
| `FormControl.valueChanges` | Yes | `takeUntilDestroyed()` |
| `Subject` you own | Yes | `takeUntilDestroyed()` or `complete()` |

**Preference order for modern Angular:**
1. Signals (`toSignal()`) — no subscriptions at all
2. `async` pipe — automatic teardown in the template
3. `takeUntilDestroyed()` — when you must subscribe imperatively
4. `takeUntil(destroy$)` — older codebases without Angular 16+