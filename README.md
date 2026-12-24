# IELTS Atlas — Self-Hosted Mock Exam Platform

A self-hosted IELTS practice and mock exam web application with a Node.js + Express backend and PostgreSQL storage for multi-device account sessions and practice records.

## Features

- **IELTS Reading Mock Environment**: Full passage browsing, timed single/suite/simulation exam modes, highlighting, notes, answer review, and score history.
- **Multi-Device Sync**: Personal accounts and session management backed by PostgreSQL (`first-user` registration by default).
- **Local Vocabulary & Dictionary**: English-only IELTS vocabulary lists and in-passage English definition lookup.
- **Docker Compose Deployment**: Single-command deployment with automatic database migrations and health checks.

## Quick Start with Docker Compose

### 1. Configure Environment Variables

Copy the example file and set strong random values for `POSTGRES_PASSWORD` and `SESSION_SECRET` (at least 32 characters):

```bash
cp backend/.env.example backend/.env
```

Example `backend/.env` for deployment behind **Cloudflare Tunnel (HTTPS)**:

```dotenv
POSTGRES_PASSWORD=replace-with-a-strong-random-password
SESSION_SECRET=replace-with-at-least-32-random-characters
REGISTRATION_MODE=first-user

APP_BIND_ADDRESS=127.0.0.1
APP_PORT=3000

COOKIE_SECURE=true
TRUST_PROXY=true
TRUSTED_PROXY_IPS=
```

> For local plain HTTP testing (`http://127.0.0.1:3000`), set `COOKIE_SECURE=false` and `TRUST_PROXY=false`.
> After creating your first account in **Settings -> Account & Sync**, change `REGISTRATION_MODE=disabled` and restart the container to disable further sign-ups.

### 2. Build and Start

Run from the repository root:

```bash
docker compose --env-file backend/.env -f backend/docker-compose.yml up -d --build
docker compose --env-file backend/.env -f backend/docker-compose.yml ps
```

Check health:

```bash
curl http://127.0.0.1:3000/api/health
```

### 3. Expose via Cloudflare Tunnel

Point your Cloudflare Tunnel Public Hostname service URL to:

```text
http://127.0.0.1:3000
```

### 4. Update After Pulling Changes

```bash
git pull --ff-only
docker compose --env-file backend/.env -f backend/docker-compose.yml up -d --build
```

> Never run `docker compose down -v` during upgrades, as it deletes the PostgreSQL data volume.

## Rebuilding Frontend Bundles

Whenever you edit source files under `js/`, rebuild and verify the frontend bundles before building the Docker image:

```bash
node scripts/build-bundles.mjs
node scripts/build-bundles.mjs --check
```

## License

Code is licensed under GNU GPL v3. See [LICENSE](LICENSE).
