<!-- after / angular-expert / so-32693061-select-element-template / run 2 -->

**Duration**: 43.5s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the angular-expert's answer:

---

In Angular, you get references to DOM elements using **template reference variables** combined with `@ViewChild` (or the modern signal-based `viewChild()`). This is the Angular equivalent of Polymer's `$` and `$$`.

## Primary Approach: `@ViewChild` with Template Reference Variables

Add a `#ref` to any element in the template, then inject it into the class with `@ViewChild`:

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
  @ViewChild('myname')     nameInput!:  ElementRef<HTMLInputElement>;
  @ViewChild('myParagraph') paragraph!: ElementRef<HTMLParagraphElement>;

  myName = 'Aman';

  ngAfterViewInit() {
    console.log(this.nameInput.nativeElement);  // HTMLInputElement
    console.log(this.paragraph.nativeElement);  // HTMLParagraphElement
    this.nameInput.nativeElement.focus();
  }

  updateName(input: string) { this.myName = input; }
}
```

## Modern Angular 17+: Signal-based `viewChild()`

```typescript
import { Component, viewChild, ElementRef, AfterViewInit } from '@angular/core';

@Component({ /* ... same template ... */ })
export class DisplayComponent implements AfterViewInit {
  nameInput = viewChild<ElementRef<HTMLInputElement>>('myname');
  paragraph  = viewChild<ElementRef<HTMLParagraphElement>>('myParagraph');

  ngAfterViewInit() {
    console.log(this.nameInput()?.nativeElement);
    console.log(this.paragraph()?.nativeElement);
  }
}
```

## Multiple Elements: `@ViewChildren`

```typescript
@ViewChildren('item') items!: QueryList<ElementRef>;

ngAfterViewInit() {
  this.items.forEach((el, i) => console.log(i, el.nativeElement));
}
```

## Key Caveats

**1. Always use `ngAfterViewInit`** — the references are `undefined` in `ngOnInit`.

**2. Prefer `Renderer2` over direct DOM manipulation** for cross-platform compatibility (SSR, Web Workers):

```typescript
constructor(private renderer: Renderer2) {}

ngAfterViewInit() {
  // Preferred
  this.renderer.setStyle(this.paragraph.nativeElement, 'color', 'blue');
}
```

**3. Use `{ static: false }` for conditionally rendered elements** (`*ngIf`, etc.):

```typescript
@ViewChild('dynamicEl', { static: false }) dynamicEl!: ElementRef;
```

**4. Type your `ElementRef`** for full TypeScript inference:

```typescript
@ViewChild('myInput') input!: ElementRef<HTMLInputElement>;
// input.nativeElement is fully typed as HTMLInputElement
```

## Summary

| Goal | Angular API |
|---|---|
| Single element | `@ViewChild('ref')` / `viewChild('ref')` |
| Multiple elements | `@ViewChildren('ref')` |
| Access timing | `ngAfterViewInit()` |
| Native DOM node | `ElementRef.nativeElement` |