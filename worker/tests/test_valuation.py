"""Tests for the valuation engine."""

import pytest
from datetime import date
from decimal import Decimal
from uuid import uuid4
from app.services.valuation import ValuationEngine, ValuationResult
from app.models.item import Item, ItemCategory, ItemCondition
from app.models.market_product import MarketProduct


@pytest.fixture
def valuation_engine():
    """Create a valuation engine without LLM fallback."""
    return ValuationEngine(use_llm_fallback=False)


@pytest.fixture
def valuation_engine_with_llm():
    """Create a valuation engine with LLM fallback."""
    return ValuationEngine(use_llm_fallback=True)


@pytest.fixture
def sample_item():
    """Create a sample wine item."""
    item = Item()
    item.id = uuid4()
    item.name = "Premier Grand Cru Classé 2015"
    item.category = ItemCategory.WINE
    item.producer = "Domaine Excellence"
    item.region = "Bordeaux, France"
    item.vintage = 2015
    item.size = "750ml"
    item.condition = ItemCondition.EXCELLENT
    item.quantity = 1
    item.owner_id = uuid4()
    return item


@pytest.fixture
def sample_comparables():
    """Create sample comparable products with scores."""
    products = [
        MarketProduct(
            id="MP-001",
            name="Premier Grand Cru 2015",
            source="auction",
            category="wine",
            producer="Domaine Excellence",
            vintage=2015,
            price=485.00,
            price_date=date(2024, 1, 15),
        ),
        MarketProduct(
            id="MP-002",
            name="Premier Grand Cru 2015",
            source="retail",
            category="wine",
            producer="Domaine Excellence",
            vintage=2015,
            price=520.00,
            price_date=date(2024, 1, 16),
        ),
        MarketProduct(
            id="MP-003",
            name="Premier Grand Cru 2015",
            source="market",
            category="wine",
            producer="Domaine Excellence",
            vintage=2015,
            price=465.00,
            price_date=date(2024, 1, 17),
        ),
    ]
    return [(p, 95.0) for p in products]


class TestValuationEngine:
    """Tests for ValuationEngine."""
    
    def test_basic_valuation(self, valuation_engine, sample_item, sample_comparables):
        """Test basic valuation calculation."""
        result = valuation_engine.valuate(sample_item, sample_comparables)
        
        assert isinstance(result, ValuationResult)
        assert result.estimated_value > 0
        assert result.low_estimate < result.estimated_value
        assert result.high_estimate > result.estimated_value
        assert result.source == "comparables"
        assert result.comparables_count == 3
    
    def test_condition_adjustment_mint(self, valuation_engine, sample_comparables):
        """Test that mint condition increases value."""
        item = Item()
        item.id = uuid4()
        item.name = "Test Wine"
        item.category = ItemCategory.WINE
        item.condition = ItemCondition.MINT
        item.owner_id = uuid4()
        
        result = valuation_engine.valuate(item, sample_comparables)
        
        avg_comparable = sum(p.price for p, _ in sample_comparables) / len(sample_comparables)
        assert float(result.estimated_value) > avg_comparable
    
    def test_condition_adjustment_poor(self, valuation_engine, sample_comparables):
        """Test that poor condition decreases value."""
        item = Item()
        item.id = uuid4()
        item.name = "Test Wine"
        item.category = ItemCategory.WINE
        item.condition = ItemCondition.POOR
        item.owner_id = uuid4()
        
        result = valuation_engine.valuate(item, sample_comparables)
        
        avg_comparable = sum(p.price for p, _ in sample_comparables) / len(sample_comparables)
        assert float(result.estimated_value) < avg_comparable
    
    def test_vintage_premium_old_wine(self, valuation_engine):
        """Test that older vintages get a premium."""
        old_item = Item()
        old_item.id = uuid4()
        old_item.name = "Vintage Wine"
        old_item.category = ItemCategory.WINE
        old_item.vintage = 1990
        old_item.condition = ItemCondition.VERY_GOOD
        old_item.owner_id = uuid4()
        
        young_item = Item()
        young_item.id = uuid4()
        young_item.name = "Vintage Wine"
        young_item.category = ItemCategory.WINE
        young_item.vintage = 2022
        young_item.condition = ItemCondition.VERY_GOOD
        young_item.owner_id = uuid4()
        
        comparables = [
            (MarketProduct(
                id="1",
                name="Test",
                source="test",
                category="wine",
                price=100.00,
                price_date=date.today(),
            ), 90.0)
        ]
        
        old_result = valuation_engine.valuate(old_item, comparables)
        young_result = valuation_engine.valuate(young_item, comparables)
        
        assert float(old_result.estimated_value) > float(young_result.estimated_value)
    
    def test_confidence_score_many_comparables(self, valuation_engine, sample_item):
        """Test that more comparables increase confidence."""
        few_comparables = [
            (MarketProduct(
                id="1",
                name="Test",
                source="test",
                category="wine",
                price=100.00,
                price_date=date.today(),
            ), 90.0)
        ]
        
        many_comparables = [
            (MarketProduct(
                id=str(i),
                name="Test",
                source="test",
                category="wine",
                price=100.00 + i,
                price_date=date.today(),
            ), 90.0)
            for i in range(10)
        ]
        
        few_result = valuation_engine.valuate(sample_item, few_comparables)
        many_result = valuation_engine.valuate(sample_item, many_comparables)
        
        assert many_result.confidence_score > few_result.confidence_score
    
    def test_volatility_score_consistent_prices(self, valuation_engine, sample_item):
        """Test that consistent prices have low volatility."""
        consistent_comparables = [
            (MarketProduct(
                id=str(i),
                name="Test",
                source="test",
                category="wine",
                price=100.00,
                price_date=date.today(),
            ), 90.0)
            for i in range(5)
        ]
        
        result = valuation_engine.valuate(sample_item, consistent_comparables)
        
        assert result.volatility_score < 20
    
    def test_volatility_score_varied_prices(self, valuation_engine, sample_item):
        """Test that varied prices have high volatility."""
        varied_comparables = [
            (MarketProduct(
                id="1",
                name="Test",
                source="test",
                category="wine",
                price=50.00,
                price_date=date.today(),
            ), 90.0),
            (MarketProduct(
                id="2",
                name="Test",
                source="test",
                category="wine",
                price=200.00,
                price_date=date.today(),
            ), 90.0),
        ]
        
        result = valuation_engine.valuate(sample_item, varied_comparables)
        
        assert result.volatility_score > 30
    
    def test_no_comparables_returns_low_confidence(self, valuation_engine, sample_item):
        """Test valuation with no comparables."""
        result = valuation_engine.valuate(sample_item, [])
        
        assert result.confidence_score <= 15
        assert result.comparables_count == 0
        assert "Insufficient" in (result.notes or "")
    
    def test_llm_fallback_when_enabled(self, valuation_engine_with_llm, sample_item):
        """Test that LLM fallback is used when enabled and no comparables."""
        result = valuation_engine_with_llm.valuate(sample_item, [])
        
        assert result.source == "llm_estimate"
        assert result.estimated_value > 0
    
    def test_comparables_data_structure(self, valuation_engine, sample_item, sample_comparables):
        """Test that comparables data is properly structured."""
        result = valuation_engine.valuate(sample_item, sample_comparables)
        
        assert "matches" in result.comparables_data
        assert "adjustments" in result.comparables_data
        assert len(result.comparables_data["matches"]) == 3
        
        match = result.comparables_data["matches"][0]
        assert "productId" in match
        assert "price" in match
        assert "source" in match
        assert "similarity" in match
    
    def test_weighted_average_calculation(self, valuation_engine, sample_item):
        """Test that higher similarity scores have more weight."""
        comparables = [
            (MarketProduct(
                id="1",
                name="High Match",
                source="test",
                category="wine",
                price=200.00,
                price_date=date.today(),
            ), 95.0),
            (MarketProduct(
                id="2",
                name="Low Match",
                source="test",
                category="wine",
                price=100.00,
                price_date=date.today(),
            ), 75.0),
        ]
        
        result = valuation_engine.valuate(sample_item, comparables)
        
        simple_avg = 150.0
        assert float(result.estimated_value) > simple_avg * 0.9
