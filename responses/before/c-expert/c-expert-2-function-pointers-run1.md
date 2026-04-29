<!-- before / c-expert / c-expert-2-function-pointers / run 1 -->

**Duration**: 60.6s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 60.60s > 60s

---
Here is the complete answer from the C expert:

---

# Function Pointers in C: A Complete Guide

Function pointers are one of C's most powerful features, allowing you to store the address of functions in variables and call them indirectly. This creates opportunities for callbacks, dynamic function selection, and elegant program architectures.

## 1. How to Declare a Function Pointer

The basic syntax for declaring a function pointer is:
```c
return_type (*pointer_name)(parameter_types);
```

The parentheses around `*pointer_name` are crucial — they ensure the `*` binds to the variable name, not the return type.

```c
// Points to functions taking two ints and returning an int
int (*operation)(int, int);

// Points to functions taking no parameters and returning void
void (*callback)(void);

// Points to functions taking a char* and returning int
int (*string_processor)(char*);
```

## 2. How to Assign the Address of an Existing Function

```c
#include <stdio.h>

int add(int a, int b)      { return a + b; }
int multiply(int a, int b) { return a * b; }
void greet(void)           { printf("Hello, World!\n"); }

int main() {
    // Method 1: Using the function name directly (preferred)
    int (*math_op)(int, int) = add;

    // Method 2: Using the address-of operator (explicit but redundant)
    int (*math_op2)(int, int) = &multiply;

    void (*greeting)(void) = greet;
    return 0;
}
```

> **Note**: A function name without parentheses automatically converts to a pointer to that function, so `add` and `&add` are equivalent.

## 3. How to Call the Function Through the Pointer

```c
int (*operation)(int, int) = add;

// Method 1: Direct call (preferred — cleaner syntax)
int result1 = operation(5, 3);

// Method 2: Explicit dereference (more verbose but equivalent)
int result2 = (*operation)(5, 3);

// Both print 8
printf("Result1: %d, Result2: %d\n", result1, result2);
```

## 4. How to Pass a Function Pointer as a Parameter

```c
#include <stdio.h>

int add(int a, int b)      { return a + b; }
int subtract(int a, int b) { return a - b; }
int multiply(int a, int b) { return a * b; }

// Takes a function pointer as a parameter
int calculate(int x, int y, int (*operation)(int, int)) {
    return operation(x, y);
}

int main() {
    printf("Add:      %d\n", calculate(10, 5, add));      // 15
    printf("Subtract: %d\n", calculate(10, 5, subtract)); //  5
    printf("Multiply: %d\n", calculate(10, 5, multiply)); // 50
    return 0;
}
```

## 5. How to Return a Function Pointer from a Function

The return type syntax is admittedly awkward without `typedef` (see below):

```c
#include <stdio.h>

int add(int a, int b)        { return a + b; }
int subtract(int a, int b)   { return a - b; }
int multiply(int a, int b)   { return a * b; }
int divide_int(int a, int b) { return b != 0 ? a / b : 0; }

// Returns a function pointer — note the syntax
int (*get_operation(char op))(int, int) {
    switch (op) {
        case '+': return add;
        case '-': return subtract;
        case '*': return multiply;
        case '/': return divide_int;
        default:  return NULL;
    }
}

int main() {
    int (*op)(int, int) = get_operation('*');
    if (op != NULL) {
        printf("20 * 4 = %d\n", op(20, 4)); // 80
    }
    return 0;
}
```

## 6. How `typedef` Simplifies the Syntax

`typedef` gives the function pointer type a clean alias, making declarations, parameters, and return types far more readable:

```c
#include <stdio.h>

// Define a type alias for a binary int operation
typedef int (*BinaryOperation)(int, int);

// Define a type alias for an event handler
typedef void (*EventHandler)(const char*);

int add(int a, int b)      { return a + b; }
int multiply(int a, int b) { return a * b; }

void log_event(const char *msg)   { printf("Event: %s\n", msg); }
void alert_event(const char *msg) { printf("ALERT: %s\n", msg); }

// Returning a function pointer — now clean and readable
BinaryOperation get_operation(char op) {
    return (op == '+') ? add : multiply;
}

// Taking both types as parameters — also clean
BinaryOperation process(BinaryOperation op, EventHandler handler, int a, int b) {
    handler("Starting calculation");
    printf("Result: %d\n", op(a, b));
    handler("Calculation complete");
    return op;
}

int main() {
    BinaryOperation math_op  = get_operation('+');
    EventHandler    logger   = log_event;

    process(math_op, logger, 10, 5);

    // Arrays of function pointers also benefit greatly from typedef
    EventHandler handlers[] = { log_event, alert_event };
    handlers[0]("Normal message");
    handlers[1]("Critical message");

    return 0;
}
```

Without `typedef`, `get_operation`'s signature would be the gnarly:
```c
int (*get_operation(char op))(int, int) { ... }
```
With `typedef`: `BinaryOperation get_operation(char op)` — much clearer.

---

## Key Points to Remember

| Point | Detail |
|---|---|
| **Parentheses matter** | `int *f()` = function returning `int*`; `int (*f)()` = pointer to function returning `int` |
| **`f` and `&f` are equivalent** | Both yield the function's address |
| **Check for NULL** | Always guard before calling a pointer that could be NULL |
| **Signatures must match exactly** | Return type and all parameter types must agree |
| **Use `typedef`** | For anything beyond the trivial — it pays off immediately |

## Common Use Cases

- **Callbacks** — GUI event handlers, async completion callbacks
- **Plugin systems** — dynamically selecting behavior at runtime
- **State machines** — each state is a function, transitions swap the pointer
- **Algorithm selection** — choose a sort/search strategy at runtime
- **Polymorphism** — implement OOP-style virtual dispatch in plain C