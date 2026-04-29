<!-- after / c-expert / c-expert-3-array-size / run 1 -->

**Duration**: 43.1s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
---

## Determining Array Size in C

There are several ways to determine the size of an array in C, but the approach depends on context and how the array was declared.

---

### The Standard Idiom

For arrays with a known size at compile time:

```c
#define ARRAY_SIZE(arr) (sizeof(arr) / sizeof((arr)[0]))

int main() {
    int numbers[10];
    size_t count = ARRAY_SIZE(numbers);  // count = 10
    printf("Array has %zu elements\n", count);
    return 0;
}
```

**Why it works:**
- `sizeof(arr)` — total bytes of the entire array
- `sizeof((arr)[0])` — bytes of one element
- Division yields the element count

```c
int arr[5];
// sizeof(arr)    = 5 × sizeof(int) = 20 bytes
// sizeof(arr[0]) = sizeof(int)      =  4 bytes
// ARRAY_SIZE(arr) = 20 / 4          =  5
```

---

### Critical Limitation: Pointer Decay

**This only works when `arr` is an actual array object — not a pointer.**

```c
void print_size(int arr[]) {   // parameter is really int *arr
    size_t wrong = sizeof(arr) / sizeof(arr[0]);
    // sizeof(arr) == sizeof(int *) == 8 on 64-bit
    // Result is 2, regardless of actual array size
}

int main() {
    int numbers[10];
    size_t correct = sizeof(numbers) / sizeof(numbers[0]);  // 10
    print_size(numbers);  // prints 2 — WRONG
}
```

Arrays decay to pointers when:
- Passed as function parameters
- Assigned to a pointer variable
- Used in most expressions (except `sizeof` and unary `&`)

---

### Solutions When Size Isn't Known at Compile Time

Pass the size as a separate argument — there is no other reliable way:

```c
void process(int *arr, size_t count) {
    for (size_t i = 0; i < count; i++)
        printf("%d ", arr[i]);
}

int main() {
    int stack_arr[5] = {1, 2, 3, 4, 5};
    process(stack_arr, ARRAY_SIZE(stack_arr));   // pass size explicitly

    size_t n = 10;
    int *heap_arr = malloc(n * sizeof(int));
    if (heap_arr) {
        process(heap_arr, n);                    // remember n separately
        free(heap_arr);
    }
}
```

---

### C99 VLAs

Variable-length arrays (C99) work correctly with `sizeof`:

```c
void func(int n) {
    int vla[n];
    size_t count = sizeof(vla) / sizeof(vla[0]);  // == n
}
```

---

### Common Pitfalls

| Mistake | Result |
|---|---|
| Using `ARRAY_SIZE` on a function parameter | Wrong — parameter is a pointer |
| Using `ARRAY_SIZE` on a `malloc`'d pointer | Wrong — same reason |
| Forgetting parentheses around `arr` | Operator-precedence bugs |

**Bottom line:** `sizeof(arr) / sizeof(arr[0])` is correct only for true array objects in the same scope where they were declared. When passing arrays to functions, always pass the count as a separate `size_t` parameter.