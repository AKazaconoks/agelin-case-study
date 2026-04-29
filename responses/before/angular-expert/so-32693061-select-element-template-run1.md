<!-- before / angular-expert / so-32693061-select-element-template / run 1 -->

**Duration**: 47.9s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 47.86s > 45s

---
Here's the full answer from the Angular expert:

---

## Getting DOM Element References in Angular

In Angular, there are several ways to get references to DOM elements defined in component templates. Unlike Polymer's `$` and `$$`, Angular provides declarative approaches using template reference variables and query decorators/functions.

---

### 1. `@ViewChild` with Template Reference Variables (Primary Approach)

```typescript
import { Component, ViewChild, ElementRef, AfterViewInit } from '@angular/core';

@Component({
  selector: 'display',
  template: `
    <input #myNameInput (input)="updateName(myNameInput.value)"/>
    <p #myNameParagraph>My name: {{myName}}</p>
  `
})
export class DisplayComponent implements AfterViewInit {
  @ViewChild('myNameInput') nameInput!: ElementRef<HTMLInputElement>;
  @ViewChild('myNameParagraph') nameParagraph!: ElementRef<HTMLParagraphElement>;

  myName: string = "Aman";

  ngAfterViewInit() {
    console.log(this.nameInput.nativeElement.value);
    this.nameParagraph.nativeElement.style.color = 'blue';
  }

  updateName(input: string) {
    this.myName = input;
  }
}
```

---

### 2. `@ViewChild` with a Component/Directive Type

```typescript
@ViewChild(NgModel) ngModel!: NgModel;
```

Useful when you need the directive instance rather than the raw element.

---

### 3. Signal-Based `viewChild()` API (Angular 17+)

```typescript
import { Component, viewChild, ElementRef, AfterViewInit } from '@angular/core';

@Component({
  selector: 'display',
  template: `
    <input #myNameInput (input)="updateName(myNameInput.value)"/>
    <p #myNameParagraph>My name: {{myName}}</p>
  `
})
export class DisplayComponent implements AfterViewInit {
  nameInput = viewChild.required<ElementRef<HTMLInputElement>>('myNameInput');
  nameParagraph = viewChild<ElementRef<HTMLParagraphElement>>('myNameParagraph');

  myName: string = "Aman";

  ngAfterViewInit() {
    console.log(this.nameInput().nativeElement.value);

    const paragraph = this.nameParagraph();
    if (paragraph) {
      paragraph.nativeElement.style.color = 'green';
    }
  }

  updateName(input: string) {
    this.myName = input;
  }
}
```

This is the **recommended modern approach** in Angular 17+.

---

### 4. `ElementRef` vs Typed Element References

| Style | Example |
|---|---|
| Generic | `@ViewChild('el') el!: ElementRef` |
| Typed (recommended) | `@ViewChild('el') el!: ElementRef<HTMLInputElement>` |

---

### 5. Lifecycle Timing: `ngAfterViewInit` vs `ngOnInit`

```typescript
ngOnInit() {
  console.log(this.myInput); // ❌ undefined — view not yet rendered
}

ngAfterViewInit() {
  console.log(this.myInput.nativeElement); // ✅ safe to access here
}
```

`@ViewChild` results are only populated after the view is initialized, so always access them in `ngAfterViewInit`.

---

### 6. The `static` Option

```typescript
// static: true — available in ngOnInit (only for always-present elements)
@ViewChild('staticDiv', { static: true }) staticDiv!: ElementRef;

// static: false (default) — available in ngAfterViewInit
@ViewChild('dynamicDiv', { static: false }) dynamicDiv!: ElementRef;
```

Use `static: true` only for elements that are unconditionally rendered (not inside `*ngIf`/`*ngFor`).

---

### 7. Multiple Elements with `@ViewChildren` / `viewChildren()`

```typescript
// Decorator approach
@ViewChildren('item') items!: QueryList<ElementRef>;

// Signal approach (Angular 17+)
items = viewChildren<ElementRef<HTMLDivElement>>('item');
```

---

**Summary:** Use `viewChild()` (signal-based) in Angular 17+, `@ViewChild` in earlier versions, always access in `ngAfterViewInit`, and prefer typed `ElementRef<HTMLInputElement>` for better type safety.