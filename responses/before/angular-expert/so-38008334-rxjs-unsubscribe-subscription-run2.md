<!-- before / angular-expert / so-38008334-rxjs-unsubscribe-subscription / run 2 -->

**Duration**: 63.1s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 63.12s > 60s

---
Here is the angular-expert agent's answer:

---

## RxJS Subscription Management in Angular: A Complete Guide

Managing subscriptions in Angular components is a critical aspect of preventing memory leaks and ensuring optimal application performance.

---

## The Core Rule: Finite vs. Infinite Observables

The fundamental principle: **you need to unsubscribe from infinite observables, but not from finite ones.**

### Finite Observables — Auto-complete, no unsubscription needed

- **HTTP requests** (`HttpClient` methods)
- Router events that complete naturally
- One-time async operations
- Observables using `take(n)`, `first()`, `timeout()`

### Infinite Observables — Manual cleanup required

- **Route parameters** (`ActivatedRoute.params`, `.queryParams`)
- **Form value changes** (`FormControl.valueChanges`)
- Custom `Subject`/`BehaviorSubject` subscriptions
- WebSocket connections
- `interval()`/timer observables
- Store selectors (NgRx, Akita, etc.)

This is exactly why the Angular HTTP guide skips cleanup (HTTP completes) while the Router guide mandates it (route params never complete).

---

## Modern Idiomatic Patterns (Angular 16+)

### 1. `takeUntilDestroyed()` — The New Gold Standard

Angular 16 introduced `takeUntilDestroyed()` from `@angular/core/rxjs-interop`. It's now the recommended approach:

```typescript
import { Component, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';

@Component({ selector: 'app-hero-detail', template: '...' })
export class HeroDetailComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private heroService = inject(HeroService);
  hero: Hero | null = null;

  ngOnInit() {
    // Automatically unsubscribes when component is destroyed
    this.route.params.pipe(
      takeUntilDestroyed()
    ).subscribe(params => {
      this.loadHero(+params['id']);
    });
  }

  private loadHero(id: number) {
    // HTTP requests complete on their own — no takeUntilDestroyed needed
    this.heroService.getHero(id).subscribe(hero => this.hero = hero);
  }
}
```

### 2. `AsyncPipe` — Zero subscription management

The template handles subscribe and unsubscribe automatically:

```typescript
@Component({
  selector: 'app-hero-list',
  template: `
    <div *ngFor="let hero of heroes$ | async">{{ hero.name }}</div>
    <div>Selected ID: {{ selectedHeroId$ | async }}</div>
  `
})
export class HeroListComponent {
  private heroService = inject(HeroService);
  private route = inject(ActivatedRoute);

  heroes$ = this.heroService.getHeroes();
  selectedHeroId$ = this.route.params.pipe(map(p => p['id']));
}
```

### 3. `DestroyRef` — For imperative cleanup

When you need to run additional teardown logic alongside unsubscription:

```typescript
import { DestroyRef, inject } from '@angular/core';

export class ComplexComponent implements OnInit {
  private destroyRef = inject(DestroyRef);

  ngOnInit() {
    const sub = this.someObservable$.subscribe(data => { /* ... */ });

    this.destroyRef.onDestroy(() => {
      sub.unsubscribe();
      // additional cleanup here
    });
  }
}
```

---

## Legacy Pattern (Angular < 16): `Subject` + `takeUntil`

Still widely seen in older codebases:

```typescript
export class LegacyComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();

  ngOnInit() {
    this.route.params.pipe(takeUntil(this.destroy$)).subscribe(params => { /* ... */ });
    this.formControl.valueChanges.pipe(takeUntil(this.destroy$)).subscribe(value => { /* ... */ });
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
```

---

## Quick Reference by Subscription Type

| Observable | Leaks? | Pattern |
|---|---|---|
| `HttpClient` request | No — completes automatically | Plain `.subscribe()` is fine |
| `ActivatedRoute.params` | **Yes** | `takeUntilDestroyed()` or `AsyncPipe` |
| `FormControl.valueChanges` | **Yes** | `takeUntilDestroyed()` |
| `interval()` / `timer()` | **Yes** | `takeUntilDestroyed()` |
| NgRx store selectors | **Yes** | `AsyncPipe` (preferred) or `takeUntilDestroyed()` |
| `take(1)` / `first()` | No — self-terminates | Plain `.subscribe()` is fine |

---

## Best Practices Summary

1. **Angular 16+**: Use `takeUntilDestroyed()` — no `ngOnDestroy` boilerplate required.
2. **Prefer `AsyncPipe`** in templates whenever possible — zero manual management.
3. **Don't unsubscribe from HTTP requests** — they complete on their own.
4. **Always unsubscribe** from route params, form controls, subjects, and timers.
5. **Legacy Angular**: Use `Subject` + `takeUntil` and call `destroy$.next()` in `ngOnDestroy`.