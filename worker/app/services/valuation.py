"""Valuation engine for calculating item values."""

from typing import List, Optional, Tuple
from dataclasses import dataclass
from decimal import Decimal
import statistics
from app.models.item import Item, ItemCondition
from app.models.market_product import MarketProduct
from app.services.llm_provider import get_llm_provider


@dataclass
class ValuationResult:
    """Result of a valuation calculation."""
    
    estimated_value: Decimal
    low_estimate: Decimal
    high_estimate: Decimal
    confidence_score: float
    volatility_score: float
    source: str
    comparables_count: int
    comparables_data: dict
    notes: Optional[str] = None


CONDITION_ADJUSTMENTS = {
    ItemCondition.MINT: 1.15,
    ItemCondition.EXCELLENT: 1.05,
    ItemCondition.VERY_GOOD: 1.0,
    ItemCondition.GOOD: 0.90,
    ItemCondition.FAIR: 0.75,
    ItemCondition.POOR: 0.55,
}

RARITY_ADJUSTMENTS = {
    "common": 1.0,
    "uncommon": 1.1,
    "rare": 1.25,
    "very_rare": 1.5,
    "exceptional": 2.0,
}

VINTAGE_PREMIUM = {
    range(0, 3): 0.95,
    range(3, 6): 1.0,
    range(6, 10): 1.05,
    range(10, 20): 1.15,
    range(20, 50): 1.35,
    range(50, 100): 1.75,
}


class ValuationEngine:
    """
    Engine for calculating item valuations based on market comparables.
    
    The valuation process:
    1. Collect prices from matched market products
    2. Apply condition adjustments
    3. Apply rarity adjustments (based on comparable count)
    4. Apply vintage premium for older items
    5. Calculate confidence based on data quality
    6. Optionally use LLM fallback for sparse data
    """
    
    def __init__(self, use_llm_fallback: bool = True):
        """Initialize the valuation engine."""
        self.use_llm_fallback = use_llm_fallback
        self.llm = get_llm_provider() if use_llm_fallback else None
    
    def valuate(
        self,
        item: Item,
        comparables: List[Tuple[MarketProduct, float]],
    ) -> ValuationResult:
        """
        Calculate valuation for an item based on comparable market data.
        
        Args:
            item: The item to valuate
            comparables: List of (MarketProduct, similarity_score) tuples
        
        Returns:
            ValuationResult with estimates and confidence metrics
        """
        if not comparables:
            if self.use_llm_fallback and self.llm:
                return self._llm_estimate(item)
            return self._no_data_result(item)
        
        weighted_prices = []
        price_data = []
        
        for product, similarity in comparables:
            weight = similarity / 100.0
            weighted_prices.append((product.price, weight))
            price_data.append({
                "productId": product.id,
                "price": product.price,
                "source": product.source,
                "date": product.price_date.isoformat(),
                "similarity": round(similarity, 2),
            })
        
        base_value = self._weighted_average(weighted_prices)
        
        condition_factor = CONDITION_ADJUSTMENTS.get(item.condition, 1.0)
        adjusted_value = base_value * condition_factor
        
        rarity = self._estimate_rarity(len(comparables))
        rarity_factor = RARITY_ADJUSTMENTS.get(rarity, 1.0)
        adjusted_value *= rarity_factor
        
        if item.vintage:
            age = 2024 - item.vintage
            vintage_factor = self._get_vintage_factor(age)
            adjusted_value *= vintage_factor
        
        low_estimate, high_estimate = self._calculate_range(
            adjusted_value, comparables
        )
        
        confidence = self._calculate_confidence(
            len(comparables),
            [s for _, s in comparables],
            weighted_prices,
        )
        
        volatility = self._calculate_volatility([p for p, _ in weighted_prices])
        
        return ValuationResult(
            estimated_value=Decimal(str(round(adjusted_value, 2))),
            low_estimate=Decimal(str(round(low_estimate, 2))),
            high_estimate=Decimal(str(round(high_estimate, 2))),
            confidence_score=round(confidence, 2),
            volatility_score=round(volatility, 2),
            source="comparables",
            comparables_count=len(comparables),
            comparables_data={
                "matches": price_data,
                "adjustments": {
                    "condition": condition_factor,
                    "rarity": rarity_factor,
                    "vintage": self._get_vintage_factor(
                        2024 - item.vintage if item.vintage else 0
                    ),
                },
            },
        )
    
    def _weighted_average(
        self,
        weighted_prices: List[Tuple[float, float]],
    ) -> float:
        """Calculate weighted average of prices."""
        total_weight = sum(w for _, w in weighted_prices)
        if total_weight == 0:
            return 0
        
        weighted_sum = sum(p * w for p, w in weighted_prices)
        return weighted_sum / total_weight
    
    def _estimate_rarity(self, comparable_count: int) -> str:
        """Estimate rarity based on number of comparables found."""
        if comparable_count >= 10:
            return "common"
        elif comparable_count >= 5:
            return "uncommon"
        elif comparable_count >= 3:
            return "rare"
        elif comparable_count >= 1:
            return "very_rare"
        else:
            return "exceptional"
    
    def _get_vintage_factor(self, age: int) -> float:
        """Get price adjustment factor based on item age."""
        for age_range, factor in VINTAGE_PREMIUM.items():
            if age in age_range:
                return factor
        return 1.0
    
    def _calculate_range(
        self,
        base_value: float,
        comparables: List[Tuple[MarketProduct, float]],
    ) -> Tuple[float, float]:
        """Calculate low and high estimate range."""
        if len(comparables) < 2:
            return base_value * 0.8, base_value * 1.2
        
        prices = [p.price for p, _ in comparables]
        
        try:
            stdev = statistics.stdev(prices)
            cv = stdev / base_value if base_value > 0 else 0.15
            margin = max(0.1, min(0.3, cv))
        except statistics.StatisticsError:
            margin = 0.15
        
        return base_value * (1 - margin), base_value * (1 + margin)
    
    def _calculate_confidence(
        self,
        comparable_count: int,
        similarities: List[float],
        weighted_prices: List[Tuple[float, float]],
    ) -> float:
        """
        Calculate confidence score (0-100) based on:
        - Number of comparables
        - Quality of matches (similarity scores)
        - Price consistency
        """
        count_factor = min(1.0, comparable_count / 5) * 30
        
        avg_similarity = sum(similarities) / len(similarities) if similarities else 0
        similarity_factor = (avg_similarity / 100) * 40
        
        prices = [p for p, _ in weighted_prices]
        if len(prices) >= 2:
            try:
                cv = statistics.stdev(prices) / statistics.mean(prices)
                consistency_factor = max(0, 1 - cv) * 30
            except (statistics.StatisticsError, ZeroDivisionError):
                consistency_factor = 15
        else:
            consistency_factor = 15
        
        return min(100, count_factor + similarity_factor + consistency_factor)
    
    def _calculate_volatility(self, prices: List[float]) -> float:
        """Calculate price volatility score (0-100)."""
        if len(prices) < 2:
            return 50.0
        
        try:
            mean = statistics.mean(prices)
            stdev = statistics.stdev(prices)
            cv = (stdev / mean) * 100 if mean > 0 else 50
            return min(100, cv)
        except statistics.StatisticsError:
            return 50.0
    
    def _llm_estimate(self, item: Item) -> ValuationResult:
        """Get LLM-based estimate when comparables are insufficient."""
        estimate = self.llm.estimate_value(item)
        
        return ValuationResult(
            estimated_value=Decimal(str(estimate["value"])),
            low_estimate=Decimal(str(estimate["low"])),
            high_estimate=Decimal(str(estimate["high"])),
            confidence_score=estimate.get("confidence", 40.0),
            volatility_score=50.0,
            source="llm_estimate",
            comparables_count=0,
            comparables_data={},
            notes=f"LLM estimate: {estimate.get('reasoning', 'No reasoning provided')}",
        )
    
    def _no_data_result(self, item: Item) -> ValuationResult:
        """Return a result when no data is available."""
        default_value = Decimal("100.00")
        
        return ValuationResult(
            estimated_value=default_value,
            low_estimate=Decimal("50.00"),
            high_estimate=Decimal("200.00"),
            confidence_score=10.0,
            volatility_score=100.0,
            source="comparables",
            comparables_count=0,
            comparables_data={},
            notes="Insufficient market data for accurate valuation",
        )
