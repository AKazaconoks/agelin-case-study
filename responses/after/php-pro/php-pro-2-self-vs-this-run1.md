<!-- after / php-pro / php-pro-2-self-vs-this / run 1 -->

**Duration**: 52.4s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
## `self` vs `$this` in PHP — A Complete Guide

This is one of PHP's most frequently misunderstood distinctions. Here's the full breakdown:

---

### The Core Distinction

|  | `$this` | `self` |
|---|---|---|
| What it refers to | The current object instance | The class where the code is **lexically defined** |
| Requires an instance | Yes | No |
| Used with | `->` (object operator) | `::` (scope resolution operator) |
| Resolves to | Determined at runtime | Determined at compile time |
| Accesses | Instance members | Static members, constants, static methods |

---

### 1. `$this` — The Instance Reference

Only available inside a non-static method. Refers to whichever object the method was called on.

```php
class Counter
{
    private int $count = 0;

    public function increment(): static
    {
        $this->count++;   // accesses THIS object's property
        return $this;     // returns THIS object (fluent interface)
    }
}
```

Using `$this` in a static method causes a fatal error:

```php
public static function bad(): void
{
    echo $this->something; // Fatal: Using $this when not in object context
}
```

---

### 2. `self` — The Lexical Class Reference

`self` always resolves to the class **in which the keyword is written**, regardless of what subclass called it at runtime.

```php
class Registry
{
    private static int $instanceCount = 0;

    public function __construct()
    {
        self::$instanceCount++; // always refers to Registry::$instanceCount
    }
}
```

---

### 3. The Critical Inheritance Trap

Because `self` is compile-time bound, it **does not follow inheritance**:

```php
class ParentClass
{
    public static function create(): static
    {
        return new self(); // ALWAYS creates a ParentClass — ignores child!
    }
}

class ChildClass extends ParentClass {}

$obj = ChildClass::create();
var_dump($obj instanceof ChildClass); // bool(false) — surprising!
```

---

### 4. `static` — Late Static Binding (PHP 5.3+)

Use `static` when the behaviour should survive inheritance correctly:

```php
class ParentClass
{
    public static function create(): static
    {
        return new static(); // resolves to the ACTUAL calling class
    }
}

$obj = ChildClass::create();
var_dump($obj instanceof ChildClass); // bool(true)
```

---

### 5. Quick Decision Guide

```
Inside a static method (no object)?
    YES → must use self:: or static::
    NO  →
        Accessing an instance property/method?
            YES → use $this->
        Accessing a static/constant?
            Should it be inherited correctly by subclasses?
                YES → use static::
                NO  → use self::
```

---

### PHP 7/8 Notes

- **PHP 8.0**: Calling non-static methods statically (which produced `E_DEPRECATED`) now throws a fatal error — `$this` and static contexts are truly separate.
- **`new static()` vs `new self()`**: This distinction is as important in PHP 8.3 as it was in PHP 5.3 — it's a design question, not a version question.

---

**Summary:**
- **`$this`** — operate on the current instance; only valid in non-static methods
- **`self`** — static/constant access pinned to the class you're writing; inheritance won't override it
- **`static`** — static/constant access that resolves to whichever subclass is actually invoked at runtime