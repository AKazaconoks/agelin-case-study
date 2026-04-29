<!-- after / laravel-specialist / laravel-specialist-5-supervisord-queue-worker / run 2 -->

**Duration**: 49.4s
**Strict pass**: true
**Timed out**: false
**Failure reason**: n/a

---
Here is the complete guide from the Laravel specialist:

---

## Running `php artisan queue:work` Permanently on CentOS 7 with Supervisor

---

### Step 1 — Install EPEL and Supervisor

Supervisor is not in the default CentOS 7 repos, so you need EPEL first.

```bash
sudo yum install -y epel-release
sudo yum install -y supervisor
```

Verify the install:

```bash
supervisord --version
# supervisord 3.x.x
```

---

### Step 2 — Enable and Start the Supervisor Service

```bash
sudo systemctl enable supervisord   # auto-start on every reboot
sudo systemctl start  supervisord
sudo systemctl status supervisord   # confirm "active (running)"
```

---

### Step 3 — Write the Supervisor Config File for Your Laravel Worker

Create a drop-in config file:

```bash
sudo nano /etc/supervisord.d/laravel-worker.ini
```

Paste the following (adjust paths, user, and queue name):

```ini
[program:laravel-worker]
process_name=%(program_name)s_%(process_num)02d
command=/usr/bin/php /var/www/your-project/artisan queue:work redis --sleep=3 --tries=3 --max-time=3600
autostart=true
autorestart=true
stopasgroup=true
killasgroup=true
user=www-data
numprocs=2
redirect_stderr=true
stdout_logfile=/var/www/your-project/storage/logs/worker.log
stdout_logfile_maxbytes=10MB
stdout_logfile_backups=5
stopwaitsecs=3600
```

**Key options explained:**

| Option | Why it matters |
|---|---|
| `numprocs=2` | Spins up 2 parallel worker processes. Increase for high-throughput queues. |
| `autostart=true` | Worker starts when `supervisord` starts (including after reboot). |
| `autorestart=true` | Supervisor restarts the worker if it crashes or exits unexpectedly. |
| `stopwaitsecs=3600` | Gives the worker up to 1 hour to finish its current job before a forced kill — must be longer than your longest job. |
| `stopasgroup` / `killasgroup` | Ensures child processes spawned by the worker are also stopped cleanly. |
| `user=www-data` | Run as the web server user so file permissions match. On CentOS this is often `apache` or `nginx`. |
| `--max-time=3600` | Tells the Laravel worker to gracefully restart itself every hour, preventing memory leaks. |

Confirm your `php` binary path:

```bash
which php
# /usr/bin/php  or  /usr/local/bin/php
```

Replace `/usr/bin/php` in `command=` with whatever `which php` returns.

---

### Step 4 — Reload Supervisor to Pick Up the New Config

```bash
sudo supervisorctl reread    # re-parse config files
sudo supervisorctl update    # apply changes (starts any new programs)
```

Expected output:

```
laravel-worker: added process group
```

---

### Step 5 — Useful `supervisorctl` Commands

```bash
# Check status of all managed processes
sudo supervisorctl status
# laravel-worker:laravel-worker_00   RUNNING   pid 12345, uptime 0:02:14
# laravel-worker:laravel-worker_01   RUNNING   pid 12346, uptime 0:02:14

# Stop / Start / Restart the worker group
sudo supervisorctl stop    laravel-worker:*
sudo supervisorctl start   laravel-worker:*
sudo supervisorctl restart laravel-worker:*

# Tail the live log
sudo tail -f /var/www/your-project/storage/logs/worker.log
```

> **Deployment tip:** after each deploy, call `php artisan queue:restart` first (lets in-flight jobs finish on old code), then `supervisorctl restart laravel-worker:*` to start fresh workers on the new code.

---

### Step 6 — Laravel-Side Notes

**Set your queue driver in `.env`:**

```dotenv
QUEUE_CONNECTION=redis   # never "sync" in production
```

**Create the failed jobs table:**

```bash
php artisan queue:failed-table
php artisan migrate
```

Check and retry failed jobs:

```bash
php artisan queue:failed
php artisan queue:retry all
```

**Fix storage permissions** so the worker user can write logs:

```bash
sudo chown -R www-data:www-data /var/www/your-project/storage
sudo chmod -R 775 /var/www/your-project/storage
```

**Consider Laravel Horizon** if you are on Redis and want a real-time dashboard. Replace the `queue:work` command in the `.ini` with:

```ini
command=/usr/bin/php /var/www/your-project/artisan horizon
```

---

### Quick-Reference Checklist

```
[ ] epel-release + supervisor installed
[ ] systemctl enable supervisord && systemctl start supervisord
[ ] /etc/supervisord.d/laravel-worker.ini created with correct user/paths
[ ] supervisorctl reread && supervisorctl update
[ ] .env QUEUE_CONNECTION set to a real driver (not "sync")
[ ] failed_jobs table migrated
[ ] storage/ writable by the worker user
[ ] deployment script calls: php artisan queue:restart && supervisorctl restart laravel-worker:*
```