<!-- after / angular-expert / so-35578083-ngshow-nghide-equivalent / run 1 -->

**Duration**: 47.0s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 47.02s > 45s

---
Here is the answer from the Angular expert:

---

## Conditional Display in Angular 2+: From `ng-show` to Modern Approaches

Angular 2+ offers several ways to conditionally show/hide elements. The right choice depends on what you need to preserve or discard.

---

## 1. Direct Equivalent: `[hidden]` Binding

The closest drop-in replacement for `ng-show` is the `[hidden]` property binding:

```html
<!-- Equivalent to ng-show="myVar" -->
<div [hidden]="!myVar">stuff</div>

<!-- Equivalent to ng-hide="myVar" -->
<div [hidden]="myVar">stuff</div>
```

This sets the HTML `hidden` attribute, which the browser maps to `display: none`.

---

## 2. Structural Directive: `*ngIf`

```html
<div *ngIf="myVar">stuff</div>

<!-- With else block (Angular 4+) -->
<div *ngIf="myVar; else fallback">stuff</div>
<ng-template #fallback>other stuff</ng-template>
```

---

## 3. The Core Trade-off: DOM Removal vs. Visual Hiding

This is the most important distinction to understand.

### `[hidden]` — element stays in the DOM, just hidden

| Aspect | Behavior |
|---|---|
| DOM | Element remains; only `display: none` is applied |
| Child components | Stay instantiated and keep running |
| Form state | Preserved |
| Animations | Cannot animate enter/leave |
| CSS risk | Can be overridden by a CSS `display` rule |

```html
<!-- Child component keeps running even while "hidden" -->
<div [hidden]="!isVisible">
  <live-chart></live-chart> <!-- still ticking! -->
</div>
```

### `*ngIf` — element is destroyed and recreated

| Aspect | Behavior |
|---|---|
| DOM | Element is fully removed / re-inserted |
| Child components | Destroyed on hide, recreated on show |
| Form state | **Lost** on toggle |
| Animations | Supports Angular `@trigger` enter/leave animations |
| Memory | Better; no memory held when hidden |

```html
<!-- Component lifecycle runs on every toggle -->
<div *ngIf="isVisible">
  <live-chart></live-chart> <!-- destroyed when false -->
</div>
```

---

## 4. When to Use Each

**Use `*ngIf` when:**
- The content is expensive to keep in memory
- You want child components to stop running when hidden
- You need enter/leave animations
- The element is toggled infrequently
- Form state doesn't need to persist

**Use `[hidden]` when:**
- Toggling happens frequently
- You need to preserve form or component state across toggles
- Child components must continue running while hidden

---

## 5. Other Approaches

**CSS class / style binding:**
```html
<div [class.hidden]="!myVar">stuff</div>
<div [style.display]="myVar ? 'block' : 'none'">stuff</div>
```

**`@HostBinding` (component-level):**
```typescript
@HostBinding('hidden') get isHidden() { return !this.visible; }
```

---

## 6. Modern Control Flow (Angular 17+)

Angular 17 introduced built-in control flow with better type-narrowing:

```html
@if (myVar) {
  <div>stuff</div>
} @else {
  <div>fallback</div>
}
```

This behaves identically to `*ngIf` but is the idiomatic modern syntax.

---

**Bottom line:** Reach for `*ngIf` (or `@if`) by default — it frees DOM and memory and enables animations. Switch to `[hidden]` only when you specifically need to preserve state or avoid the cost of destroying/recreating a component on every toggle.