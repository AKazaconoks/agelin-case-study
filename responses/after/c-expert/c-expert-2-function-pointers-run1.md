<!-- after / c-expert / c-expert-2-function-pointers / run 1 -->

**Duration**: 48.9s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
# Function Pointers in C: Complete Guide

Function pointers are one of C's most powerful features, allowing you to store function addresses in variables and use them for callbacks, jump tables, and dynamic dispatch.

---

## 1. Declaring a Function Pointer

The syntax follows the pattern: `return_type (*pointer_name)(parameter_types)`

```c
int (*func_ptr)(int, int);              /* pointer to function returning int, taking two ints */
void (*callback)(void);                 /* pointer to function returning void, no parameters */
char* (*string_proc)(const char*, int); /* pointer to function returning char*, taking const char* and int */
```

The parentheses around `*pointer_name` are crucial — without them you'd declare a function *returning* a pointer, not a pointer to a function.

---

## 2. Assigning Function Addresses

You can assign either by using the function name directly or with the explicit `&` operator — both are identical:

```c
int (*operation)(int, int);
operation = add;        /* function name implicitly converts to its address */
operation = &multiply;  /* explicit address-of (equivalent) */
```

---

## 3. Calling Through the Pointer

Two syntaxes exist; the implicit form is more common:

```c
int result1 = (*operation)(5, 3);  /* explicit dereference */
int result2 = operation(5, 3);     /* implicit dereference — preferred */
```

---

## 4. Passing Function Pointers as Parameters

This is the cornerstone of callbacks:

```c
void apply_operation(int a, int b, int (*op)(int, int)) {
    int result = op(a, b);
    printf("Result: %d\n", result);
}

apply_operation(10, 5, add);       /* prints "Result: 15" */
apply_operation(10, 5, multiply);  /* prints "Result: 50" */
```

---

## 5. Returning Function Pointers

Functions can return pointers to other functions. The raw syntax is admittedly ugly:

```c
int (*get_operation(char op_char))(int, int) {
    switch (op_char) {
        case '+': return add;
        case '*': return multiply;
        default:  return NULL;
    }
}

int (*chosen_op)(int, int) = get_operation('+');
if (chosen_op != NULL)
    printf("%d\n", chosen_op(7, 3));  /* calls add(7, 3) → 10 */
```

---

## 6. `typedef` Simplification

`typedef` dramatically cleans up the syntax:

```c
typedef int (*ArithmeticOp)(int, int);

ArithmeticOp operation;                               /* instead of: int (*operation)(int, int) */
void apply_operation(int a, int b, ArithmeticOp op);  /* cleaner parameter */
ArithmeticOp get_operation(char symbol);              /* cleaner return type — huge improvement */
```

---

## Complete Working Example

```c
#include <stdio.h>

int add(int a, int b)      { return a + b; }
int subtract(int a, int b) { return a - b; }
int multiply(int a, int b) { return a * b; }
int divide(int a, int b)   { return b != 0 ? a / b : 0; }

typedef int (*ArithmeticOp)(int, int);

void calculate_and_print(int x, int y, ArithmeticOp op, const char *op_name) {
    if (op == NULL) { printf("Invalid operation\n"); return; }
    printf("%d %s %d = %d\n", x, op_name, y, op(x, y));
}

ArithmeticOp get_operation(char symbol) {
    switch (symbol) {
        case '+': return add;
        case '-': return subtract;
        case '*': return multiply;
        case '/': return divide;
        default:  return NULL;
    }
}

ArithmeticOp operations[] = { add, subtract, multiply, divide };
const char   *op_names[]  = { "+", "-", "*", "/" };

int main(void) {
    /* Basic assignment and call */
    ArithmeticOp my_op = add;
    printf("Direct call: %d\n", my_op(15, 25));

    /* Passing as parameter */
    calculate_and_print(12, 8, multiply, "*");

    /* Receiving from factory function */
    ArithmeticOp chosen = get_operation('/');
    calculate_and_print(20, 4, chosen, "/");

    /* Array of function pointers — jump table */
    printf("\nUsing array of function pointers:\n");
    for (int i = 0; i < 4; i++)
        calculate_and_print(16, 4, operations[i], op_names[i]);

    /* NULL check on invalid operation */
    calculate_and_print(5, 3, get_operation('%'), "%");

    return 0;
}
```

**Build:**
```bash
gcc -std=c11 -Wall -Wextra -Wpedantic -O2 -o demo demo.c
```

**Output:**
```
Direct call: 40
12 * 8 = 96
20 / 4 = 5

Using array of function pointers:
16 + 4 = 20
16 - 4 = 12
16 * 4 = 64
16 / 4 = 4
Invalid operation
```

---

## Key Rules to Remember

| Rule | Detail |
|------|--------|
| **Parentheses matter** | `int (*fp)(int)` is a pointer to a function; `int *fp(int)` is a function returning a pointer |
| **Type must match exactly** | Calling through a mismatched pointer is undefined behavior |
| **NULL-check before calling** | Calling a NULL function pointer is UB — always guard when the pointer could be NULL |
| **`typedef` is your friend** | Especially critical when returning function pointers — otherwise the syntax is nearly unreadable |