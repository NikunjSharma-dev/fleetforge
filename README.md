# FleetForge OSS 🚚

> Open-source modular logistics & supply chain operating system — multi-tenant SaaS, real-time GPS tracking, VRP optimization, and embedded Power BI analytics.

[![Python](https://img.shields.io/badge/Python-3.12-blue)](https://python.org)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115-green)](https://fastapi.tiangolo.com)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16+PostGIS-blue)](https://postgis.net)
[![React](https://img.shields.io/badge/React-18-cyan)](https://react.dev)
[![License](https://img.shields.io/badge/License-MIT-gray)](LICENSE)

---

## Architecture

| Layer | Tech |
|-------|------|
| API   | Python 3.12 + FastAPI (async) |
| DB    | PostgreSQL 16 + PostGIS 3.4 (geofencing, distance) |
| Optimizer | Pandas + Greedy VRP (swap for OR-Tools in production) |
| Queue | Celery + Redis (offload heavy computation) |
| Analytics | SQL Views → Power BI Embedded (per-tenant RLS) |
| Frontend | React 18 + Vite + TailwindCSS |
| Auth  | JWT (RS256) carrying `tenant_id` for Row-Level Security |

---

## Quick Start

```bash
git clone https://github.com/your-org/fleetforge-oss
cd fleetforge-oss
cp .env.example .env
docker compose up --build
```

- **API docs**: http://localhost:8000/docs
- **Frontend**: http://localhost:3000
- **Demo login**: `admin@demo.com` / `demo1234`

---

## Features

### Phase 1 — Multi-Tenant Foundation
- PostgreSQL Row-Level Security — Tenant A can never see Tenant B data
- JWT tokens carry `tenant_id` in every request payload
- OAuth2 + bcrypt auth with role-based access control (Admin, Dispatcher, Driver, Viewer)

### Phase 2 — Core Logistics Modules
- **Hubs**: Warehouses and Distribution Centres with PostGIS geometry points + configurable geofence radius
- **Fleet**: Vehicle registry (type, fuel, capacity, maintenance schedule)
- **Drivers**: Shift management, license tracking, rating system
- **Orders**: Full lifecycle state machine: `Draft → Confirmed → Dispatched → In-Transit → Arrived → Delivered`

### Phase 3 — VRP Optimization Engine
- `POST /api/v1/dispatch/optimize` — assigns N orders to M drivers in milliseconds
- Pandas DataFrames for cost/distance matrix computation
- Haversine distance calculation for route estimation
- Pluggable: swap greedy solver for Google OR-Tools CVRP at scale

### Phase 4 — Telemetry & Live Tracking
- GPS ping ingestion: `POST /api/v1/tracking/ping`
- **PostGIS ST_DWithin** geofence check on every ping — auto-transitions order to `Arrived`
- WebSocket endpoint `/api/v1/tracking/ws/{tenant_id}` streams live positions to dispatcher UI
- Redis pub/sub for multi-instance WebSocket fan-out

### Phase 5 — Embedded Analytics
- 6 production-ready SQL views (`vw_driver_performance`, `vw_sla_performance`, `vw_fleet_utilization`, etc.)
- REST analytics API: dashboard KPIs, status breakdown, daily volume, fleet utilization
- Power BI Embedded integration via Azure Service Principals + per-tenant RLS token

### Phase 6 — Production Ready
- Docker Compose for local dev; AWS ECS / Kubernetes for production
- Celery workers for async VRP (never block the HTTP thread)
- Prometheus metrics via `prometheus-fastapi-instrumentator`

---

## API Reference

### Auth
| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/api/v1/auth/login` | Login, returns JWT |
| `POST` | `/api/v1/auth/register` | Create tenant + admin user |
| `GET`  | `/api/v1/auth/me` | Current user info |

### Orders
| Method | Path | Description |
|--------|------|-------------|
| `GET`  | `/api/v1/orders/` | List orders (paginated, filterable) |
| `POST` | `/api/v1/orders/` | Create order |
| `PATCH`| `/api/v1/orders/{id}` | Update / transition status |
| `DELETE`| `/api/v1/orders/{id}` | Cancel order |

### Dispatch
| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/api/v1/dispatch/optimize` | Run VRP optimizer |
| `POST` | `/api/v1/dispatch/assign/{order_id}/driver/{driver_id}` | Manual assignment |

### Tracking
| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/api/v1/tracking/ping` | Ingest GPS coordinate |
| `GET`  | `/api/v1/tracking/drivers/live` | All active driver positions |
| `WS`   | `/api/v1/tracking/ws/{tenant_id}` | WebSocket live stream |

### Analytics
| Method | Path | Description |
|--------|------|-------------|
| `GET`  | `/api/v1/analytics/dashboard` | KPI stats |
| `GET`  | `/api/v1/analytics/orders/status-breakdown` | Orders by status |
| `GET`  | `/api/v1/analytics/orders/daily-volume` | Volume trend |
| `GET`  | `/api/v1/analytics/fleet/utilization` | Per-vehicle utilization |

---

## Project Structure

```
fleetforge-oss/
├── app/
│   ├── api/v1/endpoints/      # FastAPI route handlers
│   ├── core/                  # Config, DB engine, JWT auth
│   ├── models/                # SQLAlchemy ORM + PostGIS geometry
│   ├── schemas/               # Pydantic request/response models
│   ├── services/              # Business logic
│   └── workers/               # Celery async tasks
├── analytics/sql_views/       # Power BI source views
├── migrations/                # Alembic DB migrations
├── tests/                     # pytest test suites
├── infra/                     # Docker, Nginx, SQL init
├── frontend/                  # React 18 + Vite + Tailwind
│   └── src/
│       ├── pages/             # Dashboard, Orders, Dispatch, Tracking, Fleet…
│       ├── components/        # Layout, UI primitives
│       ├── store/             # Zustand auth store
│       └── utils/             # API client, helpers
└── docker-compose.yml
```

---

## Risk Mitigations

| Risk | Mitigation |
|------|-----------|
| OOM on Pandas VRP at scale | Celery async workers — never run optimization on the HTTP thread |
| Power BI tenant data leakage | Row-Level Security in Power BI; `tenant_id` injected as secure embed token |
| GPS ping volume overload | Redis buffer + async PostGIS writes with debounce |
| SQL tenant data bleed | PostgreSQL RLS enforced at DB layer; `tenant_id` in every JWT |

---

## License

MIT — see [LICENSE](LICENSE)
