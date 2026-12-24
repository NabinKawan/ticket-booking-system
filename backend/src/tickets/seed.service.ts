import { Injectable, OnApplicationBootstrap } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { Ticket } from './ticket.entity';
import { Tier } from './tier.entity';

const SAMPLE_TIERS = [
  { name: 'VIP', priceCents: 10000, quantity: 10 },
  { name: 'Front Row', priceCents: 5000, quantity: 20 },
  { name: 'GA', priceCents: 1000, quantity: 50 },
];

@Injectable()
export class SeedService implements OnApplicationBootstrap {
  constructor(private readonly dataSource: DataSource) {}

  // Runs when the app starts. Does nothing if the data is already there.
  async onApplicationBootstrap() {
    if (await this.dataSource.manager.exists(Tier)) return;

    await this.dataSource.transaction(async (manager) => {
      for (const { name, priceCents, quantity } of SAMPLE_TIERS) {
        const tier = await manager.save(Tier, { name, priceCents });

        const tickets = Array.from({ length: quantity }, (_, index) => ({
          tierId: tier.id,
          number: index + 1,
        }));
        await manager.insert(Ticket, tickets);
      }
    });
  }
}
