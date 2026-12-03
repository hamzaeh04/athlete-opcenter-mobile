# Deploying to the VPS

The API runs on a single VPS with Node LTS, PM2 and Nginx. MongoDB is
MongoDB Atlas. No Docker.

| Environment | API | Port | Atlas cluster |
| --- | --- | --- | --- |
| production | `https://api.athleteopcenter.com` | 3000 (2 PM2 instances) | prod |
| staging | `https://staging-api.athleteopcenter.com` | 3001 (1 instance) | staging |
| admin panel | `https://admin.athleteopcenter.com` | static, Nginx | – |

Replace the domains in `nginx/athleteopcenter.conf` if the client's differ.

## One-time server setup (Ubuntu 24.04)

```bash
# Node LTS, PM2, Nginx, certbot
curl -fsSL https://deb.nodesource.com/setup_lts.x | sudo -E bash -
sudo apt-get install -y nodejs nginx certbot python3-certbot-nginx git
sudo npm i -g pm2
pm2 install pm2-logrotate
pm2 startup systemd   # run the command it prints

# Firewall: SSH and HTTPS only
sudo ufw allow OpenSSH && sudo ufw allow 'Nginx Full' && sudo ufw enable

# A deploy user owns the checkouts
sudo mkdir -p /srv/athleteopcenter /var/log/athleteopcenter /etc/athleteopcenter
sudo chown -R deploy:deploy /srv/athleteopcenter /var/log/athleteopcenter
git clone <repo-url> /srv/athleteopcenter/production
git clone <repo-url> /srv/athleteopcenter/staging
```

### Secrets

Create `/etc/athleteopcenter/production.env` and `staging.env` (mode `600`,
owned by `deploy`) from `backend/.env.example`. In production:

- `NODE_ENV=production`, `HOST=127.0.0.1`
- `MONGODB_URI` from Atlas (Database → Connect → Drivers)
- `APP_URL=https://api.athleteopcenter.com`
- `JWT_SECRET`: `openssl rand -base64 32`, different per environment
- `SMTP_URL`: the client's SMTP provider (required: the app refuses to start without it)
- `GOOGLE_CLIENT_IDS`, `APPLE_CLIENT_IDS`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`
- `CORS_ORIGINS=https://admin.athleteopcenter.com`

### MongoDB Atlas

1. Create two clusters (or projects): `staging` and `prod`.
2. Database Access: one user per environment, with read/write on its database only.
3. Network Access: allow only the VPS's public IP.
4. Backups: on for prod (M10+ tier has continuous backup; the free tier has none).

### Nginx and TLS

```bash
sudo cp deploy/nginx/athleteopcenter.conf /etc/nginx/sites-available/
sudo ln -s /etc/nginx/sites-available/athleteopcenter.conf /etc/nginx/sites-enabled/
sudo certbot --nginx -d api.athleteopcenter.com -d staging-api.athleteopcenter.com -d admin.athleteopcenter.com
sudo nginx -t && sudo systemctl reload nginx
```

## Deploying

```bash
deploy/deploy.sh staging              # latest main
deploy/deploy.sh production v1.0.0   # a tag
```

The script builds the API and admin panel, reloads PM2 one instance at a
time, and waits for `/athlete-op/ready`. GitHub Actions runs it over SSH: staging on every
push to `main`, production on a `v*` tag (`.github/workflows/ci.yml`).

**Rollback:** `deploy/deploy.sh production <previous-tag>`.

## Operating

- Logs: `pm2 logs api-production` (JSON lines), files in `/var/log/athleteopcenter/`.
- Health: `/athlete-op/health` (process up), `/athlete-op/ready` (MongoDB reachable). Every route is under `/athlete-op`; the API is `/athlete-op/v1`.
- Restart: `pm2 reload api-production` (zero downtime).
