# Ticket Booking System

An app to book tickets for a music concert, built with React, NestJS and Postgres.

## How to run

There are two options. Both open the app on http://localhost:5173, with the API on http://localhost:3000. The tables and sample tickets are created on the first start.

### Option 1: everything with Docker

You only need Docker.

```bash
docker compose up --build
```

To stop it, press `Ctrl+C` and run `docker compose down`.

### Option 2: only the database in Docker

You need Node.js 22+ and Docker. If option 1 is running, stop it first, because both use the same ports.

1. Start the database:

```bash
docker compose up -d db
```

2. Start the backend:

```bash
cd backend
npm install
npm run start:dev
```

3. Start the frontend in a new terminal:

```bash
cd frontend
npm install
npm run dev
```

### Run the tests

You need Node.js 22+ and the running database. The tests use their own database. Create it once, from the main folder:

```bash
docker compose exec db createdb -U tickets tickets_test
```

Then run:

```bash
cd backend
npm install
npm test
```

### Sample data

The app creates these tickets on the first start:

| Tier                   | Price | Tickets |
| ---------------------- | ----- | ------- |
| VIP                    | $100  | 10      |
| Front Row              | $50   | 20      |
| GA (General Admission) | $10   | 50      |

Payment is fake. There are two test cards:

| Button on the page     | Card            | Result                                   |
| ---------------------- | --------------- | ---------------------------------------- |
| Pay                    | `card_ok`       | Payment succeeds, the tickets are booked |
| Pay with declined card | `card_declined` | Payment fails, the tickets are free again |

To start again with all tickets free, run `docker compose down -v`. This deletes the database.

## System design

### Architecture

![Architecture](docs/architecture.png)

### Booking flow

![Booking flow](docs/booking-flow.png)

### Ticket status

![Ticket status](docs/ticket-status.png)

### API

| Endpoint                 | What it does                                                    | Errors                                         |
| ------------------------ | --------------------------------------------------------------- | ---------------------------------------------- |
| `GET /tickets`           | Lists the tiers with their available and held tickets           |                                                |
| `POST /bookings`         | Holds tickets for 5 minutes. Needs an `Idempotency-Key` header. | 400, 404, 409 not enough tickets               |
| `POST /bookings/:id/pay` | Pays with `card_ok` or `card_declined`                          | 400, 402 payment failed, 404, 410 hold expired |

## How double booking is prevented

Example: one VIP ticket is left. Sita and Ram click Book at the same time.

1. Both requests start a transaction and create a Booking row.
2. Sita's request finds the ticket first and locks it (`FOR UPDATE SKIP LOCKED`) ([bookings.service.ts, lines 151-152](backend/src/bookings/bookings.service.ts#L151-L152)).
3. Ram's request skips the locked ticket and looks for the next one. There is no other ticket, so it fails with 409 Conflict, and his booking is rolled back.
4. Sita's ticket is set as `held` for 5 minutes, and her booking succeeds. Now she needs to pay before the time ends.

### Other cases

- **Sita clicks Book twice:** an `Idempotency-Key` is sent with the booking request, and it is unique in the database. Both clicks send the same key, so the second one gets the first booking back.
- **Sita clicks Pay twice:** the booking row is locked during payment with `FOR UPDATE` ([bookings.service.ts, line 48](backend/src/bookings/bookings.service.ts#L48)). The second click waits, then sees that the booking is already paid, so she is charged only once.
- **Sita does not pay in 5 minutes:** `heldUntil` is in the past, so the ticket can be booked again ([bookings.service.ts, line 147](backend/src/bookings/bookings.service.ts#L147)). The ticket list also shows it as available.

### Tests

All tests are in [bookings.spec.ts](backend/src/bookings/bookings.spec.ts). These prove the cases above:

- [Only 1 of 50 users gets the last ticket](backend/src/bookings/bookings.spec.ts#L57-L64)
- [10 users get 10 different tickets](backend/src/bookings/bookings.spec.ts#L66-L73)
- [Double click on Book creates one booking](backend/src/bookings/bookings.spec.ts#L75-L82)
- [Many clicks on Pay charge only once](backend/src/bookings/bookings.spec.ts#L115-L123)
- [Tickets are free again when the hold expires](backend/src/bookings/bookings.spec.ts#L134-L144)

## Decisions and trade-offs

### The server picks the tickets

- **Example:** Sita asks for 1 VIP ticket and gets #1. Ram asks at the same time and gets #2.
- **Why:** the server gives the next available ticket, so two users don't fight for the same one.
- **Trade-off:** users can't choose an exact ticket. They choose only the tier and the quantity.

### All or nothing

- **Example:** Sita wants 2 VIP and 1 GA, but only 1 VIP is left. Nothing is held, and she sees an error.
- **Why:** a user who wants 2 VIP tickets may not want only 1. Also they should never pay a different total than they expected.
- **Trade-off:** the user also doesn't get the other tiers that were available. They have to change the quantity and book again, and those tickets might be gone by then.

### Tickets are held for 5 minutes

- **Example:** Sita books 10 VIP tickets and then closes the page. Nobody else can book them until the 5 minutes end.
- **Why:** the user has time to pay, and nobody can take their tickets while they do it.
- **Trade-off:** if the user doesn't pay, other users can't book those tickets until the 5 minutes end.

### Postgres handles everything

- **Example:** when Sita opens the page or clicks Book, the request goes directly to Postgres. There is no Redis cache or queue in between.
- **Why:** the Postgres lock already prevents double-booking, so Redis and a queue are not needed for that. The app is also easier to run.
- **Trade-off:** with very many users, all requests reach one database and it gets slow. A Redis cache for the ticket list would help (see [Scaling](#1-million-daily-users-50000-at-the-same-time)).

### Payment is fake

- **Example:** Sita clicks Pay and gets the answer immediately, because the server decides it from the test card.
- **Why:** the assignment asks to only simulate payment, and success and failure are easy to test.
- **Trade-off:** a real payment takes a few seconds and sends the result later with a webhook. The code that sets success or failure would move there, so the booking is not locked while waiting.

### Checkout is on the same page

- **Example:** Sita reloads during checkout. The browser warns her first, but if she continues, the checkout is lost.
- **Why:** it is simple, with no new page or navigation to build.
- **Trade-off:** after a reload, the user loses the checkout and has to book again.

## Scaling

This section is a discussion only. It is not built, and I didn't run a load test.

### 99.99% availability

One broken part must not stop the app.

- **Backend:** run multiple instances in different availability zones, with a load balancer in front. The backend keeps no data in memory, so any instance can answer any request.
- **Database:** keep a replica in another availability zone, with synchronous replication so no booking is lost. If the main database stops, automatic failover switches to the replica.
- **Backups:** a replica also copies mistakes, like deleted bookings. So keep daily backups, and the change log to restore everything after the last backup.
- **Whole region stops:** keep a second region ready, with a copy of the database and the backend. All bookings go to one region at a time, so two regions can never sell the same ticket.
- **Failed requests:** if a request fails during the switch, the user can click Book again. The same `Idempotency-Key` makes sure there is only one booking.
- **Frontend:** it is only static files, so a CDN can serve it.

### 1 million daily users, 50,000 at the same time

Most users only look at the ticket list, so this is the part to make cheap.

- **Ticket list:** keep it in a Redis cache for 1 to 2 seconds. Most requests then never reach Postgres.
- **Old data is safe:** the cached list can be 1 to 2 seconds old, but a booking always checks Postgres. If the ticket is already taken, the user gets a 409 and sees the new list.
- **More users:** add more backend instances behind the load balancer.
- **Many users click Book at once:** for a very popular concert, put users in a queue (waiting room) before the ticket page, and let in only as many as Postgres can handle. Booking stays fast for the users who are in.

### Booking p95 under 500 ms

- **No waiting for payment:** booking only holds the tickets. Payment is a separate request.
- **No waiting for other users:** `SKIP LOCKED` skips a locked ticket and takes the next one (see [How double booking is prevented](#how-double-booking-is-prevented)).
- **Backend close to the database:** one booking makes several database queries, so both run in the same region.
- **Index:** with many tickets, add an index on `tierId` and `status`, so Postgres finds free tickets fast.
- **Users far away:** only booking and payment requests are proxied to the main region. Other requests are still served from a nearby region, so only booking is a little slower.
- **Load test:** we should also test from different regions, so we know booking is under 500 ms for everyone.