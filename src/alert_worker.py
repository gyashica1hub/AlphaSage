"""Run persisted alert evaluation on a schedule with resilient error handling."""

import logging
import sys
import time

from src.alert_service import evaluate_alerts
from src.db.session import get_session
from src.db.sqlite import initialize_database
from src.market_cache import MarketCache
from src.market_data import MarketDataService

logger = logging.getLogger(__name__)


def run_once(service: MarketDataService | None = None) -> list[dict]:
    """Run one safe evaluation cycle across all active alerts."""
    market = service or MarketDataService(cache=MarketCache())
    with get_session() as session:
        return evaluate_alerts(session, market)


def run(interval_seconds: int = 300) -> None:
    interval = max(30, interval_seconds)
    initialize_database()
    service = MarketDataService(cache=MarketCache())
    logger.info("alert_worker_started", extra={"interval_seconds": interval})
    while True:
        try:
            results = run_once(service)
            if results:
                logger.info("alert_worker_cycle", extra={"processed": len(results)})
        except Exception:
            logger.exception("alert_worker_cycle_failed")
        time.sleep(interval)


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s %(message)s")
    run(int(sys.argv[1]) if len(sys.argv) > 1 else 300)
