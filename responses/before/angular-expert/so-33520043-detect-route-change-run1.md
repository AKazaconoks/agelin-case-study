<!-- before / angular-expert / so-33520043-detect-route-change / run 1 -->

**Duration**: 43.5s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the complete idiomatic Angular answer:

---

## Detecting Route Changes in AppComponent

### Full Working Example

```typescript
import { Component, inject } from '@angular/core';
import { Router, NavigationEnd } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs/operators';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css']
})
export class AppComponent {
  private router = inject(Router);

  constructor() {
    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed()
      )
      .subscribe((event: NavigationEnd) => {
        this.checkAuthenticationStatus(event.url);
      });
  }

  private checkAuthenticationStatus(url: string): void {
    const userToken = localStorage.getItem('userToken');
    const publicRoutes = ['/login', '/register'];

    if (!userToken && !publicRoutes.some(r => url.startsWith(r))) {
      this.router.navigate(['/login']);
    }
  }
}
```

---

### 1. Subscribing to Router Events

Inject `Router` and subscribe to `router.events`. This observable emits many event types throughout the navigation lifecycle (`NavigationStart`, `RoutesRecognized`, `NavigationEnd`, `NavigationCancel`, `NavigationError`, etc.).

### 2. Filtering for the Event You Care About

Use the RxJS `filter` operator with an `instanceof` type guard to narrow down to `NavigationEnd` — the event that fires when a navigation **completes successfully**:

```typescript
filter((event): event is NavigationEnd => event instanceof NavigationEnd)
```

The `(event): event is NavigationEnd` syntax is a TypeScript type predicate, so after the filter the stream is typed as `NavigationEnd` and you get full type safety on `.url`, `.urlAfterRedirects`, etc.

### 3. Preventing Subscription Leaks

The modern best practice (Angular 16+) is `takeUntilDestroyed()` from `@angular/core/rxjs-interop`. When called inside the constructor (or in an injection context), it captures the component's `DestroyRef` automatically and completes the subscription the moment the component is destroyed — no `ngOnDestroy`, no stored `Subscription` variable needed.

```typescript
// Old pattern — avoid
private destroy$ = new Subject<void>();
ngOnDestroy() { this.destroy$.next(); this.destroy$.complete(); }

// Modern pattern — prefer
takeUntilDestroyed()   // called inside constructor or injection context
```

If you must call it outside the constructor, pass a `DestroyRef` explicitly:

```typescript
private destroyRef = inject(DestroyRef);
// ...later
takeUntilDestroyed(this.destroyRef)
```

---

### 4. Consider a Route Guard Instead

For auth checks specifically, `CanActivateFn` is the idiomatic Angular solution. It prevents the route from activating in the first place rather than reacting after the fact:

```typescript
// auth.guard.ts
export const authGuard: CanActivateFn = (route, state) => {
  const router = inject(Router);
  const token = localStorage.getItem('userToken');
  if (token) return true;
  router.navigate(['/login'], { queryParams: { returnUrl: state.url } });
  return false;
};

// routes
{ path: 'dashboard', component: DashboardComponent, canActivate: [authGuard] }
```

**Rule of thumb:**
- `router.events` in `AppComponent` → global side-effects on every navigation (progress bars, analytics, scroll restoration)
- `CanActivateFn` guard → authentication / authorization (keeps auth logic out of components and runs before the route loads)