<!-- after / django-expert / django-expert-5-drf-different-serializers / run 1 -->

**Duration**: 29.0s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
The idiomatic DRF solution is to override `get_serializer_class()` instead of mutating `self.serializer_class`.

---

**The Problem with Your Current Approach**

Mutating `self.serializer_class` on the ViewSet instance is not thread-safe. In a multi-threaded WSGI/ASGI server, two concurrent requests share the same view instance, so one request can overwrite the serializer class while another is still using it.

---

**The Fix: Override `get_serializer_class()`**

DRF provides this exact hook for switching serializers per-action. It's called fresh on every request with no shared state:

```python
class GruppiViewSet(viewsets.ModelViewSet):
    queryset = models.Gruppi.objects.all()

    def get_serializer_class(self):
        if self.action == 'list':
            return serializers.ListaGruppi
        return serializers.DettaglioGruppi
```

`self.action` reflects the current action: `'list'`, `'retrieve'`, `'create'`, `'update'`, `'partial_update'`, `'destroy'`.

---

**Reusable Mixin (if you want the DualSerializerViewSet pattern)**

If you want to keep the base-class approach, do it without mutation:

```python
class DualSerializerViewSet(viewsets.ModelViewSet):
    list_serializer_class = None
    detail_serializer_class = None

    def get_serializer_class(self):
        if self.action == 'list':
            return self.list_serializer_class or super().get_serializer_class()
        return self.detail_serializer_class or super().get_serializer_class()


class GruppiViewSet(DualSerializerViewSet):
    queryset = models.Gruppi.objects.all()
    list_serializer_class = serializers.ListaGruppi
    detail_serializer_class = serializers.DettaglioGruppi
```

---

**Key points:**
- `get_serializer_class()` is called per-request — no shared mutable state.
- No need to fall back to `GenericAPIView`; `ModelViewSet` fully supports this pattern.
- The `self.action` dictionary approach scales cleanly to all CRUD actions if you ever need different serializers for `create`, `update`, etc.