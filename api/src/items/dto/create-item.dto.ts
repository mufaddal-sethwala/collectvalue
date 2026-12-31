import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsEnum,
  IsNumber,
  IsOptional,
  Min,
  Max,
  IsDateString,
} from 'class-validator';
import { ItemCategory, ItemCondition } from '../entities/item.entity';

export class CreateItemDto {
  @ApiProperty({ example: 'Château Margaux 2015' })
  @IsString()
  name: string;

  @ApiProperty({ enum: ItemCategory, example: ItemCategory.WINE })
  @IsEnum(ItemCategory)
  category: ItemCategory;

  @ApiPropertyOptional({ example: 'Château Margaux' })
  @IsOptional()
  @IsString()
  producer?: string;

  @ApiPropertyOptional({ example: 'Bordeaux, France' })
  @IsOptional()
  @IsString()
  region?: string;

  @ApiPropertyOptional({ example: 2015 })
  @IsOptional()
  @IsNumber()
  @Min(1800)
  @Max(2100)
  vintage?: number;

  @ApiPropertyOptional({ example: '750ml' })
  @IsOptional()
  @IsString()
  size?: string;

  @ApiPropertyOptional({
    enum: ItemCondition,
    example: ItemCondition.EXCELLENT,
  })
  @IsOptional()
  @IsEnum(ItemCondition)
  condition?: ItemCondition;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @IsNumber()
  @Min(1)
  quantity?: number;

  @ApiPropertyOptional({ example: 450.0 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  purchasePrice?: number;

  @ApiPropertyOptional({ example: '2020-06-15' })
  @IsOptional()
  @IsDateString()
  purchaseDate?: string;

  @ApiPropertyOptional({ example: 'Purchased at auction' })
  @IsOptional()
  @IsString()
  notes?: string;
}
