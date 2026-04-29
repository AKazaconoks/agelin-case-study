<!-- after / android-expert / so-24471109-recyclerview-onclick / run 2 -->

**Duration**: 50.5s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here's the definitive answer from the android-expert agent:

---

## RecyclerView Click Listeners — The Right Way

RecyclerView **intentionally omits** `OnItemClickListener` (unlike ListView). This was a deliberate design decision. Click handling belongs in the `ViewHolder`.

---

### Simple Lambda Approach

```kotlin
class ItemAdapter(
    private val items: List<String>,
    private val onItemClick: (String, Int) -> Unit
) : RecyclerView.Adapter<ItemAdapter.ItemViewHolder>() {

    override fun onCreateViewHolder(parent: ViewGroup, viewType: Int): ItemViewHolder {
        val binding = ItemLayoutBinding.inflate(LayoutInflater.from(parent.context), parent, false)
        return ItemViewHolder(binding)
    }

    override fun onBindViewHolder(holder: ItemViewHolder, position: Int) {
        holder.bind(items[position], position, onItemClick)
    }

    override fun getItemCount(): Int = items.size

    class ItemViewHolder(private val binding: ItemLayoutBinding) :
        RecyclerView.ViewHolder(binding.root) {

        fun bind(item: String, position: Int, onItemClick: (String, Int) -> Unit) {
            binding.textView.text = item
            binding.root.setOnClickListener {
                onItemClick(item, position)
            }
        }
    }
}

// In Activity/Fragment:
val adapter = ItemAdapter(items) { item, position ->
    Toast.makeText(this, "Clicked: $item at $position", Toast.LENGTH_SHORT).show()
}
```

---

### Interface Approach (More Robust, Supports Multiple Click Targets)

```kotlin
interface OnItemClickListener {
    fun onItemClick(item: String, position: Int)
    fun onItemLongClick(item: String, position: Int): Boolean = false
    fun onButtonClick(item: String, position: Int)
}

class ItemAdapter(private val items: List<String>) :
    RecyclerView.Adapter<ItemAdapter.ItemViewHolder>() {

    private var clickListener: OnItemClickListener? = null

    fun setOnItemClickListener(listener: OnItemClickListener) {
        this.clickListener = listener
    }

    override fun onCreateViewHolder(parent: ViewGroup, viewType: Int): ItemViewHolder {
        val binding = ItemLayoutBinding.inflate(LayoutInflater.from(parent.context), parent, false)
        return ItemViewHolder(binding, clickListener)
    }

    override fun onBindViewHolder(holder: ItemViewHolder, position: Int) {
        holder.bind(items[position], position)
    }

    override fun getItemCount(): Int = items.size

    class ItemViewHolder(
        private val binding: ItemLayoutBinding,
        private val clickListener: OnItemClickListener?
    ) : RecyclerView.ViewHolder(binding.root) {

        fun bind(item: String, position: Int) {
            binding.textView.text = item
            binding.root.setOnClickListener { clickListener?.onItemClick(item, position) }
            binding.root.setOnLongClickListener { clickListener?.onItemLongClick(item, position) ?: false }
            binding.button.setOnClickListener { clickListener?.onButtonClick(item, position) }
        }
    }
}

// In Activity (implementing the interface):
class MainActivity : AppCompatActivity(), OnItemClickListener {
    override fun onItemClick(item: String, position: Int) { /* ... */ }
    override fun onItemLongClick(item: String, position: Int) = true
    override fun onButtonClick(item: String, position: Int) { /* ... */ }
}
```

---

## Why RecyclerView Has No Built-in `OnItemClickListener`

| Problem with ListView's approach | How ViewHolder solves it |
|---|---|
| Position-based lookup caused wrong callbacks after recycling | Listener has **direct reference** to the bound data object |
| Only one click target per item | Each child view gets its own listener independently |
| No type safety — you got a `View` and a position | You get the actual data object, fully typed |
| Gestures (long-press, swipe) required hacks | Each gesture is a first-class `setOn*Listener` call |

---

## Key Rules

- **Always** set click listeners in `onBindViewHolder()` or `ViewHolder.bind()` — **not** in `onCreateViewHolder()`, since the view gets recycled with different data.
- Pass the **data object** to the callback, not just the position index (position shifts during animations/inserts/deletes).
- For complex items with multiple click targets, the interface pattern scales better than a single lambda.