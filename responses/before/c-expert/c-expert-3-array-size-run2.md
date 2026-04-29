<!-- before / c-expert / c-expert-3-array-size / run 2 -->

**Duration**: 43.9s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
## How to Determine Array Size in C

There are several ways to determine the size of an array in C, but the approach depends on the context and how the array was allocated.

---

### The Standard `sizeof` Idiom

For arrays declared as local or global variables, use the `sizeof` operator:

```c
#include <stdio.h>

int main() {
    int arr[10];
    size_t array_size = sizeof(arr) / sizeof(arr[0]);

    printf("Array has %zu elements\n", array_size);  // Output: 10
    return 0;
}
```

**Why this works:**
- `sizeof(arr)` returns the total size in bytes of the entire array
- `sizeof(arr[0])` returns the size of one element
- Dividing gives the element count

This is commonly wrapped in a macro:

```c
#define ARRAY_SIZE(arr) (sizeof(arr) / sizeof((arr)[0]))
```

---

### The Array Decay Pitfall

**Critical warning:** When you pass an array to a function, it *decays* to a pointer. At that point `sizeof` gives you the pointer size, not the array size:

```c
void print_size_wrong(int arr[]) {
    // WRONG: arr is a pointer here, not an array
    size_t size = sizeof(arr) / sizeof(arr[0]);
}

// CORRECT: pass the size as a separate parameter
void print_size_correct(int arr[], size_t length) {
    printf("Size: %zu\n", length);
}

int main() {
    int numbers[10] = {0};
    print_size_correct(numbers, ARRAY_SIZE(numbers));  // 10
}
```

---

### Variable Length Arrays (VLAs — C99)

`sizeof` works correctly on VLAs:

```c
void process_vla(int n) {
    int vla[n];
    printf("VLA has %zu elements\n", sizeof(vla) / sizeof(vla[0]));  // n
}
```

---

### Heap-Allocated Arrays

For `malloc`/`calloc` arrays, `sizeof` **cannot** recover the size — you're holding a pointer. You must track the size yourself:

```c
size_t count = 10;
int *heap_array = malloc(count * sizeof(int));
// Pass `count` alongside `heap_array` everywhere you need it
```

---

### Summary

| Array type | How to get element count |
|---|---|
| Stack (`int arr[N]`) | `sizeof(arr) / sizeof(arr[0])` |
| Function parameter | Pass size separately — arrays decay to pointers |
| VLA (`int arr[n]`) | `sizeof(arr) / sizeof(arr[0])` works |
| Heap (`malloc`) | Track manually; `sizeof` won't help |

The core rule: **`sizeof` only knows the size of a true array object, not a pointer.** Once an array decays (function call, assignment to a pointer), the size information is gone and must be carried manually.