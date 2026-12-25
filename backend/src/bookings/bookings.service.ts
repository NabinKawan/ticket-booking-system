import { DataSource, EntityManager, In, QueryFailedError } from 'typeorm';
import { CreateBookingDto } from './create-booking.dto';
import { Tier } from '@/tickets/tier.entity';
import {
  ConflictException,
  NotFoundException,
  Injectable,
  GoneException,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Booking, BookingStatus } from './booking.entity';
import { Ticket, TicketStatus } from '@/tickets/ticket.entity';
import { TestCard } from '@/payments/test-cards';
import { PaymentsService } from '@/payments/payments.service';

const UNIQUE_VIOLATION = '23505'; // Postgres error code for unique violation

@Injectable()
export class BookingsService {
  constructor(
    private readonly datasource: DataSource,
    private readonly paymentsService: PaymentsService,
  ) {}

  async create(dto: CreateBookingDto, idempotencyKey: string) {
    try {
      const id = await this.hold(dto, idempotencyKey);
      return this.findBooking({ id });
    } catch (error) {
      if (
        error instanceof QueryFailedError &&
        error.driverError.code === UNIQUE_VIOLATION
      ) {
        return this.findBooking({ idempotencyKey });
      }

      throw error;
    }
  }

  async pay(bookingId: number, card: TestCard) {
    const status = await this.datasource.transaction(async (manager) => {
      const booking = await manager.findOne(Booking, {
        where: {
          id: bookingId,
        },
        lock: { mode: 'pessimistic_write' }, // Prevents double pay
      });

      if (!booking) {
        throw new NotFoundException(`Unknown booking: ${bookingId}`);
      }
      if (booking.status !== BookingStatus.PENDING) return booking.status;

      const tickets = await manager
        .createQueryBuilder(Ticket, 'ticket')
        .where('ticket.bookingId = :bookingId', { bookingId })
        .andWhere(`ticket.status = 'held' AND ticket.heldUntil > now()`)
        .setLock('pessimistic_write') // Nobody can take it if hold ends during payment
        .getMany();

      if (tickets.length === 0) {
        booking.status = BookingStatus.EXPIRED;
      } else if (this.paymentsService.charge(card, booking.totalCents)) {
        booking.status = BookingStatus.CONFIRMED;
        await manager.update(
          Ticket,
          { bookingId },
          { status: TicketStatus.BOOKED, heldUntil: null },
        );
      } else {
        booking.status = BookingStatus.FAILED;
        await manager.update(
          Ticket,
          { bookingId },
          { status: TicketStatus.AVAILABLE, heldUntil: null, bookingId: null },
        );
      }

      await manager.save(booking);

      return booking.status;
    });

    if (status === BookingStatus.EXPIRED) {
      throw new GoneException('Booking expired, please book again');
    }
    if (status === BookingStatus.FAILED) {
      throw new HttpException('Payment failed', HttpStatus.PAYMENT_REQUIRED);
    }

    return this.findBooking({ id: bookingId });
  }

  private findBooking(where: { id: number } | { idempotencyKey: string }) {
    return this.datasource.manager.findOneOrFail(Booking, {
      where,
      relations: { tickets: { tier: true } },
      order: { tickets: { id: 'ASC' } },
    });
  }

  private hold({ userId, items }: CreateBookingDto, idempotencyKey: string) {
    return this.datasource.transaction(async (manager) => {
      const tiers = await manager.findBy(Tier, {
        id: In(items.map(({ tierId }) => tierId)),
      });

      const lines = items.map(({ tierId, quantity }) => {
        const tier = tiers.find((tier) => tier.id === tierId);
        if (!tier) throw new NotFoundException(`Unknown tier: ${tierId}`);

        return { tier, quantity };
      });

      const { id } = await manager.save(Booking, {
        userId,
        idempotencyKey,
        totalCents: lines.reduce(
          (total, { tier, quantity }) => total + tier.priceCents * quantity,
          0,
        ),
      });

      for (const { tier, quantity } of lines) {
        await this.holdTickets(manager, tier, quantity, id);
      }

      return id;
    });
  }

  private async holdTickets(
    manager: EntityManager,
    tier: Tier,
    quantity: number,
    bookingId: number,
  ) {
    // Prevents double-booking: lock free tickets until commit,
    // and skip tickets locked by other requests.
    const tickets = await manager
      .createQueryBuilder(Ticket, 'ticket')
      .where('ticket.tierId = :tierId', { tierId: tier.id })
      .andWhere(
        `(ticket.status = 'available' 
          OR (ticket.status = 'held' AND ticket.heldUntil < now()))`,
      )
      .orderBy('ticket.id')
      .limit(quantity)
      .setLock('pessimistic_write')
      .setOnLocked('skip_locked')
      .getMany();

    if (tickets.length < quantity) {
      throw new ConflictException({
        message: `Only ${tickets.length} tickets available for tier ${tier.name}`,
        tier: tier.name,
        available: tickets.length,
      });
    }

    await manager.update(
      Ticket,
      { id: In(tickets.map((ticket) => ticket.id)) },
      {
        status: TicketStatus.HELD,
        heldUntil: () => `now() + interval '5 minutes'`,
        bookingId,
      },
    );
  }
}
