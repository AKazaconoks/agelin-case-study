<!-- before / django-expert / django-expert-5-drf-different-serializers / run 1 -->

**Duration**: 35.0s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here's the answer from the django-expert agent:

---

You're right to be concerned about the approach, but **not for the reason you think**. There's actually no race condition — Django REST Framework creates a new ViewSet instance per request, so concurrent requests never share state. Still, mutating `self.serializer_class` is not idiomatic. The correct DRF pattern is to override `get_serializer_class()`.

**views.py**
```python
class GruppiViewSet(viewsets.ModelViewSet):
    queryset = models.Gruppi.objects.all()

    def get_serializer_class(self):
        if self.action == 'list':
            return serializers.ListaGruppi
        return serializers.DettaglioGruppi  # retrieve, create, update, etc.
```

`self.action` is set by DRF to the name of the current action (`'list'`, `'retrieve'`, `'create'`, etc.) before dispatch, so this is safe, clean, and the intended extension point.

**Why this is better than your approach:**
- No instance mutation during a request
- Centralized, readable serializer selection logic
- Easy to extend for `create`/`update` actions
- What DRF designed `get_serializer_class()` for

**For reuse across multiple ViewSets**, extract a mixin:

```python
class MultiSerializerMixin:
    serializer_classes = {}

    def get_serializer_class(self):
        return self.serializer_classes.get(self.action, self.serializer_class)

class GruppiViewSet(MultiSerializerMixin, viewsets.ModelViewSet):
    queryset = models.Gruppi.objects.all()
    serializer_class = serializers.DettaglioGruppi  # default fallback
    serializer_classes = {
        'list': serializers.ListaGruppi,
        'retrieve': serializers.DettaglioGruppi,
    }
```

The `dict.get(action, default)` pattern in the mixin means you only need to specify overrides — any unspecified actions fall back to `serializer_class`.