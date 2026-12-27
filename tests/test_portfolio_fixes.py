"""Tests for holding edit endpoint, precision preservation, and partial-quote P&L."""

import os
from unittest.mock import patch

from fastapi.testclient import TestClient

from api.main import _portfolio_response, app
from src.auth import create_user, find_user_by_email
from src.db.models import User
from src.db.session import get_session
from src.db.sqlite import initialize_database
from src.portfolio_manager import add_stock, load_portfolio_raw
from src.rate_limit import rate_limiter


os.environ.setdefault("SESSION_SECRET", "test-session-secret-for-portfolio-fixes")
client = TestClient(app)


def _setup_user(email: str) -> str:
    initialize_database()
    rate_limiter._buckets.clear()
    existing = find_user_by_email(email)
    if existing:
        with get_session() as session:
            row = session.get(User, existing.id)
            if row:
                session.delete(row)
                session.commit()
    user = create_user(email, "StrongPass123!", "Portfolio Tester")
    with get_session() as session:
        row = session.get(User, user.id)
        if row:
            row.email_verified = True
            session.commit()
    resp = client.post("/api/auth/login", json={"email": email, "password": "StrongPass123!"})
    assert resp.status_code == 200
    return user.id


def test_update_holding_replaces_values_instead_of_summing() -> None:
    user_id = _setup_user("edit-holding-test@example.com")
    add_stock("VISL.NS", "Vedanta Iron and Steel Limited", 10, 20.75, "2026-12-27", "Industrials", user_id)

    with patch("api.main.get_portfolio_with_live_prices") as mock_prices:
        mock_prices.side_effect = lambda holdings: [
            {
                **h,
                "current_price": 25.0,
                "invested_value": round(h["quantity"] * h["avg_buy_price"], 2),
                "current_value": round(h["quantity"] * 25.0, 2),
                "pnl": round((25.0 - h["avg_buy_price"]) * h["quantity"], 2),
                "pnl_pct": round((25.0 - h["avg_buy_price"]) / h["avg_buy_price"] * 100, 2),
                "price_status": "fresh",
            }
            for h in holdings
        ]
        resp = client.put(
            "/api/portfolio/holdings/VISL.NS",
            json={
                "name": "Vedanta Iron and Steel Limited",
                "quantity": 100,
                "avg_buy_price": 20.5,
                "sector": "Other",
            },
        )

    assert resp.status_code == 200
    data = resp.json()
    assert data["summary"]["total_invested"] == 2050.0
    assert data["holdings"][0]["quantity"] == 100
    assert data["holdings"][0]["avg_buy_price"] == 20.5
    assert data["holdings"][0]["sector"] == "Other"


def test_update_missing_holding_returns_404() -> None:
    _setup_user("edit-missing-test@example.com")
    resp = client.put(
        "/api/portfolio/holdings/NOPE.NS",
        json={"quantity": 5, "avg_buy_price": 100.0},
    )
    assert resp.status_code == 404


def test_add_stock_preserves_four_decimal_avg_price() -> None:
    user_id = _setup_user("precision-test@example.com")
    add_stock("TEST.NS", "Test Co", 1, 100.0, "2026-12-27", "Other", user_id)
    add_stock("TEST.NS", "Test Co", 2, 101.0, "2026-12-27", "Other", user_id)
    holdings = load_portfolio_raw(user_id)["holdings"]
    assert holdings[0]["quantity"] == 3
    assert holdings[0]["avg_buy_price"] == 100.6667


def test_portfolio_response_pnl_excludes_unpriced_invested() -> None:
    user_id = _setup_user("partial-price-test@example.com")
    add_stock("PRICED.NS", "Priced Co", 10, 100.0, "2026-12-27", "Other", user_id)
    add_stock("UNPRICED.NS", "Unpriced Co", 5, 200.0, "2026-12-27", "Other", user_id)

    with patch("api.main.get_portfolio_with_live_prices") as mock_prices:
        mock_prices.return_value = [
            {
                "symbol": "PRICED.NS",
                "name": "Priced Co",
                "quantity": 10,
                "avg_buy_price": 100.0,
                "sector": "Other",
                "current_price": 110.0,
                "invested_value": 1000.0,
                "current_value": 1100.0,
                "pnl": 100.0,
                "pnl_pct": 10.0,
                "price_status": "fresh",
            },
            {
                "symbol": "UNPRICED.NS",
                "name": "Unpriced Co",
                "quantity": 5,
                "avg_buy_price": 200.0,
                "sector": "Other",
                "current_price": None,
                "invested_value": 1000.0,
                "current_value": None,
                "pnl": None,
                "pnl_pct": None,
                "price_status": "unavailable",
            },
        ]
        data = _portfolio_response(user_id)

    assert data["summary"]["total_invested"] == 2000.0
    assert data["summary"]["total_value"] == 1100.0
    assert data["summary"]["total_pnl"] == 100.0
    assert data["summary"]["return_pct"] == 10.0
    assert data["data_quality"]["status"] == "partial"
