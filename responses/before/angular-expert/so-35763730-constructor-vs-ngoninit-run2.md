<!-- before / angular-expert / so-35763730-constructor-vs-ngoninit / run 2 -->

**Duration**: 59.5s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 59.51s > 45s

---
Here is the Angular expert's full answer:

---

# Angular Constructor vs `ngOnInit`: Understanding the Component Lifecycle

The distinction between Angular's `constructor` and the `ngOnInit` lifecycle hook is fundamental to understanding how Angular components are initialized and when different parts of the component become available.

---

## 1. Constructor — Timing and Availability

The **constructor** fires immediately when the component class is instantiated, before Angular has performed any component-specific initialization:

```typescript
@Component({
  selector: 'app-example',
  template: `<p>{{title}} - {{inputValue}}</p>`
})
export class ExampleComponent {
  @Input() inputValue: string;
  title = 'My Component';

  constructor(private userService: UserService) {
    console.log('inputValue:', this.inputValue); // undefined!
    console.log('userService:', this.userService); // Available ✓
    console.log('title:', this.title);            // 'My Component' ✓
  }
}
```

**Available in constructor:**
- Services injected via constructor parameters (DI is wired before the constructor body runs)
- Class properties with inline default values

**NOT available:**
- `@Input()` properties — always `undefined`
- `@ViewChild()` / `@ContentChild()` references
- Any template or DOM bindings

---

## 2. `ngOnInit` — Timing and Guarantees

`ngOnInit` fires after Angular has:
1. Created the component instance
2. Wired up dependency injection
3. **Resolved all `@Input()` bindings** from the parent
4. Run the first change detection pass

```typescript
export class ExampleComponent implements OnInit {
  @Input() inputValue: string;
  @Input() config: ComponentConfig;

  constructor(private userService: UserService) {
    // inputValue is still undefined here
  }

  ngOnInit(): void {
    console.log('inputValue:', this.inputValue); // ✓ has parent's value
    console.log('config:', this.config);         // ✓ has parent's value

    if (this.config?.autoLoad) {
      this.loadData();
    }
  }
}
```

---

## 3. Why `@Input()` Properties Are Unavailable in the Constructor

Angular's instantiation order is:

1. `new ComponentClass(...)` — constructor body runs; class exists but Angular hasn't touched it yet
2. Angular evaluates the **parent's template** binding expressions
3. Angular **sets** `@Input()` properties on the child instance
4. Angular calls `ngOnInit()`

```typescript
// Parent template
// <app-child [userData]="user" [isActive]="true"></app-child>

export class ChildComponent implements OnInit {
  @Input() userData: User;
  @Input() isActive: boolean;

  constructor() {
    console.log(this.userData);  // undefined — step 3 hasn't happened yet
  }

  ngOnInit() {
    console.log(this.userData);  // { name: 'John', age: 30 } ✓
    console.log(this.isActive);  // true ✓
  }
}
```

---

## 4. Dependency Injection: The Constructor's Primary Role

The constructor exists for DI — nothing more is needed there:

```typescript
export class UserProfileComponent implements OnInit {
  @Input() userId: string;
  user: User;

  constructor(
    private userService: UserService,
    private logger: Logger,
    private router: Router
  ) {
    // Inject, don't initialize
  }

  ngOnInit() {
    // Safe to combine injected services with @Input() values
    if (this.userId) {
      this.userService.getUser(this.userId).subscribe(user => {
        this.user = user;
        this.logger.info(`Loaded user: ${user.name}`);
      });
    }
  }
}
```

---

## 5. What Belongs Where

### Constructor
```typescript
constructor(
  private service: SomeService,
  private fb: FormBuilder
) {
  // ✓ Inject services
  // ✓ Simple property / form group initialization that needs no inputs
  this.form = this.fb.group({ name: ['', Validators.required] });

  // ✓ Defining observables (not subscribing yet)
  this.data$ = this.service.getData();

  // ✗ Don't access @Input() properties
  // ✗ Don't make HTTP calls or subscribe
  // ✗ Don't access @ViewChild references
}
```

### `ngOnInit`
```typescript
ngOnInit() {
  // ✓ Logic that depends on @Input() values
  if (this.initialData) this.processInitialData();

  // ✓ HTTP calls and subscriptions
  this.sub = this.service.getUpdates().subscribe(d => this.handleUpdates(d));

  // ✓ Any form setup that reads inputs
  this.setupFormWithDefaults();
}
```

---

## 6. Edge Cases and Common Pitfalls

### Pitfall: Conditional logic on `@Input()` in the constructor
```typescript
// ❌ Never executes — inputValue is always undefined here
constructor() {
  if (this.inputValue === 'special') { this.setupSpecialMode(); }
}

// ✅ Works as intended
ngOnInit() {
  if (this.inputValue === 'special') { this.setupSpecialMode(); }
}
```

### Pitfall: `@ViewChild` is not ready in `ngOnInit`
```typescript
export class MyComponent implements OnInit, AfterViewInit {
  @ViewChild('myEl') el: ElementRef;

  ngOnInit()       { console.log(this.el); } // undefined — too early
  ngAfterViewInit(){ console.log(this.el); } // ✓ available
}
```

### Edge case: Reacting to subsequent `@Input()` changes
`ngOnInit` runs only once. Use `ngOnChanges` if the parent can update inputs after initialization:

```typescript
ngOnChanges(changes: SimpleChanges) {
  if (changes.data && !changes.data.firstChange) {
    this.processData(); // re-run when input changes
  }
}
```

---

## Summary

| | Constructor | `ngOnInit` |
|---|---|---|
| **When** | Class instantiation | After first change detection |
| **DI / services** | ✓ Available | ✓ Available |
| **`@Input()` values** | ✗ `undefined` | ✓ Set by parent |
| **`@ViewChild`** | ✗ | ✗ (use `AfterViewInit`) |
| **HTTP calls / subscriptions** | ✗ | ✓ |

**Rule of thumb:** use the constructor *only* for injecting dependencies. Put all real initialization logic — especially anything that reads `@Input()` values or calls services — inside `ngOnInit`.