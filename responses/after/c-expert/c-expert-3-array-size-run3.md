<!-- after / c-expert / c-expert-3-array-size / run 3 -->

**Duration**: 50.7s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here's the c-expert agent's answer:

---

## Determining Array Size in C

The answer depends on whether you have a "true" array or just a pointer to memory.

### 1. Stack-allocated arrays: `sizeof` operator

For arrays declared on the stack, use `sizeof(array) / sizeof(array[0])`:

```c
#include <stdio.h>

int main(void) {
    int arr[10];
    size_t count = sizeof(arr) / sizeof(arr[0]);
    printf("Array has %zu elements\n", count);  // Prints: 10

    char str[] = "hello";  // 6 elements including '\0'
    size_t str_len = sizeof(str) / sizeof(str[0]);
    printf("String array has %zu elements\n", str_len);  // Prints: 6

    return 0;
}
```

---

### 2. Why this FAILS for pointers and function parameters

**Critical gotcha:** Array parameters to functions *decay to pointers*, so `sizeof` returns the pointer size (8 bytes on 64-bit), not the array size:

```c
void print_size_wrong(int arr[]) {
    // WRONG: arr is actually int*, not int[10]
    size_t wrong = sizeof(arr) / sizeof(arr[0]);
    printf("Wrong size: %zu\n", wrong);  // Prints 2 on 64-bit (8/4)
}

int main(void) {
    int data[10];
    printf("Correct size: %zu\n", sizeof(data) / sizeof(data[0]));  // 10
    print_size_wrong(data);  // Silently wrong!
}
```

---

### 3. Standard macro idiom

```c
#define ARRAY_SIZE(arr) (sizeof(arr) / sizeof((arr)[0]))
```

Use it **only on true arrays** — it silently gives wrong answers on pointers. Compile with `-Wsizeof-pointer-div` to catch misuse.

---

### 4. Functions with arrays: pass size explicitly

The idiomatic solution is to pass the count as a separate parameter:

```c
void process_array(int *arr, size_t size) {
    for (size_t i = 0; i < size; i++) { /* ... */ }
}

int main(void) {
    int data[] = {10, 20, 30, 40};
    process_array(data, sizeof(data) / sizeof(data[0]));
}
```

C99 also allows `int arr[size]` syntax in the parameter list as documentation of the expected relationship — but the parameter is still a pointer under the hood.

---

### 5. C99/C11 Variable Length Arrays (VLAs)

`sizeof` **does** work on VLAs since they are true arrays, not pointers:

```c
void demo_vla(size_t n) {
    int vla[n];
    printf("VLA elements: %zu\n", sizeof(vla) / sizeof(vla[0]));  // n
}
```

You still can't inspect a VLA's size from outside its scope without passing `n` separately.

---

### Key takeaways

| Situation | Works? |
|---|---|
| `int arr[N];` on the stack | Yes — `sizeof(arr)/sizeof(arr[0])` |
| `int *ptr` or function parameter | No — always gives pointer size |
| C99 VLA (`int arr[n]`) | Yes — `sizeof` evaluates at runtime |
| Heap-allocated (`malloc`) | Never — must track size yourself |

**Bottom line:** always pass the element count as an explicit `size_t` parameter when handing arrays to functions. Compile with `-Wall -Wextra -Wsizeof-pointer-div` to catch the common sizeof-on-pointer mistake.