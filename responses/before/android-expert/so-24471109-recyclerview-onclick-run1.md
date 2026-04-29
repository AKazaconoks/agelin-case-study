<!-- before / android-expert / so-24471109-recyclerview-onclick / run 1 -->

**Duration**: 53.0s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the android-expert agent's full answer to the StackOverflow question:

---

## Why RecyclerView Doesn't Have Built-in Item Click Listeners

Unlike `ListView`, `RecyclerView` intentionally **does not** provide a built-in `OnItemClickListener`. This design decision was made because:

1. **Flexibility**: RecyclerView items can have multiple clickable elements (buttons, cards, specific views)
2. **Performance**: Click handling is delegated to individual ViewHolders, reducing overhead
3. **Separation of concerns**: The RecyclerView focuses on recycling and layout, while click handling is managed by individual items

---

## The Modern Recommended Approach

The preferred pattern is to set click listeners in the **ViewHolder constructor** and use a callback interface to communicate with the parent Activity/Fragment.

### Complete Working Example (Kotlin)

```kotlin
// 1. Define the callback interface
interface OnItemClickListener {
    fun onItemClick(position: Int, item: YourDataClass)
}

// 2. Data class example
data class ListItem(
    val id: Int,
    val title: String,
    val description: String
)

// 3. RecyclerView Adapter with proper click handling
class MyRecyclerAdapter(
    private val items: List<ListItem>,
    private val clickListener: OnItemClickListener
) : RecyclerView.Adapter<MyRecyclerAdapter.ViewHolder>() {

    inner class ViewHolder(itemView: View) : RecyclerView.ViewHolder(itemView) {
        private val titleTextView: TextView = itemView.findViewById(R.id.textTitle)
        private val descriptionTextView: TextView = itemView.findViewById(R.id.textDescription)

        init {
            // Set click listener ONCE in constructor — not in onBindViewHolder
            itemView.setOnClickListener {
                val position = bindingAdapterPosition
                if (position != RecyclerView.NO_POSITION) {
                    clickListener.onItemClick(position, items[position])
                }
            }
        }

        fun bind(item: ListItem) {
            titleTextView.text = item.title
            descriptionTextView.text = item.description
        }
    }

    override fun onCreateViewHolder(parent: ViewGroup, viewType: Int): ViewHolder {
        val view = LayoutInflater.from(parent.context)
            .inflate(R.layout.item_list, parent, false)
        return ViewHolder(view)
    }

    override fun onBindViewHolder(holder: ViewHolder, position: Int) {
        holder.bind(items[position])
    }

    override fun getItemCount(): Int = items.size
}

// 4. Usage in Activity/Fragment
class MainActivity : AppCompatActivity(), OnItemClickListener {

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)

        val items = listOf(
            ListItem(1, "Item 1", "Description 1"),
            ListItem(2, "Item 2", "Description 2")
        )

        val recyclerView = findViewById<RecyclerView>(R.id.recyclerView)
        recyclerView.adapter = MyRecyclerAdapter(items, this)
        recyclerView.layoutManager = LinearLayoutManager(this)
    }

    override fun onItemClick(position: Int, item: ListItem) {
        Toast.makeText(this, "Clicked: ${item.title}", Toast.LENGTH_SHORT).show()
    }
}
```

---

## ViewHolder Constructor vs `onBindViewHolder` — Why It Matters

| Approach | Performance | Notes |
|---|---|---|
| Set listener in **ViewHolder constructor** (`init {}`) | ✅ Best | Listener created once per ViewHolder instance |
| Set listener in **`onBindViewHolder`** | ⚠️ Worse | New lambda object allocated every time a view is re-bound |

Always use the `init {}` block. The `onBindViewHolder` method is called frequently during scrolling — creating new listener objects there adds unnecessary GC pressure.

---

## Multiple Clickable Elements

This is precisely where RecyclerView's design shines over `ListView.OnItemClickListener`:

```kotlin
init {
    cardView.setOnClickListener { /* open detail */ }
    deleteButton.setOnClickListener { /* delete item */ }
    shareButton.setOnClickListener { /* share item */ }
}
```

---

## Important: Always Guard with `NO_POSITION`

```kotlin
val position = bindingAdapterPosition
if (position != RecyclerView.NO_POSITION) {
    // safe to use position here
}
```

Use `bindingAdapterPosition` (not the deprecated `adapterPosition`) and always check for `NO_POSITION` — this can occur during animated item removal when the item is mid-animation.

---

## The `addOnItemTouchListener` Alternative (Not Recommended for Simple Cases)

There is an `addOnItemTouchListener` + `GestureDetector` approach, but it is significantly more verbose and harder to reason about. Stick with the ViewHolder pattern unless you have a specific reason to intercept raw touch events.

---

**TL;DR:** Set your `setOnClickListener` inside the `ViewHolder`'s `init {}` block, pass a callback interface into your adapter, and implement it in your Activity or Fragment. This is idiomatic, performant, and handles multi-click scenarios elegantly — none of which `ListView.OnItemClickListener` could do cleanly.