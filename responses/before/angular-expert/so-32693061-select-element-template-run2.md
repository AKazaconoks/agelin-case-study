<!-- before / angular-expert / so-32693061-select-element-template / run 2 -->

**Duration**: 67.6s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 67.60s > 45s

---
---

## Getting References to Template Elements in Angular

Angular provides several powerful ways to access DOM elements defined in your component templates:

---

## 1. `@ViewChild` with Template Reference Variables

The most common approach — add a template reference variable (`#`) to the element, then use `@ViewChild` to inject it:

```typescript
import { Component, ViewChild, ElementRef, AfterViewInit } from '@angular/core';

@Component({
  selector: 'display',
  template: `
    <input #myname (input)="updateName(myname.value)"/>
    <p #myParagraph>My name: {{myName}}</p>
  `
})
export class DisplayComponent implements AfterViewInit {
  @ViewChild('myname') nameInput!: ElementRef<HTMLInputElement>;
  @ViewChild('myParagraph') paragraph!: ElementRef<HTMLParagraphElement>;

  myName = 'Aman';

  ngAfterViewInit() {
    // Safe to access DOM elements here
    console.log(this.nameInput.nativeElement.value);
  }

  updateName(input: string) {
    this.myName = input;
  }
}
```

`@ViewChild` also works to grab child **components** or **directives** — not just raw elements.

---

## 2. Signal-based `viewChild()` — Angular 17+

The modern, reactive alternative:

```typescript
import { Component, viewChild, ElementRef, AfterViewInit } from '@angular/core';

@Component({
  selector: 'display',
  template: `
    <input #myname (input)="updateName(myname.value)"/>
    <p #myParagraph>My name: {{myName}}</p>
  `
})
export class DisplayComponent implements AfterViewInit {
  nameInput = viewChild<ElementRef<HTMLInputElement>>('myname');
  paragraph  = viewChild<ElementRef<HTMLParagraphElement>>('myParagraph');

  myName = 'Aman';

  ngAfterViewInit() {
    const el = this.nameInput()?.nativeElement;
    el?.focus();
  }

  updateName(input: string) { this.myName = input; }
}
```

Use `viewChild.required(...)` when the element is always present — it eliminates the `undefined` check.

---

## 3. Lifecycle Timing — Always use `ngAfterViewInit`

View queries are only resolved **after** the view is initialized:

```typescript
ngOnInit() {
  this.nameInput.nativeElement.focus(); // ❌ undefined here
}

ngAfterViewInit() {
  this.nameInput.nativeElement.focus(); // ✅ safe here
}
```

**Exception:** If the element is static (never inside `*ngIf`/`*ngFor`), you can add `{ static: true }` and read it in `ngOnInit`:

```typescript
@ViewChild('myname', { static: true }) nameInput!: ElementRef;
```

---

## 4. Querying Multiple Elements — `@ViewChildren` / `viewChildren()`

```typescript
// Decorator style
@ViewChildren('item') items!: QueryList<ElementRef<HTMLDivElement>>;

// Signal style (Angular 17+)
items = viewChildren<ElementRef<HTMLDivElement>>('item');

ngAfterViewInit() {
  // Decorator
  this.items.forEach(el => console.log(el.nativeElement.textContent));

  // Signal
  this.items().forEach(el => console.log(el.nativeElement.textContent));
}
```

`QueryList` also has a `.changes` observable so you can react when the list updates (e.g., `*ngFor` items added/removed).

---

## 5. Key Caveats

| Concern | Guidance |
|---|---|
| SSR / server rendering | Use `Renderer2` instead of directly touching `nativeElement` |
| Conditional elements (`*ngIf`) | Always guard with `if (this.el)` — it will be `undefined` when hidden |
| `static` option | Only set `true` for elements guaranteed to always be in the DOM |
| Direct DOM mutation | Prefer `Renderer2.setStyle()` / `setProperty()` over `el.style.x = ...` for platform safety |

```typescript
constructor(private renderer: Renderer2) {}

ngAfterViewInit() {
  // ✅ Platform-safe
  this.renderer.setStyle(this.paragraph.nativeElement, 'color', 'red');
}
```

---

**TL;DR:** Add `#refName` to the template element, then inject it with `@ViewChild('refName') el!: ElementRef` (or `viewChild<ElementRef>('refName')` in Angular 17+). Access it inside `ngAfterViewInit`.