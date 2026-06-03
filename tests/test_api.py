"""
FleetForge — Test Suite
Run: pytest tests/ -v
"""

import pytest
import asyncio
from httpx import AsyncClient, ASGITransport
from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker, AsyncSession

from app.main import app
from app.core.database import Base, get_db

# ─── Test Database Setup ──────────────────────────────────────────────────────

TEST_DB_URL = "postgresql+asyncpg://fleetforge:password@localhost:5432/fleetforge_test"

test_engine = create_async_engine(TEST_DB_URL, echo=False)
TestSession = async_sessionmaker(test_engine, class_=AsyncSession, expire_on_commit=False)


async def override_get_db():
    async with TestSession() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise


app.dependency_overrides[get_db] = override_get_db


@pytest.fixture(scope="session")
def event_loop():
    loop = asyncio.get_event_loop_policy().new_event_loop()
    yield loop
    loop.close()


@pytest.fixture(scope="session", autouse=True)
async def setup_db():
    async with test_engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    yield
    async with test_engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)


@pytest.fixture
async def client():
    async with AsyncClient(
        transport=ASGITransport(app=app),
        base_url="http://test"
    ) as ac:
        yield ac


@pytest.fixture
async def auth_headers(client):
    """Register a tenant and return auth headers."""
    resp = await client.post("/api/v1/auth/register", json={
        "tenant_name": "Test Corp",
        "tenant_slug": "test-corp",
        "admin_email": "admin@testcorp.com",
        "admin_password": "testpass123",
        "admin_name": "Test Admin",
    })
    assert resp.status_code == 201
    token = resp.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


# ─── Auth Tests ───────────────────────────────────────────────────────────────

@pytest.mark.asyncio
async def test_register_tenant(client):
    resp = await client.post("/api/v1/auth/register", json={
        "tenant_name": "Acme Logistics",
        "tenant_slug": "acme-logistics",
        "admin_email": "admin@acme.com",
        "admin_password": "securepass123",
        "admin_name": "Acme Admin",
    })
    assert resp.status_code == 201
    data = resp.json()
    assert "access_token" in data
    assert data["role"] == "admin"
    assert data["email"] == "admin@acme.com"


@pytest.mark.asyncio
async def test_login(client):
    # Register first
    await client.post("/api/v1/auth/register", json={
        "tenant_name": "Login Test Co",
        "tenant_slug": "login-test-co",
        "admin_email": "login@test.com",
        "admin_password": "mypassword123",
        "admin_name": "Login Tester",
    })
    # Then login
    resp = await client.post("/api/v1/auth/login", json={
        "email": "login@test.com",
        "password": "mypassword123",
    })
    assert resp.status_code == 200
    assert "access_token" in resp.json()


@pytest.mark.asyncio
async def test_login_wrong_password(client):
    resp = await client.post("/api/v1/auth/login", json={
        "email": "login@test.com",
        "password": "wrongpassword",
    })
    assert resp.status_code == 401


@pytest.mark.asyncio
async def test_get_me(client, auth_headers):
    resp = await client.get("/api/v1/auth/me", headers=auth_headers)
    assert resp.status_code == 200
    data = resp.json()
    assert "email" in data
    assert "role" in data


# ─── Order Tests ──────────────────────────────────────────────────────────────

@pytest.mark.asyncio
async def test_create_order(client, auth_headers):
    resp = await client.post("/api/v1/orders/", json={
        "customer_name": "Rajesh Kumar",
        "customer_phone": "+91-9876543210",
        "delivery_address": "123 MG Road",
        "delivery_city": "Mumbai",
        "weight_kg": 5.0,
        "priority": 1,
    }, headers=auth_headers)
    assert resp.status_code == 201
    data = resp.json()
    assert data["status"] == "draft"
    assert data["customer_name"] == "Rajesh Kumar"
    assert data["order_number"].startswith("FF-")
    return data


@pytest.mark.asyncio
async def test_list_orders(client, auth_headers):
    resp = await client.get("/api/v1/orders/", headers=auth_headers)
    assert resp.status_code == 200
    data = resp.json()
    assert "items" in data
    assert "total" in data
    assert isinstance(data["items"], list)


@pytest.mark.asyncio
async def test_order_state_machine(client, auth_headers):
    # Create
    create_resp = await client.post("/api/v1/orders/", json={
        "customer_name": "State Test",
        "delivery_address": "456 Park Street",
        "delivery_city": "Delhi",
    }, headers=auth_headers)
    assert create_resp.status_code == 201
    order_id = create_resp.json()["id"]

    # draft → confirmed
    resp = await client.patch(
        f"/api/v1/orders/{order_id}",
        json={"status": "confirmed"},
        headers=auth_headers
    )
    assert resp.status_code == 200
    assert resp.json()["status"] == "confirmed"

    # confirmed → dispatched
    resp = await client.patch(
        f"/api/v1/orders/{order_id}",
        json={"status": "dispatched"},
        headers=auth_headers
    )
    assert resp.status_code == 200

    # dispatched → in_transit
    resp = await client.patch(
        f"/api/v1/orders/{order_id}",
        json={"status": "in_transit"},
        headers=auth_headers
    )
    assert resp.status_code == 200

    # in_transit → delivered
    resp = await client.patch(
        f"/api/v1/orders/{order_id}",
        json={"status": "delivered"},
        headers=auth_headers
    )
    assert resp.status_code == 200
    assert resp.json()["status"] == "delivered"


@pytest.mark.asyncio
async def test_invalid_state_transition(client, auth_headers):
    create_resp = await client.post("/api/v1/orders/", json={
        "customer_name": "Invalid Trans",
        "delivery_address": "789 Link Road",
        "delivery_city": "Pune",
    }, headers=auth_headers)
    order_id = create_resp.json()["id"]

    # Try to skip directly draft → delivered (invalid)
    resp = await client.patch(
        f"/api/v1/orders/{order_id}",
        json={"status": "delivered"},
        headers=auth_headers
    )
    assert resp.status_code == 400
    assert "Invalid transition" in resp.json()["detail"]


# ─── Driver Tests ─────────────────────────────────────────────────────────────

@pytest.mark.asyncio
async def test_create_driver(client, auth_headers):
    resp = await client.post("/api/v1/drivers/", json={
        "full_name": "Arjun Singh",
        "phone": "+91-9123456789",
        "license_number": "MH-01-20220001",
        "license_expiry": "2027-01-01T00:00:00Z",
        "license_class": "LMV",
        "shift_start": "08:00",
        "shift_end": "18:00",
    }, headers=auth_headers)
    assert resp.status_code == 201
    data = resp.json()
    assert data["full_name"] == "Arjun Singh"
    assert data["is_active"] is True
    assert data["is_available"] is True


# ─── Hub Tests ────────────────────────────────────────────────────────────────

@pytest.mark.asyncio
async def test_create_hub(client, auth_headers):
    resp = await client.post("/api/v1/hubs/", json={
        "name": "Mumbai Warehouse",
        "hub_type": "warehouse",
        "address": "APMC Yard, Turbhe",
        "city": "Mumbai",
        "country": "India",
        "latitude": 19.0760,
        "longitude": 72.8777,
        "geofence_radius_meters": 300,
    }, headers=auth_headers)
    assert resp.status_code == 201
    data = resp.json()
    assert data["name"] == "Mumbai Warehouse"
    assert data["hub_type"] == "warehouse"


# ─── Analytics Tests ──────────────────────────────────────────────────────────

@pytest.mark.asyncio
async def test_dashboard_stats(client, auth_headers):
    resp = await client.get("/api/v1/analytics/dashboard", headers=auth_headers)
    assert resp.status_code == 200
    data = resp.json()
    required_fields = [
        "total_orders", "orders_today", "orders_in_transit",
        "sla_breach_count", "active_drivers", "total_drivers",
        "available_vehicles", "total_vehicles",
    ]
    for field in required_fields:
        assert field in data, f"Missing field: {field}"


@pytest.mark.asyncio
async def test_health_check(client):
    resp = await client.get("/health")
    assert resp.status_code == 200
    assert resp.json()["status"] == "healthy"


# ─── Tenant Isolation Tests ───────────────────────────────────────────────────

@pytest.mark.asyncio
async def test_tenant_data_isolation(client):
    """Tenant A should NOT see Tenant B orders."""
    # Register tenant A
    resp_a = await client.post("/api/v1/auth/register", json={
        "tenant_name": "Tenant Alpha",
        "tenant_slug": "tenant-alpha",
        "admin_email": "admin@alpha.com",
        "admin_password": "alphapass123",
        "admin_name": "Alpha Admin",
    })
    headers_a = {"Authorization": f"Bearer {resp_a.json()['access_token']}"}

    # Register tenant B
    resp_b = await client.post("/api/v1/auth/register", json={
        "tenant_name": "Tenant Beta",
        "tenant_slug": "tenant-beta",
        "admin_email": "admin@beta.com",
        "admin_password": "betapass123",
        "admin_name": "Beta Admin",
    })
    headers_b = {"Authorization": f"Bearer {resp_b.json()['access_token']}"}

    # Tenant A creates an order
    order_resp = await client.post("/api/v1/orders/", json={
        "customer_name": "Alpha Customer",
        "delivery_address": "Alpha Street",
        "delivery_city": "Alpha City",
    }, headers=headers_a)
    order_id_a = order_resp.json()["id"]

    # Tenant B tries to access Tenant A's order — should 404
    resp = await client.get(f"/api/v1/orders/{order_id_a}", headers=headers_b)
    assert resp.status_code == 404, "Tenant isolation violated!"
