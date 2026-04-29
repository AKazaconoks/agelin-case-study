<!-- after / angular-expert / so-33520043-detect-route-change / run 3 -->

**Duration**: 73.9s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 73.88s > 45s

---
Here is the complete, idiomatic Angular answer:

---

## Detecting Route Changes in `AppComponent` for Auth Checks

### The Router Events API

Angular's `Router` exposes an `events` Observable that fires throughout the navigation lifecycle. The events you'll most commonly care about:

| Event | When it fires |
|---|---|
| `NavigationStart` | Navigation initiated |
| `NavigationEnd` | Navigation completed successfully |
| `NavigationCancel` | Cancelled (e.g., by a guard) |
| `NavigationError` | Navigation failed |

For auth checks, filter for **`NavigationEnd`** — it fires after the route has been confirmed and rendered.

---

### Modern approach — `takeUntilDestroyed()` (Angular 16+, recommended)

```typescript
import { Component, inject, OnInit } from '@angular/core';
import { Router, NavigationEnd, Event as RouterEvent } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs/operators';
import { AuthService } from './auth/auth.service';

@Component({
  selector: 'app-root',
  standalone: true,
  template: `<router-outlet></router-outlet>`,
})
export class AppComponent implements OnInit {
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);

  ngOnInit(): void {
    this.router.events
      .pipe(
        // Narrow the type to NavigationEnd only
        filter((event: RouterEvent): event is NavigationEnd =>
          event instanceof NavigationEnd
        ),
        // Automatically unsubscribes when the component is destroyed — no manual cleanup needed
        takeUntilDestroyed()
      )
      .subscribe((event: NavigationEnd) => {
        this.checkAuthAndRedirect(event.url);
      });
  }

  private checkAuthAndRedirect(currentUrl: string): void {
    const publicRoutes = ['/login', '/register'];
    if (publicRoutes.includes(currentUrl)) return; // avoid redirect loops

    if (!this.authService.isLoggedIn()) {
      this.router.navigate(['/login'], {
        queryParams: { returnUrl: currentUrl } // preserve intended destination
      });
    }
  }
}
```

`takeUntilDestroyed()` ties the subscription lifetime to the component's `DestroyRef` — zero boilerplate, zero leaks.

---

### Classic approach — `ngOnDestroy` + manual `unsubscribe` (Angular 14 and below)

```typescript
import { Component, inject, OnInit, OnDestroy } from '@angular/core';
import { Router, NavigationEnd, Event as RouterEvent } from '@angular/router';
import { Subscription } from 'rxjs';
import { filter } from 'rxjs/operators';
import { AuthService } from './auth/auth.service';

@Component({ selector: 'app-root', standalone: true, template: `<router-outlet></router-outlet>` })
export class AppComponent implements OnInit, OnDestroy {
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);
  private routerSub?: Subscription; // hold a reference to unsubscribe later

  ngOnInit(): void {
    this.routerSub = this.router.events
      .pipe(filter((e: RouterEvent): e is NavigationEnd => e instanceof NavigationEnd))
      .subscribe((event: NavigationEnd) => this.checkAuthAndRedirect(event.url));
  }

  ngOnDestroy(): void {
    this.routerSub?.unsubscribe(); // prevent memory leak
  }

  private checkAuthAndRedirect(url: string): void { /* same as above */ }
}
```

---

### The idiomatic alternative: Route Guards (preferred for auth)

Subscribing in `AppComponent` works, but it fires **after** the component has already loaded. A **functional guard** (`CanActivateFn`) blocks the route entirely before it renders — which is the idiomatic Angular pattern for auth protection:

```typescript
// app/guards/auth.guard.ts
import { inject } from '@angular/core';
import { Router, type CanActivateFn } from '@angular/router';
import { AuthService } from '../auth/auth.service';

export const authGuard: CanActivateFn = (route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (auth.isLoggedIn()) return true;

  // Returns a UrlTree — cleaner than calling router.navigate()
  return router.createUrlTree(['/login'], {
    queryParams: { returnUrl: state.url }
  });
};
```

```typescript
// app/app.routes.ts
export const routes: Routes = [
  { path: 'login', loadComponent: () => import('./auth/login.component').then(c => c.LoginComponent) },
  {
    path: 'dashboard',
    loadComponent: () => import('./dashboard/dashboard.component').then(c => c.DashboardComponent),
    canActivate: [authGuard] // guard runs before the component loads
  },
];
```

---

### When to use which

| Approach | Use when |
|---|---|
| **Route Guard** | Auth checks, permission gates — the canonical Angular pattern |
| **AppComponent subscription** | Global analytics/logging, actions that must fire *after* every completed navigation |

For your use case (checking a token and redirecting unauthenticated users), **the route guard is the right tool**. The `AppComponent` subscription is the right tool when you need to react to navigation globally *after* it completes (e.g., page-view tracking).