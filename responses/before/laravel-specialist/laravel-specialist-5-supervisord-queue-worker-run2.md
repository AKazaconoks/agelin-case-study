<!-- before / laravel-specialist / laravel-specialist-5-supervisord-queue-worker / run 2 -->

**Duration**: 83.7s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 83.72s > 60s

---
Here is the complete answer from the Laravel specialist:

---

# Running Laravel Queue Workers Permanently with Supervisor on CentOS 7

## 1. Install Supervisor

**Enable EPEL and install via yum (recommended):**

```bash
sudo yum install -y epel-release
sudo yum install -y supervisor
```

> The `yum` method is preferred on CentOS 7 — it integrates automatically with `systemd` and provides a proper service unit file.

---

## 2. Start & Enable Supervisor as a System Service

```bash
sudo systemctl start supervisord
sudo systemctl enable supervisord
sudo systemctl status supervisord
```

If it fails, check logs with:

```bash
sudo journalctl -u supervisord -n 50 --no-pager
```

---

## 3. Understand the Config Layout

The main config is at `/etc/supervisord.conf`. It includes a drop-in directory:

```ini
[include]
files = supervisord.d/*.ini
```

You create one `.ini` file per program inside `/etc/supervisord.d/` — never edit the master config directly.

---

## 4. Create the Laravel Queue Worker Config

```bash
sudo nano /etc/supervisord.d/laravel-worker.ini
```

```ini
[program:laravel-worker]
process_name=%(program_name)s_%(process_num)02d
command=php /var/www/your-project/artisan queue:work redis --sleep=3 --tries=3 --max-time=3600
autostart=true
autorestart=true
stopasgroup=true
killasgroup=true
user=nginx
numprocs=2
redirect_stderr=true
stdout_logfile=/var/www/your-project/storage/logs/worker.log
stdout_logfile_maxbytes=10MB
stdout_logfile_backups=5
stopwaitsecs=3600
startsecs=1
startretries=3
```

---

## 5. Key Config Options Explained

| Option | What it does |
|---|---|
| `process_name` | Names each process. The `%(process_num)02d` suffix is **required** when `numprocs > 1`. |
| `autostart=true` | Starts workers when Supervisor starts. |
| `autorestart=true` | Restarts process if it exits for any reason. |
| `stopasgroup` / `killasgroup` | Sends stop/kill signal to the entire process group — critical for PHP. |
| `user` | OS user running the worker. Match your web server user (`nginx`, `www-data`). **Never `root`**. |
| `numprocs` | Number of parallel worker processes. Start with `2`. |
| `stopwaitsecs` | Seconds to wait after `SIGTERM` before escalating to `SIGKILL`. Set to at least as long as your longest-running job. |
| `--max-time=3600` | Worker exits gracefully after 1 hour; Supervisor restarts it, preventing memory bloat. |

---

## 6. Load Config and Start Workers

```bash
sudo supervisorctl reread   # Re-read config files from disk
sudo supervisorctl update   # Apply changes (starts new programs)
sudo supervisorctl status   # Verify workers are running
```

Expected output:

```
laravel-worker:laravel-worker_00   RUNNING   pid 14257, uptime 0:00:04
laravel-worker:laravel-worker_01   RUNNING   pid 14258, uptime 0:00:04
```

---

## 7. Essential `supervisorctl` Commands

```bash
sudo supervisorctl status                        # Show all process statuses
sudo supervisorctl start laravel-worker:*        # Start all workers in the group
sudo supervisorctl stop laravel-worker:*         # Stop all workers
sudo supervisorctl restart laravel-worker:*      # Restart all workers
sudo supervisorctl reread                        # Re-read config (does NOT apply yet)
sudo supervisorctl update                        # Apply changes from reread
```

> After editing your `.ini` file, always run `reread` then `update`. Avoid `reload` during peak traffic as it restarts everything at once.

---

## 8. Laravel-Side Considerations

**Set queue connection in `.env`:**

```dotenv
QUEUE_CONNECTION=redis
```

**Create the failed jobs table:**

```bash
php artisan queue:failed-table
php artisan migrate
```

**Manage failed jobs:**

```bash
php artisan queue:failed          # List all failed jobs
php artisan queue:retry all       # Retry all failed jobs
php artisan queue:flush           # Delete all failed jobs
```

**Restart workers gracefully after every deploy:**

```bash
php artisan queue:restart
```

This signals all workers to finish their current job and exit. Supervisor restarts them with the new code. Add this to your deployment script. Requires a persistent cache driver (`redis` or `file`, not `array`).

---

## 9. Production Hardening Tips

**Prevent memory bloat** — use `--max-time=3600` or `--max-jobs=500` to periodically restart workers cleanly.

**Queue priorities:**

```php
ProcessPayment::dispatch()->onQueue('high');
SendWelcomeEmail::dispatch()->onQueue('default');
```

```ini
command=php /var/www/your-project/artisan queue:work redis --queue=high,default --sleep=3 --tries=3
```

**Log rotation via logrotate** (`/etc/logrotate.d/laravel-worker`):

```
/var/www/your-project/storage/logs/worker.log {
    daily
    missingok
    rotate 14
    compress
    delaycompress
    notifempty
    create 0640 nginx nginx
}
```

---

## Quick-Reference Checklist

```
1.  sudo yum install -y epel-release
2.  sudo yum install -y supervisor
3.  sudo systemctl start supervisord
4.  sudo systemctl enable supervisord
5.  sudo nano /etc/supervisord.d/laravel-worker.ini   ← paste config above
6.  sudo supervisorctl reread
7.  sudo supervisorctl update
8.  sudo supervisorctl status
9.  Add "php artisan queue:restart" to your deploy script
10. Set QUEUE_CONNECTION in .env, run queue:failed-table + migrate
```

After these steps, `php artisan queue:work` will start on boot, restart automatically on failure, and survive server reboots with no manual intervention.