<!-- before / php-pro / php-pro-5-allowed-memory-exhausted / run 1 -->

**Duration**: 60.8s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 60.77s > 60s

---
Here is the answer from the php-pro agent:

---

## Why XML-RPC Exhausts Memory With Large Payloads

The core problem is that XML-RPC is an extraordinarily verbose serialization format. Every value is wrapped in XML tags, and CodeIgniter's XML-RPC library compounds this by building the entire request payload as a single in-memory string before transmitting anything. For 50 sales rows with their associated line items, you can easily generate several megabytes of raw XML, and then the library makes multiple copies of that string during encoding, parsing, and response handling.

The memory consumption looks roughly like this:

1. Your PHP data structure (the array of sales) occupies memory
2. CodeIgniter serializes it into an XML string — another full copy
3. The XML string gets base64-encoded or otherwise processed — another copy
4. The HTTP client buffers the request body — another copy
5. On the server side, the XML parser builds a DOM tree — often 5-10x the size of the raw XML

So a 2 MB payload can realistically consume 20-40 MB just in the XML-RPC layer alone, and at 50 rows with line items you are likely hitting that ceiling fast.

---

## Fix 1: Batch Your Data (Most Important)

Stop sending all rows in one request. Split your sales into small chunks and send them in multiple sequential calls.

```php
<?php

// In your PHPPOS module
class SyncService
{
    private const BATCH_SIZE = 10;

    public function syncSales(array $sales): void
    {
        $batches = array_chunk($sales, self::BATCH_SIZE);

        foreach ($batches as $batch) {
            $this->sendBatch($batch);
            usleep(100000); // 100ms breathing room
        }
    }

    private function sendBatch(array $batch): void
    {
        $this->CI->xmlrpc->clear_response();
        $request = $this->buildRequest($batch);
        $this->CI->xmlrpc->send_request($request);
    }
}
```

Ten rows per batch is a conservative starting point. Resist the temptation to just increase the batch size until it "works" — that masks the real problem.

---

## Fix 2: Explicitly Free Memory Between Batches

PHP's garbage collector does not always collect promptly. Unset large variables explicitly after each batch:

```php
<?php

foreach ($batches as $index => $batch) {
    $response = $this->sendBatch($batch);
    
    unset($batch, $response);
    
    if ($index % 5 === 0) {
        gc_collect_cycles();
    }
}
```

---

## Fix 3: Replace XML-RPC With a REST/JSON API

This is the real long-term fix. XML-RPC was already considered legacy in 2008. JSON over HTTP is 3-5x more compact for the same data and does not require a heavy parsing layer.

Minimal CodeIgniter controller accepting JSON POST data:

```php
<?php

// application/controllers/Api/Sales.php
class Sales extends CI_Controller
{
    public function sync(): void
    {
        $rawBody = file_get_contents('php://input');
        $payload = json_decode($rawBody, true);

        if (json_last_error() !== JSON_ERROR_NONE) {
            $this->output->set_status_header(400)
                ->set_output(json_encode(['error' => 'Invalid JSON']));
            return;
        }

        unset($rawBody); // Free immediately after decoding

        $this->sales_model->insertBatch($payload['sales']);

        $this->output
            ->set_content_type('application/json')
            ->set_output(json_encode(['status' => 'ok', 'imported' => count($payload['sales'])]));
    }
}
```

Client side using PHP streams (no library required):

```php
<?php

class SalesApiClient
{
    public function syncSales(array $sales, int $batchSize = 10): array
    {
        $results = [];

        foreach (array_chunk($sales, $batchSize) as $batch) {
            $results[] = $this->post(['sales' => $batch]);
            unset($batch);
        }

        return $results;
    }

    private function post(array $data): array
    {
        $body    = json_encode($data, JSON_THROW_ON_ERROR);
        $context = stream_context_create([
            'http' => [
                'method'  => 'POST',
                'header'  => "Content-Type: application/json\r\nContent-Length: " . strlen($body),
                'content' => $body,
                'timeout' => 30,
            ],
        ]);

        $response = file_get_contents($this->endpoint . '/api/sales/sync', false, $context);
        return json_decode($response, true, 512, JSON_THROW_ON_ERROR);
    }
}
```

---

## CodeIgniter-Specific Notes

- **Do not use `$this->xmlrpc->send_request()` in a loop without reinitializing.** The CI XML-RPC object accumulates state. Call `$this->xmlrpc->initialize()` between batches.
- **Disable CI's output buffering for large responses.** CI buffers its entire output before sending — bypass it with `$this->output->_display($output); exit;` for large transfers.
- **Turn off the CI profiler if enabled.** It logs every query and every variable, which itself can cause memory exhaustion.

---

## Quick Diagnosis

To confirm where the memory is going:

```php
$before = memory_get_usage(true);
$this->sendToServer($data);
$after  = memory_get_usage(true);

error_log(sprintf('Batch of %d rows consumed %.2f MB', count($data), ($after - $before) / 1048576));
```

---

## Summary

Increasing the memory limit is not a fix — it is a delay. The correct approach in order of impact:

1. **Batch immediately** — 10-20 rows per request
2. **Unset large variables** and call `gc_collect_cycles()` between batches
3. **Replace XML-RPC with a JSON REST endpoint** — the permanent solution
4. If staying on XML-RPC short-term, **reinitialize the CI XML-RPC object** between calls

The JSON approach with 10-row batches will handle thousands of rows comfortably within normal PHP memory constraints (32-64 MB is plenty).