<!-- after / angular-expert / so-35763730-constructor-vs-ngoninit / run 3 -->

**Duration**: 62.8s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 62.82s > 45s

---
Here is the Angular expert's answer:

---

# Angular Constructor vs `ngOnInit`: When and Why

## Constructor: Class Instantiation Phase

The `constructor` fires during **class instantiation**, before Angular has initialized any component-specific features. At this point:

- **Dependency injection is available** (services are injected)
- **`@Input()` properties are NOT set** (the parent hasn't passed data yet)
- **The template is NOT rendered**
- **Change detection hasn't run**

```typescript
@Component({ selector: 'app-user-profile', template: `<h1>{{user?.name}}</h1>` })
export class UserProfileComponent {
  @Input() user!: User;

  constructor(private userService: UserService) {
    console.log(this.user); // undefined — Input not set yet
    // ✅ Store injected dependencies
    // ❌ Don't access @Input properties or make HTTP calls
  }
}
```

---

## `ngOnInit`: Component Initialization Phase

`ngOnInit` fires **after** Angular has:

1. Created the component instance
2. **Set all `@Input()` properties** from parent bindings
3. Initialized the component's view
4. Run the first change detection cycle

```typescript
export class UserProfileComponent implements OnInit {
  @Input() user!: User;

  constructor(private userService: UserService) { }

  ngOnInit() {
    console.log(this.user); // ✅ Available — parent has passed the data
  }
}
```

---

## Why `@Input()` Properties Are Absent in the Constructor

Angular's initialization sequence is:

1. `new ComponentClass()` → constructor runs
2. Angular sets `@Input()` properties from the parent template
3. Angular calls `ngOnInit()`

```typescript
// Parent: <app-user-profile [user]="selectedUser"></app-user-profile>

export class UserProfileComponent {
  @Input() user!: User;

  constructor() {
    console.log(this.user); // undefined — bindings not processed yet
  }

  ngOnInit() {
    console.log(this.user); // ✅ User object from parent
  }
}
```

---

## Dependency Injection Belongs in the Constructor

The constructor is the **only place** Angular can inject dependencies. Store references there, then use them in `ngOnInit`:

```typescript
@Component({ ... })
export class OrdersComponent {
  constructor(
    private ordersService: OrdersService,
    private router: Router,
  ) {
    // ✅ Store DI references; keep constructor lean
  }

  ngOnInit() {
    this.ordersService.getOrders().subscribe(...); // ✅ Use them here
  }
}
```

---

## Side-Effects and Async Work Belong in `ngOnInit`

HTTP calls, subscriptions, and DOM interactions belong in `ngOnInit` because the component is fully initialized:

```typescript
export class ProductListComponent implements OnInit, OnDestroy {
  @Input() categoryId!: string;
  private destroy$ = new Subject<void>();

  constructor(private productService: ProductService) { }

  ngOnInit() {
    // ✅ categoryId is available from the parent now
    this.productService.getByCategory(this.categoryId)
      .pipe(takeUntil(this.destroy$))
      .subscribe(products => this.products = products);
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
```

---

## Important Caveats

**1. `ngOnInit` fires exactly once.** To react to later input changes, use `ngOnChanges`:

```typescript
ngOnChanges(changes: SimpleChanges) {
  if (changes['interval'] && !changes['interval'].firstChange) {
    this.updateTimer(this.interval);
  }
}
```

**2. Services have no `ngOnInit`.** They only have a constructor. Because Angular injects a service's own dependencies before calling its constructor, everything you need is already available inside it.

**3. Testing.** When unit-testing without `TestBed`, call `ngOnInit()` manually after setting any `@Input()` properties so initialization logic runs in the correct order.

**4. Modern Angular (`inject()` + signals).** The rule is unchanged. Signal-based inputs (`input.required<T>()`) are also unavailable inside the constructor — read them only from `ngOnInit` onward.

---

## Quick Reference

| | `constructor` | `ngOnInit` |
|---|---|---|
| When it runs | Class instantiation | After first change detection |
| `@Input()` available? | No | Yes |
| DI / injected services | Yes | Yes (already stored) |
| HTTP calls / subscriptions | No | Yes |
| Fires how many times? | Once | Once |

**Rule of thumb:** if your initialization logic depends on `@Input()` data, external APIs, or the component being fully ready — put it in `ngOnInit`. If it only needs an injected service reference — the constructor is fine, but keep it lean.