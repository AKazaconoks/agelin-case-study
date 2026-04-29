<!-- after / c-expert / c-expert-2-function-pointers / run 3 -->

**Duration**: 67.1s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 67.13s > 60s

---
# Function Pointers in C: A Comprehensive Guide

Function pointers are one of C's most powerful features, enabling dynamic function calls, callback mechanisms, and flexible program architecture. Here's a systematic breakdown of all the essential concepts.

---

## 1. Declaring Function Pointers

A function pointer declaration mirrors the function signature it will point to, but wraps the pointer name in parentheses with an asterisk.

```c
/* Syntax: return_type (*pointer_name)(parameter_types) */
int  (*operation)(int, int);        /* points to: int f(int, int)   */
void (*callback)(void);             /* points to: void f(void)       */
char *(*string_func)(const char *); /* points to: char *f(const char*) */
```

The parentheses around `(*pointer_name)` are critical — omit them and you'd declare a *function returning a pointer*, not a *pointer to a function*.

---

## 2. Assigning Function Addresses

```c
#include <stdio.h>

int add(int a, int b)      { return a + b; }
int multiply(int a, int b) { return a * b; }

int main(void) {
    int (*op)(int, int) = add;    /* implicit address-of  */
    int (*op2)(int, int) = &add;  /* explicit address-of — same result */

    op = multiply;                /* reassignment is fine */
    return 0;
}
```

`add` and `&add` yield identical addresses. The function name without parentheses automatically decays to a pointer in most contexts.

---

## 3. Calling Through a Pointer

```c
int (*operation)(int, int) = subtract;

int r1 = (*operation)(10, 3);  /* explicit dereference */
int r2 =   operation (10, 3);  /* implicit dereference — preferred */
/* both produce 7 */
```

The implicit syntax is cleaner and far more common in real codebases.

---

## 4. Passing Function Pointers as Parameters

This is the foundation for callbacks, the strategy pattern, and library APIs like `qsort` and `signal`.

```c
#include <stdio.h>

int add(int a, int b)      { return a + b; }
int multiply(int a, int b) { return a * b; }

/* Higher-order function */
int calculate(int x, int y, int (*op)(int, int)) {
    return op(x, y);
}

void process_array(int arr[], size_t len, void (*fn)(int)) {
    for (size_t i = 0; i < len; i++) fn(arr[i]);
}

void print_squared(int n) { printf("%d^2 = %d\n", n, n * n); }

int main(void) {
    printf("%d\n", calculate(5, 3, add));       /* 8  */
    printf("%d\n", calculate(5, 3, multiply));  /* 15 */

    int nums[] = {1, 2, 3, 4};
    process_array(nums, 4, print_squared);
    return 0;
}
```

---

## 5. Returning Function Pointers from Functions

The raw syntax is dense but follows the same "declaration mimics use" rule:

```c
#include <stdio.h>

int add(int a, int b)      { return a + b; }
int subtract(int a, int b) { return a - b; }
int multiply(int a, int b) { return a * b; }

/* Returns: pointer to function (int, int) -> int */
int (*get_operation(char op))(int, int) {
    switch (op) {
        case '+': return add;
        case '-': return subtract;
        case '*': return multiply;
        default:  return NULL;
    }
}

int main(void) {
    int (*fn)(int, int) = get_operation('+');
    if (fn) printf("15 + 7 = %d\n", fn(15, 7));
    return 0;
}
```

Read the return type as: "function taking `char`, returning pointer to function taking two `int`s and returning `int`."

---

## 6. Simplifying Everything with `typedef`

`typedef` creates a named alias for a function pointer type, making all of the above dramatically more readable.

```c
#include <stdio.h>

typedef int  (*BinaryOp)(int, int);
typedef void (*EventHandler)(const char *);

int  add(int a, int b)           { return a + b; }
int  multiply(int a, int b)      { return a * b; }
void on_error(const char *msg)   { printf("Error: %s\n", msg); }

/* Parameter type is now just BinaryOp */
int calculate(int x, int y, BinaryOp op) { return op(x, y); }

/* Return type is now just BinaryOp */
BinaryOp select_op(int choice) {
    return (choice == 1) ? add : multiply;
}

int main(void) {
    BinaryOp     op      = select_op(1);
    EventHandler handler = on_error;

    printf("%d\n", calculate(8, 4, op));
    handler("Something went wrong");
    return 0;
}
```

**Before `typedef`:** `int (*get_operation(char))(int, int)`
**After `typedef`:** `BinaryOp get_operation(char)` — same semantics, vastly clearer.

---

## Quick Reference

| Task | Raw syntax | With `typedef BinaryOp` |
|---|---|---|
| Declare | `int (*f)(int,int);` | `BinaryOp f;` |
| Assign | `f = add;` | `f = add;` |
| Call | `f(3, 4);` | `f(3, 4);` |
| Parameter | `void g(int (*op)(int,int))` | `void g(BinaryOp op)` |
| Return | `int (*h(void))(int,int)` | `BinaryOp h(void)` |

---

## Key Caveats

- **Always NULL-check** before calling a function pointer received from an external source — calling through `NULL` is undefined behavior (typically a crash).
- **No arithmetic** on function pointers — comparing for equality (`==`) is fine, but arithmetic is UB.
- Function pointer **size is not guaranteed** to equal `void *`; don't round-trip through `void *`.