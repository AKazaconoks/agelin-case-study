<!-- before / php-pro / php-pro-2-self-vs-this / run 1 -->

**Duration**: 53.6s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the php-pro agent's answer:

---

## `self` vs `$this` in PHP: A Comprehensive Guide

### The Core Distinction

| | `$this` | `self` |
|---|---|---|
| Type | Pseudo-variable (object reference) | Language keyword (class reference) |
| Resolves to | The **instance** at runtime | The **class where the code is written**, at compile time |
| Used with | `->` (object operator) | `::` (scope resolution operator) |
| Available in | Instance (non-static) methods only | Both static and instance methods |
| Polymorphism | Yes — follows the actual object type | No — always the defining class |

---

### `$this`: The Instance Reference

`$this` refers to the **current object instance**. It is only available inside non-static methods.

```php
class BankAccount
{
    private float $balance;

    public function __construct(float $initialBalance)
    {
        $this->balance = $initialBalance; // this specific instance
    }

    public function deposit(float $amount): void
    {
        $this->balance += $amount;
    }
}
```

---

### `self`: The Compile-Time Class Reference

`self` resolves to the **class where the keyword is physically written** — at compile time, not runtime.

```php
class Counter
{
    private static int $count = 0;

    public static function increment(): void
    {
        self::$count++; // always Counter::$count
    }
}
```

---

### The Critical Inheritance Trap With `self`

Because `self` is compile-time, it **breaks polymorphism**:

```php
class ParentModel
{
    protected static string $table = 'parents';

    public static function getTable(): string
    {
        return self::$table; // ALWAYS ParentModel::$table
    }
}

class ChildModel extends ParentModel
{
    protected static string $table = 'children';
}

echo ChildModel::getTable(); // "parents" — WRONG! Expected "children"
```

---

### `static`: Late Static Binding (PHP 5.3+)

`static::` resolves to the class that was **actually called** at runtime:

```php
class ParentModel
{
    protected static string $table = 'parents';

    public static function getTable(): string
    {
        return static::$table; // resolves to the CALLED class
    }

    public static function find(): static
    {
        return new static(); // instantiates the called class
    }
}

echo ChildModel::getTable(); // "children" — correct
$obj = ChildModel::find();
var_dump($obj instanceof ChildModel); // true — correct
```

This is the pattern Laravel's Eloquent ORM is built upon.

---

### Practical Decision Guide

- **Use `$this->`** — accessing/mutating instance properties or calling instance methods
- **Use `self::`** — constants or static members that must NOT be overridden (e.g., Singleton pattern)
- **Use `static::`** — any static member in inheritable code (default choice over `self` when subclassing is possible)

---

### Summary

- `$this` — runtime reference to the **current object instance**; only exists in non-static methods
- `self` — compile-time reference to the **defining class**; inheritance-unaware
- `static` (PHP 5.3+) — runtime equivalent of `self` that respects inheritance; prefer this over `self` in any code that may be subclassed