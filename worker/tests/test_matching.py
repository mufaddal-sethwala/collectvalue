"""Tests for the matching service."""

import pytest
from datetime import date
from uuid import uuid4
from app.services.matching import MatchingService
from app.models.item import Item, ItemCategory, ItemCondition
from app.models.market_product import MarketProduct


@pytest.fixture
def matching_service():
    """Create a matching service with default threshold."""
    return MatchingService(threshold=70.0)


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
def sample_whisky_item():
    """Create a sample whisky item."""
    item = Item()
    item.id = uuid4()
    item.name = "Highland Reserve 18 Year"
    item.category = ItemCategory.WHISKY
    item.producer = "Glen Cairn Distillery"
    item.region = "Highlands, Scotland"
    item.vintage = 2005
    item.size = "700ml"
    item.condition = ItemCondition.VERY_GOOD
    item.quantity = 1
    item.owner_id = uuid4()
    return item


@pytest.fixture
def market_products():
    """Create sample market products."""
    return [
        MarketProduct(
            id="MP-001",
            name="Premier Grand Cru Classé 2015",
            source="auction_feed",
            category="wine",
            producer="Domaine Excellence",
            region="Bordeaux, France",
            vintage=2015,
            size="750ml",
            price=485.00,
            price_date=date(2024, 1, 15),
        ),
        MarketProduct(
            id="MP-002",
            name="Premier Grand Cru 2015 Bordeaux",
            source="retail_feed",
            category="wine",
            producer="Domaine Excellence",
            region="Bordeaux",
            vintage=2015,
            size="750ml",
            price=520.00,
            price_date=date(2024, 1, 16),
        ),
        MarketProduct(
            id="MP-003",
            name="Highland Single Malt 18 Year",
            source="market_data",
            category="whisky",
            producer="Glen Cairn",
            region="Highlands",
            vintage=2005,
            size="700ml",
            price=192.00,
            price_date=date(2024, 1, 17),
        ),
        MarketProduct(
            id="MP-004",
            name="Something Completely Different 2020",
            source="other_feed",
            category="wine",
            producer="Random Producer",
            region="Unknown Region",
            vintage=2020,
            size="750ml",
            price=50.00,
            price_date=date(2024, 1, 10),
        ),
    ]


class TestMatchingService:
    """Tests for MatchingService."""
    
    def test_exact_match(self, matching_service, sample_item, market_products):
        """Test that exact matches score highest."""
        matches = matching_service.match_item(sample_item, market_products)
        
        assert len(matches) >= 1
        best_match = matches[0]
        assert best_match[0].id == "MP-001"
        assert best_match[1] > 90
    
    def test_similar_match(self, matching_service, sample_item, market_products):
        """Test that similar products are matched."""
        matches = matching_service.match_item(sample_item, market_products)
        
        matched_ids = [m[0].id for m in matches]
        assert "MP-001" in matched_ids
        assert "MP-002" in matched_ids
    
    def test_no_match_for_different_category(self, matching_service, sample_item, market_products):
        """Test that completely different products are not matched."""
        matches = matching_service.match_item(sample_item, market_products)
        
        matched_ids = [m[0].id for m in matches]
        assert "MP-004" not in matched_ids
    
    def test_whisky_matching(self, matching_service, sample_whisky_item, market_products):
        """Test matching for whisky items."""
        matches = matching_service.match_item(sample_whisky_item, market_products)
        
        assert len(matches) >= 1
        best_match = matches[0]
        assert best_match[0].category == "whisky"
    
    def test_empty_market_products(self, matching_service, sample_item):
        """Test behavior with no market products."""
        matches = matching_service.match_item(sample_item, [])
        assert matches == []
    
    def test_threshold_filtering(self, sample_item, market_products):
        """Test that threshold filters out low-scoring matches."""
        high_threshold_service = MatchingService(threshold=95.0)
        matches = high_threshold_service.match_item(sample_item, market_products)
        
        for match, score in matches:
            assert score >= 95.0
    
    def test_max_matches_limit(self, matching_service, sample_item, market_products):
        """Test that max_matches parameter limits results."""
        matches = matching_service.match_item(sample_item, market_products, max_matches=1)
        assert len(matches) <= 1
    
    def test_find_best_match(self, matching_service, sample_item, market_products):
        """Test find_best_match returns single result."""
        result = matching_service.find_best_match(sample_item, market_products)
        
        assert result is not None
        product, score = result
        assert product.id == "MP-001"
    
    def test_batch_match(self, matching_service, sample_item, sample_whisky_item, market_products):
        """Test batch matching multiple items."""
        items = [sample_item, sample_whisky_item]
        results = matching_service.batch_match(items, market_products)
        
        assert len(results) == 2
        assert str(sample_item.id) in results
        assert str(sample_whisky_item.id) in results
    
    def test_vintage_bonus(self, matching_service):
        """Test that matching vintages get a bonus."""
        item = Item()
        item.id = uuid4()
        item.name = "Test Wine"
        item.category = ItemCategory.WINE
        item.vintage = 2015
        item.owner_id = uuid4()
        
        product_matching_vintage = MarketProduct(
            id="1",
            name="Test Wine",
            source="test",
            category="wine",
            vintage=2015,
            price=100,
            price_date=date.today(),
        )
        
        product_different_vintage = MarketProduct(
            id="2",
            name="Test Wine",
            source="test",
            category="wine",
            vintage=2010,
            price=100,
            price_date=date.today(),
        )
        
        matches = matching_service.match_item(
            item,
            [product_matching_vintage, product_different_vintage]
        )
        
        if len(matches) >= 2:
            assert matches[0][0].vintage == 2015
