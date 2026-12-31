import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  UseGuards,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { WatchlistService } from './watchlist.service';
import { CreateWatchlistDto } from './dto/create-watchlist.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { User } from '../users/entities/user.entity';

@ApiTags('watchlist')
@ApiBearerAuth()
@Controller('watchlist')
@UseGuards(JwtAuthGuard)
export class WatchlistController {
  constructor(private watchlistService: WatchlistService) {}

  @Post()
  @ApiOperation({ summary: 'Add item to watchlist' })
  @ApiResponse({ status: 201, description: 'Item added to watchlist' })
  @ApiResponse({ status: 409, description: 'Item already in watchlist' })
  async add(
    @Body() createWatchlistDto: CreateWatchlistDto,
    @CurrentUser() user: User,
  ) {
    return this.watchlistService.add(createWatchlistDto, user.id);
  }

  @Get()
  @ApiOperation({ summary: 'Get all watchlist items' })
  @ApiResponse({ status: 200, description: 'List of watchlist items' })
  async findAll(@CurrentUser() user: User) {
    return this.watchlistService.findAllByUser(user.id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update watchlist alert settings' })
  @ApiResponse({ status: 200, description: 'Watchlist entry updated' })
  async update(
    @Param('id') id: string,
    @Body() updateDto: Partial<CreateWatchlistDto>,
    @CurrentUser() user: User,
  ) {
    return this.watchlistService.update(id, updateDto, user.id);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Remove item from watchlist' })
  @ApiResponse({ status: 200, description: 'Item removed from watchlist' })
  async remove(@Param('id') id: string, @CurrentUser() user: User) {
    await this.watchlistService.remove(id, user.id);
    return { message: 'Item removed from watchlist' };
  }
}
