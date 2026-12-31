import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { MarketMatch, MatchStatus } from './entities/market-match.entity';
import { AuditLog, AuditAction } from '../common/entities/audit-log.entity';

@Injectable()
export class MatchesService {
  constructor(
    @InjectRepository(MarketMatch)
    private matchesRepository: Repository<MarketMatch>,
    @InjectRepository(AuditLog)
    private auditLogRepository: Repository<AuditLog>,
  ) {}

  async findPending(
    limit: number = 20,
    offset: number = 0,
  ): Promise<{ matches: MarketMatch[]; total: number }> {
    const [matches, total] = await this.matchesRepository.findAndCount({
      where: { status: MatchStatus.PENDING },
      relations: ['item'],
      order: { createdAt: 'DESC' },
      take: limit,
      skip: offset,
    });

    return { matches, total };
  }

  async findByItem(itemId: string): Promise<MarketMatch[]> {
    return this.matchesRepository.find({
      where: { itemId },
      order: { createdAt: 'DESC' },
    });
  }

  async approve(
    id: string,
    userId: string,
    userEmail: string,
    notes?: string,
  ): Promise<MarketMatch> {
    const match = await this.matchesRepository.findOne({
      where: { id },
      relations: ['item'],
    });

    if (!match) {
      throw new NotFoundException('Match not found');
    }

    const previousStatus = match.status;
    match.status = MatchStatus.APPROVED;
    match.reviewedBy = userId;
    match.reviewedAt = new Date();
    match.reviewNotes = notes || null;

    await this.matchesRepository.save(match);

    // Create audit log
    await this.auditLogRepository.save({
      action: AuditAction.MATCH_APPROVE,
      entityType: 'MarketMatch',
      entityId: id,
      userId,
      userEmail,
      previousData: { status: previousStatus },
      newData: { status: match.status, notes },
    });

    return match;
  }

  async reject(
    id: string,
    userId: string,
    userEmail: string,
    notes?: string,
  ): Promise<MarketMatch> {
    const match = await this.matchesRepository.findOne({
      where: { id },
      relations: ['item'],
    });

    if (!match) {
      throw new NotFoundException('Match not found');
    }

    const previousStatus = match.status;
    match.status = MatchStatus.REJECTED;
    match.reviewedBy = userId;
    match.reviewedAt = new Date();
    match.reviewNotes = notes || null;

    await this.matchesRepository.save(match);

    // Create audit log
    await this.auditLogRepository.save({
      action: AuditAction.MATCH_REJECT,
      entityType: 'MarketMatch',
      entityId: id,
      userId,
      userEmail,
      previousData: { status: previousStatus },
      newData: { status: match.status, notes },
    });

    return match;
  }

  async getStats(): Promise<{
    pending: number;
    approved: number;
    rejected: number;
    totalReviewed: number;
  }> {
    const counts = await this.matchesRepository
      .createQueryBuilder('match')
      .select('match.status', 'status')
      .addSelect('COUNT(*)', 'count')
      .groupBy('match.status')
      .getRawMany();

    const stats = {
      pending: 0,
      approved: 0,
      rejected: 0,
      totalReviewed: 0,
    };

    for (const { status, count } of counts) {
      const countNum = parseInt(count, 10);
      if (status === MatchStatus.PENDING) stats.pending = countNum;
      else if (status === MatchStatus.APPROVED) stats.approved = countNum;
      else if (status === MatchStatus.REJECTED) stats.rejected = countNum;
    }

    stats.totalReviewed = stats.approved + stats.rejected;
    return stats;
  }

  async create(matchData: Partial<MarketMatch>): Promise<MarketMatch> {
    const match = this.matchesRepository.create(matchData);
    return this.matchesRepository.save(match);
  }
}
