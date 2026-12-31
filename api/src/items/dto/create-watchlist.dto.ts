import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsUUID, IsNumber, IsBoolean, IsOptional, Min } from 'class-validator';

export class CreateWatchlistDto {
  @ApiProperty()
  @IsUUID()
  itemId: string;

  @ApiPropertyOptional({ example: 500.0 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  alertPriceAbove?: number;

  @ApiPropertyOptional({ example: 300.0 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  alertPriceBelow?: number;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  notificationsEnabled?: boolean;
}
