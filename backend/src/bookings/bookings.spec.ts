import { jest } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { DataSource } from 'typeorm';
import { AppModule } from '@/app.module';
import { PaymentsService } from '@/payments/payments.service';
import { Ticket, TicketStatus } from '@/tickets/ticket.entity';
import { Tier } from '@/tickets/tier.entity';
import { Booking, BookingStatus } from './booking.entity';
import { BookingsService } from './bookings.service';

describe('Bookings', () => {
  let app: TestingModule;
  let dataSource: DataSource;
  let bookings: BookingsService;
  let vip: Tier;

  beforeAll(async () => {
    app = await Test.createTestingModule({ imports: [AppModule] }).compile();
    dataSource = app.get(DataSource);
    bookings = app.get(BookingsService);
  });

  afterAll(() => app.close());

  beforeEach(async () => {
    await dataSource.query('TRUNCATE tiers, tickets, bookings CASCADE');
    vip = await dataSource.manager.save(Tier, {
      name: 'VIP',
      priceCents: 10000,
    });
  });

  const addTickets = (count: number, tier = vip) =>
    dataSource.manager.insert(
      Ticket,
      Array.from({ length: count }, (_, i) => ({
        tierId: tier.id,
        number: i + 1,
      })),
    );

  const addGaTier = async (count: number) => {
    const ga = await dataSource.manager.save(Tier, {
      name: 'GA',
      priceCents: 1000,
    });
    await addTickets(count, ga);
    return ga;
  };

  const book = (key: string, quantity = 1) =>
    bookings.create(
      { userId: key, items: [{ tierId: vip.id, quantity }] },
      key,
    );

  it('only 1 of 50 users gets the last ticket', async () => {
    await addTickets(1);
    const results = await Promise.allSettled(
      Array.from({ length: 50 }, (_, i) => book(`user-${i}`)),
    );
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    expect(await dataSource.manager.count(Booking)).toBe(1);
  });

  it('10 users get 10 different tickets', async () => {
    await addTickets(10);
    const results = await Promise.all(
      Array.from({ length: 10 }, (_, i) => book(`user-${i}`)),
    );
    const ids = results.flatMap((b) => b.tickets.map((t) => t.id));
    expect(new Set(ids).size).toBe(10);
  });

  it('double click on Book creates one booking', async () => {
    await addTickets(5);
    const [first, second] = await Promise.all([book('same'), book('same')]);
    expect(second.id).toBe(first.id);
    expect(
      await dataSource.manager.countBy(Ticket, { status: TicketStatus.HELD }),
    ).toBe(1);
  });

  it('tickets are booked when payment succeeds', async () => {
    await addTickets(2);
    const { id } = await book('sita', 2);
    const booking = await bookings.pay(id, 'card_ok');
    expect(booking.status).toBe(BookingStatus.CONFIRMED);
    expect(
      await dataSource.manager.countBy(Ticket, { status: TicketStatus.BOOKED }),
    ).toBe(2);
  });

  it('nothing is held if one tier does not have enough tickets', async () => {
    const ga = await addGaTier(1);
    await addTickets(2);
    await expect(
      bookings.create(
        {
          userId: 'sita',
          items: [
            { tierId: vip.id, quantity: 2 },
            { tierId: ga.id, quantity: 3 },
          ],
        },
        'sita',
      ),
    ).rejects.toMatchObject({ status: 409 });
    expect(await dataSource.manager.count(Booking)).toBe(0);
    expect(
      await dataSource.manager.countBy(Ticket, { status: TicketStatus.HELD }),
    ).toBe(0);
  });

  it('many clicks on Pay charge only once', async () => {
    await addTickets(1);
    const { id } = await book('sita');
    const charge = jest.spyOn(app.get(PaymentsService), 'charge');
    await Promise.all(
      Array.from({ length: 5 }, () => bookings.pay(id, 'card_ok')),
    );
    expect(charge).toHaveBeenCalledTimes(1);
  });

  it('tickets are free again when payment fails', async () => {
    await addTickets(1);
    const { id } = await book('sita');
    await expect(bookings.pay(id, 'card_declined')).rejects.toMatchObject({
      status: 402,
    });
    await expect(book('ram')).resolves.toBeDefined();
  });

  it('tickets are free again when the hold expires', async () => {
    await addTickets(1);
    const { id } = await book('sita');
    await dataSource.query(
      `UPDATE tickets SET "heldUntil" = now() - interval '1 second'`,
    );
    await book('ram');
    await expect(bookings.pay(id, 'card_ok')).rejects.toMatchObject({
      status: 410,
    });
  });
});
