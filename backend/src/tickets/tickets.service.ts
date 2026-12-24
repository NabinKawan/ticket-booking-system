import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Tier } from './tier.entity';
import { Ticket } from './ticket.entity';

@Injectable()
export class TicketsService {
  constructor(
    @InjectRepository(Tier) private readonly tierRepository: Repository<Tier>,
    @InjectRepository(Ticket)
    private readonly ticketRepository: Repository<Ticket>,
  ) {}

  async findAvailable() {
    // Ticket is free if nobody has it or if its 5 min hold has ended
    const tiers = await this.tierRepository
      .createQueryBuilder('tier')
      .leftJoinAndSelect(
        'tier.tickets',
        'ticket',
        `ticket.status = 'available'
                OR (ticket.status = 'held' AND ticket.heldUntil < now())`,
      )
      .orderBy('tier.priceCents', 'DESC')
      .orderBy('ticket.number', 'ASC')
      .getMany();

    return tiers.map((tier) => ({
      tier: tier.name,
      priceCents: tier.priceCents,
      availableCount: tier.tickets.length,
      tickets: tier.tickets.map(({ id, number }) => ({ id, number })),
    }));
  }
}
