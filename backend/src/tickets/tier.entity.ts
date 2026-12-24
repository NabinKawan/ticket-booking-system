import { BaseEntity } from '@/common/base.entity';
import { Column, Entity, OneToMany } from 'typeorm';
import { Ticket } from './ticket.entity';

@Entity('tiers')
export class Tier extends BaseEntity {
  @Column({ unique: true })
  name: string;

  @Column()
  priceCents: number;

  @OneToMany(() => Ticket, (ticket) => ticket.tier)
  tickets: Ticket[];
}
