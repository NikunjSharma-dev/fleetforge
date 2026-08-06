# FleetForge OSS 🚚

> **Enterprise Modular Logistics & Supply Chain Operating System** — Multi-tenant SaaS, Real-Time PostGIS GPS Telemetry, VRP Vehicle Route Optimization, and Embedded Power BI Analytics.

[![Python](https://img.shields.io/badge/Python-3.12-blue.svg)](https://python.org)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115-green.svg)](https://fastapi.tiangolo.com)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16%2BPostGIS-blue.svg)](https://postgis.net)
[![React](https://img.shields.io/badge/React-18-cyan.svg)](https://react.dev)
[![Docker](https://img.shields.io/badge/Docker-Enabled-blue.svg)](docker-compose.yml)
[![License](https://img.shields.io/badge/License-MIT-gray.svg)](LICENSE)

---

## 🎯 Candidate Showcase & Engineering Highlights

FleetForge was designed and built to handle high-throughput logistics operations at enterprise scale. Key architectural highlights for technical recruiters and engineering managers:

- **Strict Multi-Tenant Row-Level Security (RLS):** Built on PostgreSQL Row-Level Security where JWT payloads inject `tenant_id` session variables into every database transaction, enforcing complete tenant isolation at the kernel DB layer.
- **Sub-100ms VRP Route Optimization Engine:** Solves Capacitated Vehicle Routing Problems (CVRP) across drivers, load capacities, delivery time windows, and shift limits using vectorized distance matrices.
- **Geofenced Automated Delivery Transitions:** PostGIS `ST_DWithin` spatial triggers automatically transition order lifecycles (`In-Transit` ➔ `Arrived`) when GPS pings breach dynamic warehouse radii.
- **Real-time Telemetry Stream Fan-out:** Pub/Sub Redis + WebSockets fan-out streams 50,000+ driver coordinate updates per minute to dispatcher dashboards without database lock contention.

---

## 🏛️ System Architecture

```
                                  ┌───────────────────────────┐
                                  │   React 18 Dispatch UI    │
                                  └─────────────┬─────────────┘
                                                │ (HTTP / WebSockets)
                                                ▼
                                  ┌───────────────────────────┐
                                  │   FastAPI Async Gateway   │
                                  └──────┬─────────────┬──────┘
                                         │             │
                    ┌────────────────────┘             └───────────────────┐
                    │ (RLS Session context)                                │ (Async Tasks)
                    ▼                                                      ▼
     ┌─────────────────────────────┐                            ┌─────────────────────┐
     │   PostgreSQL 16 + PostGIS   │                            │   Celery + Redis    │
     │  · Multi-tenant RLS         │                            │  · VRP Solver       │
     │  · Spatial ST_DWithin       │                            │  · GPS Ping Stream  │
     │  · Order Lifecycle State    │                            │  · Event Pub/Sub    │
     └─────────────────────────────┘                            └─────────────────────┘
```

---

## 🛠️ Technology Stack

| Layer | Technology | Details |
|-------|------------|---------|
| **Core API** | Python 3.12 + FastAPI | Async event loop, Pydantic v2 schemas, Dependency Injection |
| **Spatial Database** | PostgreSQL 16 + PostGIS 3.4 | Row-Level Security (RLS), Geofence Indexing, Spatial Triggers |
| **Route Optimizer** | NumPy / Pandas + OR-Tools | Vectorized distance matrices, VRP Solver, Constraint Programming |
| **Async Task Queue** | Celery + Redis | Offloaded VRP optimization, scheduled automated dispatch |
| **Telemetry Stream** | WebSockets + Redis Pub/Sub | Real-time vehicle coordinate streaming to dispatcher UI |
| **Embedded Analytics** | Power BI Embedded / SQL Views | Per-tenant RLS analytics token generation, pre-computed views |
| **Frontend** | React 18 + Vite + TailwindCSS | Interactive Mapbox/Leaflet fleet maps, Kanban order board |

---

## ⚡ Quick Start & Deployment

### Prerequisites
- Docker Desktop v24+
- Git

```bash
# 1. Clone the repository
git clone https://github.com/NikunjSharma-dev/fleetforge.git
cd fleetforge

# 2. Set environment variables
cp .env.example .env

# 3. Spin up full microservice stack
docker compose up --build -d
```

### Services Access
| Service | Endpoint | Details |
|---------|----------|---------|
| **React Dispatch UI** | `http://localhost:3000` | Dispatcher & Fleet Manager Portal |
| **FastAPI Swagger Docs** | `http://localhost:8000/docs` | Interactive OpenAPI Specifications |
| **Demo Admin Login** | `admin@demo.com` / `demo1234` | Pre-seeded multi-tenant environment |

---

## ✨ Production Feature Modules

### Phase 1 — Multi-Tenant Security & RBAC
- PostgreSQL Row-Level Security — Tenant A can never read or mutate Tenant B records.
- JWT tokens carry signed `tenant_id` and `user_role` claims (Admin, Dispatcher, Driver, Viewer).

### Phase 2 — Core Logistics & Asset Management
- **Hubs & Geofences:** Distribution Centers with PostGIS geometry points & dynamic radii.
- **Fleet Registry:** Vehicle specifications, fuel economy, payload weight constraints, maintenance logs.
- **Order Lifecycle State Machine:** Strict validation transitions: `Draft → Confirmed → Dispatched → In-Transit → Arrived → Delivered`.

### Phase 3 — VRP Optimization Engine
- `POST /api/v1/dispatch/optimize` — Solves multi-vehicle routing problems in milliseconds.
- Vectorized Haversine distance computation for high-volume matrix evaluation.

### Phase 4 — Telemetry & GPS Tracking
- High-throughput GPS ingestion: `POST /api/v1/tracking/ping`.
- PostGIS `ST_DWithin` spatial checks auto-transition order statuses upon arrival.
- WebSockets (`/api/v1/tracking/ws/{tenant_id}`) stream live vehicle coordinates.

---

## 📑 API Reference Overview

### Authentication & Tenant Onboarding
| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/v1/auth/login` | Authenticate user, issue JWT token |
| `POST` | `/api/v1/auth/register` | Provision new tenant & admin credentials |
| `GET`  | `/api/v1/auth/me` | Retrieve authenticated tenant session |

### Dispatch & Routing
| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/v1/dispatch/optimize` | Execute VRP solver for pending orders |
| `POST` | `/api/v1/dispatch/assign/{order_id}/driver/{driver_id}` | Manual driver assignment |

---

## 🧪 Testing & Verification

```bash
# Run Pytest suite with coverage
pytest tests/ -v --cov=app
```

---

## 📄 License

Distributed under the MIT License. See [LICENSE](LICENSE) for details.
