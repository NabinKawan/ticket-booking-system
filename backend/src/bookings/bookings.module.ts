import { Module } from '@nestjs/common';
import { BookingsService } from './bookings.service';
import { BookingsController } from './bookings.controller';
import { PaymentsService } from '@/payments/payments.service';

@Module({
  controllers: [BookingsController],
  providers: [BookingsService, PaymentsService],
})
export class BookingsModule {}
