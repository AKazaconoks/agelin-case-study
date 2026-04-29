<!-- after / android-expert / so-24471109-recyclerview-onclick / run 1 -->

**Duration**: 49.9s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
## RecyclerView Click Listeners: The Proper Way

**TL;DR**: RecyclerView intentionally omitted `OnItemClickListener`. Set click listeners in the **ViewHolder constructor** — not in `onBindViewHolder` — using an interface callback.

---

### The Recommended Pattern

```kotlin
data class Item(val id: Long, val title: String, val description: String)

interface OnItemClickListener {
    fun onItemClick(item: Item, position: Int)
    fun onItemLongClick(item: Item, position: Int): Boolean
}

class ItemViewHolder(
    private val binding: ItemLayoutBinding,
    private val listener: OnItemClickListener
) : RecyclerView.ViewHolder(binding.root) {

    private lateinit var currentItem: Item

    init {
        // Set listeners ONCE in the constructor — not on every bind
        binding.root.setOnClickListener {
            val position = adapterPosition
            if (position != RecyclerView.NO_POSITION) {
                listener.onItemClick(currentItem, position)
            }
        }

        // Multiple clickable regions are easy
        binding.deleteButton.setOnClickListener {
            val position = adapterPosition
            if (position != RecyclerView.NO_POSITION) { /* handle */ }
        }
    }

    fun bind(item: Item) {
        currentItem = item
        binding.titleText.text = item.title
    }
}

class ItemAdapter(
    private val listener: OnItemClickListener
) : RecyclerView.Adapter<ItemViewHolder>() {

    private var items = listOf<Item>()

    override fun onCreateViewHolder(parent: ViewGroup, viewType: Int): ItemViewHolder {
        val binding = ItemLayoutBinding.inflate(
            LayoutInflater.from(parent.context), parent, false
        )
        return ItemViewHolder(binding, listener) // listener injected here
    }

    override fun onBindViewHolder(holder: ItemViewHolder, position: Int) {
        holder.bind(items[position]) // no listener setup here
    }

    override fun getItemCount() = items.size
}

// In your Activity/Fragment:
class MainActivity : AppCompatActivity(), OnItemClickListener {

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        recyclerView.adapter = ItemAdapter(this)
        recyclerView.layoutManager = LinearLayoutManager(this)
    }

    override fun onItemClick(item: Item, position: Int) {
        Toast.makeText(this, "Clicked: ${item.title}", Toast.LENGTH_SHORT).show()
    }

    override fun onItemLongClick(item: Item, position: Int) = true
}
```

---

### Why RecyclerView Dropped `OnItemClickListener`

ListView's `OnItemClickListener` was a blunt instrument. RecyclerView deliberately left it out because:

| Reason | Detail |
|---|---|
| **Multiple click zones** | A card might have a title click, a delete button, and a share icon — all different actions |
| **Complex layouts** | Nested clickable elements (checkboxes, toggles) need independent handling |
| **Accessibility** | Screen readers expect individual focusable elements, not just row-level focus |
| **Performance** | No view hierarchy traversal needed to identify the clicked child |

---

### Critical Pitfall: Never Set Listeners in `onBindViewHolder`

```kotlin
// ❌ WRONG — new listener on every bind, stale position closure
override fun onBindViewHolder(holder: ViewHolder, position: Int) {
    holder.itemView.setOnClickListener {
        listener.onItemClick(items[position]) // position is stale after moves/insertions!
    }
}

// ✅ CORRECT — listener set once in ViewHolder constructor, uses adapterPosition at click time
```

Setting listeners in `onBindViewHolder` causes two bugs:
1. A closure over `position` that becomes **stale** when items are inserted/removed before the click fires
2. A **new lambda object allocated on every bind**, wasting memory and GC pressure

---

### Also: Always Guard with `NO_POSITION`

```kotlin
val position = adapterPosition
if (position != RecyclerView.NO_POSITION) {
    // safe to use position
}
```

ViewHolders can be in a detached/animating state where `adapterPosition` returns `-1`. Skipping this check causes `IndexOutOfBoundsException` crashes during list animations.