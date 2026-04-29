<!-- before / angular-expert / so-35578083-ngshow-nghide-equivalent / run 3 -->

**Duration**: 70.4s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 70.40s > 45s

---
Here is the full answer from the Angular expert:

---

# Angular Conditional Visibility: Complete Guide to `*ngIf`, `[hidden]`, and Style Binding

In Angular 2+, there are several approaches to conditionally show/hide elements, each with distinct characteristics and use cases.

---

## 1. `*ngIf` — DOM Manipulation Approach

The `*ngIf` directive conditionally **adds or removes elements from the DOM entirely**.

```html
<!-- Basic usage -->
<div *ngIf="showElement">This element is conditionally rendered</div>

<!-- With else clause -->
<div *ngIf="user.isAdmin; else notAdmin">Admin content</div>
<ng-template #notAdmin>
  <div>Regular user content</div>
</ng-template>

<!-- Store async result (common pattern) -->
<div *ngIf="user$ | async as user">
  Welcome, {{ user.name }}!
</div>
```

---

## 2. `[hidden]` — CSS Display Toggle (closest to `ng-show`)

The `[hidden]` attribute toggles CSS `display: none` while **keeping the element in the DOM**.

```html
<div [hidden]="!showElement">Always in DOM, visibility toggled</div>
<div [hidden]="!user.isLoggedIn || user.isBlocked">Dashboard</div>
```

Angular applies the browser's built-in `[hidden]` rule:
```css
[hidden] { display: none !important; }
```

---

## 3. Style and Class Binding Approaches

For custom control over visibility:

```html
<!-- Style binding -->
<div [style.display]="showElement ? 'block' : 'none'">Content</div>

<!-- Preserves layout space (no reflow) -->
<div [style.visibility]="showElement ? 'visible' : 'hidden'">Content</div>

<!-- Class binding -->
<div [class.hidden]="!showElement">Content</div>

<!-- NgClass for multiple conditions -->
<div [ngClass]="{'hidden': !showElement, 'fade-out': isFading}">Content</div>
```

---

## 4. Key Trade-offs

| | `*ngIf` | `[hidden]` | Style/Class |
|---|---|---|---|
| **DOM presence** | Removed | Stays in DOM | Stays in DOM |
| **Memory when hidden** | Freed | Retained | Retained |
| **Component lifecycle** | Destroyed/recreated | Preserved | Preserved |
| **Form state** | Lost on toggle | Preserved | Preserved |
| **CSS conflicts** | Immune | Vulnerable (`!important` can be overridden) | Full control |
| **Change detection** | Skipped when absent | Runs always | Runs always |
| **Animations** | Harder (add/remove) | Limited | Full control |

### CSS conflict caveat for `[hidden]`

If another rule sets `display: flex !important`, `[hidden]` loses the battle:

```css
/* This breaks [hidden] */
.my-element { display: flex !important; }
```

In that case, use `*ngIf` or `[style.display]` instead.

### Accessibility

```html
<!-- *ngIf: screen readers skip removed elements entirely -->
<div *ngIf="showAlert" role="alert">Important!</div>

<!-- [hidden]: add aria-hidden for screen readers too -->
<div [hidden]="!showAlert" [attr.aria-hidden]="!showAlert" role="alert">
  Important!
</div>
```

---

## 5. When to Use Each

**Use `*ngIf` when:**
- The component is **heavy** (expensive initialization, e.g. charts, maps)
- Toggling is **infrequent** (modals, admin panels)
- The content is **security-sensitive** (should not exist in the DOM when hidden)
- You want clean DOM output

**Use `[hidden]` when:**
- Toggling is **frequent** (tabs, accordions, dropdowns)
- You need to **preserve form state** across toggles
- Components are **lightweight**
- You want direct parity with AngularJS `ng-show`

**Use style/class binding when:**
- You need **custom animations** or transitions
- You need **gradual visual changes** (opacity, transforms)
- You need to **override or avoid CSS conflicts** precisely

---

## 6. Advanced: Combining Approaches

```html
<!-- Load once, then animate in/out -->
<div *ngIf="dataLoaded" [class.fade-in]="showContent">
  <heavy-chart></heavy-chart>
</div>

<!-- Reactive/observable-driven -->
<div *ngIf="isVisible$ | async">Reactive content</div>
```

---

**Bottom line:** Use `*ngIf` as your default — it is the most performant and idiomatic Angular pattern. Reach for `[hidden]` when you explicitly need to preserve component state or avoid re-initialization cost on frequent toggles. Use style/class bindings when animations or precise CSS control are the requirement.