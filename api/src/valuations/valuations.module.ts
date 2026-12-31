import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ValuationsService } from './valuations.service';
import { ValuationsController } from './valuations.controller';
import { Valuation } from './entities/valuation.entity';
import { ItemsModule } from '../items/items.module';

@Module({
  imports: [TypeOrmModule.forFeature([Valuation]), ItemsModule],
  providers: [ValuationsService],
  controllers: [ValuationsController],
  exports: [ValuationsService],
})
export class ValuationsModule {}
