<!-- before / angular-expert / so-35763730-constructor-vs-ngoninit / run 3 -->

**Duration**: 63.9s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 63.91s > 45s

---
Here is the Angular expert's answer:

---

# Constructor vs `ngOnInit` in Angular: Understanding the Lifecycle

The confusion between `constructor` and `ngOnInit` is common among Angular developers. While both can be used for initialization, they serve different purposes and fire at different points in the component lifecycle.

---

## 1. Constructor: Class Instantiation Phase

The constructor fires **immediately** when the component class is instantiated, before Angular has set up any of its framework-specific features:

```typescript
@Component({
  selector: 'app-example',
  template: `<p>{{message}}</p>`
})
export class ExampleComponent {
  @Input() userName: string = '';

  constructor(private http: HttpClient) {
    // ❌ userName is undefined here — @Input hasn't been processed yet
    console.log(this.userName); // undefined

    // ✅ Dependency injection works perfectly
    console.log(this.http); // HttpClient instance available
  }
}
```

**Available in constructor:**
- Services injected via Angular's DI system
- Class property initializers
- Basic TypeScript/JavaScript

**NOT available:**
- `@Input()` properties (they are `undefined`)
- `@ViewChild` / `@ContentChild` references
- Template bindings or any Angular lifecycle-dependent features

---

## 2. `ngOnInit`: Angular Initialization Phase

`ngOnInit` fires **after** Angular has:
- Created the component
- Set up data binding
- Processed all `@Input()` properties for the first time
- Prepared the component for rendering

```typescript
export class ExampleComponent implements OnInit {
  @Input() userName: string = '';

  constructor(private http: HttpClient) {}

  ngOnInit(): void {
    // ✅ @Input properties are now available
    console.log(this.userName); // Contains the actual bound value

    // ✅ Safe to make HTTP calls based on @Input data
    if (this.userName) {
      this.http.get(`/api/users/${this.userName}`).subscribe(/*...*/);
    }
  }
}
```

---

## 3. Exact Lifecycle Order

```typescript
@Component({
  selector: 'app-child',
  template: '<p>{{data}}</p>'
})
export class ChildComponent implements OnInit, OnChanges {
  @Input() data: string = '';

  constructor() {
    console.log('1. Constructor - data:', this.data); // undefined
  }

  ngOnChanges(changes: SimpleChanges): void {
    console.log('2. ngOnChanges - data:', this.data); // 'Hello from parent'
  }

  ngOnInit(): void {
    console.log('3. ngOnInit - data:', this.data);   // 'Hello from parent'
  }
}
```

The order is:
1. **Constructor** — class instantiated, DI resolved
2. **`ngOnChanges`** — Angular sets `@Input()` values (fires before `ngOnInit` on first run)
3. **`ngOnInit`** — component fully initialized, inputs stable

---

## 4. Why `@Input()` is Unavailable in the Constructor

Angular's binding system operates through **change detection**, which runs after instantiation. The sequence is:

1. Component class instantiated (constructor runs)
2. Angular reads template bindings
3. First change detection cycle runs — `@Input()` values are set
4. `ngOnChanges` fires
5. `ngOnInit` fires

The constructor runs in step 1; inputs are set in step 3. There is no way for the constructor to see them.

---

## 5. What Goes Where

### Constructor — DI only

```typescript
export class UserProfileComponent {
  @Input() userId: string = '';

  constructor(
    private userService: UserService,
    private router: Router,
    private fb: FormBuilder
  ) {
    // ✅ Store injected dependencies
    // ❌ Don't access @Input properties
    // ❌ Don't make HTTP calls
    // ❌ Don't set up subscriptions
  }
}
```

### `ngOnInit` — Angular-dependent initialization

```typescript
export class UserProfileComponent implements OnInit, OnDestroy {
  @Input() userId: string = '';
  private destroy$ = new Subject<void>();

  constructor(private userService: UserService) {}

  ngOnInit(): void {
    // ✅ Access @Input properties
    // ✅ Set up subscriptions
    // ✅ Make HTTP calls based on inputs
    this.userService.getUser(this.userId)
      .pipe(takeUntil(this.destroy$))
      .subscribe(/*...*/);
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
```

---

## 6. Modern Angular 14+ Patterns

With the `inject()` function, you can skip constructor injection entirely:

```typescript
export class ModernComponent implements OnInit {
  @Input() data: string = '';

  private http = inject(HttpClient);
  private destroyRef = inject(DestroyRef);

  ngOnInit(): void {
    this.http.get(`/api/data/${this.data}`)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(/*...*/);
  }
}
```

---

## 7. Edge Case: `ngOnChanges` for Input Validation

If you need to react to `@Input()` changes *after* initialization (not just the first set), use `ngOnChanges`:

```typescript
export class ValidatedComponent implements OnChanges, OnInit {
  @Input() email: string = '';
  private validEmail = false;

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['email']) {
      this.validEmail = this.validateEmail(changes['email'].currentValue);
    }
  }

  ngOnInit(): void {
    // Validation has already run by this point
    if (this.validEmail) { /* ... */ }
  }
}
```

---

## Summary

| | Constructor | `ngOnInit` |
|---|---|---|
| Fires when | Class is instantiated | After Angular sets up bindings |
| DI / injected services | ✅ Available | ✅ Available |
| `@Input()` properties | ❌ Undefined | ✅ Available |
| HTTP calls / subscriptions | ❌ Avoid | ✅ Correct place |
| `@ViewChild` references | ❌ Not ready | ❌ Use `ngAfterViewInit` |

**Rule of thumb:** If it depends on Angular's binding system or lifecycle, it belongs in `ngOnInit`. The constructor is reserved for dependency injection and simple property initialization.