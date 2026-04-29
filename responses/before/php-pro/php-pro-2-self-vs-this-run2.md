<!-- before / php-pro / php-pro-2-self-vs-this / run 2 -->

**Duration**: 58.7s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
## `self` vs `$this` in PHP: A Complete Guide

Understanding the difference between `self` and `$this` is fundamental to object-oriented PHP. They serve entirely different purposes, and confusing them leads to subtle, hard-to-debug bugs — especially in inheritance hierarchies.

---

### The Core Distinction

| | `$this` | `self` |
|---|---|---|
| What it is | A reference to the **current object instance** | A reference to the **class in which the code is written** |
| Requires instantiation | Yes | No |
| Resolves via inheritance | Yes (late/dynamic) | No (early/static) |
| Used with | `->` (object operator) | `::` (scope resolution operator) |
| Usable in static methods | No | Yes |

---

### `$this` — The Instance Reference

`$this` refers to the specific object that was instantiated. It gives you access to instance properties and methods, and it resolves **at runtime** based on what object is actually calling the method.

```php
<?php
declare(strict_types=1);

class BankAccount
{
    private float $balance;

    public function __construct(float $initialBalance)
    {
        $this->balance = $initialBalance;
    }

    public function deposit(float $amount): void
    {
        $this->balance += $amount;
    }

    public function getBalance(): float
    {
        return $this->balance;
    }
}

$accountA = new BankAccount(100.0);
$accountB = new BankAccount(500.0);

$accountA->deposit(50.0);

echo $accountA->getBalance(); // 150
echo $accountB->getBalance(); // 500 — completely unaffected
```

`$this` is **unavailable in static methods** — there is no object instance in that context, so using it there is a fatal error.

---

### `self` — The Class Reference

`self` always resolves to the **class where the code is physically written**, regardless of which subclass is used at runtime. It accesses static properties, static methods, class constants, and can create new instances of the defining class.

```php
<?php
declare(strict_types=1);

class Counter
{
    private static int $count = 0;

    public static function increment(): void
    {
        self::$count++;
    }

    public static function getCount(): int
    {
        return self::$count;
    }
}

Counter::increment();
Counter::increment();
echo Counter::getCount(); // 2
```

---

### The Critical Gotcha: Inheritance and Late Static Binding

This is where most developers get tripped up. `self` uses **early binding** — it always refers to the class where the method is *defined*, not the class that was *called*.

```php
<?php
declare(strict_types=1);

class ParentClass
{
    public static function createWithSelf(): static
    {
        return new self(); // ALWAYS creates a ParentClass, even when called on a child
    }

    public static function createWithStatic(): static
    {
        return new static(); // creates whichever class was actually called
    }
}

class ChildClass extends ParentClass {}

$fromSelf   = ChildClass::createWithSelf();   // returns a ParentClass instance!
$fromStatic = ChildClass::createWithStatic(); // returns a ChildClass instance

var_dump($fromSelf   instanceof ChildClass); // bool(false) — surprising!
var_dump($fromStatic instanceof ChildClass); // bool(true)
```

The fix is **`static::`** — **Late Static Binding (LSB)**, introduced in PHP 5.3. It resolves to the class that was actually used at the call site.

---

### Using Both Together in an Instance Method

`self` and `$this` can coexist in the same non-static method:

```php
<?php
declare(strict_types=1);

class Config
{
    private static array $defaults = ['timeout' => 30, 'retries' => 3];
    private array $settings;

    public function __construct(array $overrides = [])
    {
        $this->settings = array_merge(self::$defaults, $overrides); // both!
    }

    public function get(string $key): mixed
    {
        return $this->settings[$key] ?? null;
    }

    public static function getDefault(string $key): mixed
    {
        return self::$defaults[$key] ?? null; // no $this here
    }
}
```

---

### Summary of Rules

Use **`$this`** when:
- Accessing or mutating an instance property (`$this->name`)
- Calling another instance method on the same object (`$this->validate()`)
- You are in a non-static method context

Use **`self::`** when:
- Accessing a static property/method and you explicitly want the **defining class**, not the calling class
- You are in a static method (where `$this` is unavailable)
- Accessing a class constant that subclasses won't override

Use **`static::`** (late static binding) when:
- In a static method but you want to respect subclass overriding — especially in factory methods, singletons, or overridable constants

Use **`parent::`** when:
- Explicitly calling an overridden method from the parent class (`parent::__construct()`)

---

### Quick Reference

```php
<?php
declare(strict_types=1);

class Base
{
    protected static string $name = 'Base';

    public static function selfName(): string   { return self::$name; }
    public static function staticName(): string { return static::$name; }
}

class Child extends Base
{
    protected static string $name = 'Child';
}

echo Base::selfName();    // Base
echo Child::selfName();   // Base  <-- self:: ignores inheritance!

echo Base::staticName();  // Base
echo Child::staticName(); // Child <-- static:: respects inheritance
```

When building base classes meant to be extended, **`static::` is usually the safer choice** in inheritable code. Use `self::` only when you specifically want to pin behavior to the defining class and prevent subclass overriding.