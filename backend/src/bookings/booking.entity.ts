import { BaseEntity } from "@/common/base.entity";
import { Ticket } from "@/tickets/ticket.entity";
import { Column, Entity, OneToMany } from "typeorm";

export enum BookingStatus {
    PENDING = 'pending',
    CONFIRMED = 'confirmed',
    FAILED = 'failed',
    EXPIRED = 'expired',
}

@Entity('bookings')
export class Booking extends BaseEntity {
    @Column()
    userId: string;

    @Column({type: 'enum', enum: BookingStatus, default: BookingStatus.PENDING})
    status: BookingStatus;

    @Column()
    totalCents: number;

    @Column({unique: true})
    idempotencyKey: string;

    @OneToMany(()=> Ticket, ticket => ticket.booking)
    tickets: Ticket[];
}