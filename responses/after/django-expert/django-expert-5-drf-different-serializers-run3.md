<!-- after / django-expert / django-expert-5-drf-different-serializers / run 3 -->

**Duration**: 40.0s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here's the answer from the django-expert agent:

---

The correct way to use different serializers for list vs detail views in a `ModelViewSet` is to override `get_serializer_class()`. This is thread-safe because DRF creates a **new viewset instance per request**, so `self.action` is per-request state — not shared between concurrent users.

## The Clean Solution

```python
class GruppiViewSet(viewsets.ModelViewSet):
    queryset = models.Gruppi.objects.all()

    def get_serializer_class(self):
        if self.action == 'list':
            return ListaGruppi
        return DettaglioGruppi  # fallback for retrieve, create, update, etc.
```

## Reusable Mixin

For a cleaner, reusable pattern:

```python
class MultipleSerializerMixin:
    """
    Set serializer_classes as a dict mapping action names to serializer classes.
    Falls back to serializer_class if action not found.
    """
    serializer_classes = {}

    def get_serializer_class(self):
        if self.action in self.serializer_classes:
            return self.serializer_classes[self.action]
        return super().get_serializer_class()


class GruppiViewSet(MultipleSerializerMixin, viewsets.ModelViewSet):
    queryset = models.Gruppi.objects.all()
    serializer_class = DettaglioGruppi  # default fallback
    serializer_classes = {
        'list': ListaGruppi,
        'retrieve': DettaglioGruppi,
    }
```

This extends naturally to all other actions:

```python
serializer_classes = {
    'list':            ListaGruppi,
    'retrieve':        DettaglioGruppi,
    'create':          CreateGruppiSerializer,
    'update':          UpdateGruppiSerializer,
    'partial_update':  UpdateGruppiSerializer,
}
```

## Why Your Original Approach Was Broken

Mutating `self.serializer_class` inside `list()` / `retrieve()` is a race condition waiting to happen. If two requests arrive simultaneously, they can overwrite each other's choice of serializer class on the shared instance.

## Why `get_serializer_class()` Is the Right Hook

- DRF calls `get_serializer_class()` internally via `get_serializer()`, which is used throughout the viewset lifecycle (list, retrieve, create, update, etc.).
- `self.action` is set per-request by DRF's `initialize_request()` before any action method runs, so it's safe.
- You keep **all** the facilities of `ModelViewSet` — no need to fall back to `GenericAPIView`.