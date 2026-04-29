<!-- after / angular-expert / so-32693061-select-element-template / run 1 -->

**Duration**: 43.2s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the angular-expert's answer:

---

## Getting DOM Element References in Angular Components

The idiomatic Angular equivalent of Polymer's `$`/`$$` is `@ViewChild` combined with a **template reference variable** (the `#name` syntax you already have).

---

### 1. `@ViewChild` with Template Reference Variables

```ts
import { Component, ViewChild, ElementRef, AfterViewInit } from '@angular/core';

@Component({
  selector: 'display',
  template: `
    <input #myname (input)="updateName(myname.value)" />
    <p #myParagraph>My name: {{myName}}</p>
  `
})
export class DisplayComponent implements AfterViewInit {
  @ViewChild('myname')    nameInput!: ElementRef<HTMLInputElement>;
  @ViewChild('myParagraph') paragraph!: ElementRef<HTMLParagraphElement>;

  myName = 'Aman';

  ngAfterViewInit() {
    console.log(this.nameInput.nativeElement.value);
    this.nameInput.nativeElement.focus();
  }

  updateName(input: string) { this.myName = input; }
}
```

---

### 2. `ElementRef` vs Typed References

| Form | Notes |
|---|---|
| `ElementRef` | Untyped — you must cast `.nativeElement` yourself |
| `ElementRef<HTMLInputElement>` | Typed generic — preferred, gives full IntelliSense |
| `@ViewChild(SomeChildComponent)` | Query by component/directive type instead of string |

---

### 3. Why `AfterViewInit` Matters

`@ViewChild` properties are populated **after** the view is initialised — not during `ngOnInit`. Accessing them earlier returns `undefined`.

```ts
ngOnInit() {
  // ❌ this.nameInput is undefined here
}

ngAfterViewInit() {
  // ✅ safe to access the native element
  this.nameInput.nativeElement.focus();
}
```

---

### 4. Signal-based `viewChild()` — Angular 17+

The modern approach integrates with Angular's reactive signal system:

```ts
import { Component, viewChild, ElementRef, AfterViewInit } from '@angular/core';

@Component({ /* ... */ })
export class DisplayComponent implements AfterViewInit {
  nameInput = viewChild.required<ElementRef<HTMLInputElement>>('myname');
  paragraph = viewChild<ElementRef<HTMLParagraphElement>>('myParagraph');

  ngAfterViewInit() {
    this.nameInput().nativeElement.focus();  // call the signal

    const p = this.paragraph();             // optional element
    p?.nativeElement.setAttribute('aria-live', 'polite');
  }
}
```

Prefer `viewChild()` in Angular 17+ — it's automatically typed, works with effects, and avoids the `!` non-null assertion.

---

### 5. Prefer Angular's Abstractions Over Raw DOM Access

Direct `.nativeElement` manipulation breaks Server-Side Rendering (SSR) and Web Workers. Use `Renderer2` for safe DOM mutations, and **prefer data binding** wherever possible:

```ts
// ✅ Data binding — no DOM access needed
<p [class.highlight]="isHighlighted">My name: {{myName}}</p>
<button (click)="isHighlighted = !isHighlighted">Toggle</button>

// ✅ Renderer2 when you genuinely need imperative DOM access
constructor(private renderer: Renderer2) {}

ngAfterViewInit() {
  this.renderer.setStyle(this.paragraph.nativeElement, 'color', 'blue');
}
```

---

**Summary:**
- Add `#ref` to any element in the template
- Inject it into the class with `@ViewChild('ref')` / `viewChild('ref')`
- Only access `.nativeElement` in `ngAfterViewInit` or later
- Prefer data binding and `Renderer2` over direct DOM manipulation