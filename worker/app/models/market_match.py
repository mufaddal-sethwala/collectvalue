"""Market match model matching the API's TypeORM entity."""

from sqlalchemy import Column, String, Numeric, Date, DateTime, Text, Enum as SQLEnum
from sqlalchemy.dialects.postgresql import UUID, JSONB
from sqlalchemy.ext.declarative import declarative_base
from datetime import datetime
import enum

Base = declarative_base()


class MatchStatus(str, enum.Enum):
    PENDING = "pending"
    APPROVED = "approved"
    REJECTED = "rejected"


class MarketMatch(Base):
    """Market match model for linking items to market products."""
    
    __tablename__ = "market_matches"
    
    id = Column(UUID(as_uuid=True), primary_key=True)
    item_id = Column("itemId", UUID(as_uuid=True), nullable=False)
    market_product_id = Column("marketProductId", String, nullable=False)
    market_product_name = Column("marketProductName", String, nullable=False)
    market_source = Column("marketSource", String, nullable=False)
    similarity_score = Column("similarityScore", Numeric(5, 2), nullable=False)
    market_price = Column("marketPrice", Numeric(10, 2), nullable=True)
    price_date = Column("priceDate", Date, nullable=True)
    status = Column(SQLEnum(MatchStatus), default=MatchStatus.PENDING)
    reviewed_by = Column("reviewedBy", UUID(as_uuid=True), nullable=True)
    reviewed_at = Column("reviewedAt", DateTime, nullable=True)
    review_notes = Column("reviewNotes", Text, nullable=True)
    match_details = Column("matchDetails", JSONB, nullable=True)
    created_at = Column("createdAt", DateTime, default=datetime.utcnow)
    updated_at = Column("updatedAt", DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
