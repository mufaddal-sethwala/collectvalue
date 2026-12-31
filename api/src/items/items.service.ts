import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Item } from './entities/item.entity';
import { CreateItemDto } from './dto/create-item.dto';
import { UpdateItemDto } from './dto/update-item.dto';
import { ImportItemDto } from './dto/import-item.dto';

@Injectable()
export class ItemsService {
  constructor(
    @InjectRepository(Item)
    private itemsRepository: Repository<Item>,
  ) {}

  async create(createItemDto: CreateItemDto, ownerId: string): Promise<Item> {
    const item = this.itemsRepository.create({
      ...createItemDto,
      ownerId,
    });
    return this.itemsRepository.save(item);
  }

  async bulkImport(
    items: ImportItemDto[],
    ownerId: string,
  ): Promise<{ imported: number; errors: string[] }> {
    const errors: string[] = [];
    let imported = 0;

    for (let i = 0; i < items.length; i++) {
      try {
        const item = this.itemsRepository.create({
          ...items[i],
          ownerId,
        });
        await this.itemsRepository.save(item);
        imported++;
      } catch (error) {
        errors.push(`Row ${i + 1}: ${(error as Error).message}`);
      }
    }

    return { imported, errors };
  }

  async findAllByOwner(
    ownerId: string,
    options?: {
      category?: string;
      limit?: number;
      offset?: number;
    },
  ): Promise<{ items: Item[]; total: number }> {
    const query = this.itemsRepository
      .createQueryBuilder('item')
      .where('item.ownerId = :ownerId', { ownerId })
      .leftJoinAndSelect('item.valuations', 'valuation')
      .orderBy('item.createdAt', 'DESC');

    if (options?.category) {
      query.andWhere('item.category = :category', {
        category: options.category,
      });
    }

    const total = await query.getCount();

    if (options?.limit) {
      query.take(options.limit);
    }
    if (options?.offset) {
      query.skip(options.offset);
    }

    const items = await query.getMany();

    return { items, total };
  }

  async findOne(id: string, ownerId?: string): Promise<Item> {
    const query: { id: string; ownerId?: string } = { id };
    if (ownerId) {
      query.ownerId = ownerId;
    }

    const item = await this.itemsRepository.findOne({
      where: query,
      relations: ['valuations', 'marketMatches'],
    });

    if (!item) {
      throw new NotFoundException('Item not found');
    }

    return item;
  }

  async update(
    id: string,
    updateItemDto: UpdateItemDto,
    ownerId: string,
  ): Promise<Item> {
    const item = await this.findOne(id, ownerId);
    Object.assign(item, updateItemDto);
    return this.itemsRepository.save(item);
  }

  async delete(id: string, ownerId: string): Promise<void> {
    const item = await this.findOne(id, ownerId);
    await this.itemsRepository.remove(item);
  }

  async getCollectionStats(ownerId: string): Promise<{
    totalItems: number;
    totalValue: number;
    byCategory: { category: string; count: number; value: number }[];
  }> {
    const items = await this.itemsRepository
      .createQueryBuilder('item')
      .leftJoinAndSelect('item.valuations', 'valuation')
      .where('item.ownerId = :ownerId', { ownerId })
      .getMany();

    const totalItems = items.length;
    let totalValue = 0;
    const categoryStats: Record<string, { count: number; value: number }> = {};

    for (const item of items) {
      const latestValuation = item.valuations?.sort(
        (a, b) =>
          new Date(b.valuationDate).getTime() -
          new Date(a.valuationDate).getTime(),
      )[0];
      const value = latestValuation
        ? Number(latestValuation.estimatedValue)
        : 0;
      totalValue += value * item.quantity;

      if (!categoryStats[item.category]) {
        categoryStats[item.category] = { count: 0, value: 0 };
      }
      categoryStats[item.category].count += item.quantity;
      categoryStats[item.category].value += value * item.quantity;
    }

    return {
      totalItems,
      totalValue,
      byCategory: Object.entries(categoryStats).map(([category, stats]) => ({
        category,
        ...stats,
      })),
    };
  }
}
