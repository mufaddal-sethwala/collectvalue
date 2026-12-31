import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ItemsService } from './items.service';
import { ItemsController } from './items.controller';
import { WatchlistService } from './watchlist.service';
import { WatchlistController } from './watchlist.controller';
import { Item } from './entities/item.entity';
import { Watchlist } from './entities/watchlist.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Item, Watchlist])],
  providers: [ItemsService, WatchlistService],
  controllers: [ItemsController, WatchlistController],
  exports: [ItemsService],
})
export class ItemsModule {}
