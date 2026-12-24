import { BaseEntity } from '@/common/base.entity';
import { Column, Entity } from 'typeorm';

@Entity('tiers')
export class Tier extends BaseEntity {
  @Column({ unique: true })
  name: string;

  @Column()
  priceCents: number;
}
