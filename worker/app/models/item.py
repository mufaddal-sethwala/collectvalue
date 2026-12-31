"""Item model matching the API's TypeORM entity."""

from sqlalchemy import Column, String, Integer, Numeric, Date, Text, Enum as SQLEnum
from sqlalchemy.dialects.postgresql import UUID, JSONB
from sqlalchemy.ext.declarative import declarative_base
import enum

Base = declarative_base()


class ItemCategory(str, enum.Enum):
    WINE = "wine"
    WHISKY = "whisky"


class ItemCondition(str, enum.Enum):
    MINT = "mint"
    EXCELLENT = "excellent"
    VERY_GOOD = "very_good"
    GOOD = "good"
    FAIR = "fair"
    POOR = "poor"


class Item(Base):
    """Collection item model."""
    
    __tablename__ = "items"
    
    id = Column(UUID(as_uuid=True), primary_key=True)
    name = Column(String, nullable=False)
    category = Column(SQLEnum(ItemCategory), nullable=False)
    producer = Column(String, nullable=True)
    region = Column(String, nullable=True)
    vintage = Column(Integer, nullable=True)
    size = Column(String, nullable=True)
    condition = Column(SQLEnum(ItemCondition), default=ItemCondition.VERY_GOOD)
    quantity = Column(Integer, default=1)
    purchase_price = Column("purchasePrice", Numeric(10, 2), nullable=True)
    purchase_date = Column("purchaseDate", Date, nullable=True)
    notes = Column(Text, nullable=True)
    metadata_ = Column("metadata", JSONB, nullable=True)
    owner_id = Column("ownerId", UUID(as_uuid=True), nullable=False)
    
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
