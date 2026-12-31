import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Item } from '../../items/entities/item.entity';

export enum ValuationSource {
  COMPARABLES = 'comparables',
  LLM_ESTIMATE = 'llm_estimate',
  MANUAL = 'manual',
}

@Entity('valuations')
export class Valuation {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Item, (item) => item.valuations, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'itemId' })
  item: Item;

  @Column()
  itemId: string;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  estimatedValue: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  lowEstimate: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  highEstimate: number;

  @Column({ type: 'decimal', precision: 5, scale: 2, default: 0 })
  confidenceScore: number; // 0-100

  @Column({ type: 'decimal', precision: 5, scale: 2, nullable: true })
  volatilityScore: number; // 0-100

  @Column({
    type: 'enum',
    enum: ValuationSource,
    default: ValuationSource.COMPARABLES,
  })
  source: ValuationSource;

  @Column({ type: 'int', default: 0 })
  comparablesCount: number;

  @Column({ type: 'jsonb', nullable: true })
  comparablesData: {
    matches: Array<{
      productId: string;
      price: number;
      source: string;
      date: string;
      similarity: number;
    }>;
    adjustments: {
      condition: number;
      rarity: number;
      vintage: number;
    };
  };

  @Column({ type: 'text', nullable: true })
  notes: string;

  @CreateDateColumn()
  valuationDate: Date;
}
