import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Valuation } from '../../valuations/entities/valuation.entity';
import { MarketMatch } from '../../matches/entities/market-match.entity';

export enum ItemCategory {
  WINE = 'wine',
  WHISKY = 'whisky',
}

export enum ItemCondition {
  MINT = 'mint',
  EXCELLENT = 'excellent',
  VERY_GOOD = 'very_good',
  GOOD = 'good',
  FAIR = 'fair',
  POOR = 'poor',
}

@Entity('items')
export class Item {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string;

  @Column({
    type: 'enum',
    enum: ItemCategory,
  })
  category: ItemCategory;

  @Column({ nullable: true })
  producer: string;

  @Column({ nullable: true })
  region: string;

  @Column({ nullable: true })
  vintage: number;

  @Column({ nullable: true })
  size: string; // e.g., "750ml", "1L"

  @Column({
    type: 'enum',
    enum: ItemCondition,
    default: ItemCondition.VERY_GOOD,
  })
  condition: ItemCondition;

  @Column({ default: 1 })
  quantity: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  purchasePrice: number;

  @Column({ type: 'date', nullable: true })
  purchaseDate: Date;

  @Column({ type: 'text', nullable: true })
  notes: string;

  @Column({ type: 'jsonb', nullable: true })
  metadata: Record<string, unknown>;

  @ManyToOne(() => User, (user) => user.items, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'ownerId' })
  owner: User;

  @Column()
  ownerId: string;

  @OneToMany(() => Valuation, (valuation) => valuation.item)
  valuations: Valuation[];

  @OneToMany(() => MarketMatch, (match) => match.item)
  marketMatches: MarketMatch[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
