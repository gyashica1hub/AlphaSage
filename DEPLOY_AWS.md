# Deploying AlphaSage on AWS (Option A: Lightsail / EC2 + Docker Compose + Caddy)

This setup gives you **automatic HTTPS**, **zero cold starts**, **persistent SQLite storage**, and a **predictable flat monthly bill (~$7–$12/mo)**.

```
Internet (HTTPS :443)
        │
        ▼
  ┌───────────┐
  │   Caddy   │  (auto Let's Encrypt TLS + compression + security headers)
  └─────┬─────┘
        ├── /api/*, /health ──► FastAPI (Dockerfile.api, :8000) ──► SQLite Volume
        └── /*              ──► Next.js 15 Standalone (:3000)
```

---

## 1. Provision an AWS Instance
**Recommended: AWS Lightsail (easiest flat pricing)**
1. Open the AWS Lightsail console → **Create instance**.
2. Region: pick closest to your users (e.g. **Mumbai `ap-south-1`** for India).
3. OS: **Ubuntu 24.04 LTS**.
4. Plan: **2 GB RAM / 1 vCPU** (~$10–$12/mo; recommended for building Next.js comfortably).
5. In the **Networking** tab:
   - Create & attach a **Static IP**.
   - Open ports **22 (SSH)**, **80 (HTTP)**, and **443 (HTTPS)**.

*(Alternative: EC2 `t3.small` with 20 GB gp3 EBS volume and security group allowing TCP 22, 80, 443.)*

---

## 2. Point Your Domain (DNS)
In your DNS provider (Route 53, Cloudflare, Namecheap, etc.):
- Add an **A record**: `alphasage.yourdomain.com` → `<YOUR_STATIC_IP>`.
- Wait 2–5 minutes for propagation before starting Caddy so Let's Encrypt issues TLS immediately.

---

## 3. Install Docker on the Server
SSH into your instance and run:

```bash
sudo apt-get update && sudo apt-get upgrade -y
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker $USER
# Log out and back in so docker group takes effect
```

Add 2 GB swap (prevents OOM during Docker image builds on small instances):

```bash
sudo fallocate -l 2G /swapfile
sudo chmod 600 /swapfile
sudo mkswap /swapfile
sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
```

---

## 4. Clone & Configure Environment
```bash
git clone https://github.com/gyashica1hub/AlphaSage.git
cd AlphaSage
cp .env.production.example .env.production
nano .env.production
```

Fill in:
- `DOMAIN=alphasage.yourdomain.com`
- `APP_BASE_URL=https://alphasage.yourdomain.com`
- `CORS_ORIGINS=https://alphasage.yourdomain.com`
- `SESSION_SECRET=` output of `openssl rand -hex 32`
- Your market data, email (`RESEND_API_KEY` or Gmail app password), and optional Google OAuth keys.

> **Security:** If you use Google OAuth, add `https://alphasage.yourdomain.com/api/auth/google/callback` to **Authorized redirect URIs** in Google Cloud Console. Rotate any local secrets that may have been exposed.

---

## 5. Build & Launch
```bash
docker compose -f docker-compose.prod.yml --env-file .env.production up -d --build
```

Verify containers and health:
```bash
docker compose -f docker-compose.prod.yml ps
curl -fsS https://alphasage.yourdomain.com/health
```

Expected response:
```json
{"status":"ok","service":"alphasage-api"}
```

*(Note: Caddy automatically provisions and renews Let's Encrypt HTTPS certificates.)*

---

## 6. Routine Operations

### Updating after a `git push`
```bash
cd ~/AlphaSage
git pull
docker compose -f docker-compose.prod.yml --env-file .env.production up -d --build
```

### Viewing logs
```bash
docker compose -f docker-compose.prod.yml logs -f api frontend caddy
```

### Backing up the SQLite database
```bash
docker run --rm -v alphasage_alphasage_data:/data -v $(pwd):/backup alpine \
  tar czf /backup/alphasage-db-$(date +%F).tar.gz -C /data .
```

*(Tip: Schedule this via `cron` and copy backups to an encrypted S3 bucket for durability.)*

### Enabling scheduled alert evaluation
Uncomment the `alert-worker` service in `docker-compose.prod.yml` and re-run `up -d`.
