"""Celery application configuration."""

from celery import Celery
from celery.schedules import crontab
from app.config import get_settings

settings = get_settings()

celery_app = Celery(
    "collectvalue_worker",
    broker=settings.celery_broker_url,
    backend=settings.celery_result_backend,
    include=[
        "app.tasks.market_data",
        "app.tasks.matching",
        "app.tasks.valuation",
    ],
)

celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="UTC",
    enable_utc=True,
    task_track_started=True,
    task_time_limit=3600,
    worker_prefetch_multiplier=1,
    task_acks_late=True,
    task_reject_on_worker_lost=True,
)

celery_app.conf.beat_schedule = {
    "ingest-market-data-daily": {
        "task": "app.tasks.market_data.ingest_market_feeds",
        "schedule": crontab(hour=2, minute=0),
    },
    "run-matching-hourly": {
        "task": "app.tasks.matching.match_all_pending_items",
        "schedule": crontab(minute=0),
    },
    "run-valuations-daily": {
        "task": "app.tasks.valuation.valuate_all_items",
        "schedule": crontab(hour=3, minute=0),
    },
}

if __name__ == "__main__":
    celery_app.start()
