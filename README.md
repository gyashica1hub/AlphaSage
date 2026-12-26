# AlphaSage

<p align="center">
  <strong>AI-Powered Investment Intelligence for Indian (NSE/BSE) &amp; US Equities</strong><br>
  Portfolio analytics, historical risk, cited research agents, and real-time alerts in one multi-tenant workspace.
</p>

<p align="center">
  <a href="https://github.com/gyashica1hub/AlphaSage/actions"><img src="https://github.com/gyashica1hub/AlphaSage/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <img src="https://img.shields.io/badge/Next.js-15.5-000000?logo=next.js&logoColor=white" alt="Next.js">
  <img src="https://img.shields.io/badge/FastAPI-Python_3.11+-009688?logo=fastapi&logoColor=white" alt="FastAPI">
  <img src="https://img.shields.io/badge/Framer_Motion-60fps-FF0080" alt="Framer Motion">
  <img src="https://img.shields.io/badge/Deploy-Azure_%26_AWS_Ready-0078D4?logo=docker&logoColor=white" alt="Azure & AWS Ready">
  <img src="https://img.shields.io/badge/HTTPS-Caddy_Auto_TLS-1F88C0?logo=caddy&logoColor=white" alt="Caddy HTTPS">
</p>

> **Live Demo:** **[https://alphasage-app.eastasia.cloudapp.azure.com](https://alphasage-app.eastasia.cloudapp.azure.com)** *(hosted 24/7 via Docker Compose + Caddy HTTPS on Azure Ubuntu 24.04; AWS Lightsail/EC2 ready — see [DEPLOY_AWS.md](DEPLOY_AWS.md))*
> Click **"Explore live demo — no sign-up"** on the landing screen to explore a preloaded, strictly client-side sandbox portfolio (zero backend writes).

---

## Why This Project Stands Out

- **Zero-Signup Interactive Demo Sandbox** — Try the full dashboard, sector donut filtering, candlestick charts, risk metrics, alerts, and cited AI supervisor in 5 seconds without creating an account.
- **Command Palette (`Ctrl+K` / `⌘K`) & Keyboard Navigation** — Instant view switching (`g d`, `g p`, `g m`, `g r`, `g w`, `g a`, `g h`, `g s`), theme toggling, and ticker lookup.
- **Live System Health & Architecture View** — Exposes safe, non-sensitive runtime telemetry (`GET /health`, client-measured round-trip latency, 2-tier cache hit rate, upstream fallback status).
- **Source-Aware Market Data Chain** — Ordered failover across **Indian API → Finnhub → Yahoo Finance** with in-memory + persistent SQLite caching; unavailable quotes are never fabricated.
- **Bounded Citation-First AI Supervisor** — Parallel Research & Risk agents ([src/agent_analysis.py](src/agent_analysis.py)) with tool allowlisting, timeouts, retries, and URL citation validation.
- **Multi-Tenant Security & Privacy-by-Design** — Argon2 password hashing, HTTP-only signed session cookies, purpose-bound 6-digit OTP email verification (signup, reset, password change, and permanent account deletion), Google OAuth, per-user/IP rate limiting, and a **100% anonymous feedback inbox** (`/admin`) storing zero user IDs, emails, or IPs.

---

## System Architecture

<p align="center">
  <img src="assets/alphasage-architecture-poster.svg" alt="AlphaSage — End-to-End Architecture & Workflow" width="100%">
</p>

<details>
<summary>View interactive Mermaid diagram</summary>

```mermaid
flowchart LR
    U["Browser (Desktop / Mobile)"] -->|HTTPS :443| C["Caddy Reverse Proxy\n(Auto Let's Encrypt TLS + zstd/gzip)"]
    C -->|"/*"| FE["Next.js 15 Standalone\nReact 19 + Framer Motion"]
    C -->|"/api/*, /health"| API["FastAPI Backend\n(requirements-api.txt)"]
    API --> AUTH["Auth & Tenant Guard\n(Argon2 + HTTP-only Cookies)"]
    API --> MD["3-Tier Market Data Service\n(RAM + SQLite Cache)"]
    MD --> P1["Indian API"]
    MD --> P2["Finnhub"]
    MD --> P3["Yahoo Finance"]
    API --> AI["Bounded AI Supervisor\n(Citation-Gated Research)"]
    API --> DB[("SQLite Volume\n(SQLAlchemy + Alembic)")]
```

</details>

---

## Tech Stack

| Layer | Technologies |
|---|---|
| **Frontend** | Next.js 15.5 (`standalone`), React 19, TypeScript, Framer Motion, Lucide Icons, `DM Mono` + `Manrope` |
| **Backend** | FastAPI, Uvicorn, Pydantic, SQLAlchemy 2, Alembic, SQLite, Pandas, NumPy, yfinance, TextBlob |
| **Auth & Alerts** | Argon2 (`argon2-cffi`), `itsdangerous` signed HTTP-only cookies, Google OAuth 2.0, Resend / Gmail SMTP |
| **Infra & CI** | Docker multi-stage builds, Docker Compose, Caddy 2 (auto-HTTPS), GitHub Actions (`pytest`, `ruff`, `mypy`, Docker) |

---

## Key Engineering Decisions & Trade-offs

| Decision | Why We Chose It | Trade-off |
|---|---|---|
| **Cloud-agnostic Docker Compose + Caddy + SQLite** | Runs identically on **Azure Ubuntu VMs** (current live host) or **AWS Lightsail/EC2** — automatic Let's Encrypt TLS, zero cold starts, single-command deploy. | Single-node vertical scaling; swap `DATABASE_URL` to RDS/Azure Postgres for multi-instance scale-out. |
| **Lean `requirements-api.txt`** | Removes `tensorflow`, `shap`, and `streamlit` from the FastAPI image (~8× smaller image & faster cold builds). | Legacy LSTM Streamlit prototype (`app.py`) stays isolated in `requirements.txt`. |
| **Client-side Demo Sandbox** | Recruiters can evaluate every feature immediately with zero auth friction or polluted DB rows. | Demo edits stay in browser memory and reset on reload. |
| **HTTP-only signed cookies over `localStorage` JWTs** | Mitigates XSS token theft; seamless browser session handling across views. | Requires explicit `CORS_ORIGINS` and `COOKIE_SECURE=true` in production (configured via env). |
| **Strict citation-gated AI supervisor** | Eliminates fabricated claims by reasoning only over hashed user-saved documents with URL citations. | Empty answers when no source documents are saved yet (intentional safety behavior). |

---

## Quick Start (Local)

**1. Backend API**
```powershell
pip install -r requirements-api.txt
copy .env.example .env
python -m uvicorn api.main:app --reload --port 8000
```

**2. Frontend**
```powershell
cd frontend
npm install
npm run dev
```
Open **http://localhost:3000** (API health check: **http://localhost:8000/health**).

---

## Verification & Checks

```powershell
# Backend
python -m pytest
python -m ruff check .
python -m mypy api/main.py src/market_data.py src/market_cache.py src/market_refresh.py src/portfolio_manager.py --ignore-missing-imports --follow-imports=skip

# Frontend
npm --prefix frontend run typecheck
npm --prefix frontend run lint
npm --prefix frontend run build
```

---

## Deploy (Cloud-Agnostic: Azure VM / AWS Lightsail / EC2)

Currently live on an **Azure for Students Ubuntu 24.04 VM** (`Standard_B2ts_v2`, East Asia) with automatic Let's Encrypt HTTPS. The exact same setup deploys identically on **AWS Lightsail/EC2** — see **[DEPLOY_AWS.md](DEPLOY_AWS.md)** using:
- [Dockerfile.api](Dockerfile.api) (non-root lean FastAPI container)
- [frontend/Dockerfile](frontend/Dockerfile) (multi-stage Next.js standalone)
- [docker-compose.prod.yml](docker-compose.prod.yml) & [Caddyfile](Caddyfile)
- [.env.production.example](.env.production.example)

```bash
docker compose -f docker-compose.prod.yml --env-file .env.production up -d --build
```

---

## Disclaimer
For educational & portfolio research purposes only — not SEBI-registered investment advice. Market quotes may be delayed or unavailable depending on provider coverage.

---

## License & Ownership
Copyright © 2026 **Yashica Gupta** — All Rights Reserved. Publicly viewable strictly for portfolio review and evaluation; see [LICENSE](LICENSE).
