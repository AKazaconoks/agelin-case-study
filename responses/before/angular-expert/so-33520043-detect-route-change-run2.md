<!-- before / angular-expert / so-33520043-detect-route-change / run 2 -->

**Duration**: 51.0s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 51.04s > 45s

---
Here's the idiomatic Angular answer:

---

## Detecting Route Changes in AppComponent

### The Router API

Inject `Router` and subscribe to `Router.events`. Filter for `NavigationEnd` (fires after a successful navigation completes):

```typescript
import { Component, inject } from '@angular/core';
import { Router, NavigationEnd, RouterOutlet } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs/operators';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet],
  template: `<router-outlet />`
})
export class AppComponent {
  private router = inject(Router);
  private authService = inject(AuthService);

  constructor() {
    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed()   // Angular 16+ — auto-unsubscribes on destroy
      )
      .subscribe(event => this.checkAuth(event.url));
  }

  private checkAuth(url: string): void {
    const publicRoutes = ['/login', '/register'];
    if (publicRoutes.some(r => url.startsWith(r))) return;

    if (!this.authService.isAuthenticated()) {
      this.router.navigate(['/login'], {
        queryParams: { returnUrl: url },
        replaceUrl: true
      });
    }
  }
}
```

### Key points

**Filtering the right event** — the type guard `(event): event is NavigationEnd => event instanceof NavigationEnd` both narrows the stream to `NavigationEnd` events *and* gives TypeScript full type safety on the emitted value.

**Avoiding leaks** — `takeUntilDestroyed()` (from `@angular/core/rxjs-interop`, Angular 16+) automatically completes the subscription when the component's `DestroyRef` is triggered. For older Angular, the equivalent is:

```typescript
// Legacy pattern (Angular < 16)
private destroy$ = new Subject<void>();

ngOnInit() {
  this.router.events.pipe(
    filter((e): e is NavigationEnd => e instanceof NavigationEnd),
    takeUntil(this.destroy$)
  ).subscribe(/* ... */);
}

ngOnDestroy() { this.destroy$.next(); this.destroy$.complete(); }
```

### Prefer a Route Guard for auth

Doing auth in `AppComponent` works but has a downside: the component renders before the redirect fires, wasting a render cycle. A functional `CanActivateFn` guard prevents the route from activating at all:

```typescript
// auth.guard.ts
export const authGuard: CanActivateFn = (route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (auth.isAuthenticated()) return true;

  return router.createUrlTree(['/login'], {
    queryParams: { returnUrl: state.url }
  });
};

// routes.ts
{ path: 'dashboard', component: DashboardComponent, canActivate: [authGuard] }
```

**Use `AppComponent` route subscriptions** for cross-cutting concerns like analytics, breadcrumbs, or UI state that lives *outside* the routed area. **Use guards** for access control — they're more performant and composable.