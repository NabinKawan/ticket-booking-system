import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Booking } from './bookings/booking.entity';
import { Ticket } from './tickets/ticket.entity';
import { Tier } from './tickets/tier.entity';
import { TicketsModule } from './tickets/tickets.module';
import { BookingsModule } from './bookings/bookings.module';

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'postgres',
      url:
        process.env.DATABASE_URL ??
        'postgres://tickets:password@localhost:5433/tickets',
      entities: [Tier, Ticket, Booking],
      synchronize: true,
    }),
    TicketsModule,
    BookingsModule,
  ],
  controllers: [],
  providers: [],
})
export class AppModule {}
