"""Product matching tasks."""

import uuid
from datetime import datetime
from sqlalchemy import text
from app.celery_app import celery_app
from app.database import get_db
from app.models.item import Item
from app.models.market_match import MarketMatch, MatchStatus
from app.services.matching import MatchingService
from app.tasks.market_data import get_all_market_products


@celery_app.task(bind=True)
def match_all_pending_items(self):
    """
    Run matching for all items that don't have recent matches.
    
    This task runs hourly to find market matches for items in
    user collections.
    """
    matching_service = MatchingService()
    market_products = get_all_market_products()
    
    if not market_products:
        return {"status": "no_market_data", "items_processed": 0}
    
    items_processed = 0
    matches_created = 0
    
    with get_db() as db:
        items = db.execute(text("SELECT * FROM items")).fetchall()
        
        for item_row in items:
            item = Item(
                id=item_row.id,
                name=item_row.name,
                category=item_row.category,
                producer=item_row.producer,
                region=item_row.region,
                vintage=item_row.vintage,
                size=item_row.size,
                condition=item_row.condition,
                quantity=item_row.quantity,
                owner_id=item_row.ownerId,
            )
            
            matches = matching_service.match_item(item, market_products)
            
            for product, score in matches:
                existing = db.execute(
                    text("""
                        SELECT id FROM market_matches 
                        WHERE "itemId" = :item_id 
                        AND "marketProductId" = :product_id
                    """),
                    {"item_id": str(item.id), "product_id": product.id}
                ).fetchone()
                
                if not existing:
                    db.execute(
                        text("""
                            INSERT INTO market_matches 
                            (id, "itemId", "marketProductId", "marketProductName",
                             "marketSource", "similarityScore", "marketPrice",
                             "priceDate", status, "createdAt", "updatedAt")
                            VALUES 
                            (:id, :item_id, :product_id, :product_name,
                             :source, :score, :price, :price_date, :status,
                             :created_at, :updated_at)
                        """),
                        {
                            "id": str(uuid.uuid4()),
                            "item_id": str(item.id),
                            "product_id": product.id,
                            "product_name": product.name,
                            "source": product.source,
                            "score": score,
                            "price": product.price,
                            "price_date": product.price_date,
                            "status": MatchStatus.PENDING.value,
                            "created_at": datetime.utcnow(),
                            "updated_at": datetime.utcnow(),
                        }
                    )
                    matches_created += 1
            
            items_processed += 1
            
            if items_processed % 10 == 0:
                self.update_state(
                    state="PROGRESS",
                    meta={
                        "items_processed": items_processed,
                        "matches_created": matches_created,
                    },
                )
    
    return {
        "status": "completed",
        "items_processed": items_processed,
        "matches_created": matches_created,
    }


@celery_app.task
def match_single_item(item_id: str):
    """Run matching for a single item."""
    matching_service = MatchingService()
    market_products = get_all_market_products()
    
    with get_db() as db:
        item_row = db.execute(
            text("SELECT * FROM items WHERE id = :id"),
            {"id": item_id}
        ).fetchone()
        
        if not item_row:
            return {"error": "Item not found"}
        
        item = Item(
            id=item_row.id,
            name=item_row.name,
            category=item_row.category,
            producer=item_row.producer,
            region=item_row.region,
            vintage=item_row.vintage,
            size=item_row.size,
            condition=item_row.condition,
            quantity=item_row.quantity,
            owner_id=item_row.ownerId,
        )
        
        matches = matching_service.match_item(item, market_products)
        
        matches_created = 0
        for product, score in matches:
            db.execute(
                text("""
                    INSERT INTO market_matches 
                    (id, "itemId", "marketProductId", "marketProductName",
                     "marketSource", "similarityScore", "marketPrice",
                     "priceDate", status, "createdAt", "updatedAt")
                    VALUES 
                    (:id, :item_id, :product_id, :product_name,
                     :source, :score, :price, :price_date, :status,
                     :created_at, :updated_at)
                    ON CONFLICT DO NOTHING
                """),
                {
                    "id": str(uuid.uuid4()),
                    "item_id": str(item.id),
                    "product_id": product.id,
                    "product_name": product.name,
                    "source": product.source,
                    "score": score,
                    "price": product.price,
                    "price_date": product.price_date,
                    "status": MatchStatus.PENDING.value,
                    "created_at": datetime.utcnow(),
                    "updated_at": datetime.utcnow(),
                }
            )
            matches_created += 1
    
    return {
        "item_id": item_id,
        "matches_found": len(matches),
        "matches_created": matches_created,
    }
