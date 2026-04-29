<!-- after / php-pro / php-pro-5-allowed-memory-exhausted / run 1 -->

**Duration**: 88.6s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 88.64s > 60s

---
Here is the php-pro agent's full answer, ready to post on StackOverflow:

---

## Root Cause: Why PHP's XML-RPC Explodes on Large Payloads

The memory exhaustion you're seeing is not a misconfiguration — it is a structural problem with how XML-RPC serializes and parses data in PHP.

### 1. Why XML-RPC Is So Memory-Hungry

When CodeIgniter's XML-RPC library processes a request, it does several expensive things simultaneously:

**a) The XML envelope multiplier**

Every value in XML-RPC gets wrapped in verbose tags. A single integer that takes 2 bytes to store becomes:

```xml
<value><int>42</int></value>
```

That's a 22-byte string for one number. A row with 10 columns turns into roughly 10x–30x the raw data size in XML. 50 sales rows with associated `sales_items` records can easily inflate to several megabytes of raw XML before you even parse it.

**b) DOM parsing doubles (or triples) memory**

PHP's XML-RPC implementations parse the full XML document into a DOM tree or nested PHP array. This means the XML string, the parsed tree, and the resulting PHP data structure all live in memory simultaneously. For a 4 MB XML payload you can easily have 12–20 MB of live allocations.

**c) No streaming**

Standard XML-RPC has no streaming or cursor concept. The entire request must be built, serialized, transmitted, and fully parsed before any processing can start.

**d) CodeIgniter's own wrapping**

CodeIgniter's `XML_RPC` class builds the request payload as a PHP string by concatenation before sending — the full serialized string exists in memory before the socket even opens.

### 2. Why Raising `memory_limit` Is a Band-Aid

Setting `memory_limit = 1024M` will work for your current 50-row batch, but your data grows, you run multiple workers simultaneously, and the root multiplication factor doesn't change — you're just buying headroom against an exponential problem.

---

### 3. Concrete Fixes

#### Fix A — Chunk the Data (Minimal Change, Works Today)

Split your sync loop to send at most N rows per request:

```php
<?php declare(strict_types=1);

$chunkSize = 10; // tune this — start low, raise until stable
$salesChunks = array_chunk($salesRows, $chunkSize);

foreach ($salesChunks as $chunk) {
    $response = $this->xmlrpc->call('sales.import', [$chunk]);

    if ($this->xmlrpc->isError($response)) {
        log_message('error', 'XML-RPC sales sync failed: ' . $this->xmlrpc->getErrorMessage());
        break;
    }
}
```

This is the minimal viable fix — it stops the crashes immediately without changing your architecture.

#### Fix B — Switch to REST + JSON (Recommended Long-Term)

JSON over HTTP has dramatically less overhead:

| Format | 50-row payload (approx) | Parse memory overhead |
|---|---|---|
| XML-RPC | 800 KB – 2 MB | 3x–5x payload size |
| JSON | 80 KB – 200 KB | 1.5x–2x payload size |

**CodeIgniter server endpoint:**

```php
<?php declare(strict_types=1);

class Api extends CI_Controller
{
    public function import_sales(): void
    {
        if ($this->input->method() !== 'post') {
            $this->_respond(405, ['error' => 'Method Not Allowed']);
            return;
        }

        $token = $this->input->get_request_header('X-Api-Token', true);
        if ($token !== $this->config->item('api_token')) {
            $this->_respond(401, ['error' => 'Unauthorized']);
            return;
        }

        $raw  = file_get_contents('php://input');
        $data = json_decode($raw, associative: true, flags: JSON_THROW_ON_ERROR);

        if (empty($data['sales']) || !is_array($data['sales'])) {
            $this->_respond(400, ['error' => 'Invalid payload']);
            return;
        }

        $imported = 0;
        foreach ($data['sales'] as $sale) {
            $this->sales_model->upsert_sale($sale);
            $imported++;
        }

        $this->_respond(200, ['imported' => $imported]);
    }

    private function _respond(int $status, array $body): void
    {
        http_response_code($status);
        header('Content-Type: application/json');
        echo json_encode($body, JSON_THROW_ON_ERROR);
    }
}
```

**PHPPOS client (chunked, no XML-RPC dependency):**

```php
<?php declare(strict_types=1);

final class SalesSyncClient
{
    private const CHUNK_SIZE = 25;

    public function __construct(
        private readonly string $endpoint,
        private readonly string $apiToken,
    ) {}

    public function sync(array $sales): void
    {
        foreach (array_chunk($sales, self::CHUNK_SIZE) as $index => $chunk) {
            $payload = json_encode(['sales' => $chunk], JSON_THROW_ON_ERROR);

            $ch = curl_init($this->endpoint);
            curl_setopt_array($ch, [
                CURLOPT_POST           => true,
                CURLOPT_POSTFIELDS     => $payload,
                CURLOPT_RETURNTRANSFER => true,
                CURLOPT_TIMEOUT        => 30,
                CURLOPT_HTTPHEADER     => [
                    'Content-Type: application/json',
                    'Content-Length: ' . strlen($payload),
                    'X-Api-Token: ' . $this->apiToken,
                ],
            ]);

            $body   = curl_exec($ch);
            $status = curl_getinfo($ch, CURLINFO_HTTP_CODE);
            $err    = curl_error($ch);
            curl_close($ch);

            if ($err !== '') {
                throw new RuntimeException("cURL error on chunk {$index}: {$err}");
            }
            if ($status !== 200) {
                throw new RuntimeException("Server rejected chunk {$index} (HTTP {$status}): {$body}");
            }
        }
    }
}
```

#### Fix C — Async Queue (For High-Volume Production)

Don't block the POS during sync. Write to a local queue table and drain it via a background cron job in small batches. This decouples the user-facing sale from the network call entirely.

---

### 4. CodeIgniter-Specific Notes

- **Disable the XML-RPC libraries entirely** once you migrate — they add memory overhead even on load.
- In CI 2/3, set `$config['global_xss_filtering'] = FALSE` for your API endpoint, otherwise CI will corrupt your JSON body.
- On **CodeIgniter 4**, use `$this->request->getJSON(assoc: true)` instead.

---

### Summary

| Priority | Action | Effort | Impact |
|---|---|---|---|
| Immediate | Chunk to 10–25 rows per XML-RPC call | Low | Stops crashes now |
| Short-term | Replace XML-RPC with REST+JSON | Medium | 5x–10x less memory, faster |
| Long-term | Async queue with retry logic | Medium | Reliable offline-capable sync |

Don't pull the `memory_limit` lever — pull the protocol lever instead.