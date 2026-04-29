<!-- after / c-expert / c-expert-3-array-size / run 2 -->

**Duration**: 34.4s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here's the c-expert agent's answer:

---

# Determining Array Size in C

The method to determine array size depends on whether you have a **true array** or a **pointer to array elements**.

## For Stack-Allocated Arrays (Compile-Time Known Size)

Use the `sizeof` operator with this idiom:

```c
#include <stdio.h>

int main(void) {
    int arr[10];
    size_t length = sizeof(arr) / sizeof(arr[0]);
    printf("Array has %zu elements\n", length);  // Prints: 10
    return 0;
}
```

**How it works:**
- `sizeof(arr)` returns the total bytes occupied by the array
- `sizeof(arr[0])` returns the bytes for one element
- Division gives the number of elements

---

## Why It Doesn't Work for Function Parameters

```c
void print_size(int arr[]) {  // arr is actually int *arr
    size_t wrong = sizeof(arr) / sizeof(arr[0]);  // WRONG!
}
```

**Why this fails:** Array parameters *decay to pointers*. `sizeof(arr)` returns `sizeof(int *)` (typically 8 on 64-bit), not the array's element count.

---

## Correct Approaches for Functions

### 1. Pass size explicitly (most common):

```c
void process_array(int *arr, size_t length) { ... }

int main(void) {
    int data[100];
    process_array(data, sizeof(data) / sizeof(data[0]));
}
```

### 2. Use a macro:

```c
#define ARRAY_SIZE(arr) (sizeof(arr) / sizeof((arr)[0]))
```

---

## Common Pitfalls

| Situation | Works? | Notes |
|---|---|---|
| Stack array in same scope | Yes | `sizeof(arr) / sizeof(arr[0])` |
| Array passed to function | **No** | Decays to pointer |
| `malloc`'d pointer | **No** | Must track size manually |
| Multidimensional array | Yes | `sizeof(m) / sizeof(m[0])` gives row count |

---

## Key Takeaway

`sizeof` works for determining array size **only** when you have the original array variable in scope — not when you have a pointer to its elements. Always pass size explicitly to functions, and consider a `ARRAY_SIZE` macro for readability.