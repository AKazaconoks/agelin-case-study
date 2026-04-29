<!-- before / django-expert / django-expert-5-drf-different-serializers / run 2 -->

**Duration**: 33.7s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
The canonical DRF solution is to override `get_serializer_class()` — here's the answer from the django-expert agent:

---

## Use `get_serializer_class()` — the correct DRF hook

Your current approach has a real race condition: mutating the **class-level** `serializer_class` attribute means one request can overwrite it while another is mid-flight. The fix is to override `get_serializer_class()`, which is called **per request on the instance**, so there's no shared state.

```python
# views.py
class GruppiViewSet(viewsets.ModelViewSet):
    queryset = models.Gruppi.objects.all()

    def get_serializer_class(self):
        if self.action == 'list':
            return ListaGruppi
        return DettaglioGruppi
```

`self.action` is set by DRF's router for each incoming request. It will be one of: `list`, `create`, `retrieve`, `update`, `partial_update`, `destroy` — or a custom action name if you use `@action`.

If you need finer-grained control across all actions, a dispatch table keeps it readable:

```python
class GruppiViewSet(viewsets.ModelViewSet):
    queryset = models.Gruppi.objects.all()

    serializer_classes = {
        'list':          ListaGruppi,
        'create':        ListaGruppi,
        'retrieve':      DettaglioGruppi,
        'update':        DettaglioGruppi,
        'partial_update': DettaglioGruppi,
    }

    def get_serializer_class(self):
        return self.serializer_classes.get(self.action, DettaglioGruppi)
```

**Why this works:**
- `get_serializer_class()` is called inside `get_serializer()`, which is called per-request — no class-level mutation, no race condition.
- No need for `DualSerializerViewSet` mixin — this is the built-in DRF hook designed exactly for this purpose.
- Works with all `ModelViewSet` facilities (routers, permissions, pagination, etc.) unchanged.