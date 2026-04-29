<!-- after / angular-expert / so-35578083-ngshow-nghide-equivalent / run 3 -->

**Duration**: 55.4s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 55.38s > 45s

---
Here is the Angular expert's answer:

---

# Angular Conditional Visibility: Complete Guide

In Angular 2+, you have several approaches for conditional visibility, each with different trade-offs.

---

## 1. Structural Directives (DOM Removal)

### `*ngIf` — Most Common Approach

```typescript
// component.ts
export class MyComponent {
  isVisible = true;
  user = { name: 'John' };
}
```

```html
<!-- Basic usage -->
<div *ngIf="isVisible">This element is conditionally rendered</div>

<!-- With else clause -->
<div *ngIf="isVisible; else hiddenContent">Visible content</div>
<ng-template #hiddenContent>
  <div>Hidden content</div>
</ng-template>

<!-- Storing result of async operations -->
<div *ngIf="user$ | async as user">
  Hello {{user.name}}!
</div>
```

### `@if` Control Flow (Angular 17+)

```html
@if (isVisible) {
  <div>Visible content</div>
} @else {
  <div>Hidden content</div>
}

@if (user$ | async; as user) {
  <div>Hello {{user.name}}!</div>
} @else {
  <div>Loading...</div>
}
```

---

## 2. CSS-Based Visibility (Element Stays in DOM)

### `[hidden]` Attribute

```html
<div [hidden]="!isVisible">This element is hidden but stays in DOM</div>
```

### `[style.display]`

```html
<div [style.display]="isVisible ? 'block' : 'none'">Content</div>
```

### `[style.visibility]` (preserves layout space)

```html
<div [style.visibility]="isVisible ? 'visible' : 'hidden'">Content</div>
```

### `[ngClass]` / `[class.x]`

```html
<div [class.hidden]="!isVisible">Content</div>
```

---

## Key Trade-offs

| Approach | DOM Impact | Best For |
|---|---|---|
| `*ngIf` / `@if` | **Removes from DOM** | Heavy/conditional components |
| `[hidden]` | **Stays in DOM** | Frequent toggles, animations |
| `[style.display]` | **Stays in DOM** | Simple visibility control |
| `[style.visibility]` | **Stays in DOM, keeps space** | When layout must not shift |

---

## When to Use Each

**Use `*ngIf` / `@if` when:**
- Conditionally loading different components (e.g., based on user role)
- Content is heavy or expensive to render
- You want Angular to run the component's `ngOnDestroy` / teardown lifecycle when hidden
- Memory matters and unused elements should be fully removed

```html
@if (userRole === 'admin') {
  <admin-dashboard></admin-dashboard>
} @else {
  <user-dashboard></user-dashboard>
}
```

**Use `[hidden]` when:**
- Elements toggle frequently and recreating them is costly
- You need CSS transitions/animations (element must be in the DOM)
- Showing/hiding form validation messages

```html
<div [hidden]="!showDetails">
  <user-details [user]="currentUser"></user-details>
</div>
```

**Use `[style.visibility]` when:**
- You need to hide an element but preserve the space it occupies so the surrounding layout doesn't shift

---

## Performance Gotcha with `[hidden]` + `*ngFor`

```html
<!-- Bad: renders all items, just hides them -->
<div *ngFor="let item of thousandsOfItems" [hidden]="!item.visible">
  {{item.name}}
</div>

<!-- Better: filter first, then render only what's needed -->
<div *ngFor="let item of visibleItems">
  {{item.name}}
</div>
```

---

## Summary

- **`*ngIf` / `@if`** — removes the element and its component tree from the DOM entirely; preferred for conditional features and heavy content.
- **`[hidden]`** — sets `display: none` via the host attribute; element stays in the DOM and its component stays alive; preferred for frequent toggles and animated transitions.
- **`[style.visibility]`** — hides visually but preserves the element's space in the layout.
- Angular 17+ developers should prefer the **`@if` block syntax** over `*ngIf` — it's more readable, slightly faster (no directive overhead), and supports more ergonomic `@else if` chains.