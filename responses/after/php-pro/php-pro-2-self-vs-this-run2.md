<!-- after / php-pro / php-pro-2-self-vs-this / run 2 -->

**Duration**: 52.7s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the php-pro agent's answer:

---

## `$this` vs `self` in PHP — and when to use `static`

---

### `$this` — the current object instance

`$this` is a reference to the **current object instance**. It is only available inside non-static methods (and constructors), and it always refers to the specific object on which the method was called.

Use `$this` when you need to access **instance properties or instance methods** — things that belong to a particular object, not to the class as a whole.

```php
<?php

class Counter
{
    private int $count = 0;

    public function increment(): void
    {
        $this->count++;   // acts on this specific instance
    }

    public function getCount(): int
    {
        return $this->count;
    }
}

$a = new Counter();
$b = new Counter();

$a->increment();
$a->increment();
$b->increment();

echo $a->getCount(); // 2
echo $b->getCount(); // 1 — separate instance, separate state
```

`$this` does not exist in a static method. PHP will emit a fatal error if you try to use it there.

---

### `self` — the class in which the code is written

`self` is a reference to the **class that contains the code at the time it was written**. It resolves at **compile time**, not at runtime.

Use `self` when you need to access **static properties, static methods, or class constants** that belong to the defining class itself.

```php
<?php

class Registry
{
    private static array $items = [];

    public static function add(string $key, mixed $value): void
    {
        self::$items[$key] = $value;   // refers to Registry::$items
    }

    public static function get(string $key): mixed
    {
        return self::$items[$key] ?? null;
    }

    public static function create(): static
    {
        return new self();   // instantiates Registry, not a subclass
    }
}
```

---

### Key differences at a glance

|  | `$this` | `self` |
|---|---|---|
| What it refers to | The current object instance | The class in which the code is written |
| Resolved at | Runtime | Compile time |
| Available in static methods? | No | Yes |
| Available in instance methods? | Yes | Yes |
| Affected by inheritance? | Yes (it is whatever object was created) | No (always the defining class) |

---

### The inheritance trap — why `self` can surprise you

Because `self` is resolved at **compile time**, it always refers to the class where the method is physically defined — even when called on a subclass.

```php
<?php

class Base
{
    public static function create(): static
    {
        return new self();   // always instantiates Base, never a subclass
    }

    public static function className(): string
    {
        return self::class;  // always returns "Base"
    }
}

class Child extends Base {}

$obj = Child::create();
var_dump($obj instanceof Child); // bool(false) — got a Base, not a Child
var_dump($obj instanceof Base);  // bool(true)

echo Child::className(); // "Base" — probably not what you wanted
```

---

### `static` — late static binding (PHP 5.3+)

PHP 5.3 introduced `static::` to solve exactly this problem. Unlike `self`, `static` is resolved at **runtime** and refers to the class that was actually called.

```php
<?php

class Base
{
    public static function create(): static
    {
        return new static();   // instantiates whichever class was called
    }

    public static function className(): string
    {
        return static::class;  // returns the called class, not the defining one
    }
}

class Child extends Base {}

$obj = Child::create();
var_dump($obj instanceof Child); // bool(true) — correct

echo Child::className(); // "Child"
echo Base::className();  // "Base"
```

This is called **Late Static Binding (LSB)** and is essential for factory methods, singleton patterns, or any static method in a class you expect to be subclassed.

---

### Practical decision guide

```
Do you need instance state (properties/methods on a specific object)?
    Yes → use $this

Do you need static/class-level state and...
    ...the class will never be subclassed, or you explicitly want
       the defining class regardless of call site?
        → use self::

    ...the class may be subclassed and you want polymorphic
       static behaviour?
        → use static::
```

---

### Summary

- **`$this`** — instance context only; the concrete object you are working with right now.
- **`self`** — compile-time class reference; always resolves to the class where the source code lives, regardless of how it is called.
- **`static`** — runtime class reference (late static binding); resolves to the class that was actually invoked, making static methods polymorphic across an inheritance hierarchy.

In modern PHP (8.x), the same rules apply. The only addition worth knowing is that `static` is now also a valid return type hint, formalising the fluent/self-returning pattern that was previously expressed via `@return static` in docblocks.