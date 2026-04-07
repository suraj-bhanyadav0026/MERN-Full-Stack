# AI Task Processing Platform

## Architecture Diagram

```text
[Browser]
   |
   v
[React Frontend] --JWT--> [Node/Express API] --write/read--> [MongoDB]
                                   |
                                   +--enqueue--> [Redis Queue] --BLPOP--> [Python Worker]
                                                                  |
                                                                  +--update--> [MongoDB]
```

## Prerequisites
- Node.js 20
- Python 3.12
- Docker + Docker Compose
- kubectl
- k3s

## Quick Start
```bash
git clone <repo-url>
cd ai-task-platform
docker compose up --build
```

## Environment Variables
| Variable | Description | Example | Required |
|---|---|---|---|
| MONGODB_URI | Mongo connection string | mongodb://root:pass@mongo:27017/ai_tasks?authSource=admin | yes |
| REDIS_URL | Redis URL | redis://redis:6379 | yes |
| JWT_SECRET | Token signing secret | replace-me | yes |
| JWT_EXPIRES_IN | JWT expiry | 7d | yes |
| FRONTEND_URL | Allowed CORS origin | http://localhost:3000 | yes |
| NODE_ENV | Runtime mode | production | yes |
| LOG_LEVEL | Logging level | info | no |

## API Endpoints
- `POST /api/v1/auth/register` (public) body: `{ username, email, password }`
- `POST /api/v1/auth/login` (public) body: `{ email, password }`
- `GET /api/v1/tasks` (auth) query: `page,limit`
- `GET /api/v1/tasks/:id` (auth)
- `POST /api/v1/tasks` (auth) body: `{ title, input, operation }`
- `DELETE /api/v1/tasks/:id` (auth)
- `GET /api/v1/tasks/:id/stream` (auth SSE)
- `GET /metrics` (Prometheus)

## Kubernetes Guide
1. Create namespace and install manifests: `kubectl apply -k k8s/overlays/staging`
2. Update host in ingress to your domain.
3. Switch to production overlay for higher capacity.

## Argo CD on k3s
1. Install k3s: `curl -sfL https://get.k3s.io | sh -`
2. Install Argo CD: `kubectl create ns argocd && kubectl apply -n argocd -f https://raw.githubusercontent.com/argoproj/argo-cd/stable/manifests/install.yaml`
3. Get admin password: `kubectl -n argocd get secret argocd-initial-admin-secret -o jsonpath="{.data.password}" | base64 -d`
4. Add infra repo and create app from `infra-repo/apps/ai-task-platform.yaml`.
5. Access UI using `kubectl port-forward svc/argocd-server -n argocd 8080:443`.

Dashboard screenshot should show app `ai-task-platform` in `Healthy` and `Synced` state, target namespace `ai-tasks`, overlay path `k8s/overlays/production`, and recent sync history.

## CI/CD Secrets
- `DOCKERHUB_USERNAME`
- `DOCKERHUB_TOKEN`
- `INFRA_REPO_DEPLOY_KEY`

## Run Lint Locally
```bash
cd backend && npm ci && npm run lint
cd ../worker && pip install -r requirements.txt && pip install flake8 && flake8 .
```

## Troubleshooting
1. **401 responses**: ensure token exists and is sent as Bearer.
2. **Worker idle**: check Redis health and worker logs.
3. **Tasks stuck pending**: verify worker has Mongo write access.
4. **CORS blocked**: align `FRONTEND_URL` with browser URL.
5. **Argo not syncing**: check repo credentials and app path.
6. **Pods CrashLoopBackOff**: verify secrets and probe endpoints.

## Prometheus Scrape
Add backend service endpoint `/metrics` in Prometheus scrape config.
# mern-stack
