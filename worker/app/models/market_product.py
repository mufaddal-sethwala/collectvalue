"""Market product model for ingested market data."""

from pydantic import BaseModel
from datetime import date
from typing import Optional


class MarketProduct(BaseModel):
    """Market product from external data feeds."""
    
    id: str
    name: str
    source: str
    category: str
    producer: Optional[str] = None
    region: Optional[str] = None
    vintage: Optional[int] = None
    size: Optional[str] = None
    price: float
    price_date: date
    price_type: str = "retail"
    
    def to_search_string(self) -> str:
        """Generate a string for fuzzy matching."""
        parts = [self.name]
        if self.producer:
            parts.append(self.producer)
        if self.region:
            parts.append(self.region)
        if self.vintage:
            parts.append(str(self.vintage))
        return " ".join(parts)
