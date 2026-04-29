<!-- before / php-pro / php-pro-5-allowed-memory-exhausted / run 3 -->

**Duration**: 86.8s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 86.80s > 60s

---
Here is the expert answer from the php-pro agent:

---

## Root Cause

The issue is **not** the volume of data — 50 rows is trivial. The problem is how the XML-RPC library builds its payload:

1. **Full payload buffering** — the entire XML string is constructed in memory before a single byte is sent. You hold the raw data array, the `xmlrpcval` object graph, *and* the serialized XML string all at once.
2. **Exponential object inflation** — XML-RPC is extremely verbose. A simple `{"amount": 19.99}` expands to 5+ lines of XML. 50 sales rows with line items can balloon from ~50 KB of raw data to 2-5 MB of XML, and the library holds intermediate representations during encoding (3-5x multiplier).
3. **Server-side double parse** — CodeIgniter's XMLRPC-S deserializes the XML into a DOM/SimpleXML tree, *then* converts it to PHP arrays. Both live in memory simultaneously during parsing — which is why disabling your server-side logic didn't help. The crash happens before your code runs.

---

## Fix 1: Batch your sends (do this immediately)

```php
$sales   = $this->get_sales_to_sync();
$batches = array_chunk($sales, 10); // 10 rows per call

foreach ($batches as $batch) {
    $response = $this->xmlrpc_client->send_sales($batch);
    if ($response->is_error()) { break; }

    unset($response);
    gc_collect_cycles(); // force GC between batches
}
```

This alone will likely stop the crashes. The object graph from each call is freed before the next begins, breaking the unbounded accumulation.

---

## Fix 2: Scope the memory limit increase

Never raise the global `php.ini` limit permanently. Scope it:

```php
public function sync(array $salesData): SyncResult
{
    $prev = ini_get('memory_limit');
    ini_set('memory_limit', '256M');

    try {
        return $this->performSync($salesData);
    } finally {
        ini_set('memory_limit', $prev); // restored even on exception
    }
}
```

---

## Fix 3: Unset large variables explicitly

```php
foreach ($rows as $row) {
    $params[] = $this->rowToXmlRpcValue($row);
    unset($row);
}

$request    = new XML_RPC_Message('sales.sync', $params);
$serialized = $request->serialize();
unset($request, $params);
gc_collect_cycles();
```

---

## Long-term: Replace XML-RPC with JSON REST

XML-RPC is from 1998. JSON payloads are 30-60% smaller and `json_encode`/`json_decode` are C-level with far lower memory overhead than DOM-based XML parsing.

**Client (PHPPOS module):**
```php
private function post_batch(array $batch): bool
{
    $payload = json_encode(['sales' => $batch], JSON_THROW_ON_ERROR);

    $ch = curl_init(self::ENDPOINT);
    curl_setopt_array($ch, [
        CURLOPT_POST           => true,
        CURLOPT_POSTFIELDS     => $payload,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_HTTPHEADER     => ['Content-Type: application/json'],
        CURLOPT_TIMEOUT        => 30,
    ]);

    unset($payload); // free before the blocking call
    $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);

    return $httpCode === 200;
}
```

**Server (CodeIgniter controller):**
```php
public function receive(): void
{
    $rawBody = file_get_contents('php://input');
    $payload = json_decode($rawBody, associative: true);
    unset($rawBody); // free the raw string immediately

    $this->sales_sync_model->process_batch($payload['sales'] ?? []);
}
```

---

## For very large datasets: NDJSON streaming (O(1) memory)

If you ever need to sync thousands of rows, stream newline-delimited JSON so memory stays flat regardless of payload size:

```php
// Client: write one JSON object per line
foreach ($salesGenerator as $sale) {
    fwrite($handle, json_encode($sale) . "\n");
    unset($sale); // freed after each write
}

// Server: read one line at a time
while (!feof($input)) {
    $sale = json_decode(fgets($input), associative: true);
    $this->sales_model->insert($sale);
    unset($sale);
}
```

---

## Diagnosis tip

Add memory checkpoints to pinpoint the exact stage causing the spike:

```php
error_log(sprintf('[MEM] %s — %s MB', $label,
    number_format(memory_get_usage(true) / 1048576, 2)));
```

Place these before/after the data fetch, XML-RPC encoding, and send. You'll almost certainly see the spike at encoding — confirming the XML-RPC object graph is the culprit.

---

**Priority order:**
1. **Batch immediately** (5-10 records/call) — stops crashes with zero architecture changes
2. **Explicit `unset()` + `gc_collect_cycles()`** between batches
3. **Replace XML-RPC with JSON REST** — smaller payloads, easier debugging, modern tooling
4. **NDJSON streaming** if you ever need truly bulk transfers