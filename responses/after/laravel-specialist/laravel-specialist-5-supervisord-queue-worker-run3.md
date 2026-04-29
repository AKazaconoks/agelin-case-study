<!-- after / laravel-specialist / laravel-specialist-5-supervisord-queue-worker / run 3 -->

**Duration**: 67.3s
**Strict pass**: false
**Timed out**: true
**Failure reason**: duration budget exceeded: 67.29s > 60s

---
Here is the complete answer from the Laravel specialist:

---

## Running Laravel Queue Workers Permanently with Supervisor on CentOS 7

This guide walks you through a complete Supervisor setup for Laravel queue workers on CentOS 7, from installation to a production-ready configuration.

---

### 1. Install EPEL Repository and Supervisor

Supervisor is not available in the default CentOS 7 repos, so you need the EPEL repository first.

```bash
# Install EPEL release
sudo yum install -y epel-release

# Install Supervisor
sudo yum install -y supervisor

# Verify the installation
supervisord --version
```

---

### 2. Start and Enable Supervisor as a System Service

```bash
# Start the Supervisor service immediately
sudo systemctl start supervisord

# Enable it to start automatically on every reboot
sudo systemctl enable supervisord

# Confirm it is running
sudo systemctl status supervisord
```

You should see `Active: active (running)` in the output. If you do not, check `/var/log/supervisor/supervisord.log` for errors.

---

### 3. Understand the Main Supervisor Config File

The main config file is located at `/etc/supervisord.conf`. On CentOS 7 it already contains a line near the bottom:

```ini
[include]
files = supervisord.d/*.ini
```

This means you can drop separate `.ini` files into `/etc/supervisord.d/` for each program you want to manage — keep the main file untouched and put your Laravel config in its own file.

---

### 4. Create the Laravel Queue Worker Config File

```bash
sudo nano /etc/supervisord.d/laravel-worker.ini
```

Paste the following, adjusting the paths for your project:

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
```

Replace:
- `/var/www/your-project` with the absolute path to your Laravel project root.
- `redis` with your actual queue connection (`database`, `sqs`, `beanstalkd`, etc.).
- `nginx` with the OS user that owns your Laravel files (commonly `nginx` or `apache` on CentOS 7).

---

### 5. Config Directives Explained

| Directive | What it does |
|---|---|
| `[program:laravel-worker]` | The name Supervisor uses to identify this program. Use it in `supervisorctl` commands. |
| `process_name` | Names each process instance. The `%(process_num)02d` suffix produces `laravel-worker_00`, `laravel-worker_01`, etc. Required when `numprocs > 1`. |
| `command` | The exact shell command Supervisor will run. Use the **full path** to `php` and `artisan` to avoid PATH issues. |
| `autostart=true` | Start this program automatically when `supervisord` itself starts. |
| `autorestart=true` | Restart the process automatically if it exits for any reason. Set to `unexpected` to only restart on non-zero exit codes. |
| `stopasgroup=true` | Send the stop signal to the entire process group, not just the parent PID. Important for PHP because `artisan` forks child processes. |
| `killasgroup=true` | Send `SIGKILL` to the entire group when a force-kill is needed. Pair this with `stopasgroup`. |
| `user=nginx` | Run the worker as this OS user. Must have read/write access to `storage/` and `bootstrap/cache/`. |
| `numprocs=2` | How many parallel worker processes to spawn. Scale this based on your server's CPU cores and queue volume. |
| `redirect_stderr=true` | Merge `stderr` into `stdout_logfile` so all output lands in one log file. |
| `stdout_logfile` | Path where Supervisor writes the worker's combined output. This is **separate** from Laravel's own `laravel.log`. |
| `stdout_logfile_maxbytes` | Rotate the log when it reaches this size. |
| `stdout_logfile_backups` | Number of rotated log files to keep. |
| `stopwaitsecs=3600` | Seconds Supervisor waits for the process to stop gracefully before sending `SIGKILL`. Set this to at least as long as your longest expected job runtime so in-flight jobs are not killed mid-execution. |

---

### 6. Reload Supervisor to Pick Up the New Config

```bash
# Tell supervisord to re-read all config files
sudo supervisorctl reread

# Apply the changes (starts any new programs)
sudo supervisorctl update

# Confirm the workers are running
sudo supervisorctl status
```

Expected output after `status`:

```
laravel-worker:laravel-worker_00   RUNNING   pid 12345, uptime 0:00:05
laravel-worker:laravel-worker_01   RUNNING   pid 12346, uptime 0:00:05
```

---

### 7. Day-to-Day supervisorctl Commands

```bash
# View status of all managed programs
sudo supervisorctl status

# Stop all Laravel workers
sudo supervisorctl stop laravel-worker:*

# Start all Laravel workers
sudo supervisorctl start laravel-worker:*

# Restart all Laravel workers (e.g., after a code deployment)
sudo supervisorctl restart laravel-worker:*

# Re-read config files without restarting already-running processes
sudo supervisorctl reread

# Apply config changes and start/stop processes as needed
sudo supervisorctl update

# Tail the Supervisor log for a specific worker in real time
sudo supervisorctl tail -f laravel-worker:laravel-worker_00
```

**Important deployment tip.** Every time you deploy new code, you must restart the workers so they pick up your changes (workers keep a cached copy of the application in memory). Use the `php artisan queue:restart` signal, which tells each worker to exit gracefully after finishing its current job, and Supervisor will then restart it automatically:

```bash
php artisan queue:restart
```

---

### 8. CentOS 7-Specific Gotchas

**Full path to PHP.** CentOS 7 often has multiple PHP versions installed via Remi or SCL. Do not rely on `php` resolving correctly inside Supervisor's stripped-down environment. Find the exact path first:

```bash
which php
# e.g. /usr/bin/php  or  /opt/remi/php81/root/usr/bin/php
```

Then use that full path in the `command` directive.

**SELinux.** If workers silently fail to write logs or connect to sockets, SELinux may be blocking them. Check the audit log:

```bash
sudo ausearch -m avc -ts recent
```

**File permissions.** The `user=nginx` process must be able to write to `storage/` and `bootstrap/cache/`:

```bash
sudo chown -R nginx:nginx /var/www/your-project/storage
sudo chown -R nginx:nginx /var/www/your-project/bootstrap/cache
sudo chmod -R 775 /var/www/your-project/storage
sudo chmod -R 775 /var/www/your-project/bootstrap/cache
```

---

### 9. Laravel .env Settings to Check

```dotenv
# Set this to match the driver you pass to queue:work
QUEUE_CONNECTION=redis

REDIS_HOST=127.0.0.1
REDIS_PASSWORD=null
REDIS_PORT=6379

# Should be <= stopwaitsecs in your Supervisor config
QUEUE_TIMEOUT=3540
QUEUE_TRIES=3
```

Run the migration for the failed jobs table if you have not already:

```bash
php artisan queue:failed-table
php artisan migrate
```

---

### Quick Reference Checklist

```
[ ] epel-release installed
[ ] supervisor installed and enabled via systemctl
[ ] /etc/supervisord.d/laravel-worker.ini created with correct paths and user
[ ] sudo supervisorctl reread && sudo supervisorctl update run
[ ] sudo supervisorctl status shows RUNNING
[ ] storage/ and bootstrap/cache/ writable by the worker user
[ ] SELinux / firewall not blocking connections
[ ] QUEUE_CONNECTION in .env matches the driver in queue:work command
[ ] php artisan queue:restart called on every deployment
```