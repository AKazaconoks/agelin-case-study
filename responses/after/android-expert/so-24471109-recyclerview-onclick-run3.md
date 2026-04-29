<!-- after / android-expert / so-24471109-recyclerview-onclick / run 3 -->

**Duration**: 54.2s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
## How to Handle RecyclerView Item Clicks in Android

RecyclerView intentionally omits a built-in `OnItemClickListener` — here's the idiomatic way to handle clicks, and why it's actually better.

---

### The Recommended Pattern: Lambda Callback via Adapter

Pass a click handler lambda into the adapter constructor, and set it on the view inside `bind()`:

```kotlin
data class User(val id: Int, val name: String, val email: String)

class UserViewHolder(
    private val binding: ItemUserBinding,
    private val onItemClick: (User) -> Unit
) : RecyclerView.ViewHolder(binding.root) {

    fun bind(user: User) {
        binding.textName.text = user.name
        binding.textEmail.text = user.email

        binding.root.setOnClickListener {
            onItemClick(user)  // pass the data object, not the position
        }
    }
}

class UserAdapter(
    private val onItemClick: (User) -> Unit
) : RecyclerView.Adapter<UserViewHolder>() {

    private var users = listOf<User>()

    fun submitList(newUsers: List<User>) {
        users = newUsers
        notifyDataSetChanged()
    }

    override fun onCreateViewHolder(parent: ViewGroup, viewType: Int): UserViewHolder {
        val binding = ItemUserBinding.inflate(LayoutInflater.from(parent.context), parent, false)
        return UserViewHolder(binding, onItemClick)
    }

    override fun onBindViewHolder(holder: UserViewHolder, position: Int) {
        holder.bind(users[position])
    }

    override fun getItemCount() = users.size
}
```

**Usage in Activity/Fragment:**

```kotlin
private fun setupRecyclerView() {
    adapter = UserAdapter { user ->
        Toast.makeText(this, "Clicked: ${user.name}", Toast.LENGTH_SHORT).show()
        // navigate, open details, etc.
    }
    binding.recyclerView.adapter = adapter
    binding.recyclerView.layoutManager = LinearLayoutManager(this)
}
```

---

### Multiple Click Types (interface pattern)

For items with multiple interactive elements:

```kotlin
interface UserClickListener {
    fun onUserClick(user: User)
    fun onDeleteClick(user: User)
}

class UserViewHolder(
    private val binding: ItemUserBinding,
    private val listener: UserClickListener
) : RecyclerView.ViewHolder(binding.root) {

    fun bind(user: User) {
        binding.root.setOnClickListener { listener.onUserClick(user) }
        binding.buttonDelete.setOnClickListener { listener.onDeleteClick(user) }
    }
}
```

---

### Item Layout (`item_user.xml`)

Add `selectableItemBackground` for proper ripple feedback:

```xml
<LinearLayout
    android:background="?android:attr/selectableItemBackground"
    android:clickable="true"
    android:focusable="true"
    ...>
```

---

### Why RecyclerView Dropped `OnItemClickListener`

| ListView approach | RecyclerView approach |
|---|---|
| Single click target per row | Multiple independent click targets per item |
| `OnItemClickListener` on the list itself | Lambda/interface set in the adapter |
| Position passed at click time (can be stale) | Data object captured at bind time (safe) |
| Coupled to list widget | Decoupled — clean MVVM/MVP boundary |

The old `ListView.setOnItemClickListener()` was convenient for simple lists, but broke down the moment you had buttons, checkboxes, or swipe actions inside a row. RecyclerView forces you to handle this in the ViewHolder, which is where the view bindings already live anyway.

---

### Critical Gotcha: Position Staleness

**Wrong** — `adapterPosition` can return `-1` during animations:
```kotlin
binding.root.setOnClickListener {
    val user = users[adapterPosition]  // DANGEROUS
}
```

**Correct** — capture the data object at bind time:
```kotlin
fun bind(user: User) {
    binding.root.setOnClickListener {
        onItemClick(user)  // safe — user is already resolved
    }
}
```

If you genuinely need the position, use `bindingAdapterPosition` with a `NO_POSITION` guard:
```kotlin
val pos = bindingAdapterPosition
if (pos != RecyclerView.NO_POSITION) onItemClick(users[pos])
```