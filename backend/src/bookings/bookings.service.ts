import { DataSource, EntityManager, In } from 'typeorm';
import { CreateBookingDto } from './create-booking.dto';
import { Tier } from '@/tickets/tier.entity';
import {
  ConflictException,
  NotFoundException,
} from '@nestjs/common/exceptions/index.js';
import { Booking } from './booking.entity';
import { Ticket, TicketStatus } from '@/tickets/ticket.entity';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BookingsService {
  constructor(private readonly datasource: DataSource) {}

  async create({ userId, items }: CreateBookingDto, idempotencyKey: string) {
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

      return manager.findOneOrFail(Booking, {
        where: { id },
        relations: { tickets: { tier: true } },
        order: { tickets: { number: 'ASC' } },
      });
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
      .orderBy('ticket.number')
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
