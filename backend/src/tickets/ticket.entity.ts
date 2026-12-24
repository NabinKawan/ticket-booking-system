import { BaseEntity } from "@/common/base.entity";
import { Column, ManyToOne, Unique } from "typeorm";
import { Entity } from "typeorm/browser/decorator/entity/Entity.js";
import { Tier } from "./tier.entity";
import { Booking } from "@/bookings/booking.entity";

export enum TicketStatus {
    AVAILABLE = 'available',
    HELD = 'held',
    BOOKED = 'booked',
}

@Entity('tickets')
@Unique(['tierId', 'number'])
export class Ticket extends BaseEntity {
    @Column()
    tierId: number;

    @ManyToOne(() => Tier)
    tier: Tier;

    @Column()
    number: number;

    @Column({type: 'enum', enum: TicketStatus, default: TicketStatus.AVAILABLE})
    status: TicketStatus;   

    @Column({type: 'timestamptz', nullable: true})
    heldUntil: Date | null;

    @Column({type: 'int', nullable: true})
    bookingId: number | null;

    @ManyToOne(() => Booking, booking => booking.tickets)
    booking: Booking | null;
}