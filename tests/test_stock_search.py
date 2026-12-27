"""Tests for full-universe stock search merging and exact-match ranking."""

from fastapi.testclient import TestClient

from api.main import app


client = TestClient(app)


def test_search_visl_returns_exact_nse_match_first() -> None:
    response = client.get("/api/stocks/search", params={"q": "VISL"})
    assert response.status_code == 200
    results = response.json()["results"]
    assert len(results) >= 2
    assert results[0]["symbol"] == "VISL.NS"
    assert "Vedanta Iron" in results[0]["name"]
    symbols = [item["symbol"] for item in results]
    assert "DIVISLAB.NS" in symbols
    assert symbols.index("VISL.NS") < symbols.index("DIVISLAB.NS")


def test_search_visl_with_ns_suffix_returns_exact_match_first() -> None:
    response = client.get("/api/stocks/search", params={"q": "visl.ns"})
    assert response.status_code == 200
    results = response.json()["results"]
    assert results[0]["symbol"] == "VISL.NS"


def test_search_deduplicates_nifty100_and_nse_universe() -> None:
    response = client.get("/api/stocks/search", params={"q": "RELIANCE"})
    assert response.status_code == 200
    results = response.json()["results"]
    symbols = [item["symbol"] for item in results]
    assert symbols.count("RELIANCE.NS") == 1
    assert results[0]["symbol"] == "RELIANCE.NS"
    assert results[0]["exchange"] == "NIFTY 100"
