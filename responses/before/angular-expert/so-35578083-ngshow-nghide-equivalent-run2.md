<!-- before / angular-expert / so-35578083-ngshow-nghide-equivalent / run 2 -->

**Duration**: 62.9s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 62.91s > 45s

---
Here is the Angular expert's comprehensive answer:

---

# Conditional Element Visibility in Angular 2+

There are four main approaches, each with distinct trade-offs.

---

## 1. `*ngIf` — Removes/Adds from the DOM

```html
<!-- Basic -->
<div *ngIf="myVar">stuff</div>

<!-- With else -->
<div *ngIf="myVar; else elseBlock">Content when true</div>
<ng-template #elseBlock>Content when false</ng-template>

<!-- With async pipe -->
<div *ngIf="user$ | async as user">Hello {{ user.name }}</div>
```

The element is **destroyed and recreated** each time. Lifecycle hooks (`ngOnInit`, `ngOnDestroy`) fire on every toggle.

---

## 2. `[hidden]` — Toggles `display: none` via HTML attribute

```html
<div [hidden]="!myVar">stuff</div>
```

The element **stays in the DOM** but is visually hidden. Equivalent to the old `ng-show`.

---

## 3. CSS Class Binding

```html
<!-- Single class toggle -->
<div [class.hidden]="!myVar">stuff</div>

<!-- Multiple classes -->
<div [ngClass]="{ 'hidden': !myVar, 'error': hasError }">stuff</div>
```

Requires a `.hidden { display: none; }` rule in your styles.

---

## 4. Style Binding

```html
<div [style.display]="myVar ? 'block' : 'none'">stuff</div>
<div [style.visibility]="myVar ? 'visible' : 'hidden'">stuff</div>
```

`visibility: hidden` hides the element **but preserves its layout space** — useful when you don't want surrounding content to shift.

---

## Key Trade-offs

| Approach | DOM | Lifecycle hooks | Form state | Best for |
|---|---|---|---|---|
| `*ngIf` | Removed | Fire on toggle | **Lost** | Heavy/secure components |
| `[hidden]` | Kept | Always active | **Preserved** | Frequent toggling, forms |
| CSS class | Kept | Always active | **Preserved** | Custom styling, animations |
| `[style.display]` | Kept | Always active | **Preserved** | Inline dynamic styling |

---

## When to Use `*ngIf` (DOM removal)

- **Heavy components** (charts, data tables) — don't waste memory keeping them alive
- **Security-sensitive content** — admin panels, private data shouldn't exist in the DOM
- **Components with side effects** — subscriptions, timers that should stop when hidden
- **One-time initialization** that's expensive to repeat isn't a concern here, but lazy loading is

```html
<app-heavy-chart *ngIf="showChart"></app-heavy-chart>

<div *ngIf="user.isAdmin">
  <app-admin-panel></app-admin-panel>
</div>
```

## When to Use `[hidden]` or CSS (visual hiding only)

- **Forms** — preserving `ngModel` / reactive form state across toggles
- **Frequent toggling** — avoids repeated DOM creation/teardown cost
- **Animations** — CSS transitions work on elements that exist in the DOM; `*ngIf` requires `@angular/animations` to animate `:enter`/`:leave`
- **Layout stability** — use `visibility: hidden` if the hidden element must still occupy space

```html
<!-- Preserves form input state when toggled -->
<input [hidden]="!showAdvanced" [(ngModel)]="advancedValue" name="advanced">
```

---

## Accessibility Note

When visually hiding elements, set `aria-hidden` appropriately so screen readers are not confused:

```html
<div [hidden]="!myVar" [attr.aria-hidden]="!myVar">Content</div>
```

---

**Bottom line:** Prefer `*ngIf` by default for correctness and performance. Switch to `[hidden]` when you need to preserve DOM state (forms, animations, frequent toggles) or when the cost of destroying and recreating the element outweighs the cost of keeping it in memory.