"""LLM provider interface for valuation estimates."""

from abc import ABC, abstractmethod
from typing import Dict, Any
from app.models.item import Item
from app.config import get_settings

settings = get_settings()


class LLMProvider(ABC):
    """Abstract base class for LLM providers."""
    
    @abstractmethod
    def estimate_value(self, item: Item) -> Dict[str, Any]:
        """
        Get an LLM-based value estimate for an item.
        
        Returns dict with:
        - value: estimated value
        - low: low estimate
        - high: high estimate
        - confidence: confidence score (0-100)
        - reasoning: explanation of the estimate
        """
        pass


class MockLLMProvider(LLMProvider):
    """Mock LLM provider for development and testing."""
    
    BASE_VALUES = {
        "wine": {"min": 50, "max": 500, "avg": 150},
        "whisky": {"min": 40, "max": 400, "avg": 120},
    }
    
    def estimate_value(self, item: Item) -> Dict[str, Any]:
        """Generate a mock estimate based on item characteristics."""
        category_data = self.BASE_VALUES.get(
            item.category.value,
            {"min": 50, "max": 300, "avg": 100}
        )
        
        base = category_data["avg"]
        
        if item.vintage:
            age = 2024 - item.vintage
            if age > 20:
                base *= 1.5
            elif age > 10:
                base *= 1.2
        
        if item.producer:
            base *= 1.1
        
        low = base * 0.7
        high = base * 1.4
        
        return {
            "value": round(base, 2),
            "low": round(low, 2),
            "high": round(high, 2),
            "confidence": 35.0,
            "reasoning": (
                f"Mock estimate for {item.category.value}: "
                f"Based on category average with adjustments for "
                f"vintage ({item.vintage or 'unknown'}) and producer."
            ),
        }


class OpenAIProvider(LLMProvider):
    """OpenAI-based LLM provider (placeholder for real implementation)."""
    
    def __init__(self, api_key: str):
        self.api_key = api_key
    
    def estimate_value(self, item: Item) -> Dict[str, Any]:
        """
        Get estimate from OpenAI.
        
        In production, this would call the OpenAI API with a structured
        prompt asking for a value estimate based on the item details.
        """
        return MockLLMProvider().estimate_value(item)


class AnthropicProvider(LLMProvider):
    """Anthropic-based LLM provider (placeholder for real implementation)."""
    
    def __init__(self, api_key: str):
        self.api_key = api_key
    
    def estimate_value(self, item: Item) -> Dict[str, Any]:
        """
        Get estimate from Anthropic.
        
        In production, this would call the Anthropic API with a structured
        prompt asking for a value estimate based on the item details.
        """
        return MockLLMProvider().estimate_value(item)


def get_llm_provider() -> LLMProvider:
    """Factory function to get the configured LLM provider."""
    provider = settings.llm_provider.lower()
    
    if provider == "openai" and settings.openai_api_key:
        return OpenAIProvider(settings.openai_api_key)
    elif provider == "anthropic" and settings.anthropic_api_key:
        return AnthropicProvider(settings.anthropic_api_key)
    else:
        return MockLLMProvider()
