<!-- before / angular-expert / so-33520043-detect-route-change / run 3 -->

**Duration**: 59.7s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 59.74s > 45s

---
Here's the full answer from the Angular expert:

---

# Detecting Route Changes in Angular: A Complete Guide

## 1. Understanding Router Events

Angular's Router emits several events during navigation. The key ones are:

- **`NavigationStart`** — Navigation begins
- **`NavigationEnd`** — Navigation completes successfully
- **`NavigationCancel`** — Navigation is cancelled
- **`NavigationError`** — Navigation fails

For auth checks, you typically want **`NavigationEnd`** because it fires only when navigation actually completes, the route is fully resolved, and you have access to the final URL.

---

## 2. Basic Subscription Setup

```typescript
import { Component, inject, OnDestroy } from '@angular/core';
import { Router, NavigationEnd } from '@angular/router';
import { Subscription } from 'rxjs';
import { filter } from 'rxjs/operators';

@Component({
  selector: 'app-root',
  standalone: true,
  template: `<router-outlet></router-outlet>`
})
export class AppComponent implements OnDestroy {
  private router = inject(Router);
  private routerSubscription?: Subscription;

  ngOnInit() {
    this.routerSubscription = this.router.events
      .pipe(filter(event => event instanceof NavigationEnd))
      .subscribe((event: NavigationEnd) => {
        this.checkAuthAndRedirect(event.url);
      });
  }

  ngOnDestroy() {
    this.routerSubscription?.unsubscribe();
  }

  private checkAuthAndRedirect(url: string) {
    const isLoggedIn = !!localStorage.getItem('userToken');
    const publicRoutes = ['/login', '/register', '/'];
    if (!isLoggedIn && !publicRoutes.some(r => url.startsWith(r))) {
      this.router.navigate(['/login']);
    }
  }
}
```

---

## 3. Filtering — Two Approaches

**Inline `instanceof`** (most common):
```typescript
filter(event => event instanceof NavigationEnd)
```

**Named type guard** (more explicit, fully narrows the type):
```typescript
const isNavigationEnd = (event: any): event is NavigationEnd =>
  event instanceof NavigationEnd;

this.router.events.pipe(filter(isNavigationEnd)).subscribe(event => {
  // event is NavigationEnd here
});
```

---

## 4. Avoiding Subscription Leaks

### Pattern A — Classic `ngOnDestroy` (all Angular versions)

```typescript
// Group multiple subscriptions under one object
private subscriptions = new Subscription();

ngOnInit() {
  this.subscriptions.add(
    this.router.events
      .pipe(filter(event => event instanceof NavigationEnd))
      .subscribe((event: NavigationEnd) => { /* ... */ })
  );
}

ngOnDestroy() {
  this.subscriptions.unsubscribe(); // cleans up everything at once
}
```

### Pattern B — `takeUntilDestroyed` (Angular 16+, recommended)

```typescript
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

export class AppComponent {
  private router = inject(Router);

  constructor() {
    // Must be called inside an injection context (constructor or field initializer)
    this.router.events
      .pipe(
        filter(event => event instanceof NavigationEnd),
        takeUntilDestroyed()   // auto-unsubscribes on destroy — no ngOnDestroy needed
      )
      .subscribe((event: NavigationEnd) => {
        this.checkAuthAndRedirect(event.url);
      });
  }
}
```

If you need to set it up outside the constructor, inject `DestroyRef` and pass it explicitly:

```typescript
private destroyRef = inject(DestroyRef);

ngOnInit() {
  this.router.events
    .pipe(
      filter(event => event instanceof NavigationEnd),
      takeUntilDestroyed(this.destroyRef)
    )
    .subscribe(/* ... */);
}
```

---

## 5. Where Auth Logic Really Belongs — Guards

Doing auth checks in `AppComponent` works, but Angular's idiomatic solution is a **functional guard** (Angular 15+):

```typescript
// auth.guard.ts
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

export const authGuard: CanActivateFn = (route, state) => {
  const auth   = inject(AuthService);
  const router = inject(Router);

  if (auth.isAuthenticated()) return true;

  router.navigate(['/login'], { queryParams: { returnUrl: state.url } });
  return false;
};
```

```typescript
// app.routes.ts
export const routes: Routes = [
  { path: 'login', loadComponent: () => import('./login/login.component') },
  {
    path: 'dashboard',
    loadComponent: () => import('./dashboard/dashboard.component'),
    canActivate: [authGuard]   // applied per-route
  },
];
```

Guards are testable, reusable, and prevent protected components from ever mounting — a component-level subscription runs *after* the component is already rendered.

---

## Summary

| Concern | Recommendation |
|---|---|
| Event to listen to | `NavigationEnd` |
| How to filter | `filter(e => e instanceof NavigationEnd)` |
| Leak prevention (pre-16) | `Subscription` + `ngOnDestroy` |
| Leak prevention (16+) | `takeUntilDestroyed()` in constructor |
| Auth enforcement | `CanActivateFn` guard, not component subscription |