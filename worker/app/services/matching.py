"""Fuzzy product matching service using rapidfuzz."""

from rapidfuzz import fuzz, process
from typing import List, Tuple, Optional
from app.models.item import Item
from app.models.market_product import MarketProduct
from app.config import get_settings

settings = get_settings()


class MatchingService:
    """Service for fuzzy matching items to market products."""
    
    def __init__(self, threshold: float = None):
        """Initialize with similarity threshold."""
        self.threshold = threshold or settings.match_similarity_threshold
    
    def match_item(
        self,
        item: Item,
        market_products: List[MarketProduct],
        max_matches: int = 5,
    ) -> List[Tuple[MarketProduct, float]]:
        """
        Find matching market products for an item.
        
        Uses a combination of:
        - Token set ratio for handling word order differences
        - Partial ratio for substring matching
        - Weighted scoring based on metadata matches
        
        Returns list of (product, similarity_score) tuples.
        """
        if not market_products:
            return []
        
        item_search = item.to_search_string().lower()
        
        matches = []
        for product in market_products:
            score = self._calculate_similarity(item, product)
            if score >= self.threshold:
                matches.append((product, score))
        
        matches.sort(key=lambda x: x[1], reverse=True)
        return matches[:max_matches]
    
    def _calculate_similarity(self, item: Item, product: MarketProduct) -> float:
        """Calculate weighted similarity score between item and product."""
        item_search = item.to_search_string().lower()
        product_search = product.to_search_string().lower()
        
        token_set = fuzz.token_set_ratio(item_search, product_search)
        token_sort = fuzz.token_sort_ratio(item_search, product_search)
        partial = fuzz.partial_ratio(item_search, product_search)
        
        base_score = (token_set * 0.4 + token_sort * 0.3 + partial * 0.3)
        
        bonus = 0.0
        
        if item.vintage and product.vintage:
            if item.vintage == product.vintage:
                bonus += 10.0
            elif abs(item.vintage - product.vintage) <= 1:
                bonus += 5.0
        
        if item.producer and product.producer:
            producer_sim = fuzz.ratio(
                item.producer.lower(),
                product.producer.lower()
            )
            if producer_sim > 80:
                bonus += 5.0
        
        if item.category.value == product.category:
            bonus += 3.0
        
        return min(100.0, base_score + bonus)
    
    def batch_match(
        self,
        items: List[Item],
        market_products: List[MarketProduct],
        max_matches_per_item: int = 3,
    ) -> dict[str, List[Tuple[MarketProduct, float]]]:
        """
        Match multiple items to market products efficiently.
        
        Returns dict mapping item_id -> list of (product, score) tuples.
        """
        results = {}
        
        for item in items:
            matches = self.match_item(item, market_products, max_matches_per_item)
            results[str(item.id)] = matches
        
        return results
    
    def find_best_match(
        self,
        item: Item,
        market_products: List[MarketProduct],
    ) -> Optional[Tuple[MarketProduct, float]]:
        """Find the single best match for an item."""
        matches = self.match_item(item, market_products, max_matches=1)
        return matches[0] if matches else None
