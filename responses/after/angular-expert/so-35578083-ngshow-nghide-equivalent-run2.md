<!-- after / angular-expert / so-35578083-ngshow-nghide-equivalent / run 2 -->

**Duration**: 46.5s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 46.53s > 45s

---
## Showing/Hiding Elements in Angular 2+: A Complete Guide

Angular provides several approaches for conditionally showing/hiding elements, each with different behavior and use cases.

---

## 1. `*ngIf` — Conditional DOM Rendering (Recommended)

**Removes/adds elements from the DOM entirely:**

```html
<!-- Element is completely removed when condition is false -->
<div *ngIf="myVar">This content is conditionally rendered</div>

<!-- With else clause -->
<div *ngIf="myVar; else elseTemplate">Show when true</div>
<ng-template #elseTemplate>
  <div>Show when false</div>
</ng-template>

<!-- With then/else -->
<div *ngIf="myVar; then thenTemplate; else elseTemplate"></div>
<ng-template #thenTemplate>True content</ng-template>
<ng-template #elseTemplate>False content</ng-template>
```

**Modern Control Flow (Angular 17+):**
```html
@if (myVar) {
  <div>This content is conditionally rendered</div>
} @else {
  <div>Alternative content</div>
}
```

---

## 2. `[hidden]` — CSS Display Toggle

**Keeps elements in DOM, toggles CSS `display: none`:**

```html
<div [hidden]="!myVar">This content is always in DOM</div>
```

---

## 3. CSS Class Binding

**Most flexible approach — useful for animations:**

```html
<div [ngClass]="{ 'hidden': !myVar }">Content</div>
<div [class.hidden]="!myVar">Content</div>
```

```css
.hidden { display: none; }

/* Or for animated transitions */
.hidden {
  opacity: 0;
  visibility: hidden;
  transition: opacity 0.3s ease;
}
```

---

## 4. Inline Style Binding

```html
<div [style.display]="myVar ? 'block' : 'none'">Content</div>
<div [style.visibility]="myVar ? 'visible' : 'hidden'">Content</div>
```

---

## Key Differences & Trade-offs

| Approach | DOM Behavior | Performance | Best For |
|---|---|---|---|
| **`*ngIf`** | Removes/adds element | Best for heavy content | Complex components, infrequent toggles |
| **`[hidden]`** | Stays in DOM, CSS hides | Element always rendered | Lightweight content, frequent toggles |
| **CSS classes** | Stays in DOM | Element always rendered | Animations, custom visual states |
| **Style binding** | Stays in DOM | Element always rendered | Simple inline toggles |

### The critical distinction

- **`*ngIf`** destroys and recreates the component and its children — lifecycle hooks (`ngOnInit`, `ngOnDestroy`) fire each time. Child components lose their state. This is ideal when the hidden content is expensive to keep alive (large data tables, heavy visualizations).
- **`[hidden]`** / CSS approaches leave the element in the DOM. The component stays initialized, subscriptions remain active, and state is preserved. This is ideal when you toggle frequently and want to avoid the cost of teardown/re-creation.

### When to use `*ngIf`
- Content is expensive to render (complex components, large lists)
- You want DOM cleanup when content is not needed
- Memory optimization matters

```html
<app-data-visualization *ngIf="showChart" [data]="largeDataset">
</app-data-visualization>
```

### When to use `[hidden]`
- Simple, lightweight content
- Frequent toggling (avoids re-rendering overhead)
- You need to preserve internal component state

```html
<div [hidden]="!showDetails">
  <p>Some basic details...</p>
</div>
```

### When to use CSS classes
- Animations or transitions are required
- Multiple visual states beyond just show/hide

```html
<div [ngClass]="{ 'fade-in': isVisible, 'slide-out': !isVisible }">
  Animated content
</div>
```

---

## Advanced Patterns

### Async data with `*ngIf`
```html
<div *ngIf="userData$ | async as user">
  Welcome {{ user.name }}!
</div>
```

### Complex conditions — use a getter
```typescript
export class MyComponent {
  get shouldShowContent(): boolean {
    return this.user.isLoggedIn && 
           this.user.hasPermission && 
           !this.isLoading;
  }
}
```
```html
<div *ngIf="shouldShowContent">Protected content</div>
```

---

## Summary

- **`*ngIf`** (or `@if` in Angular 17+): The default choice — removes element from DOM, cleans up resources
- **`[hidden]`**: Quick toggle that preserves DOM and component state
- **CSS class binding**: When you need animation or custom styling control
- **Style binding**: For simple one-off inline style toggles