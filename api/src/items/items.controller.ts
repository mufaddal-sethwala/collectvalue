import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
} from '@nestjs/swagger';
import { ItemsService } from './items.service';
import { CreateItemDto } from './dto/create-item.dto';
import { UpdateItemDto } from './dto/update-item.dto';
import { ImportItemsDto } from './dto/import-item.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { User } from '../users/entities/user.entity';

@ApiTags('items')
@ApiBearerAuth()
@Controller('items')
@UseGuards(JwtAuthGuard)
export class ItemsController {
  constructor(private itemsService: ItemsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new collection item' })
  @ApiResponse({ status: 201, description: 'Item created' })
  async create(@Body() createItemDto: CreateItemDto, @CurrentUser() user: User) {
    return this.itemsService.create(createItemDto, user.id);
  }

  @Post('import')
  @ApiOperation({ summary: 'Bulk import items from CSV/Excel data' })
  @ApiResponse({ status: 201, description: 'Items imported' })
  async bulkImport(
    @Body() importDto: ImportItemsDto,
    @CurrentUser() user: User,
  ) {
    return this.itemsService.bulkImport(importDto.items, user.id);
  }

  @Get()
  @ApiOperation({ summary: 'Get all items in collection' })
  @ApiQuery({ name: 'category', required: false })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'offset', required: false, type: Number })
  @ApiResponse({ status: 200, description: 'List of items' })
  async findAll(
    @CurrentUser() user: User,
    @Query('category') category?: string,
    @Query('limit') limit?: number,
    @Query('offset') offset?: number,
  ) {
    return this.itemsService.findAllByOwner(user.id, {
      category,
      limit: limit ? Number(limit) : undefined,
      offset: offset ? Number(offset) : undefined,
    });
  }

  @Get('stats')
  @ApiOperation({ summary: 'Get collection statistics' })
  @ApiResponse({ status: 200, description: 'Collection stats' })
  async getStats(@CurrentUser() user: User) {
    return this.itemsService.getCollectionStats(user.id);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get item by ID' })
  @ApiResponse({ status: 200, description: 'Item found' })
  @ApiResponse({ status: 404, description: 'Item not found' })
  async findOne(@Param('id') id: string, @CurrentUser() user: User) {
    return this.itemsService.findOne(id, user.id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update an item' })
  @ApiResponse({ status: 200, description: 'Item updated' })
  @ApiResponse({ status: 404, description: 'Item not found' })
  async update(
    @Param('id') id: string,
    @Body() updateItemDto: UpdateItemDto,
    @CurrentUser() user: User,
  ) {
    return this.itemsService.update(id, updateItemDto, user.id);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete an item' })
  @ApiResponse({ status: 200, description: 'Item deleted' })
  @ApiResponse({ status: 404, description: 'Item not found' })
  async delete(@Param('id') id: string, @CurrentUser() user: User) {
    await this.itemsService.delete(id, user.id);
    return { message: 'Item deleted successfully' };
  }
}
