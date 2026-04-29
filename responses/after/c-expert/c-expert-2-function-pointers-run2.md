<!-- after / c-expert / c-expert-2-function-pointers / run 2 -->

**Duration**: 60.7s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 60.71s > 60s

---
Here's the complete answer from the `c-expert` agent:

---

# Function Pointers in C: A Complete Guide

Function pointers store the address of a function in a variable, enabling callbacks, polymorphism, and dynamic dispatch.

---

## 1. Declaration Syntax

```c
return_type (*pointer_name)(parameter_types);
```

```c
int (*operation)(int, int);           /* Points to functions taking 2 ints, returning int */
void (*callback)(void);               /* Points to functions taking no params, returning void */
char* (*formatter)(const char*, int); /* Points to functions taking char* and int, returning char* */
```

**Key:** Parentheses around `*pointer_name` are mandatory — without them, `int *func(int, int)` declares a _function returning `int*`_, not a pointer to a function.

---

## 2. Assigning Function Addresses

Both syntaxes are valid and equivalent:

```c
int add(int a, int b) { return a + b; }
int multiply(int a, int b) { return a * b; }

int (*op)(int, int);
op = add;        /* function name implicitly converts to its address */
op = &multiply;  /* explicit address-of operator — also fine */
```

---

## 3. Calling Through a Function Pointer

```c
int (*operation)(int, int) = add;

int r1 = operation(5, 3);    /* direct call syntax (preferred) */
int r2 = (*operation)(5, 3); /* explicit dereference syntax */
/* both yield 8 */
```

---

## 4. Passing Function Pointers as Parameters

This enables the classic **callback** pattern:

```c
int add(int a, int b)      { return a + b; }
int multiply(int a, int b) { return a * b; }
int subtract(int a, int b) { return a - b; }

int calculate(int x, int y, int (*operation)(int, int)) {
    return operation(x, y);
}

void process_array(int *arr, size_t len, void (*processor)(int)) {
    for (size_t i = 0; i < len; i++) processor(arr[i]);
}

void print_double(int x) { printf("%d ", x * 2); }

int main(void) {
    printf("add: %d\n",      calculate(10, 5, add));      /* 15 */
    printf("multiply: %d\n", calculate(10, 5, multiply)); /* 50 */
    printf("subtract: %d\n", calculate(10, 5, subtract)); /* 5  */

    int numbers[] = {1, 2, 3, 4, 5};
    process_array(numbers, 5, print_double); /* 2 4 6 8 10 */
}
```

---

## 5. Returning Function Pointers

The raw syntax is admittedly ugly:

```c
int (*get_operation(char op))(int, int) {   /* returns a function pointer */
    switch (op) {
        case '+': return add;
        case '-': return subtract;
        case '*': return multiply;
        default:  return NULL;
    }
}
```

Usage:
```c
int (*op)(int, int) = get_operation('+');
if (op) printf("5 + 3 = %d\n", op(5, 3)); /* 8 */
```

This is exactly where `typedef` shines (see below).

---

## 6. `typedef` Simplifies Everything

```c
typedef int (*BinaryOperation)(int, int);
typedef void (*EventHandler)(const char*);
typedef int (*Comparator)(const void*, const void*);
```

Now declarations, parameters, return types, and arrays all become readable:

```c
/* Clean parameter syntax */
int calculate(int x, int y, BinaryOperation op) { return op(x, y); }

/* Clean return type syntax */
BinaryOperation select_operation(const char *name) {
    if (strcmp(name, "add") == 0) return add;
    if (strcmp(name, "mul") == 0) return multiply;
    return NULL;
}

/* Array of function pointers */
BinaryOperation ops[] = { add, multiply, subtract };

/* Works with the standard library too */
int int_compare(const void *a, const void *b) {
    int ia = *(const int*)a, ib = *(const int*)b;
    return (ia > ib) - (ia < ib);
}
int numbers[] = {3, 1, 4, 1, 5, 9};
qsort(numbers, 6, sizeof(int), int_compare);
```

---

## Compile & Verify

```bash
gcc -std=c11 -Wall -Wextra -Wpedantic -Wconversion -O2 function_pointers.c -o fp
```

---

## Common Pitfalls

| Mistake | Problem |
|---|---|
| `int *func(int)` instead of `int (*func)(int)` | Declares a function returning `int*`, not a pointer |
| Calling through a `NULL` pointer | Undefined behavior — always null-check first |
| Mismatched signature between pointer type and assigned function | Silent UB; the compiler may not warn |
| Forgetting `typedef` when returning function pointers | Unreadable syntax that's easy to get wrong |

> **Design note:** Function pointers typically compile to a single indirect jump with no overhead. Use `int (*const op)(int, int) = add;` if you want the pointer itself to be immutable after assignment.