<!-- before / android-expert / so-24471109-recyclerview-onclick / run 3 -->

**Duration**: 71.0s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 70.98s > 60s

---
Here's the full expert answer from the Android agent:

---

## RecyclerView OnClickListener: The Right Way to Handle Item Clicks

### Why RecyclerView Doesn't Have Built-in `OnItemClickListener`

RecyclerView was intentionally designed with **separation of concerns** in mind. Unlike ListView, which mixed layout management, view recycling, and interaction handling into one component, RecyclerView delegates responsibilities to separate classes:

- **LayoutManager** — positioning
- **Adapter + ViewHolder** — data binding and view recycling
- **ItemDecorator** — decoration
- **Click handling** — left to the developer for maximum flexibility

This lets you have complex layouts where different parts of an item have *different* click behaviors (e.g., a card with multiple buttons, expandable rows, etc.).

---

### Recommended Approach: ViewHolder-Based Click Handling

Set up click listeners inside your `ViewHolder` constructor. This is the canonical, production-ready pattern.

#### 1. Adapter with click callback

```kotlin
class UserAdapter(
    private val onItemClick: (User, Int) -> Unit
) : RecyclerView.Adapter<UserAdapter.UserViewHolder>() {

    private var users = listOf<User>()

    fun submitList(newUsers: List<User>) {
        users = newUsers
        notifyDataSetChanged()
    }

    override fun onCreateViewHolder(parent: ViewGroup, viewType: Int): UserViewHolder {
        val view = LayoutInflater.from(parent.context)
            .inflate(R.layout.item_user, parent, false)
        return UserViewHolder(view, onItemClick)
    }

    override fun onBindViewHolder(holder: UserViewHolder, position: Int) {
        holder.bind(users[position])
    }

    override fun getItemCount(): Int = users.size

    class UserViewHolder(
        itemView: View,
        private val onItemClick: (User, Int) -> Unit
    ) : RecyclerView.ViewHolder(itemView) {

        private val nameTextView: TextView = itemView.findViewById(R.id.tv_name)
        private lateinit var currentUser: User

        init {
            // Set listener ONCE in constructor — not on every bind
            itemView.setOnClickListener {
                if (::currentUser.isInitialized) {
                    onItemClick(currentUser, bindingAdapterPosition)
                }
            }
        }

        fun bind(user: User) {
            currentUser = user
            nameTextView.text = user.name
        }
    }
}
```

#### 2. Wire up in Activity/Fragment

```kotlin
adapter = UserAdapter { user, position ->
    Toast.makeText(this, "Clicked: ${user.name}", Toast.LENGTH_SHORT).show()
    // Or navigate: startActivity(...)
}
recyclerView.adapter = adapter
recyclerView.layoutManager = LinearLayoutManager(this)
```

---

### Alternative: `onBindViewHolder` — Avoid This

```kotlin
override fun onBindViewHolder(holder: UserViewHolder, position: Int) {
    val user = users[position]
    holder.bind(user)
    holder.itemView.setOnClickListener {   // ← re-set on EVERY bind
        onItemClick(user, position)
    }
}
```

This works but **re-attaches the listener every time a view is recycled** — less efficient than the constructor approach.

---

### Alternative: `OnItemTouchListener` + `GestureDetector`

This approach intercepts touch events at the `RecyclerView` level and is occasionally useful but generally not recommended:

- Mimics ListView behavior more closely
- Much more complex to implement
- Harder to support multiple clickable areas per item
- Less readable and testable

Use it only if you have a very specific reason to intercept raw touch events.

---

### Modern Pattern: `ListAdapter` + `DiffUtil`

If you're using `ListAdapter` (recommended for any non-trivial list), the pattern stays exactly the same and you get free animations + efficient diffing:

```kotlin
class UserListAdapter(
    private val onItemClick: (User) -> Unit
) : ListAdapter<User, UserListAdapter.UserViewHolder>(UserDiffCallback()) {

    override fun onCreateViewHolder(parent: ViewGroup, viewType: Int): UserViewHolder {
        val view = LayoutInflater.from(parent.context)
            .inflate(R.layout.item_user, parent, false)
        return UserViewHolder(view, onItemClick)
    }

    override fun onBindViewHolder(holder: UserViewHolder, position: Int) {
        holder.bind(getItem(position))
    }

    class UserViewHolder(
        itemView: View,
        private val onItemClick: (User) -> Unit
    ) : RecyclerView.ViewHolder(itemView) {

        private lateinit var currentUser: User

        init {
            itemView.setOnClickListener {
                if (::currentUser.isInitialized) onItemClick(currentUser)
            }
        }

        fun bind(user: User) { currentUser = user }
    }

    class UserDiffCallback : DiffUtil.ItemCallback<User>() {
        override fun areItemsTheSame(oldItem: User, newItem: User) = oldItem.id == newItem.id
        override fun areContentsTheSame(oldItem: User, newItem: User) = oldItem == newItem
    }
}
```

---

### Why This Is Better Than ListView's `OnItemClickListener`

| Aspect | ListView `OnItemClickListener` | RecyclerView ViewHolder |
|---|---|---|
| **Performance** | One global listener, view lookup at click time | Listener set once per VH, direct reference |
| **Multiple click zones** | Awkward, requires manual view checks | Trivial — each view gets its own listener |
| **Type safety** | Position-based, requires cast from adapter | Direct access to bound data object |
| **Complex layouts** | Hard to support different click behaviors | Natural — each zone is independent |
| **Testability** | Coupled to the ListView | Adapter callback is a plain lambda |

---

### Key Takeaways

- Set listeners in the **ViewHolder constructor**, not in `onBindViewHolder`
- Pass a **lambda/callback** from your Activity/Fragment to the adapter
- Use **`bindingAdapterPosition`** (not the deprecated `adapterPosition`)
- Prefer **`ListAdapter` + `DiffUtil`** for production use — the click pattern is identical