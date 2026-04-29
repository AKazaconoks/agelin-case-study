<!-- after / django-expert / django-expert-5-drf-different-serializers / run 2 -->

**Duration**: 29.5s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
## Why the thread safety concern is valid

Your instinct is correct. `serializer_class` is a **class-level attribute** shared across all instances. In a multi-threaded WSGI deployment (gunicorn, uWSGI with threading, etc.), concurrent requests hit the same class, so one request's mutation of `self.serializer_class` can be read by another request mid-flight.

## The idiomatic DRF fix: override `get_serializer_class()`

DRF already provides a hook for exactly this. Each request gets its own ViewSet instance, and `self.action` is set per-request by DRF's `dispatch()` — so this is fully thread-safe:

```python
# views.py
class GruppiViewSet(viewsets.ModelViewSet):
    queryset = models.Gruppi.objects.all()

    def get_serializer_class(self):
        if self.action == 'list':
            return serializers.ListaGruppi
        return serializers.DettaglioGruppi
```

`self.action` will be one of `'list'`, `'retrieve'`, `'create'`, `'update'`, `'partial_update'`, or `'destroy'`.

## Reusable mixin for multiple ViewSets

```python
# mixins.py
class MultiSerializerViewSetMixin:
    serializer_classes = {
        'default': None,
    }

    def get_serializer_class(self):
        return self.serializer_classes.get(self.action, self.serializer_classes['default'])

# views.py
class GruppiViewSet(MultiSerializerViewSetMixin, viewsets.ModelViewSet):
    queryset = models.Gruppi.objects.all()
    serializer_classes = {
        'default':  serializers.DettaglioGruppi,
        'list':     serializers.ListaGruppi,
    }
```

This is declarative, reusable, and keeps zero shared mutable state. The mixin goes before `ModelViewSet` in the MRO so its `get_serializer_class()` takes precedence.