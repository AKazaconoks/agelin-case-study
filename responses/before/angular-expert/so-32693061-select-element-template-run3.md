<!-- before / angular-expert / so-32693061-select-element-template / run 3 -->

**Duration**: 56.3s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 56.30s > 45s

---
Here's the Angular expert's answer:

---

# Getting Element References in Angular Components

Angular provides declarative approaches via template reference variables and query decorators — no `$`/`$$` needed.

---

## 1. `@ViewChild` with Template Reference Variables

Add a `#ref` to the element in the template, then inject it in the class with `@ViewChild`:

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
  @ViewChild('myNameInput')    nameInput!: ElementRef<HTMLInputElement>;
  @ViewChild('myNameParagraph') nameParagraph!: ElementRef<HTMLParagraphElement>;

  myName = 'Aman';

  ngAfterViewInit() {
    // Safe to access DOM here
    this.nameInput.nativeElement.focus();
    console.log(this.nameParagraph.nativeElement.textContent);
  }

  updateName(input: string) { this.myName = input; }
}
```

---

## 2. `@ViewChildren` for Multiple Elements

When you need all elements matching the same ref name:

```typescript
@ViewChildren('item') items!: QueryList<ElementRef<HTMLDivElement>>;

ngAfterViewInit() {
  this.items.forEach(item => {
    item.nativeElement.style.backgroundColor = 'yellow';
  });

  // React to dynamic changes (e.g. *ngFor)
  this.items.changes.subscribe(() => console.log('list changed'));
}
```

---

## 3. `static` Option

| Option | When resolved | Use when |
|---|---|---|
| `static: true` | `ngOnInit` | Element is always in the DOM (no `*ngIf`/`*ngFor`) |
| `static: false` *(default)* | `ngAfterViewInit` | Element may appear conditionally |

```typescript
@ViewChild('staticEl', { static: true })  staticEl!: ElementRef;  // in ngOnInit
@ViewChild('dynamicEl', { static: false }) dynamicEl!: ElementRef; // in ngAfterViewInit
```

---

## 4. Modern Angular 17+: Signal-Based Queries

Preferred in modern Angular — simpler, reactive, no lifecycle hook required:

```typescript
import { Component, viewChild, viewChildren, ElementRef, afterNextRender } from '@angular/core';

@Component({
  selector: 'display',
  template: `
    <input #nameInput (input)="updateName(nameInput.value)"/>
    <p #nameParagraph>My name: {{myName}}</p>
    <div #item>Item 1</div>
    <div #item>Item 2</div>
  `
})
export class DisplayComponent {
  nameInput   = viewChild.required<ElementRef<HTMLInputElement>>('nameInput');
  nameParagraph = viewChild<ElementRef<HTMLParagraphElement>>('nameParagraph');
  items         = viewChildren<ElementRef<HTMLDivElement>>('item');

  myName = 'Aman';

  constructor() {
    afterNextRender(() => {
      this.nameInput().nativeElement.focus();
      console.log('Items:', this.items().length);
    });
  }

  updateName(input: string) { this.myName = input; }
}
```

---

## Key Rules

- **Never use `document.querySelector`** inside Angular components — use `@ViewChild` instead.
- **Always access `nativeElement` in `ngAfterViewInit`** (or `afterNextRender` for signals), not in the constructor or `ngOnInit` (unless `static: true`).
- **Type your `ElementRef`** (`ElementRef<HTMLInputElement>`) so you get autocomplete on `.nativeElement`.
- For Angular 17+, prefer the signal-based `viewChild()`/`viewChildren()` API — it integrates naturally with the signal reactivity model and avoids manual lifecycle management.