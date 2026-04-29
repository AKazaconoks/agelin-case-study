<!-- before / php-pro / php-pro-2-self-vs-this / run 3 -->

**Duration**: 52.1s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the answer from the `@php-pro` agent:

---

## `self` vs `$this` in PHP: A Complete Guide

Understanding the difference between `self` and `$this` is fundamental to writing correct object-oriented PHP. They serve completely different purposes and are not interchangeable.

---

### The Short Answer

| Keyword | Refers to | Context |
|---|---|---|
| `$this` | The current **object instance** | Instance (non-static) methods only |
| `self` | The **class in which the code is written** | Both static and instance methods |
| `static` | The **class that was called at runtime** | Both static and instance methods (PHP 5.3+) |

---

### `$this` — The Object Instance

`$this` is a reference to the **current object** — the specific instance on which a method was called. It only exists inside instance methods (non-static). Through `$this`, you access instance properties and call instance methods.

```php
class Counter
{
    private int $count = 0;

    public function increment(): void
    {
        $this->count++; // Access instance property
    }

    public function getCount(): int
    {
        return $this->count; // Each object has its own $count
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

`$this` does not exist in a static method. Calling it there will produce a fatal error at runtime.

---

### `self` — The Defining Class

`self` is a reference to the **class where the code is physically written**, resolved at compile time. It is used to access static properties, static methods, and class constants without going through late static binding.

```php
class MathHelper
{
    public static float $pi = 3.14159;

    public static function circleArea(float $radius): float
    {
        return self::$pi * $radius * $radius; // Access static property
    }
}

echo MathHelper::circleArea(5.0); // 78.53975
```

---

### Inheritance and Late Static Binding

This is the most important and commonly misunderstood distinction. `self` is bound to the **class where the method is defined**, not the class that called it.

#### The Problem with `self` in Inheritance

```php
class ParentModel
{
    public static function create(): static
    {
        return new self(); // Always creates ParentModel, never a subclass!
    }
}

class ChildModel extends ParentModel {}

$obj = ChildModel::create();
echo get_class($obj); // "ParentModel" — probably NOT what you wanted!
```

#### The Solution: `static::` (Late Static Binding, PHP 5.3+)

`static::` defers resolution to **runtime**, using the class that was actually invoked:

```php
class ParentModel
{
    public static function create(): static
    {
        return new static(); // Resolved at runtime to the calling class
    }
}

class ChildModel extends ParentModel {}

$obj = ChildModel::create();
echo get_class($obj); // "ChildModel" — correct!
```

A real-world repository example:

```php
abstract class BaseRepository
{
    protected static string $table = 'base';

    public static function getTableViaSelf(): string
    {
        return self::$table; // Always "base" — locked to BaseRepository
    }

    public static function getTableViaStatic(): string
    {
        return static::$table; // Resolved at runtime
    }
}

class UserRepository extends BaseRepository
{
    protected static string $table = 'users';
}

echo UserRepository::getTableViaSelf();    // "base"  — wrong!
echo UserRepository::getTableViaStatic();  // "users" — correct!
```

---

### Practical Decision Guide

| Scenario | Use |
|---|---|
| Access instance property | `$this->property` |
| Call instance method | `$this->method()` |
| Access static property (no inheritance) | `self::$property` |
| Access class constant (no inheritance) | `self::CONST` |
| Access static property (with inheritance) | `static::$property` |
| Factory / `new` in base class | `new static()` |
| `new` that must always be this exact class | `new self()` |

**Practical rule of thumb:** Prefer `static::` over `self::` in any code that might be inherited. Reserve `self::` only when you deliberately want to prevent late static binding — primarily for constants and private members not meant to participate in polymorphism.