<!-- after / angular-expert / so-35763730-constructor-vs-ngoninit / run 1 -->

**Duration**: 42.6s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
## Angular Constructor vs `ngOnInit`: Lifecycle Timing and Use Cases

The key difference is **when** they execute in Angular's component initialization sequence and **what state** is available at each point.

---

### Execution Timeline

**Constructor** runs first, during TypeScript class instantiation:
- Angular has created the component instance
- Dependency injection is complete
- `@Input()` properties are **not yet set**
- The component's view does **not yet exist**

**`ngOnInit`** runs after Angular's initial setup:
- All `@Input()` properties have been bound by the parent
- The component's view is initialized
- The first change-detection cycle has run

```ts
@Component({
  selector: 'app-user-profile',
  template: `<h1>{{displayName}}</h1>`
})
export class UserProfileComponent implements OnInit {
  @Input() userId!: string;

  displayName = '';

  constructor(private userService: UserService) {
    console.log('Constructor - userId:', this.userId); // undefined!
    // this.loadUserData(); // ❌ Wrong — userId not available yet
  }

  ngOnInit() {
    console.log('ngOnInit - userId:', this.userId); // "123" ✅
    this.loadUserData();
  }

  private loadUserData() {
    this.userService.getUser(this.userId).subscribe(user => {
      this.displayName = user.name;
    });
  }
}
```

---

### What State You Can Rely On

| | Constructor | ngOnInit |
|---|---|---|
| Injected services | ✅ Ready | ✅ Ready |
| `@Input()` properties | ❌ `undefined` | ✅ Bound |
| DOM / View | ❌ Doesn't exist | ✅ Created |
| Own class properties | ✅ Can initialize | ✅ Can read/write |

---

### Which Work Belongs Where

**Constructor — DI and input-independent setup:**
```ts
constructor(
  private http: HttpClient,
  private router: Router,
  private destroyRef: DestroyRef
) {
  // ✅ Router events don't depend on @Input()
  this.router.events
    .pipe(takeUntilDestroyed(this.destroyRef))
    .subscribe(event => this.handleRouteChange(event));

  // ✅ Form initialization has no input dependency
  this.form = this.fb.group({ name: ['', Validators.required] });
}
```

**`ngOnInit` — input-dependent logic:**
```ts
ngOnInit() {
  // ✅ @Input() value is guaranteed here
  this.data$ = this.apiService.getData(this.entityId);

  this.chartConfig = {
    type: this.chartType,   // @Input()
    data: this.initialData  // @Input()
  };
}
```

---

### Common Pitfall

```ts
// ❌ categoryId is undefined — getItems receives undefined
constructor(private apiService: ApiService) {
  this.items$ = this.apiService.getItems(this.categoryId);
}

// ✅ categoryId is bound — works correctly
ngOnInit() {
  this.items$ = this.apiService.getItems(this.categoryId);
}
```

---

### Modern Angular (Signals, v16+)

With signal inputs, `ngOnInit` is often unnecessary because `effect()` is reactive to input changes:

```ts
export class ModernComponent {
  userId = input.required<string>(); // Signal input
  userData = signal<User | null>(null);

  constructor(private userService: UserService) {
    effect(() => {
      const id = this.userId(); // Re-runs whenever userId changes
      this.userService.getUser(id).subscribe(u => this.userData.set(u));
    });
  }
}
```

---

**Rule of thumb:** use the constructor for DI and anything that doesn't need `@Input()` data; use `ngOnInit` for any logic that depends on bound inputs or requires a fully initialized component.