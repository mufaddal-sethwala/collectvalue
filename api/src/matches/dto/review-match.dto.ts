import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsOptional, MaxLength } from 'class-validator';

export class ReviewMatchDto {
  @ApiPropertyOptional({ example: 'Verified against catalog' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;
}
