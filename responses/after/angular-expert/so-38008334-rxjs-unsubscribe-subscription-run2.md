<!-- after / angular-expert / so-38008334-rxjs-unsubscribe-subscription / run 2 -->

**Duration**: 89.0s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 88.97s > 60s

---
## Angular Subscription Management: A Complete Guide

Subscription management is one of the most common sources of memory leaks in Angular applications. The key is understanding which observables complete automatically versus which run indefinitely.

---

## 1. Observables That Complete Automatically (No Cleanup Needed)

These observables complete on their own and **do not require manual unsubscription**:

```ts
import { Component, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { take, first } from 'rxjs/operators';
import { timer } from 'rxjs';

@Component({ selector: 'app-example', standalone: true, template: '' })
export class AutoCompleteComponent {
  private readonly http = inject(HttpClient);

  ngOnInit() {
    // ✅ HTTP calls complete automatically after response
    this.http.get<any[]>('/api/heroes').subscribe({
      next: heroes => console.log(heroes),
    });

    // ✅ take(n) and first() complete after n emissions
    timer(0, 1000).pipe(take(3)).subscribe(v => console.log(v));
    timer(0, 1000).pipe(first()).subscribe(v => console.log(v));
  }
}
```

**Rule:** If an observable has a finite, predictable end (HTTP requests, `take`, `first`, `timer` with count), it completes automatically.

---

## 2. Observables That Never Complete (WILL Leak)

These run indefinitely and **must be cleaned up**:

```ts
// ❌ All of these leak without cleanup:
this.route.params.subscribe(...)       // Router params — never complete
this.route.queryParams.subscribe(...)  // Query params — never complete
this.router.events.subscribe(...)      // Router events — never complete
this.store.select('feature').subscribe(...) // NgRx/store selectors
interval(1000).subscribe(...)          // Interval — never completes
fromEvent(window, 'resize').subscribe(...) // DOM events — never complete
someSubject$.subscribe(...)            // Subjects — complete only when explicitly done
```

---

## 3. Cleanup Patterns

### Pattern 1: `async` Pipe — Preferred for Templates

The `async` pipe auto-subscribes and auto-unsubscribes on component destroy:

```ts
@Component({
  standalone: true,
  imports: [CommonModule],
  template: `
    <!-- ✅ async pipe manages the full subscription lifecycle -->
    @if (heroId$ | async; as heroId) {
      <div>Hero ID: {{ heroId }}</div>
    }
    @for (hero of heroes$ | async; track hero.id) {
      <div>{{ hero.name }}</div>
    }
  `
})
export class AsyncPipeComponent {
  private readonly route = inject(ActivatedRoute);

  readonly heroId$ = this.route.params.pipe(map(p => p['id']));
  readonly heroes$ = inject(HeroService).getHeroes();
}
```

### Pattern 2: `takeUntilDestroyed()` — Angular 16+, Modern Recommended

The cleanest way to handle subscriptions inside component logic:

```ts
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

@Component({ standalone: true, template: '' })
export class HeroDetailComponent {
  private readonly route = inject(ActivatedRoute);

  ngOnInit() {
    // ✅ Automatically unsubscribes when the component is destroyed
    this.route.params
      .pipe(takeUntilDestroyed())
      .subscribe(params => this.loadHero(params['id']));

    interval(1000)
      .pipe(
        map(tick => tick * 2),
        takeUntilDestroyed()   // ← no ngOnDestroy needed
      )
      .subscribe(v => console.log(v));
  }
}
```

### Pattern 3: `DestroyRef` — Angular 16+, for Deferred Setup

When you need to subscribe outside the injection context (e.g. in a `setTimeout`):

```ts
@Component({ standalone: true, template: '' })
export class DestroyRefComponent {
  private readonly destroyRef = inject(DestroyRef);

  ngOnInit() {
    setTimeout(() => {
      interval(1000)
        .pipe(takeUntilDestroyed(this.destroyRef)) // ← pass ref explicitly
        .subscribe(tick => console.log(tick));
    }, 2000);

    // ✅ Or register arbitrary cleanup
    this.destroyRef.onDestroy(() => cleanupSomething());
  }
}
```

### Pattern 4: `Subject` + `takeUntil` — Pre-v16 Standard

```ts
@Component({ standalone: true, template: '' })
export class ClassicComponent implements OnDestroy {
  private readonly destroy$ = new Subject<void>();

  ngOnInit() {
    this.route.params
      .pipe(takeUntil(this.destroy$))
      .subscribe(params => this.loadHero(params['id']));

    interval(1000)
      .pipe(takeUntil(this.destroy$))
      .subscribe(tick => console.log(tick));
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
```

### Pattern 5: Subscription Collection — Many Imperative Subscriptions

```ts
@Component({ standalone: true, template: '' })
export class CollectionComponent implements OnDestroy {
  private subs = new Subscription();

  ngOnInit() {
    this.subs.add(interval(1000).subscribe(tick => console.log(tick)));
    this.subs.add(fromEvent(window, 'resize').subscribe(() => this.onResize()));
  }

  ngOnDestroy() {
    this.subs.unsubscribe(); // ← single call clears everything
  }
}
```

---

## 4. Modern Signal-Based Alternative (Angular 17+)

`toSignal()` converts an observable to a signal and handles the subscription lifetime automatically:

```ts
@Component({
  standalone: true,
  template: `<div>Hero ID: {{ heroId() }}</div>`
})
export class SignalComponent {
  private readonly route = inject(ActivatedRoute);

  // ✅ toSignal subscribes & unsubscribes automatically
  readonly heroId = toSignal(
    this.route.params.pipe(map(p => p['id'])),
    { initialValue: null }
  );
}
```

---

## 5. Decision Tree

| Situation | Best Pattern |
|---|---|
| Template data binding | `async` pipe |
| Angular 16+, in-component logic | `takeUntilDestroyed()` |
| Subscription outside injection context | `DestroyRef` + `takeUntilDestroyed(destroyRef)` |
| Angular < 16 | `Subject` + `takeUntil` |
| HTTP / `take(1)` / `first()` | No cleanup needed |
| Many imperative subscriptions | `Subscription` collection |
| Reactive template state, Angular 17+ | `toSignal()` |

The `async` pipe and `takeUntilDestroyed()` cover 90% of subscription management in modern Angular, eliminating boilerplate while preventing memory leaks.