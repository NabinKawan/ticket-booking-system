import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SeedService } from './seed.service';
import { Ticket } from './ticket.entity';
import { TicketsService } from './tickets.service';
import { Tier } from './tier.entity';
import { TicketsController } from './tickets.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Tier, Ticket])],
  controllers: [TicketsController],
  providers: [TicketsService, SeedService],
})
export class TicketsModule {}
