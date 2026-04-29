<!-- after / laravel-specialist / laravel-specialist-5-supervisord-queue-worker / run 1 -->

**Duration**: 62.7s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 62.67s > 60s

---
Here is the complete step-by-step guide from the Laravel specialist:

---

## Running `php artisan queue:work` Permanently on CentOS 7 with Supervisord

### Step 1 — Install EPEL and Supervisord

Supervisor is not in the default CentOS 7 repos. You need EPEL first.

```bash
sudo yum install -y epel-release
sudo yum install -y supervisor
```

Verify:

```bash
supervisord --version
```

---

### Step 2 — Check the Main Supervisor Config

Confirm `/etc/supervisord.conf` has an `[include]` directive at the bottom:

```bash
sudo cat /etc/supervisord.conf | grep -A3 '\[include\]'
```

If missing, add it:

```ini
[include]
files = supervisord.d/*.ini
```

---

### Step 3 — Write the Queue Worker Program Config

```bash
sudo nano /etc/supervisord.d/laravel-worker.ini
```

```ini
[program:laravel-worker]
process_name=%(program_name)s_%(process_num)02d
command=/usr/bin/php /var/www/your-project/artisan queue:work redis --sleep=3 --tries=3 --max-time=3600
autostart=true
autorestart=true
stopasgroup=true
killasgroup=true
numprocs=2
user=nginx
stdout_logfile=/var/www/your-project/storage/logs/worker.log
stdout_logfile_maxbytes=10MB
stdout_logfile_backups=5
stderr_logfile=/var/www/your-project/storage/logs/worker-error.log
stderr_logfile_maxbytes=10MB
stderr_logfile_backups=5
stopwaitsecs=3600
```

**Key options explained:**

| Option | Purpose |
|---|---|
| `numprocs=2` | Two parallel workers for throughput |
| `autorestart=true` | Restarts on crash/OOM |
| `stopasgroup` / `killasgroup` | Kills entire process group — no zombie workers |
| `--max-time=3600` | Worker exits cleanly after 1 hour; Supervisor relaunches it |
| `stopwaitsecs=3600` | Matches `--max-time` so in-flight jobs finish before kill |
| `user=nginx` | Same owner as `storage/` to avoid permission errors |

> Replace `redis` with your actual `QUEUE_CONNECTION` value from `.env`.

---

### Step 4 — Enable and Start Supervisord

```bash
sudo systemctl enable supervisord   # auto-start on reboot
sudo systemctl start supervisord
sudo systemctl status supervisord   # should show "active (running)"
```

---

### Step 5 — Load Your Config

```bash
sudo supervisorctl reread
sudo supervisorctl update
# Output: laravel-worker: added process group
```

---

### Step 6 — Verify Workers Are Running

```bash
sudo supervisorctl status
```

Expected:
```
laravel-worker:laravel-worker_00   RUNNING   pid 12345, uptime 0:00:04
laravel-worker:laravel-worker_01   RUNNING   pid 12346, uptime 0:00:04
```

If you see `FATAL`, check: `tail -f /var/www/your-project/storage/logs/worker-error.log`

---

### Step 7 — Day-to-Day Management

```bash
sudo supervisorctl status                          # view all processes
sudo supervisorctl stop laravel-worker:*           # stop workers
sudo supervisorctl start laravel-worker:*          # start workers
sudo supervisorctl restart laravel-worker:*        # restart (use on every deploy)
sudo supervisorctl reread && supervisorctl update  # reload config changes
sudo supervisorctl tail -f laravel-worker:laravel-worker_00 stdout  # live logs
```

---

### Step 8 — Deploy Hook (Critical)

Add this to every deployment script so workers pick up new code:

```bash
sudo supervisorctl restart laravel-worker:*
```

For passwordless sudo in CI/CD, add to `/etc/sudoers` via `visudo`:

```
deploy  ALL=(ALL) NOPASSWD: /usr/bin/supervisorctl restart laravel-worker\:*
```

---

### Step 9 — Fix Storage Permissions

```bash
sudo chown -R nginx:nginx /var/www/your-project/storage
sudo chmod -R 775 /var/www/your-project/storage
```

Replace `nginx` with `apache` if that's your web server user.

---

### Quick Sanity Checklist

- `/etc/supervisord.conf` has `[include]` pointing to `supervisord.d/*.ini`
- `user=` in the `.ini` matches the owner of `storage/`
- `command=` uses the **absolute path** to `php` (`which php`) and `artisan`
- `QUEUE_CONNECTION` in `.env` matches the driver in `queue:work redis`
- `systemctl enable supervisord` was run for reboot survival
- Workers are restarted after every deploy