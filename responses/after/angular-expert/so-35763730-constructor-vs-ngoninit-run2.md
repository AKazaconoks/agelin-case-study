<!-- after / angular-expert / so-35763730-constructor-vs-ngoninit / run 2 -->

**Duration**: 55.0s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 55.01s > 45s

---
Here is the angular-expert agent's answer:

---

The fundamental difference between `constructor` and `ngOnInit` lies in **when** they execute during Angular's component initialization process and **what component state is available** at each point.

## 1. When `constructor` runs and what is available

The `constructor` runs immediately when TypeScript/JavaScript creates the component instance, **before** Angular has done any of its initialization work:

```typescript
export class MyComponent {
  @Input() data: string = '';

  constructor(private service: MyService) {
    // Runs FIRST — only basic JavaScript object creation has happened
    console.log(this.data); // undefined or empty string (default value)
    console.log(this.service); // ✅ Available — DI is complete
    // DOM element doesn't exist yet
    // @Input properties are not set yet
    // @ViewChild queries return undefined
  }
}
```

At constructor time:
- `@Input()` properties are **not yet set** by the parent
- `@ViewChild`/`@ContentChild` queries are unresolved
- The component's DOM element does not exist
- Injected dependencies **are** available (that's the one thing the constructor guarantees)

---

## 2. When `ngOnInit` runs and what Angular has done between the two moments

`ngOnInit` runs **after** Angular has:
1. Created the component instance (constructor completed)
2. Processed `@Input()` bindings from the parent template
3. Run the first change detection cycle

```typescript
export class MyComponent implements OnInit {
  @Input() data: string = '';

  ngOnInit(): void {
    console.log(this.data); // ✅ Value from parent is now set
  }
}
```

---

## 3. Why `@Input()` properties are not available in the constructor

Angular's input binding happens **after** object construction. The sequence is:

1. Parent template is processed: `<my-component [data]="someValue">`
2. Angular instantiates the child component (constructor runs)
3. Angular sets `@Input()` properties from the parent template values
4. Angular calls `ngOnInit`

The constructor runs before step 3, so inputs are uninitialized. `ngOnInit` runs after step 3, so inputs are fully available.

---

## 4. Why dependency injection belongs in the constructor

Constructor parameter injection is the intended DI pattern in Angular:

```typescript
// ✅ Correct — DI via constructor parameter
constructor(private http: HttpClient, private router: Router) {}
```

This ensures:
- Dependencies are available the moment the instance exists
- TypeScript can enforce required dependencies at compile time
- Cleaner, more declarative syntax aligned with Angular's architecture

Manually obtaining services inside `ngOnInit` would require injecting `Injector` anyway and is verbose, error-prone, and not idiomatic.

---

## 5. Practical rules of thumb

**Use constructor for:**
- Dependency injection
- Simple property initialization that does not depend on inputs
- Setting up subjects/observables (not subscribing yet)

```typescript
constructor(private service: MyService) {
  this.destroy$ = new Subject<void>();
  this.loading = false;
}
```

**Use `ngOnInit` for:**
- Any logic that depends on `@Input()` values
- Initiating HTTP calls
- Setting up subscriptions
- Any setup that requires the component to be fully wired by Angular

```typescript
ngOnInit(): void {
  if (this.userId) {
    this.loadUser(this.userId);
  }

  this.service.getData()
    .pipe(takeUntilDestroyed(this.destroyRef))
    .subscribe(data => this.data = data);
}
```

---

## 6. Edge cases and gotchas

**`ngOnChanges` fires before `ngOnInit`:**

```
1. constructor
2. ngOnChanges  ← first time, if any inputs exist
3. ngOnInit
4. ngOnChanges  ← every subsequent input change
```

**`ngOnInit` fires only once; `ngOnChanges` fires many times.** If you need to react to input changes after initialization, use `ngOnChanges` or a `set`ter on the `@Input()`.

**`@ViewChild` is still undefined in `ngOnInit`** — use `ngAfterViewInit` for that.

**Angular 17+ signal inputs follow the same rule:**

```typescript
readonly userId = input<string>();

constructor() {
  console.log(this.userId()); // undefined
}

ngOnInit(): void {
  console.log(this.userId()); // ✅ value from parent
}
```

---

**Summary:** `constructor` is for pure TypeScript concerns — dependency injection and basic property defaults. `ngOnInit` is for Angular-aware initialization that relies on the framework having fully set up the component, including resolving `@Input()` bindings.