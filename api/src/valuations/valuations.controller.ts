import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
} from '@nestjs/swagger';
import { ValuationsService } from './valuations.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { User } from '../users/entities/user.entity';

@ApiTags('valuations')
@ApiBearerAuth()
@Controller('valuations')
@UseGuards(JwtAuthGuard)
export class ValuationsController {
  constructor(private valuationsService: ValuationsService) {}

  @Get('item/:itemId')
  @ApiOperation({ summary: 'Get all valuations for an item' })
  @ApiResponse({ status: 200, description: 'List of valuations' })
  async findByItem(@Param('itemId') itemId: string, @CurrentUser() user: User) {
    return this.valuationsService.findByItem(itemId, user.id);
  }

  @Get('item/:itemId/history')
  @ApiOperation({ summary: 'Get price history for an item' })
  @ApiQuery({ name: 'startDate', required: false })
  @ApiQuery({ name: 'endDate', required: false })
  @ApiResponse({ status: 200, description: 'Price history data' })
  async getPriceHistory(
    @Param('itemId') itemId: string,
    @CurrentUser() user: User,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.valuationsService.getPriceHistory(
      itemId,
      user.id,
      startDate ? new Date(startDate) : undefined,
      endDate ? new Date(endDate) : undefined,
    );
  }

  @Get('collection/history')
  @ApiOperation({ summary: 'Get total collection value history' })
  @ApiQuery({ name: 'days', required: false, type: Number })
  @ApiResponse({ status: 200, description: 'Collection value history' })
  async getCollectionValueHistory(
    @CurrentUser() user: User,
    @Query('days') days?: number,
  ) {
    return this.valuationsService.getCollectionValueHistory(
      user.id,
      days ? Number(days) : 30,
    );
  }
}
