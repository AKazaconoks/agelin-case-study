<!-- before / android-expert / so-24471109-recyclerview-onclick / run 2 -->

**Duration**: 68.2s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 68.17s > 60s

---
Here's the full answer from the Android expert:

---

# Setting OnClickListener for RecyclerView Items — The Recommended Approach

## Why RecyclerView Doesn't Have `OnItemClickListener`

Unlike `ListView`, `RecyclerView` **intentionally omits** a built-in `setOnItemClickListener()`. This was a deliberate design decision:

1. **Flexibility** — Items can have multiple clickable elements (buttons, images, text sections)
2. **ViewHolder Pattern** — Click handling belongs at the ViewHolder level for better performance
3. **Decoupling** — RecyclerView focuses purely on recycling views; click handling is delegated to the adapter/ViewHolder
4. **Complex Interactions** — Modern lists often need swipe, long-press, and other gestures beyond simple clicks

---

## The Recommended Pattern: Interface + ViewHolder

### 1. Define the Click Listener Interface

```kotlin
interface OnItemClickListener {
    fun onItemClick(position: Int)
    fun onItemLongClick(position: Int) // Optional
}
```

### 2. Implement the Adapter with ViewHolder

```kotlin
class ItemAdapter(
    private val items: List<Item>,
    private val clickListener: OnItemClickListener
) : RecyclerView.Adapter<ItemAdapter.ItemViewHolder>() {

    override fun onCreateViewHolder(parent: ViewGroup, viewType: Int): ItemViewHolder {
        val view = LayoutInflater.from(parent.context)
            .inflate(R.layout.item_layout, parent, false)
        return ItemViewHolder(view, clickListener)
    }

    override fun onBindViewHolder(holder: ItemViewHolder, position: Int) {
        holder.bind(items[position])
    }

    override fun getItemCount(): Int = items.size

    class ItemViewHolder(
        itemView: View,
        private val clickListener: OnItemClickListener
    ) : RecyclerView.ViewHolder(itemView) {

        private val titleTextView: TextView = itemView.findViewById(R.id.titleTextView)

        init {
            // Set click listener once in the constructor, NOT in onBindViewHolder
            itemView.setOnClickListener {
                val position = adapterPosition
                if (position != RecyclerView.NO_POSITION) {
                    clickListener.onItemClick(position)
                }
            }

            itemView.setOnLongClickListener {
                val position = adapterPosition
                if (position != RecyclerView.NO_POSITION) {
                    clickListener.onItemLongClick(position)
                    true
                } else false
            }
        }

        fun bind(item: Item) {
            titleTextView.text = item.title
        }
    }
}
```

### 3. Wire It Up in Your Activity/Fragment

```kotlin
class MainActivity : AppCompatActivity(), OnItemClickListener {

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)

        val recyclerView = findViewById<RecyclerView>(R.id.recyclerView)
        recyclerView.layoutManager = LinearLayoutManager(this)
        recyclerView.adapter = ItemAdapter(items, this) // pass 'this' as listener
    }

    override fun onItemClick(position: Int) {
        val item = items[position]
        Toast.makeText(this, "Clicked: ${item.title}", Toast.LENGTH_SHORT).show()
    }

    override fun onItemLongClick(position: Int) {
        // handle long click
    }
}
```

For simpler cases, a **lambda** works great too:

```kotlin
class ItemAdapter(
    private val items: List<Item>,
    private val onItemClick: (position: Int, item: Item) -> Unit
)
```

---

## Alternative: `OnItemTouchListener` + `GestureDetector`

You can attach a touch listener directly to the RecyclerView:

```kotlin
recyclerView.addOnItemTouchListener(object : RecyclerView.OnItemTouchListener {
    val gestureDetector = GestureDetector(context,
        object : GestureDetector.SimpleOnGestureListener() {
            override fun onSingleTapUp(e: MotionEvent): Boolean {
                val child = recyclerView.findChildViewUnder(e.x, e.y)
                if (child != null) {
                    val position = recyclerView.getChildAdapterPosition(child)
                    // handle click at position
                    return true
                }
                return false
            }
        })

    override fun onInterceptTouchEvent(rv: RecyclerView, e: MotionEvent): Boolean {
        gestureDetector.onTouchEvent(e)
        return false
    }
    override fun onTouchEvent(rv: RecyclerView, e: MotionEvent) {}
    override fun onRequestDisallowInterceptTouchEvent(disallowIntercept: Boolean) {}
})
```

This works, but the **interface + ViewHolder pattern is strongly preferred** — it's simpler, handles edge cases better (e.g., items removed during a touch event), and is more idiomatic modern Android.

---

## Why This Beats the Old `ListView.OnItemClickListener`

| | ListView (old) | RecyclerView (new) |
|---|---|---|
| Click handling | Single global listener | Per-ViewHolder, full control |
| Multiple click targets per item | Awkward | Natural |
| Performance | Listener re-set on each bind | Set once per ViewHolder |
| Testability | Hard to mock | Easy to mock the interface |
| Gesture complexity | Limited | Fully extensible |

---

## Key Rules to Remember

1. **Always check `adapterPosition != RecyclerView.NO_POSITION`** before handling clicks — the position can be invalid during animations or removals.
2. Set listeners in the **ViewHolder constructor or `onCreateViewHolder`**, never inside `onBindViewHolder` (that runs on every rebind).
3. Add `android:background="?android:attr/selectableItemBackground"` to your item layout for the ripple effect.