<!-- before / angular-expert / so-35763730-constructor-vs-ngoninit / run 1 -->

**Duration**: 57.4s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 57.37s > 45s

---
Here is the Angular expert's answer:

---

## Angular Constructor vs `ngOnInit`: Understanding the Lifecycle Difference

The key difference lies in **when** these methods execute in Angular's component lifecycle and **what** has been initialized at each point.

---

### 1. Constructor: Timing and Limitations

The **constructor** fires **immediately** when Angular instantiates the component class, but at this point:

- **Available:** Dependency injection, class property initialization
- **Not available:** `@Input()` properties, the view, child components, Angular-specific bindings

```typescript
@Component({ selector: 'app-child', template: '<p>Name: {{name}}</p>' })
export class ChildComponent {
  @Input() name: string;

  constructor(private http: HttpClient) {
    console.log('Constructor:', this.name); // undefined!
  }
}
```

---

### 2. `ngOnInit`: Timing and Guarantees

**`ngOnInit`** fires **after** Angular has:

- Set all `@Input()` properties
- Performed the first change detection cycle
- Initialized the component's view

```typescript
export class ChildComponent implements OnInit {
  @Input() name: string;

  constructor(private http: HttpClient) {
    console.log('Constructor:', this.name); // undefined
  }

  ngOnInit() {
    console.log('ngOnInit:', this.name); // 'John' ✅
  }
}
```

---

### 3. Why `@Input()` Properties Are Absent in the Constructor

Angular's instantiation follows this exact sequence:

1. **Constructor called** → Class is instantiated, DI resolves
2. **Input binding resolution** → Angular evaluates parent template bindings and assigns values
3. **`ngOnInit` called** → All inputs guaranteed to be set

The parent passes `[name]="userInfo.name"`, but Angular needs time to parse the template and evaluate that expression — it happens **between** constructor and `ngOnInit`.

---

### 4. Dependency Injection Belongs in the Constructor

The constructor is the **right** place for DI, because Angular's injector is fully operational at class instantiation:

```typescript
constructor(
  private http: HttpClient,
  private router: Router,
  @Inject(API_BASE_URL) private apiUrl: string
) {
  // All injected dependencies immediately available
}
```

---

### 5. Practical Guidelines

| Task | Constructor | `ngOnInit` |
|------|-------------|------------|
| Store injected services | ✅ | — |
| Set default property values | ✅ | — |
| Use `@Input()` values | ❌ | ✅ |
| HTTP calls | ❌ | ✅ |
| Set up subscriptions | ❌ | ✅ |
| Complex initialization logic | ❌ | ✅ |

---

### 6. Complete Example

```typescript
@Component({
  selector: 'app-user-profile',
  template: `<div *ngIf="user"><h2>{{user.name}}</h2></div>`
})
export class UserProfileComponent implements OnInit, OnDestroy {
  @Input() userId: string;

  user: User;
  isLoading = false;
  private destroy$ = new Subject<void>();

  constructor(
    private userService: UserService,
    private logger: LoggerService
  ) {
    // ✅ DI dependencies are ready
    this.logger.info('Component created');

    // ❌ Don't do this — userId is undefined here!
    // if (this.userId) { this.loadUser(this.userId); }
  }

  ngOnInit() {
    // ✅ userId is now set by the parent
    if (this.userId) {
      this.isLoading = true;
      this.userService.getUser(this.userId)
        .pipe(takeUntil(this.destroy$))
        .subscribe(user => {
          this.user = user;
          this.isLoading = false;
        });
    }

    // ✅ Safe to set up reactive streams
    this.userService.userUpdated$
      .pipe(takeUntil(this.destroy$))
      .subscribe(user => {
        if (user.id === this.userId) this.user = user;
      });
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
```

---

### Summary

- **Constructor** = class instantiation + DI only. Keep it lean: store injected services, set simple defaults, nothing more.
- **`ngOnInit`** = Angular initialization complete. This is where you act on `@Input()` values, make HTTP requests, and wire up subscriptions.

The separation exists because Angular's data-binding and change-detection pipeline runs *after* the constructor returns. Respecting this boundary makes your components predictable and straightforward to unit-test.