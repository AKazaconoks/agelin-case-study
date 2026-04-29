<!-- before / c-expert / c-expert-3-array-size / run 3 -->

**Duration**: 39.7s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here's the expert C answer:

---

## How to Determine the Size of an Array in C

The standard technique uses the `sizeof` operator:

```c
int arr[10];
size_t num_elements = sizeof(arr) / sizeof(arr[0]);
// num_elements == 10
```

- `sizeof(arr)` — total bytes of the whole array
- `sizeof(arr[0])` — bytes of one element
- Dividing them gives the element count

A common reusable macro:

```c
#define ARRAY_SIZE(arr) (sizeof(arr) / sizeof((arr)[0]))
```

---

### The Critical Pitfall: Pointer Decay

**This only works where the array is declared.** When you pass an array to a function, it decays to a pointer, and `sizeof` will return the pointer's size (typically 8 bytes on 64-bit), not the array's:

```c
void print_size(int arr[]) {       // actually int *arr
    printf("%zu\n", ARRAY_SIZE(arr)); // WRONG — gives 2, not the array length
}

int main() {
    int numbers[10];
    printf("%zu\n", ARRAY_SIZE(numbers)); // Correct: 10
    print_size(numbers);                  // Broken: prints 2
}
```

---

### Solution: Always Pass the Size Explicitly

```c
void process(int *arr, size_t size) {
    for (size_t i = 0; i < size; i++) { ... }
}

int main() {
    int numbers[5] = {1, 2, 3, 4, 5};
    process(numbers, ARRAY_SIZE(numbers));
}
```

---

### Multi-dimensional Arrays

```c
int matrix[3][4];
size_t rows  = sizeof(matrix) / sizeof(matrix[0]);       // 3
size_t cols  = sizeof(matrix[0]) / sizeof(matrix[0][0]); // 4
```

### Variable-Length Arrays (C99+)

`sizeof` works correctly on VLAs — it evaluates at runtime:

```c
void func(int n) {
    int vla[n];
    size_t elements = sizeof(vla) / sizeof(vla[0]); // == n
}
```

---

**Key takeaway:** C does not store array length at runtime. Use `sizeof(arr)/sizeof(arr[0])` at the declaration site, and pass the size explicitly everywhere else.