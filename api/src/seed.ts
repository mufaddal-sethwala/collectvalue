import { DataSource } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { User, UserRole } from './users/entities/user.entity';
import { Item, ItemCategory, ItemCondition } from './items/entities/item.entity';
import { Valuation, ValuationSource } from './valuations/entities/valuation.entity';
import { MarketMatch, MatchStatus } from './matches/entities/market-match.entity';

const dataSource = new DataSource({
  type: 'postgres',
  url: process.env.DATABASE_URL,
  entities: [User, Item, Valuation, MarketMatch],
  synchronize: true,
});

// Synthetic wine data
const wines = [
  { name: 'Premier Grand Cru Classé 2015', producer: 'Domaine Excellence', region: 'Bordeaux, France', vintage: 2015, basePrice: 450 },
  { name: 'Réserve Spéciale Rouge 2018', producer: 'Cave du Soleil', region: 'Burgundy, France', vintage: 2018, basePrice: 180 },
  { name: 'Vintage Estate Cabernet 2016', producer: 'Valley Ridge Vineyards', region: 'Napa Valley, USA', vintage: 2016, basePrice: 320 },
  { name: 'Old Vine Shiraz 2017', producer: 'Outback Estate', region: 'Barossa Valley, Australia', vintage: 2017, basePrice: 95 },
  { name: 'Riserva Classico 2014', producer: 'Tenuta Bella Vista', region: 'Tuscany, Italy', vintage: 2014, basePrice: 210 },
  { name: 'Gran Reserva Tempranillo 2013', producer: 'Bodega del Norte', region: 'Rioja, Spain', vintage: 2013, basePrice: 145 },
  { name: 'Prestige Cuvée Brut NV', producer: 'Maison Étoile', region: 'Champagne, France', vintage: 2019, basePrice: 280 },
  { name: 'Late Harvest Riesling 2020', producer: 'Rheingold Weingut', region: 'Mosel, Germany', vintage: 2020, basePrice: 85 },
];

// Synthetic whisky data
const whiskies = [
  { name: 'Highland Reserve 18 Year', producer: 'Glen Cairn Distillery', region: 'Highlands, Scotland', vintage: 2005, basePrice: 185 },
  { name: 'Islay Single Malt 12 Year', producer: 'Peat Haven', region: 'Islay, Scotland', vintage: 2011, basePrice: 95 },
  { name: 'Speyside Gold 21 Year', producer: 'River Spey Distillers', region: 'Speyside, Scotland', vintage: 2002, basePrice: 350 },
  { name: 'Kentucky Straight Bourbon', producer: 'Oak Barrel Distillery', region: 'Kentucky, USA', vintage: 2018, basePrice: 65 },
  { name: 'Japanese Single Malt 15 Year', producer: 'Sakura Whisky Co.', region: 'Honshu, Japan', vintage: 2008, basePrice: 420 },
  { name: 'Irish Single Pot Still 12 Year', producer: 'Emerald Isle Distillery', region: 'County Cork, Ireland', vintage: 2011, basePrice: 110 },
  { name: 'Cask Strength Limited Edition', producer: 'Mountain Creek Distillery', region: 'Tasmania, Australia', vintage: 2015, basePrice: 195 },
  { name: 'Rye Whiskey Small Batch', producer: 'Prairie Wind Distillers', region: 'Indiana, USA', vintage: 2019, basePrice: 55 },
];

function randomVariation(base: number, percent: number = 15): number {
  const variation = base * (percent / 100);
  return base + (Math.random() - 0.5) * 2 * variation;
}

function getRandomCondition(): ItemCondition {
  const conditions = Object.values(ItemCondition);
  return conditions[Math.floor(Math.random() * conditions.length)];
}

async function seed() {
  await dataSource.initialize();
  console.log('Database connected');

  const userRepo = dataSource.getRepository(User);
  const itemRepo = dataSource.getRepository(Item);
  const valuationRepo = dataSource.getRepository(Valuation);
  const matchRepo = dataSource.getRepository(MarketMatch);

  // Clear existing data
  await matchRepo.delete({});
  await valuationRepo.delete({});
  await itemRepo.delete({});
  await userRepo.delete({});
  console.log('Cleared existing data');

  // Create users
  const hashedPassword = await bcrypt.hash('Password123!', 10);
  
  const adminUser = await userRepo.save({
    email: 'admin@collectvalue.local',
    password: hashedPassword,
    firstName: 'Admin',
    lastName: 'User',
    role: UserRole.ADMIN,
  });
  console.log('Created admin user: admin@collectvalue.local');

  const demoUser = await userRepo.save({
    email: 'demo@collectvalue.local',
    password: hashedPassword,
    firstName: 'Demo',
    lastName: 'Collector',
    role: UserRole.USER,
  });
  console.log('Created demo user: demo@collectvalue.local');

  // Create items for demo user
  const createdItems: Item[] = [];

  for (const wine of wines) {
    const item = await itemRepo.save({
      name: wine.name,
      category: ItemCategory.WINE,
      producer: wine.producer,
      region: wine.region,
      vintage: wine.vintage,
      size: '750ml',
      condition: getRandomCondition(),
      quantity: Math.floor(Math.random() * 3) + 1,
      purchasePrice: randomVariation(wine.basePrice * 0.8, 10),
      ownerId: demoUser.id,
    });
    createdItems.push(item);
  }

  for (const whisky of whiskies) {
    const item = await itemRepo.save({
      name: whisky.name,
      category: ItemCategory.WHISKY,
      producer: whisky.producer,
      region: whisky.region,
      vintage: whisky.vintage,
      size: '700ml',
      condition: getRandomCondition(),
      quantity: Math.floor(Math.random() * 2) + 1,
      purchasePrice: randomVariation(whisky.basePrice * 0.85, 10),
      ownerId: demoUser.id,
    });
    createdItems.push(item);
  }
  console.log(`Created ${createdItems.length} collection items`);

  // Create valuations with historical data
  const today = new Date();
  for (const item of createdItems) {
    const basePrice = [...wines, ...whiskies].find(p => p.name === item.name)?.basePrice || 100;
    
    // Create 30 days of valuation history
    for (let daysAgo = 30; daysAgo >= 0; daysAgo -= 3) {
      const valuationDate = new Date(today);
      valuationDate.setDate(valuationDate.getDate() - daysAgo);
      
      // Simulate price trending up slightly over time
      const trendFactor = 1 + (30 - daysAgo) * 0.002;
      const estimatedValue = randomVariation(basePrice * trendFactor, 8);
      
      await valuationRepo.save({
        itemId: item.id,
        estimatedValue: Math.round(estimatedValue * 100) / 100,
        lowEstimate: Math.round(estimatedValue * 0.85 * 100) / 100,
        highEstimate: Math.round(estimatedValue * 1.15 * 100) / 100,
        confidenceScore: 70 + Math.random() * 25,
        volatilityScore: 10 + Math.random() * 30,
        source: ValuationSource.COMPARABLES,
        comparablesCount: Math.floor(Math.random() * 10) + 3,
        valuationDate,
      });
    }
  }
  console.log('Created valuation history');

  // Create some market matches (some pending, some reviewed)
  const matchSources = ['auction_feed_alpha', 'retail_feed_beta', 'market_data_gamma'];
  
  for (let i = 0; i < 15; i++) {
    const item = createdItems[Math.floor(Math.random() * createdItems.length)];
    const source = matchSources[Math.floor(Math.random() * matchSources.length)];
    const similarity = 75 + Math.random() * 20;
    
    const statuses = [MatchStatus.PENDING, MatchStatus.PENDING, MatchStatus.PENDING, 
                      MatchStatus.APPROVED, MatchStatus.REJECTED];
    const status = statuses[Math.floor(Math.random() * statuses.length)];
    
    await matchRepo.save({
      itemId: item.id,
      marketProductId: `MP-${Math.random().toString(36).substr(2, 9).toUpperCase()}`,
      marketProductName: `${item.name} (Market Listing)`,
      marketSource: source,
      similarityScore: Math.round(similarity * 100) / 100,
      marketPrice: randomVariation(item.purchasePrice ? Number(item.purchasePrice) * 1.1 : 100, 20),
      priceDate: new Date(),
      status,
      reviewedBy: status !== MatchStatus.PENDING ? adminUser.id : undefined,
      reviewedAt: status !== MatchStatus.PENDING ? new Date() : undefined,
    });
  }
  console.log('Created market matches');

  console.log('\n✅ Seed completed successfully!');
  console.log('\nTest Credentials:');
  console.log('  Admin: admin@collectvalue.local / Password123!');
  console.log('  User:  demo@collectvalue.local / Password123!');

  await dataSource.destroy();
}

seed().catch((error) => {
  console.error('Seed failed:', error);
  process.exit(1);
});
