import {
  Controller,
  Get,
  Post,
  Param,
  Query,
  Body,
  UseGuards,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
} from '@nestjs/swagger';
import { MatchesService } from './matches.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { User, UserRole } from '../users/entities/user.entity';
import { ReviewMatchDto } from './dto/review-match.dto';

@ApiTags('matches')
@ApiBearerAuth()
@Controller('matches')
@UseGuards(JwtAuthGuard, RolesGuard)
export class MatchesController {
  constructor(private matchesService: MatchesService) {}

  @Get('pending')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Get pending matches for review (admin only)' })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'offset', required: false, type: Number })
  @ApiResponse({ status: 200, description: 'List of pending matches' })
  async findPending(
    @Query('limit') limit?: number,
    @Query('offset') offset?: number,
  ) {
    return this.matchesService.findPending(
      limit ? Number(limit) : 20,
      offset ? Number(offset) : 0,
    );
  }

  @Get('stats')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Get match review statistics (admin only)' })
  @ApiResponse({ status: 200, description: 'Match statistics' })
  async getStats() {
    return this.matchesService.getStats();
  }

  @Get('item/:itemId')
  @ApiOperation({ summary: 'Get matches for an item' })
  @ApiResponse({ status: 200, description: 'List of matches' })
  async findByItem(@Param('itemId') itemId: string) {
    return this.matchesService.findByItem(itemId);
  }

  @Post(':id/approve')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Approve a match (admin only)' })
  @ApiResponse({ status: 200, description: 'Match approved' })
  async approve(
    @Param('id') id: string,
    @Body() reviewDto: ReviewMatchDto,
    @CurrentUser() user: User,
  ) {
    return this.matchesService.approve(id, user.id, user.email, reviewDto.notes);
  }

  @Post(':id/reject')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Reject a match (admin only)' })
  @ApiResponse({ status: 200, description: 'Match rejected' })
  async reject(
    @Param('id') id: string,
    @Body() reviewDto: ReviewMatchDto,
    @CurrentUser() user: User,
  ) {
    return this.matchesService.reject(id, user.id, user.email, reviewDto.notes);
  }
}
