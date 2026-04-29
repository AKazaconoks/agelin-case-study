<!-- after / angular-expert / so-32693061-select-element-template / run 3 -->

**Duration**: 45.0s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the Angular expert's full answer:

---

## Getting DOM Element References in Angular Components

Angular provides several ways to get references to DOM elements in your component template.

---

### 1. `@ViewChild` with Template Reference Variables (Primary Approach)

Add a template reference variable (`#name`) to the element, then inject it in the class with `@ViewChild`:

```typescript
import { Component, ViewChild, ElementRef, AfterViewInit } from '@angular/core';

@Component({
  selector: 'app-display',
  standalone: true,
  template: `
    <input #myname (input)="updateName(myname.value)" />
    <p #myParagraph>My name: {{ myName }}</p>
    <button (click)="focusInput()">Focus Input</button>
  `
})
export class DisplayComponent implements AfterViewInit {
  @ViewChild('myname')     inputElement!: ElementRef<HTMLInputElement>;
  @ViewChild('myParagraph') paragraphElement!: ElementRef<HTMLParagraphElement>;

  myName = 'Aman';

  ngAfterViewInit() {
    // Elements are available here — NOT in ngOnInit or the constructor
    console.log(this.inputElement.nativeElement);
    console.log(this.paragraphElement.nativeElement);
  }

  updateName(input: string) { this.myName = input; }

  focusInput() {
    this.inputElement.nativeElement.focus();
  }

  styleParagraph() {
    this.paragraphElement.nativeElement.style.color = 'blue';
  }
}
```

**Critical rule:** `@ViewChild` properties are `undefined` until `ngAfterViewInit` runs. Accessing them earlier (constructor, `ngOnInit`) will throw.

---

### 2. Signal-based `viewChild()` — Angular 17+ (Modern Approach)

```typescript
import { Component, viewChild, ElementRef, afterNextRender } from '@angular/core';

@Component({
  selector: 'app-display',
  standalone: true,
  template: `
    <input #myname (input)="updateName(myname.value)" />
    <p #myParagraph>My name: {{ myName }}</p>
  `
})
export class DisplayComponent {
  // .required() asserts the element always exists; plain viewChild() returns Signal<T | undefined>
  inputElement    = viewChild.required<ElementRef<HTMLInputElement>>('myname');
  paragraphElement = viewChild<ElementRef<HTMLParagraphElement>>('myParagraph');

  myName = 'Aman';

  constructor() {
    afterNextRender(() => {
      console.log(this.inputElement().nativeElement);
    });
  }

  updateName(input: string) { this.myName = input; }

  focusInput() {
    this.inputElement().nativeElement.focus();  // call the signal like a function
  }
}
```

---

### 3. Multiple Elements with `@ViewChildren` / `viewChildren()`

```typescript
// Decorator style
@ViewChildren('item') items!: QueryList<ElementRef<HTMLInputElement>>;

// Signal style (Angular 17+)
items = viewChildren<ElementRef<HTMLInputElement>>('item');

// Usage
this.items().forEach(el => el.nativeElement.focus());
```

---

### 4. Querying Child Components (Not Just DOM Elements)

`@ViewChild` also works for child component instances, giving you access to their public methods and properties — just type it as the component class instead of `ElementRef`.

---

### Key Takeaways

| | `@ViewChild` | `viewChild()` (signals) |
|---|---|---|
| Available from | `ngAfterViewInit` | `afterNextRender` / `effect()` |
| Read syntax | `this.el.nativeElement` | `this.el().nativeElement` |
| Required guard | `!` non-null assertion | `.required()` |
| Reactivity | Manual | Integrated with signal graph |

**Recommendation:** For Angular 17+ projects, prefer the signal-based `viewChild()` — it integrates cleanly with the signal reactivity system. For older projects, `@ViewChild` with `ngAfterViewInit` is the battle-tested standard.