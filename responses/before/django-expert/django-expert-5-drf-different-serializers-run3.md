<!-- before / django-expert / django-expert-5-drf-different-serializers / run 3 -->

**Duration**: 36.5s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here's the answer from the Django expert:

---

## The Idiomatic Solution: Override `get_serializer_class()`

**Your thread-safety concern is valid in spirit, but not actually a problem here** — DRF creates a new ViewSet instance per request, so mutating `self.serializer_class` only affects that request. However, your approach is still not idiomatic. The correct DRF hook for this is `get_serializer_class()`:

**views.py**
```python
class GruppiViewSet(viewsets.ModelViewSet):
    queryset = models.Gruppi.objects.all()

    def get_serializer_class(self):
        if self.action == 'list':
            return serializers.ListaGruppi
        return serializers.DettaglioGruppi
```

That's it. `self.action` is set by the router before your view method runs and will be `'list'`, `'retrieve'`, `'create'`, `'update'`, `'partial_update'`, or `'destroy'`.

---

## Why `get_serializer_class()` Is the Right Hook

- `GenericAPIView.get_serializer()` calls `get_serializer_class()` internally — it's the designed extension point
- Your original mutation of `self.serializer_class` works but bypasses the intended API and is surprising to other developers
- `get_serializer_class()` is also used by the browsable API and schema generators, so overriding it correctly gives you those benefits for free

---

## Optional: Explicit Mapping Pattern

If you have many actions, a mapping dict is cleaner than a chain of `if`/`elif`:

```python
class GruppiViewSet(viewsets.ModelViewSet):
    queryset = models.Gruppi.objects.all()
    serializer_class = serializers.DettaglioGruppi  # fallback default

    serializer_classes = {
        'list': serializers.ListaGruppi,
        'retrieve': serializers.DettaglioGruppi,
    }

    def get_serializer_class(self):
        return self.serializer_classes.get(self.action, self.serializer_class)
```

---

## Performance Tip

When serving a list with a lighter serializer, also optimize your queryset for that action:

```python
def get_queryset(self):
    qs = super().get_queryset()
    if self.action == 'list':
        return qs.select_related('creatore').prefetch_related('membri')
    return qs
```

This avoids N+1 queries on the list endpoint without over-fetching on detail views.