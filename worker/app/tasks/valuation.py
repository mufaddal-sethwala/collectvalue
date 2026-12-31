"""Valuation tasks."""

import uuid
from datetime import datetime
from sqlalchemy import text
from app.celery_app import celery_app
from app.database import get_db
from app.models.item import Item
from app.models.market_match import MatchStatus
from app.models.market_product import MarketProduct
from app.services.valuation import ValuationEngine


@celery_app.task(bind=True)
def valuate_all_items(self):
    """
    Run valuations for all items with approved matches.
    
    This task runs daily to update valuations based on the latest
    approved market matches.
    """
    engine = ValuationEngine(use_llm_fallback=True)
    items_processed = 0
    valuations_created = 0
    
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
            
            matches = db.execute(
                text("""
                    SELECT * FROM market_matches 
                    WHERE "itemId" = :item_id AND status = :status
                """),
                {"item_id": str(item.id), "status": MatchStatus.APPROVED.value}
            ).fetchall()
            
            comparables = []
            for match in matches:
                product = MarketProduct(
                    id=match.marketProductId,
                    name=match.marketProductName,
                    source=match.marketSource,
                    category=item.category.value,
                    price=float(match.marketPrice) if match.marketPrice else 0,
                    price_date=match.priceDate or datetime.now().date(),
                )
                comparables.append((product, float(match.similarityScore)))
            
            result = engine.valuate(item, comparables)
            
            db.execute(
                text("""
                    INSERT INTO valuations 
                    (id, "itemId", "estimatedValue", "lowEstimate", "highEstimate",
                     "confidenceScore", "volatilityScore", source, "comparablesCount",
                     "comparablesData", notes, "valuationDate")
                    VALUES 
                    (:id, :item_id, :estimated_value, :low_estimate, :high_estimate,
                     :confidence, :volatility, :source, :comparables_count,
                     :comparables_data, :notes, :valuation_date)
                """),
                {
                    "id": str(uuid.uuid4()),
                    "item_id": str(item.id),
                    "estimated_value": float(result.estimated_value),
                    "low_estimate": float(result.low_estimate),
                    "high_estimate": float(result.high_estimate),
                    "confidence": result.confidence_score,
                    "volatility": result.volatility_score,
                    "source": result.source,
                    "comparables_count": result.comparables_count,
                    "comparables_data": result.comparables_data,
                    "notes": result.notes,
                    "valuation_date": datetime.utcnow(),
                }
            )
            
            valuations_created += 1
            items_processed += 1
            
            if items_processed % 10 == 0:
                self.update_state(
                    state="PROGRESS",
                    meta={
                        "items_processed": items_processed,
                        "valuations_created": valuations_created,
                    },
                )
    
    return {
        "status": "completed",
        "items_processed": items_processed,
        "valuations_created": valuations_created,
    }


@celery_app.task
def valuate_single_item(item_id: str):
    """Run valuation for a single item."""
    engine = ValuationEngine(use_llm_fallback=True)
    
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
        
        matches = db.execute(
            text("""
                SELECT * FROM market_matches 
                WHERE "itemId" = :item_id AND status = :status
            """),
            {"item_id": str(item.id), "status": MatchStatus.APPROVED.value}
        ).fetchall()
        
        comparables = []
        for match in matches:
            product = MarketProduct(
                id=match.marketProductId,
                name=match.marketProductName,
                source=match.marketSource,
                category=item.category.value,
                price=float(match.marketPrice) if match.marketPrice else 0,
                price_date=match.priceDate or datetime.now().date(),
            )
            comparables.append((product, float(match.similarityScore)))
        
        result = engine.valuate(item, comparables)
        
        db.execute(
            text("""
                INSERT INTO valuations 
                (id, "itemId", "estimatedValue", "lowEstimate", "highEstimate",
                 "confidenceScore", "volatilityScore", source, "comparablesCount",
                 "comparablesData", notes, "valuationDate")
                VALUES 
                (:id, :item_id, :estimated_value, :low_estimate, :high_estimate,
                 :confidence, :volatility, :source, :comparables_count,
                 :comparables_data, :notes, :valuation_date)
            """),
            {
                "id": str(uuid.uuid4()),
                "item_id": str(item.id),
                "estimated_value": float(result.estimated_value),
                "low_estimate": float(result.low_estimate),
                "high_estimate": float(result.high_estimate),
                "confidence": result.confidence_score,
                "volatility": result.volatility_score,
                "source": result.source,
                "comparables_count": result.comparables_count,
                "comparables_data": result.comparables_data,
                "notes": result.notes,
                "valuation_date": datetime.utcnow(),
            }
        )
    
    return {
        "item_id": item_id,
        "estimated_value": float(result.estimated_value),
        "confidence_score": result.confidence_score,
        "source": result.source,
    }
