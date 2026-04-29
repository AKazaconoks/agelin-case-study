<!-- after / angular-expert / so-33520043-detect-route-change / run 1 -->

**Duration**: 44.6s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the idiomatic Angular answer:

---

## Detecting Route Changes in `AppComponent`

### The Router Events API

Inject `Router` and subscribe to `router.events`. Filter for `NavigationEnd` — not `NavigationStart` — because `NavigationEnd` fires *after* guards have run and the route actually changed. Listening at `NavigationStart` means you might redirect even when a guard would have already blocked the navigation.

```typescript
// app/app.component.ts
import { Component, inject, OnInit, DestroyRef } from '@angular/core';
import { Router, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs/operators';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthService } from './auth/auth.service';

@Component({
  selector: 'app-root',
  standalone: true,
  template: `<router-outlet></router-outlet>`,
})
export class AppComponent implements OnInit {
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  ngOnInit() {
    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((event: NavigationEnd) => {
        this.checkAuthAfterNavigation(event.url);
      });
  }

  private checkAuthAfterNavigation(url: string) {
    if (!this.authService.isLoggedIn() && !this.isPublicRoute(url)) {
      this.router.navigate(['/login']);
    }
  }

  private isPublicRoute(url: string): boolean {
    const publicRoutes = ['/login', '/register', '/forgot-password'];
    return publicRoutes.some(route => url.startsWith(route));
  }
}
```

### Why each piece?

| Piece | Why |
|---|---|
| `filter((e): e is NavigationEnd => e instanceof NavigationEnd)` | Type-narrows the stream so TypeScript knows the subscribe callback receives `NavigationEnd`, not the generic `Event` union |
| `takeUntilDestroyed(this.destroyRef)` | Auto-unsubscribes when the component is destroyed — no `ngOnDestroy` boilerplate needed (Angular 16+) |
| `NavigationEnd` not `NavigationStart` | Guards run between Start and End; End guarantees the route actually committed |

### Auth token check service

```typescript
@Injectable({ providedIn: 'root' })
export class AuthService {
  isLoggedIn(): boolean {
    const token = localStorage.getItem('authToken');
    return token != null && !this.isTokenExpired(token);
  }

  private isTokenExpired(token: string): boolean {
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      return payload.exp * 1000 < Date.now();
    } catch {
      return true;
    }
  }
}
```

### Pre-Angular 16 fallback (no `takeUntilDestroyed`)

```typescript
export class AppComponent implements OnInit, OnDestroy {
  private readonly destroy$ = new Subject<void>();

  ngOnInit() {
    this.router.events
      .pipe(
        filter((e): e is NavigationEnd => e instanceof NavigationEnd),
        takeUntil(this.destroy$)
      )
      .subscribe(event => this.checkAuthAfterNavigation(event.url));
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
```

### A note on architecture

Subscribing to navigation events in `AppComponent` is fine for **global side effects** (analytics, scroll reset, toast notifications). For **auth redirects specifically**, the idiomatic Angular approach is a `CanActivateFn` guard applied to your routes — that way the redirect happens *before* the component tree renders and you get route-level granularity for free. The component-level pattern shown above works but is a second check on top of, not a replacement for, a proper guard.