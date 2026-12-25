import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Tier } from './tier.entity';

@Injectable()
export class TicketsService {
  constructor(
    @InjectRepository(Tier) private readonly tierRepository: Repository<Tier>,
  ) {}

  async findAvailable() {
    // Ticket is free if nobody has it or if its 5 min hold has ended
    const tiers = await this.tierRepository
      .createQueryBuilder('tier')
      .leftJoinAndSelect('tier.tickets', 'ticket', `ticket.status != 'booked'`)
      .orderBy('tier.priceCents', 'DESC')
      .addOrderBy('ticket.number', 'ASC')
      .getMany();

    return tiers.map((tier) => {
      const tickets = tier.tickets.map(({ id, number, heldUntil }) => ({
        id,
        number,
        isHeld: heldUntil !== null && heldUntil > new Date(),
      }));

      return {
        tierId: tier.id,
        tier: tier.name,
        priceCents: tier.priceCents,
        availableCount: tickets.filter((ticket) => !ticket.isHeld).length,
        tickets,
      };
    });
  }
}
