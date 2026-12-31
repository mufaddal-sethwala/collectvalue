"""Valuation model matching the API's TypeORM entity."""

from sqlalchemy import Column, String, Numeric, Integer, Text, DateTime, Enum as SQLEnum
from sqlalchemy.dialects.postgresql import UUID, JSONB
from sqlalchemy.ext.declarative import declarative_base
from datetime import datetime
import enum

Base = declarative_base()


class ValuationSource(str, enum.Enum):
    COMPARABLES = "comparables"
    LLM_ESTIMATE = "llm_estimate"
    MANUAL = "manual"


class Valuation(Base):
    """Item valuation model."""
    
    __tablename__ = "valuations"
    
    id = Column(UUID(as_uuid=True), primary_key=True)
    item_id = Column("itemId", UUID(as_uuid=True), nullable=False)
    estimated_value = Column("estimatedValue", Numeric(10, 2), nullable=False)
    low_estimate = Column("lowEstimate", Numeric(10, 2), nullable=True)
    high_estimate = Column("highEstimate", Numeric(10, 2), nullable=True)
    confidence_score = Column("confidenceScore", Numeric(5, 2), default=0)
    volatility_score = Column("volatilityScore", Numeric(5, 2), nullable=True)
    source = Column(SQLEnum(ValuationSource), default=ValuationSource.COMPARABLES)
    comparables_count = Column("comparablesCount", Integer, default=0)
    comparables_data = Column("comparablesData", JSONB, nullable=True)
    notes = Column(Text, nullable=True)
    valuation_date = Column("valuationDate", DateTime, default=datetime.utcnow)
