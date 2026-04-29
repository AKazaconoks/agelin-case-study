<!-- before / angular-expert / so-35578083-ngshow-nghide-equivalent / run 1 -->

**Duration**: 46.8s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 46.78s > 45s

---
Here is the Angular expert's answer:

---

# Showing/Hiding Elements in Angular 2+

There are several ways to conditionally show/hide elements in Angular, each with different trade-offs.

---

## 1. `[hidden]` Property Binding — CSS-based hiding

The closest equivalent to AngularJS `ng-show`:

```html
<div [hidden]="!myVar">stuff</div>
```

Sets the `hidden` HTML attribute, which applies `display: none` via the browser's default stylesheet. The element **remains in the DOM**.

---

## 2. `*ngIf` Structural Directive — DOM removal

```html
<div *ngIf="myVar">stuff</div>
```

Completely **removes** the element from the DOM when `false`, and recreates it when `true`.

---

## 3. `@if` Control Flow Block (Angular 17+)

```html
@if (myVar) {
  <div>stuff</div>
}
```

Same behavior as `*ngIf` (DOM removal/creation), but with cleaner, more readable syntax. Preferred in Angular 17+ projects.

---

## 4. Other Approaches

### CSS class binding
```html
<div [class.hidden]="!myVar">stuff</div>
```

### Direct style binding
```html
<div [style.display]="myVar ? 'block' : 'none'">stuff</div>
```

---

## The Core Trade-off: Keep in DOM vs. Destroy It

### Use `[hidden]` / CSS approaches when:

- **Preserving form state** — input values and validation states survive the toggle
- **Avoiding expensive re-initialization** — components with heavy setup don't need to rebuild
- **Frequent toggling** — no DOM manipulation overhead on each toggle
- **Animations** — easier to animate elements that are already mounted

```html
<!-- Form: don't destroy user's in-progress input -->
<form [hidden]="!showForm">
  <input [(ngModel)]="userInput">
</form>

<!-- Expensive chart: don't re-render from scratch each toggle -->
<expensive-chart [hidden]="!showChart" [data]="chartData"></expensive-chart>
```

### Use `*ngIf` / `@if` when:

- **Memory optimization** — large component trees don't consume resources when not needed
- **Security** — sensitive components should not exist in the DOM when unauthorized
- **Clean lifecycle** — you want `ngOnInit` / `ngOnDestroy` to fire properly on each show/hide
- **Lazy initialization** — component should only set up when actually needed

```html
<!-- Admin panel: don't even mount it for non-admins -->
@if (user.isAdmin) {
  <admin-panel></admin-panel>
}

<!-- Heavy dashboard: only create when user navigates to it -->
<div *ngIf="showDashboard">
  <dashboard-widget *ngFor="let widget of widgets" [widget]="widget"></dashboard-widget>
</div>
```

---

## Summary Table

| Approach | In DOM? | State Preserved | Re-initializes | Best For |
|---|---|---|---|---|
| `[hidden]` | Yes | Yes | No | Frequent toggles, form state |
| CSS class/style | Yes | Yes | No | Simple styling needs |
| `*ngIf` | No | No | Yes | Memory, security, clean lifecycle |
| `@if` (v17+) | No | No | Yes | Same as `*ngIf`, preferred syntax |

**General rule of thumb:** default to `*ngIf` / `@if` for clarity and memory efficiency. Switch to `[hidden]` when you have a concrete reason to keep the element alive (preserved state, expensive init, or animation requirements).