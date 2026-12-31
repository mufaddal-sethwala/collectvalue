export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: 'user' | 'admin';
  isActive: boolean;
  createdAt: string;
}

export interface Item {
  id: string;
  name: string;
  category: 'wine' | 'whisky';
  producer?: string;
  region?: string;
  vintage?: number;
  size?: string;
  condition: ItemCondition;
  quantity: number;
  purchasePrice?: number;
  purchaseDate?: string;
  notes?: string;
  ownerId: string;
  valuations?: Valuation[];
  marketMatches?: MarketMatch[];
  createdAt: string;
  updatedAt: string;
}

export type ItemCondition = 
  | 'mint' 
  | 'excellent' 
  | 'very_good' 
  | 'good' 
  | 'fair' 
  | 'poor';

export interface Valuation {
  id: string;
  itemId: string;
  estimatedValue: number;
  lowEstimate?: number;
  highEstimate?: number;
  confidenceScore: number;
  volatilityScore?: number;
  source: 'comparables' | 'llm_estimate' | 'manual';
  comparablesCount: number;
  comparablesData?: {
    matches: ComparableMatch[];
    adjustments: {
      condition: number;
      rarity: number;
      vintage: number;
    };
  };
  notes?: string;
  valuationDate: string;
}

export interface ComparableMatch {
  productId: string;
  price: number;
  source: string;
  date: string;
  similarity: number;
}

export interface MarketMatch {
  id: string;
  itemId: string;
  marketProductId: string;
  marketProductName: string;
  marketSource: string;
  similarityScore: number;
  marketPrice?: number;
  priceDate?: string;
  status: 'pending' | 'approved' | 'rejected';
  reviewedBy?: string;
  reviewedAt?: string;
  reviewNotes?: string;
  createdAt: string;
}

export interface Watchlist {
  id: string;
  userId: string;
  itemId: string;
  item: Item;
  alertPriceAbove?: number;
  alertPriceBelow?: number;
  notificationsEnabled: boolean;
  createdAt: string;
}

export interface CollectionStats {
  totalItems: number;
  totalValue: number;
  byCategory: {
    category: string;
    count: number;
    value: number;
  }[];
}

export interface PriceHistoryPoint {
  date: string;
  value: number;
  confidence: number;
}
