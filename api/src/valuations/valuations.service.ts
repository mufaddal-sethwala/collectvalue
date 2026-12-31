import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between } from 'typeorm';
import { Valuation } from './entities/valuation.entity';
import { ItemsService } from '../items/items.service';

@Injectable()
export class ValuationsService {
  constructor(
    @InjectRepository(Valuation)
    private valuationsRepository: Repository<Valuation>,
    private itemsService: ItemsService,
  ) {}

  async findByItem(
    itemId: string,
    ownerId: string,
  ): Promise<Valuation[]> {
    // Verify item ownership
    await this.itemsService.findOne(itemId, ownerId);

    return this.valuationsRepository.find({
      where: { itemId },
      order: { valuationDate: 'DESC' },
    });
  }

  async getLatestByItem(itemId: string): Promise<Valuation | null> {
    return this.valuationsRepository.findOne({
      where: { itemId },
      order: { valuationDate: 'DESC' },
    });
  }

  async getPriceHistory(
    itemId: string,
    ownerId: string,
    startDate?: Date,
    endDate?: Date,
  ): Promise<{ date: Date; value: number; confidence: number }[]> {
    // Verify ownership
    await this.itemsService.findOne(itemId, ownerId);

    const query: { itemId: string; valuationDate?: ReturnType<typeof Between> } = { itemId };
    
    if (startDate && endDate) {
      query.valuationDate = Between(startDate, endDate);
    }

    const valuations = await this.valuationsRepository.find({
      where: query,
      order: { valuationDate: 'ASC' },
      select: ['valuationDate', 'estimatedValue', 'confidenceScore'],
    });

    return valuations.map((v) => ({
      date: v.valuationDate,
      value: Number(v.estimatedValue),
      confidence: Number(v.confidenceScore),
    }));
  }

  async getCollectionValueHistory(
    ownerId: string,
    days: number = 30,
  ): Promise<{ date: string; totalValue: number }[]> {
    const { items } = await this.itemsService.findAllByOwner(ownerId);
    const itemIds = items.map((i) => i.id);

    if (itemIds.length === 0) {
      return [];
    }

    // Get all valuations for the period
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const valuations = await this.valuationsRepository
      .createQueryBuilder('v')
      .where('v.itemId IN (:...itemIds)', { itemIds })
      .andWhere('v.valuationDate >= :startDate', { startDate })
      .orderBy('v.valuationDate', 'ASC')
      .getMany();

    // Group by date and sum values
    const valueByDate: Record<string, number> = {};
    
    for (const v of valuations) {
      const dateStr = v.valuationDate.toISOString().split('T')[0];
      if (!valueByDate[dateStr]) {
        valueByDate[dateStr] = 0;
      }
      valueByDate[dateStr] += Number(v.estimatedValue);
    }

    return Object.entries(valueByDate)
      .map(([date, totalValue]) => ({ date, totalValue }))
      .sort((a, b) => a.date.localeCompare(b.date));
  }

  async create(valuationData: Partial<Valuation>): Promise<Valuation> {
    const valuation = this.valuationsRepository.create(valuationData);
    return this.valuationsRepository.save(valuation);
  }
}
