<!-- before / angular-expert / so-38008334-rxjs-unsubscribe-subscription / run 3 -->

**Duration**: 78.3s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 78.25s > 60s

---
# Angular Subscription Management: A Comprehensive Guide

This is one of the most important questions for Angular developers. The confusion stems from the fundamental difference between **finite** and **infinite** observables, and Angular's documentation showing different patterns without clearly explaining when each applies.

---

## The Root Cause: Finite vs. Infinite Observables

The key distinction is whether an observable **completes naturally**:

- **Finite observables** complete on their own → no memory leak → unsubscribe is optional
- **Infinite observables** never complete → memory leak → unsubscribe is mandatory

When an observable completes, it automatically cleans up its subscription. When it doesn't complete, the subscription holds references that prevent garbage collection.

---

## Categorization: Which Angular Observables Are Safe?

### Safe to Ignore (Auto-completing)
```typescript
// HttpClient - completes after response
this.http.get('/api/data').subscribe(data => this.data = data);
```

### Must Unsubscribe (Never completing)
```typescript
// Route parameters - active for component lifetime
this.route.params.subscribe(params => { /* ... */ });

// Router events - global event stream
this.router.events.subscribe(event => { /* ... */ });

// Reactive forms
this.form.valueChanges.subscribe(value => { /* ... */ });

// Custom services with BehaviorSubject/Subject
this.userService.currentUser$.subscribe(user => { /* ... */ });

// Interval/timer observables
interval(1000).subscribe(tick => { /* ... */ });
```

---

## Modern Angular (v16+): `takeUntilDestroyed` — Recommended Default

```typescript
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Component, inject, OnInit, DestroyRef } from '@angular/core';

@Component({/* ... */})
export class MyComponent implements OnInit {
  private destroyRef = inject(DestroyRef);

  ngOnInit() {
    this.route.params
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(params => { /* ... */ });

    this.userService.currentUser$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(user => this.user = user);
  }
}
```

When called inside an injection context (constructor, field initializer), you can omit `DestroyRef` entirely:

```typescript
@Component({/* ... */})
export class MyComponent {
  user$ = this.userService.currentUser$
    .pipe(takeUntilDestroyed()); // DestroyRef inferred automatically
}
```

---

## Pre-v16: Subject + `takeUntil`

```typescript
@Component({/* ... */})
export class MyComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();

  ngOnInit() {
    this.route.params
      .pipe(takeUntil(this.destroy$))
      .subscribe(params => { /* ... */ });
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
```

---

## AsyncPipe: The Declarative Approach (Preferred for Templates)

Handles subscription lifecycle automatically — zero boilerplate:

```typescript
@Component({
  template: `
    <div *ngIf="user$ | async as user">Welcome, {{ user.name }}!</div>
    <div *ngFor="let item of items$ | async">{{ item.title }}</div>
  `
})
export class MyComponent {
  user$ = this.userService.currentUser$;
  items$ = this.route.params.pipe(
    switchMap(params => this.itemService.getItems(params.category))
  );
}
```

---

## Composite Subscription (Simple Cases)

```typescript
@Component({/* ... */})
export class MyComponent implements OnInit, OnDestroy {
  private subscriptions = new Subscription();

  ngOnInit() {
    this.subscriptions.add(
      this.route.params.subscribe(params => { /* ... */ })
    );
  }

  ngOnDestroy() {
    this.subscriptions.unsubscribe();
  }
}
```

---

## When to Use Each Pattern

| Pattern | Use When |
|---|---|
| `takeUntilDestroyed` | Angular 16+, imperative subscriptions — **new default** |
| `Subject` + `takeUntil` | Pre-v16, or cross-version compatibility |
| `AsyncPipe` | Template-driven, display-oriented data — always prefer this |
| Composite `Subscription` | Simple components with few subscriptions |

---

## Common Mistakes

**Don't nest `.subscribe()` — use `switchMap` instead:**
```typescript
// WRONG - inner subscription is unmanaged
this.route.params
  .pipe(takeUntilDestroyed(this.destroyRef))
  .subscribe(params => {
    this.http.get(`/api/${params.id}`).subscribe(data => this.data = data);
  });

// CORRECT
this.route.params
  .pipe(
    switchMap(params => this.http.get(`/api/${params.id}`)),
    takeUntilDestroyed(this.destroyRef)
  )
  .subscribe(data => this.data = data);
```

**Don't manually unsubscribe from `HttpClient`** — it completes automatically.

**Don't mix patterns** in the same component — pick one and be consistent.

---

## Summary

- `HttpClient` = safe to ignore (finite, auto-completes)
- `ActivatedRoute.params`, `Router.events`, `FormControl.valueChanges`, custom `Subject`/`BehaviorSubject` streams = **must unsubscribe**
- **Angular 16+**: use `takeUntilDestroyed` by default for imperative code; `AsyncPipe` for templates
- **Pre-v16**: use `Subject` + `takeUntil`

When in doubt, unsubscribing is always safer than leaking — but understanding finite vs. infinite is what lets you write clean, minimal code.