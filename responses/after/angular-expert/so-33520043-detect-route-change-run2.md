<!-- after / angular-expert / so-33520043-detect-route-change / run 2 -->

**Duration**: 41.4s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the full answer from the Angular expert:

---

## Detecting Route Changes in `AppComponent` (Modern Angular)

### Modern approach — Angular 16+ (`takeUntilDestroyed`)

```typescript
// app.component.ts
import { Component, DestroyRef, inject } from '@angular/core';
import { Router, NavigationEnd } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs/operators';

@Component({
  selector: 'app-root',
  standalone: true,
  template: `<router-outlet></router-outlet>`,
})
export class AppComponent {
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly authService = inject(AuthService);

  constructor() {
    this.router.events
      .pipe(
        // Type guard: only NavigationEnd events pass, and TypeScript narrows the type
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        // Auto-unsubscribes when this component is destroyed — no manual cleanup needed
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((event: NavigationEnd) => {
        this.checkAuthAndRedirect(event.url);
      });
  }

  private checkAuthAndRedirect(currentUrl: string): void {
    const token = this.authService.getToken();
    const isLoggedIn = token && !this.authService.isTokenExpired(token);

    if (!isLoggedIn && !this.isPublicRoute(currentUrl)) {
      this.router.navigate(['/login']);
    }
  }

  private isPublicRoute(url: string): boolean {
    const publicRoutes = ['/login', '/register', '/forgot-password'];
    return publicRoutes.some(route => url.startsWith(route));
  }
}
```

### Legacy approach — Angular < 16 (`ngOnDestroy` + `Subject`)

```typescript
import { Component, OnDestroy } from '@angular/core';
import { Router, NavigationEnd } from '@angular/router';
import { Subject } from 'rxjs';
import { filter, takeUntil } from 'rxjs/operators';

export class AppComponent implements OnDestroy {
  private readonly router = inject(Router);
  private readonly destroy$ = new Subject<void>();

  constructor() {
    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntil(this.destroy$)
      )
      .subscribe((event: NavigationEnd) => {
        this.checkAuthAndRedirect(event.url);
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
```

---

### Key points

| Concern | Answer |
|---|---|
| **Which event?** | `NavigationEnd` fires after a navigation completes successfully |
| **Type narrowing** | `filter((e): e is NavigationEnd => e instanceof NavigationEnd)` narrows the type in the callback |
| **Leak prevention (modern)** | `takeUntilDestroyed(this.destroyRef)` — auto-unsubscribes on destroy |
| **Leak prevention (legacy)** | `takeUntil(this.destroy$)` + `ngOnDestroy` calling `destroy$.next()` |

---

### Architectural note

For **pure auth redirects**, a `CanActivateFn` guard is the better tool — it runs *before* the route activates, so no component mounts at all if auth fails:

```typescript
// auth.guard.ts
export const authGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  return authService.isLoggedIn()
    ? true
    : router.createUrlTree(['/login']);
};
```

Use the `AppComponent` subscription pattern for **cross-cutting concerns** that need to react *after* navigation — analytics, page-title updates, scroll resets, or updating global UI state. For login redirects specifically, prefer the guard.