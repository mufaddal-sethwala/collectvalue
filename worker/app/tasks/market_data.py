"""Market data ingestion tasks."""

import json
import csv
from pathlib import Path
from datetime import date
from typing import List
from app.celery_app import celery_app
from app.models.market_product import MarketProduct

DATA_DIR = Path(__file__).parent.parent / "data"


def load_market_feed(feed_name: str) -> List[MarketProduct]:
    """Load market products from a synthetic data feed."""
    products = []
    
    json_file = DATA_DIR / f"{feed_name}.json"
    if json_file.exists():
        with open(json_file) as f:
            data = json.load(f)
            for item in data:
                products.append(MarketProduct(
                    id=item["id"],
                    name=item["name"],
                    source=feed_name,
                    category=item["category"],
                    producer=item.get("producer"),
                    region=item.get("region"),
                    vintage=item.get("vintage"),
                    size=item.get("size"),
                    price=item["price"],
                    price_date=date.fromisoformat(item["price_date"]),
                    price_type=item.get("price_type", "retail"),
                ))
    
    csv_file = DATA_DIR / f"{feed_name}.csv"
    if csv_file.exists():
        with open(csv_file) as f:
            reader = csv.DictReader(f)
            for row in reader:
                products.append(MarketProduct(
                    id=row["id"],
                    name=row["name"],
                    source=feed_name,
                    category=row["category"],
                    producer=row.get("producer") or None,
                    region=row.get("region") or None,
                    vintage=int(row["vintage"]) if row.get("vintage") else None,
                    size=row.get("size") or None,
                    price=float(row["price"]),
                    price_date=date.fromisoformat(row["price_date"]),
                    price_type=row.get("price_type", "retail"),
                ))
    
    return products


@celery_app.task(bind=True)
def ingest_market_feeds(self):
    """
    Ingest data from all configured market feeds.
    
    This task runs daily to update the market product database with
    latest prices from auction houses and retail sources.
    """
    feeds = ["auction_feed_alpha", "retail_feed_beta", "market_data_gamma"]
    total_products = 0
    
    for feed_name in feeds:
        try:
            products = load_market_feed(feed_name)
            total_products += len(products)
            
            self.update_state(
                state="PROGRESS",
                meta={
                    "current_feed": feed_name,
                    "products_loaded": len(products),
                },
            )
        except Exception as e:
            print(f"Error loading feed {feed_name}: {e}")
    
    return {
        "status": "completed",
        "feeds_processed": len(feeds),
        "total_products": total_products,
    }


@celery_app.task
def ingest_single_feed(feed_name: str):
    """Ingest data from a single market feed."""
    products = load_market_feed(feed_name)
    
    return {
        "feed": feed_name,
        "products_loaded": len(products),
    }


def get_all_market_products() -> List[MarketProduct]:
    """Get all market products from all feeds."""
    all_products = []
    feeds = ["auction_feed_alpha", "retail_feed_beta", "market_data_gamma"]
    
    for feed_name in feeds:
        products = load_market_feed(feed_name)
        all_products.extend(products)
    
    return all_products
