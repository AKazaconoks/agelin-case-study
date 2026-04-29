<!-- after / php-pro / php-pro-2-self-vs-this / run 3 -->

**Duration**: 58.3s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
## `self` vs `$this` in PHP

The short version: **`$this`** refers to the current object instance (runtime); **`self`** refers to the class where the keyword is *written* (compile time).

---

### `$this` — the instance reference

Only exists inside non-static methods. Points to the actual object the method was called on.

```php
class Invoice
{
    private float $amount;

    public function __construct(float $amount)
    {
        $this->amount = $amount;        // instance property
    }

    public function withTax(float $rate): static
    {
        $copy = clone $this;
        $copy->amount *= (1 + $rate);
        return $copy;
    }
}
```

- Only valid in **instance** (non-static) context — fatal error inside static methods.
- If a subclass instance calls a parent method, `$this` still refers to the **subclass instance**.
- Used to access/mutate instance properties and call instance methods.

---

### `self::` — the lexically-bound class reference

Resolves to the **class where the keyword is physically written**, regardless of which class called it.

```php
class Registry
{
    private static array $items = [];

    public static function register(string $key, mixed $value): void
    {
        self::$items[$key] = $value;   // always Registry::$items
    }

    public static function create(): static
    {
        return new self();  // always instantiates Registry, even when called on a subclass
    }
}
```

- Works in both **static and instance** contexts.
- `new self()` always creates an instance of the **defining class** — a common bug in inheritance.

---

### The critical inheritance difference

```php
class Base
{
    public static function createWithSelf(): static
    {
        return new self();    // ALWAYS Base, even when called as Child::createWithSelf()
    }

    public static function createWithStatic(): static
    {
        return new static();  // Late Static Binding: respects the CALLING class
    }
}

class Child extends Base {}

Child::createWithSelf();   // returns Base  <-- probably a bug
Child::createWithStatic(); // returns Child <-- correct
```

This is why PHP 5.3 introduced **`static::`** (Late Static Binding).

---

### When to use each

| Keyword | Use when… |
|---|---|
| `$this` | Accessing instance properties/methods, fluent `return $this`, `clone $this` |
| `self::` | You *intentionally* want to pin to the defining class (private statics, constants that must not be overridden) |
| `static::` | Factory methods, singleton patterns, any inherited static that should respect the calling class |

---

### Summary table

| | `$this` | `self::` | `static::` |
|---|---|---|---|
| Type | Object instance | Class (lexical) | Class (runtime / LSB) |
| Static context | Fatal error | Works | Works |
| Inheritance-aware | Yes (it's the object) | **No** | **Yes** |
| Typical use | Instance properties & methods | Pinned static references | Overridable statics & factories |

**Rule of thumb:** use `$this` for anything on the object, `static::` for anything on the class when subclasses are involved, and `self::` only when you explicitly want to prevent subclass override of the resolved target.