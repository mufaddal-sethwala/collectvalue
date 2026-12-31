import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Watchlist } from './entities/watchlist.entity';
import { CreateWatchlistDto } from './dto/create-watchlist.dto';

@Injectable()
export class WatchlistService {
  constructor(
    @InjectRepository(Watchlist)
    private watchlistRepository: Repository<Watchlist>,
  ) {}

  async add(
    createWatchlistDto: CreateWatchlistDto,
    userId: string,
  ): Promise<Watchlist> {
    const existing = await this.watchlistRepository.findOne({
      where: { userId, itemId: createWatchlistDto.itemId },
    });

    if (existing) {
      throw new ConflictException('Item already in watchlist');
    }

    const watchlist = this.watchlistRepository.create({
      ...createWatchlistDto,
      userId,
    });

    return this.watchlistRepository.save(watchlist);
  }

  async findAllByUser(userId: string): Promise<Watchlist[]> {
    return this.watchlistRepository.find({
      where: { userId },
      relations: ['item', 'item.valuations'],
      order: { createdAt: 'DESC' },
    });
  }

  async update(
    id: string,
    updateData: Partial<CreateWatchlistDto>,
    userId: string,
  ): Promise<Watchlist> {
    const watchlist = await this.watchlistRepository.findOne({
      where: { id, userId },
    });

    if (!watchlist) {
      throw new NotFoundException('Watchlist entry not found');
    }

    Object.assign(watchlist, updateData);
    return this.watchlistRepository.save(watchlist);
  }

  async remove(id: string, userId: string): Promise<void> {
    const result = await this.watchlistRepository.delete({ id, userId });
    if (result.affected === 0) {
      throw new NotFoundException('Watchlist entry not found');
    }
  }
}
